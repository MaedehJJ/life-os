import "server-only";
import { and, eq, ne, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import type { User } from "@/db/schema";
import { str, intIn, isColour, slugify, strList, isISODate, num } from "./api";
import { todayISO } from "./dates";

/**
 * Writes to one person's wheel (areas, goals, vision letter), shared by the app's API routes and the MCP server.
 * Every function takes the acting user and only touches their rows. Returns { error } on bad input.
 */

type Me = Pick<User, "id" | "householdId" | "timezone" | "name">;
type Body = Record<string, unknown> | null | undefined;
type Err = { error: string; status?: number };

/* ---------------- Areas ---------------- */

export async function createArea(me: Me, b: Body): Promise<Err | { area: typeof s.areas.$inferSelect }> {
  const name = str(b?.name, 60);
  if (!name) return { error: "name required" };
  const colour = isColour(b?.colour) ? b.colour : "#6f8f3a";
  const now = intIn(b?.scoreNow, 1, 10) ?? 5, to = intIn(b?.scoreTarget, 1, 10) ?? now;
  const role = (["push", "steady", "project"] as const).find((r) => r === b?.role) ?? "steady";
  let key = slugify(name);
  const taken = await db.select({ key: s.areas.key }).from(s.areas).where(eq(s.areas.userId, me.id));
  for (let i = 2; taken.some((t) => t.key === key); i++) key = `${slugify(name)}-${i}`;
  const [{ max }] = await db.select({ max: sql<number>`coalesce(max(${s.areas.sort}),-1)::int` }).from(s.areas).where(eq(s.areas.userId, me.id));
  const [row] = await db.insert(s.areas).values({
    userId: me.id, key, name, shortName: str(b?.shortName, 20) || null, colour, role,
    roleLabel: str(b?.roleLabel, 30) || (role === "push" ? "Push" : role === "steady" ? "Steady" : "Project"),
    scoreNow: now, scoreTarget: to, looksLike: str(b?.looksLike, 400) ?? "", goal: str(b?.goal, 400) ?? "",
    doneWhen: str(b?.doneWhen, 400) ?? "", targets: strList(b?.targets) ?? [], niceToHave: strList(b?.niceToHave) ?? [],
    sort: max + 1,
  }).returning();
  const habits = strList(b?.habits) ?? [];
  if (habits.length) await db.insert(s.habits).values(habits.map((t, i) => ({ areaId: row.id, title: t, sort: i })));
  await db.insert(s.areaScores).values({ areaId: row.id, day: todayISO(me.timezone), score: now }).onConflictDoNothing();
  return { area: row };
}

export async function ownArea(userId: number, where: { id?: number; key?: string }) {
  if (where.id == null && !where.key) return null;
  const [a] = await db.select().from(s.areas).where(and(
    eq(s.areas.userId, userId), where.id != null ? eq(s.areas.id, where.id) : eq(s.areas.key, where.key!)));
  return a ?? null;
}

export async function updateArea(me: Me, area: typeof s.areas.$inferSelect, b: Body): Promise<Err | { ok: true }> {
  if (!b) return { error: "body required" };
  const set: Partial<typeof s.areas.$inferInsert> = {};
  if (b.name !== undefined) { const v = str(b.name, 60); if (!v) return { error: "name required" }; set.name = v; }
  if (b.shortName !== undefined) set.shortName = str(b.shortName, 20) || null;
  if (b.colour !== undefined) { if (!isColour(b.colour)) return { error: "colour must be #rrggbb" }; set.colour = b.colour; }
  if (b.role !== undefined) {
    const r = (["push", "steady", "project"] as const).find((x) => x === b.role);
    if (!r) return { error: "bad role" };
    set.role = r;
  }
  if (b.roleLabel !== undefined) set.roleLabel = str(b.roleLabel, 30) ?? area.roleLabel;
  if (b.scoreTarget !== undefined) { const v = intIn(b.scoreTarget, 1, 10); if (v == null) return { error: "scoreTarget 1-10" }; set.scoreTarget = v; }
  for (const k of ["looksLike", "goal", "doneWhen"] as const) if (b[k] !== undefined) set[k] = str(b[k], 600) ?? "";
  if (b.targets !== undefined) set.targets = strList(b.targets) ?? [];
  if (b.niceToHave !== undefined) set.niceToHave = strList(b.niceToHave) ?? [];
  if (b.sort !== undefined) { const v = intIn(b.sort, 0, 1000); if (v != null) set.sort = v; }
  let score: number | null = null;
  if (b.scoreNow !== undefined) {
    score = intIn(b.scoreNow, 1, 10);
    if (score == null) return { error: "scoreNow 1-10" };
    set.scoreNow = score;
  }
  if (Object.keys(set).length) await db.update(s.areas).set(set).where(eq(s.areas.id, area.id));
  if (score != null) {
    await db.insert(s.areaScores).values({ areaId: area.id, day: todayISO(me.timezone), score })
      .onConflictDoUpdate({ target: [s.areaScores.areaId, s.areaScores.day], set: { score } });
  }
  if (b.habits !== undefined) {
    const hs = strList(b.habits) ?? [];
    await db.delete(s.habits).where(eq(s.habits.areaId, area.id));
    if (hs.length) await db.insert(s.habits).values(hs.map((t, i) => ({ areaId: area.id, title: t, sort: i })));
  }
  return { ok: true };
}

/** Deletes the area with its goals and their logs. Season items stay, unlinked. */
export const deleteArea = (areaId: number) => db.delete(s.areas).where(eq(s.areas.id, areaId));

/* ---------------- Goals ---------------- */

const TYPES = ["count", "range", "milestone", "boolean", "money"] as const;
const PERIODS = ["day", "week", "month", "year"] as const;
const KINDS = ["tap", "minutes", "run"] as const;

/** Keys of the partner's shared goals: a new goal of mine shouldn't hide one of theirs on Today. */
const partnerSharedKeys = (me: Pick<User, "id" | "householdId">) =>
  db.select({ key: s.goals.key }).from(s.goals).innerJoin(s.users, eq(s.goals.userId, s.users.id))
    .where(and(eq(s.goals.shared, true), eq(s.users.householdId, me.householdId), ne(s.goals.userId, me.id)));

/** Validate a goal body. `full` = creating (title/area/type/period required). */
export async function parseGoal(me: Pick<User, "id" | "householdId">, b: Body, full: boolean) {
  if (!b) return { error: "body required" } as const;
  const v: Partial<typeof s.goals.$inferInsert> = {};
  if (full || b.title !== undefined) { const t = str(b.title, 120); if (!t) return { error: "title required" } as const; v.title = t; }
  if (full || b.areaId !== undefined) {
    const id = Number(b.areaId);
    const a = Number.isInteger(id) ? await ownArea(me.id, { id }) : null;
    if (!a) return { error: "area required" } as const;
    v.areaId = a.id;
  }
  if (full || b.type !== undefined) { const x = TYPES.find((t) => t === b.type); if (!x) return { error: "bad type" } as const; v.type = x; }
  if (full || b.period !== undefined) { const x = PERIODS.find((t) => t === b.period); if (!x) return { error: "bad period" } as const; v.period = x; }
  for (const k of ["targetMin", "targetMax", "tapValue"] as const) {
    if (b[k] !== undefined) {
      const empty = b[k] === null || b[k] === "";
      const n = empty ? null : num(b[k]);
      if (!empty && n == null) return { error: `${k} must be a number` } as const;
      v[k] = n;
    }
  }
  if (v.targetMin != null && v.targetMax != null && v.targetMax < v.targetMin) return { error: "max below min" } as const;
  if (b.unit !== undefined) v.unit = str(b.unit, 20) || null;
  if (b.dueDate !== undefined) v.dueDate = isISODate(b.dueDate) ? b.dueDate : null;
  if (b.niceToHave !== undefined) v.niceToHave = !!b.niceToHave;
  if (b.active !== undefined) v.active = !!b.active;
  if (b.shared !== undefined) v.shared = !!b.shared;
  if (b.logKind !== undefined) v.logKind = KINDS.find((k) => k === b.logKind) ?? null;
  if (full) {
    // Stable key so the goal can be logged from Today and the API.
    let key = slugify(String(v.title));
    const taken = [
      ...await db.select({ key: s.goals.key }).from(s.goals).where(eq(s.goals.userId, me.id)),
      ...await partnerSharedKeys(me),
    ];
    for (let i = 2; taken.some((t) => t.key === key); i++) key = `${slugify(String(v.title))}-${i}`;
    v.key = key;
  }
  return { values: v } as const;
}

/** Sharing a goal whose key the partner already uses would hide one of the two on Today: refuse with a clear message. */
async function shareClash(me: Pick<User, "id" | "householdId">, key: string | null | undefined) {
  if (!key) return null;
  const [clash] = await db.select({ title: s.goals.title, owner: s.users.name }).from(s.goals)
    .innerJoin(s.users, eq(s.goals.userId, s.users.id))
    .where(and(eq(s.goals.key, key), eq(s.users.householdId, me.householdId), ne(s.goals.userId, me.id)));
  return clash ? `${clash.owner} already has a goal "${clash.title}" with the same key; rename or remove one before sharing` : null;
}

export async function createGoal(me: Me, b: Body): Promise<Err | { goal: typeof s.goals.$inferSelect }> {
  const g = await parseGoal(me, b, true);
  if ("error" in g) return { error: g.error ?? "invalid" };
  const [{ max }] = await db.select({ max: sql<number>`coalesce(max(${s.goals.sort}),-1)::int` }).from(s.goals).where(eq(s.goals.userId, me.id));
  const [row] = await db.insert(s.goals).values({ ...g.values, userId: me.id, sort: max + 1 } as typeof s.goals.$inferInsert).returning();
  return { goal: row };
}

export async function updateGoal(me: Me, id: number, b: Body): Promise<Err | { ok: true }> {
  const g = await parseGoal(me, b, false);
  if ("error" in g) return { error: g.error ?? "invalid" };
  const [cur] = await db.select().from(s.goals).where(and(eq(s.goals.id, id), eq(s.goals.userId, me.id)));
  if (!cur) return { error: "Not found", status: 404 };
  if (g.values.shared && !cur.shared) { const clash = await shareClash(me, cur.key); if (clash) return { error: clash, status: 409 }; }
  if (Object.keys(g.values).length) await db.update(s.goals).set(g.values).where(eq(s.goals.id, id));
  return { ok: true };
}

/** Deletes the goal and its logs. Use active=false to hide a goal but keep history. */
export async function deleteGoal(me: Pick<User, "id">, id: number) {
  const rows = await db.delete(s.goals).where(and(eq(s.goals.id, id), eq(s.goals.userId, me.id))).returning({ id: s.goals.id });
  return rows.length > 0;
}

/* ---------------- Vision letter ---------------- */

export async function setVision(me: Me & { vision: User["vision"] }, b: Body): Promise<Err | { ok: true }> {
  const letter = strList(b?.letter, 12, 2000);
  if (!letter?.length) return { error: "letter required" };
  const stats = Array.isArray(b?.stats)
    ? (b.stats as unknown[]).filter((x): x is unknown[] => Array.isArray(x) && x.length === 2).slice(0, 8)
      .map((x) => [String(x[0]).slice(0, 20), String(x[1]).slice(0, 60)] as [string, string])
    : me.vision?.stats ?? [];
  const vision = {
    title: str(b?.title, 60) || `My ${new Date().getFullYear() + 1}`, letter, sign: str(b?.sign, 60) || me.name,
    stats, note: str(b?.note, 400) || undefined,
  };
  await db.update(s.users).set({ vision }).where(eq(s.users.id, me.id));
  return { ok: true };
}
