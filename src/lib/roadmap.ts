import "server-only";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import type { User } from "@/db/schema";
import { addDays, todayISO } from "./dates";

export const ROADMAP_START = "2027-01-04";
export const DEFAULT_TIER_ORDER = [1, 2, 3, 4];
export const DEFAULT_SPRINT_HOURS = 4; // 5 h/week minus the 1 h weekly radar

export type SprintView = {
  id: number; key: string; order: number; tier: number; tierName: string; title: string; goal: string;
  project: s.Sprint["project"]; article: s.Sprint["article"];
  projectHours: number; articleHours: number; projectDone: boolean; projectUrl: string | null;
  articleDone: boolean; articleUrl: string | null; parked: boolean; note: string | null;
  items: { id: number; key: string; label: string; hours: number | null; url: string | null; done: boolean }[];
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
  const sprints = await db.select().from(s.roadmapSprints).where(eq(s.roadmapSprints.userId, me.id));
  if (!sprints.length) return { sprints: [] as SprintView[], current: null as SprintView | null, tierOrder: DEFAULT_TIER_ORDER, interleave: false, custom: false, pace: DEFAULT_SPRINT_HOURS, end2027: null as SprintView | null, totals: null };
  const items = await db.select().from(s.roadmapItems)
    .where(inArray(s.roadmapItems.sprintId, sprints.map((x) => x.id))).orderBy(asc(s.roadmapItems.sort));

  // Minutes logged against each sprint (roadmap goal logs carry meta.sprint).
  const [goal] = await db.select().from(s.goals).where(and(eq(s.goals.userId, me.id), eq(s.goals.key, "roadmap")));
  const logged = goal ? await db.select({
    sprint: sql<string>`${s.logs.meta}->>'sprint'`, min: sql<number>`coalesce(sum(${s.logs.value}),0)::float`,
  }).from(s.logs).where(eq(s.logs.goalId, goal.id)).groupBy(sql`1`) : [];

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

  const today = todayISO(me.timezone);
  let cursor = today > ROADMAP_START ? today : ROADMAP_START;
  let cum = 0, seq = 0, currentFound = false, nextFound = false;
  const views: SprintView[] = ordered.map((sp) => {
    const its = items.filter((i) => i.sprintId === sp.id);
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
      id: sp.id, key: sp.key, order: sp.order, tier: sp.tier, tierName: sp.tierName, title: sp.title, goal: sp.goal,
      project: sp.project, article: sp.article, projectHours: sp.projectHours, articleHours: sp.articleHours,
      projectDone: sp.projectDone, projectUrl: sp.projectUrl, articleDone: sp.articleDone, articleUrl: sp.articleUrl,
      parked: sp.parked, note: sp.note,
      items: its.map((i) => ({ id: i.id, key: i.key, label: i.label, hours: i.hours, url: i.url, done: i.done })),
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
  return { sprints: views, current, tierOrder, interleave, custom: !!sequence, pace, end2027, totals };
}

export async function getRadar(me: User) {
  const { desc } = await import("drizzle-orm");
  return db.select().from(s.radarEntries).where(eq(s.radarEntries.userId, me.id)).orderBy(desc(s.radarEntries.day)).limit(60);
}
