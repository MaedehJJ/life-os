import "server-only";
import { and, asc, eq, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import type { User } from "@/db/schema";
import { addDays, todayISO } from "./dates";

export const ROADMAP_START = "2027-01-04";
export const DEFAULT_TIER_ORDER = [1, 2, 3, 4];
export const DEFAULT_SPRINT_HOURS = 4; // 5 h/week minus the 1 h weekly radar
/** Python thread: S1's study items, in the order they get handed to the next sprints (one per sprint).
 *  With Maede's order (S2, S6, S10, S7, S13) that pairs Pydantic with LangChain, typing with Azure foundations,
 *  asyncio with statistics, FastAPI async with Azure OpenAI and pytest with LLM-as-judge. */
const PYTHON_SPRINTS = ["s1", "b1"]; // S1 Python for agent work, Tier 4's B1 Python depth and design patterns
const PYTHON_ITEM_ORDER = ["s1-pydantic", "s1-typing", "s1-asyncio", "s1-fastapi-async", "s1-pytest"];

export type SprintView = {
  id: number; key: string; order: number; tier: number; tierName: string; title: string; goal: string;
  project: s.Sprint["project"]; article: s.Sprint["article"];
  projectHours: number; articleHours: number; projectDone: boolean; projectUrl: string | null;
  articleDone: boolean; articleUrl: string | null; parked: boolean; note: string | null;
  items: { id: number; key: string; label: string; hours: number | null; url: string | null; done: boolean; python?: boolean }[];
  /** S1 when Python is spread out: only its project and article are left, after the last Python item. */
  pythonCapstone?: boolean;
  planHours: number | null; // null when item hours are unknown (Tier 4)
  doneHours: number; remainingHours: number | null; loggedMinutes: number;
  status: "done" | "current" | "next" | "parked";
  forecastEnd: string | null; // ISO date
  seq: number; // position in the effective order (1-based), parked = 0
};

/** Plan hours: items + project + article. Items with unknown hours make the total unknown. */
function hours(sp: { projectHours: number; articleHours: number; projectDone: boolean; articleDone: boolean },
  items: { hours: number | null; done: boolean }[]) {
  const unknown = items.some((i) => i.hours == null);
  const itemPlan = items.reduce((a, i) => a + (i.hours ?? 0), 0);
  const itemDone = items.reduce((a, i) => a + (i.done ? i.hours ?? 0 : 0), 0);
  const plan = itemPlan + sp.projectHours + sp.articleHours;
  const done = itemDone + (sp.projectDone ? sp.projectHours : 0) + (sp.articleDone ? sp.articleHours : 0);
  const unknownLeft = items.some((i) => i.hours == null && !i.done);
  return { plan: unknown ? null : plan, done, remaining: unknownLeft ? null : plan - done, knownRemaining: plan - done };
}

export async function getRoadmap(me: User) {
  // One round trip: sprints, their items (via join on user) and the roadmap goal's minutes per sprint.
  const [sprints, items, logged] = await Promise.all([
    db.select().from(s.roadmapSprints).where(eq(s.roadmapSprints.userId, me.id)),
    db.select({ i: s.roadmapItems }).from(s.roadmapItems)
      .innerJoin(s.roadmapSprints, eq(s.roadmapItems.sprintId, s.roadmapSprints.id))
      .where(eq(s.roadmapSprints.userId, me.id)).orderBy(asc(s.roadmapItems.sort)).then((r) => r.map((x) => x.i)),
    db.select({
      sprint: sql<string>`${s.logs.meta}->>'sprint'`, min: sql<number>`coalesce(sum(${s.logs.value}),0)::float`,
    }).from(s.logs).innerJoin(s.goals, eq(s.logs.goalId, s.goals.id))
      .where(and(eq(s.goals.userId, me.id), eq(s.goals.key, "roadmap"))).groupBy(sql`1`),
  ]);
  if (!sprints.length) return { sprints: [] as SprintView[], current: null as SprintView | null, tierOrder: DEFAULT_TIER_ORDER, interleave: false, custom: false, pace: DEFAULT_SPRINT_HOURS, end2027: null as SprintView | null, totals: null, pythonSpread: true };

  const tierOrder = me.settings?.roadmapTierOrder?.length ? me.settings.roadmapTierOrder : DEFAULT_TIER_ORDER;
  const pace = me.settings?.sprintHoursPerWeek || DEFAULT_SPRINT_HOURS;
  const rank = (t: number) => { const i = tierOrder.indexOf(t); return i < 0 ? 99 : i; };
  const sequence = me.settings?.roadmapSequence?.length ? me.settings.roadmapSequence : null;
  const interleave = !sequence && !!me.settings?.roadmapInterleave;
  let ordered = [...sprints].sort((a, b) => rank(a.tier) - rank(b.tier) || a.order - b.order);
  if (interleave) {
    // Azure (2) and Evaluation (3) alternate, starting with whichever tier comes first in tierOrder.
    const [first, second] = tierOrder.filter((t) => t === 2 || t === 3);
    const A = ordered.filter((x) => x.tier === first), B = ordered.filter((x) => x.tier === second);
    const mixed: typeof ordered = [];
    for (let i = 0; i < Math.max(A.length, B.length); i++) { if (A[i]) mixed.push(A[i]); if (B[i]) mixed.push(B[i]); }
    const at = ordered.findIndex((x) => x.tier === 2 || x.tier === 3);
    ordered = [...ordered.slice(0, at), ...mixed, ...ordered.filter((x, i) => i >= at && x.tier !== 2 && x.tier !== 3)];
  }
  if (sequence) {
    // An explicit sprint order (keys like "s1", "s6"); sprints it doesn't list keep their default order after it.
    const pos = (k: string) => { const i = sequence.indexOf(k); return i < 0 ? 1000 : i; };
    const base = new Map(ordered.map((x, i) => [x.key, i]));
    ordered = [...ordered].sort((a, b) => pos(a.key) - pos(b.key) || base.get(a.key)! - base.get(b.key)!);
  }

  // Python spread (default on, 10 Dec 2026): instead of a 29 h Python-only block up front, S1's study items
  // ride along one per sprint in the following sprints, and S1 shrinks to its project + article right after.
  const spread = me.settings?.pythonSpread !== false;
  const hostOf = new Map<number, string>(); // item id -> host sprint key
  const capstones = new Set<string>();
  if (spread) {
    const isDone = (sp: (typeof ordered)[number]) => sp.projectDone && sp.articleDone && items.filter((i) => i.sprintId === sp.id).every((i) => i.done);
    for (const key of PYTHON_SPRINTS) {
      const py = ordered.find((x) => x.key === key);
      if (!py || py.parked) continue;
      const pyItems = items.filter((i) => i.sprintId === py.id)
        .sort((a, b) => (PYTHON_ITEM_ORDER.indexOf(a.key) + 1 || 99) - (PYTHON_ITEM_ORDER.indexOf(b.key) + 1 || 99));
      // Hosts: the next sprints after this one that aren't Python blocks, parked or finished.
      const after = ordered.slice(ordered.indexOf(py) + 1);
      const hosts = after.filter((x) => !PYTHON_SPRINTS.includes(x.key) && !x.parked && !isDone(x)).slice(0, pyItems.length);
      if (!hosts.length) continue;
      pyItems.forEach((it, i) => { if (hosts[i]) hostOf.set(it.id, hosts[i].key); });
      const rest = ordered.filter((x) => x !== py);
      rest.splice(rest.indexOf(hosts[hosts.length - 1]) + 1, 0, py);
      ordered = rest;
      capstones.add(key);
    }
  }
  const itemsOf = (sp: (typeof ordered)[number]) => [
    ...items.filter((i) => i.sprintId === sp.id && !hostOf.has(i.id)),
    ...items.filter((i) => hostOf.get(i.id) === sp.key),
  ];

  const today = todayISO(me.timezone);
  let cursor = today > ROADMAP_START ? today : ROADMAP_START;
  let cum = 0, seq = 0, currentFound = false, nextFound = false;
  const views: SprintView[] = ordered.map((sp) => {
    const its = itemsOf(sp);
    const capstone = capstones.has(sp.key);
    const h = hours(sp, its);
    const isDone = its.every((i) => i.done) && sp.projectDone && sp.articleDone;
    let status: SprintView["status"] = "next";
    let forecastEnd: string | null = null;
    if (sp.parked) status = "parked";
    else {
      seq += 1;
      if (isDone) status = "done";
      else {
        if (!currentFound) { status = "current"; currentFound = true; } else if (!nextFound) { nextFound = true; }
        // Unknown item hours count as zero, so Tier 4 dates are optimistic; the UI says so.
        cum += h.knownRemaining;
        forecastEnd = addDays(cursor, Math.ceil((cum / pace) * 7));
      }
    }
    return {
      id: sp.id, key: sp.key, order: sp.order, tier: sp.tier, tierName: sp.tierName,
      title: capstone ? `Python capstone: ${sp.project?.repo ?? sp.title}` : sp.title,
      goal: capstone ? `${sp.goal} The study items ran alongside the sprints before this one; this is where you put them together.` : sp.goal,
      pythonCapstone: capstone,
      project: sp.project, article: sp.article, projectHours: sp.projectHours, articleHours: sp.articleHours,
      projectDone: sp.projectDone, projectUrl: sp.projectUrl, articleDone: sp.articleDone, articleUrl: sp.articleUrl,
      parked: sp.parked, note: sp.note,
      items: its.map((i) => ({ id: i.id, key: i.key, label: i.label, hours: i.hours, url: i.url, done: i.done, python: i.sprintId !== sp.id })),
      planHours: h.plan, doneHours: h.done, remainingHours: h.remaining,
      loggedMinutes: logged.find((l) => l.sprint === sp.key)?.min ?? 0,
      status, forecastEnd, seq: sp.parked ? 0 : seq,
    };
  });
  const current = views.find((v) => v.status === "current") ?? null;
  const end2027 = [...views].reverse().find((v) => v.forecastEnd && v.forecastEnd <= "2027-12-31") ?? null;
  const active = views.filter((v) => !v.parked);
  const totals = {
    planKnown: active.reduce((a, v) => a + (v.planHours ?? v.projectHours + v.articleHours), 0),
    done: active.reduce((a, v) => a + v.doneHours, 0),
    loggedMinutes: logged.reduce((a, l) => a + l.min, 0),
    unknownItemSprints: active.filter((v) => v.planHours == null).length,
  };
  return { sprints: views, current, tierOrder, interleave, custom: !!sequence, pace, end2027, totals, pythonSpread: spread };
}

export async function getRadar(me: User) {
  const { desc } = await import("drizzle-orm");
  return db.select().from(s.radarEntries).where(eq(s.radarEntries.userId, me.id)).orderBy(desc(s.radarEntries.day)).limit(60);
}
