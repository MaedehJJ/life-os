import "server-only";
import { and, asc, between, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import type { Goal, User } from "@/db/schema";
import { monthRange, periodRange, todayISO, weekday, TZ } from "./dates";

/** Minutes are summed; everything else counts log rows. */
export const measure = (g: Pick<Goal, "unit">) => (g.unit === "min" ? "sum" : "count");

export type GoalProgress = {
  id: number; key: string | null; title: string; type: Goal["type"]; period: Goal["period"];
  unit: string | null; min: number | null; max: number | null; value: number; areaColour: string; areaName: string;
};

async function goalsWithArea(userId: number) {
  return db.select({ g: s.goals, colour: s.areas.colour, areaName: s.areas.name })
    .from(s.goals).innerJoin(s.areas, eq(s.goals.areaId, s.areas.id))
    .where(and(eq(s.goals.userId, userId), eq(s.goals.active, true)))
    .orderBy(asc(s.goals.sort));
}

async function sumLogs(userId: number, goalIds: number[], from: string, to: string) {
  if (!goalIds.length) return new Map<number, { n: number; sum: number }>();
  const rows = await db.select({
    goalId: s.logs.goalId, n: sql<number>`count(*)::int`, sum: sql<number>`coalesce(sum(${s.logs.value}),0)::float`,
  }).from(s.logs)
    .where(and(eq(s.logs.userId, userId), inArray(s.logs.goalId, goalIds), between(s.logs.day, from, to)))
    .groupBy(s.logs.goalId);
  return new Map(rows.map((r) => [r.goalId, { n: r.n, sum: r.sum }]));
}

export async function getToday(me: User) {
  const day = todayISO(me.timezone || TZ);
  const [y, m] = day.split("-").map(Number);
  const gs = await goalsWithArea(me.id);

  // Progress per goal over its own period containing today.
  const byPeriod = new Map<string, number[]>();
  for (const { g } of gs) byPeriod.set(g.period, [...(byPeriod.get(g.period) ?? []), g.id]);
  const progress = new Map<number, { n: number; sum: number }>();
  for (const [period, ids] of byPeriod) {
    const [from, to] = periodRange(period as Goal["period"], day);
    for (const [k, v] of await sumLogs(me.id, ids, from, to)) progress.set(k, v);
  }
  const goals: GoalProgress[] = gs.map(({ g, colour, areaName }) => {
    const p = progress.get(g.id) ?? { n: 0, sum: 0 };
    return {
      id: g.id, key: g.key, title: g.title, type: g.type, period: g.period, unit: g.unit,
      min: g.targetMin, max: g.targetMax, value: measure(g) === "sum" ? p.sum : p.n, areaColour: colour, areaName,
    };
  });

  const blocks = await db.select().from(s.scheduleBlocks)
    .where(and(eq(s.scheduleBlocks.userId, me.id), eq(s.scheduleBlocks.weekday, weekday(day))))
    .orderBy(asc(s.scheduleBlocks.start));

  const todaysLogs = await db.select({
    id: s.logs.id, goalId: s.logs.goalId, value: s.logs.value, meta: s.logs.meta, clientId: s.logs.clientId,
    createdAt: s.logs.createdAt,
  }).from(s.logs).where(and(eq(s.logs.userId, me.id), eq(s.logs.day, day))).orderBy(asc(s.logs.createdAt));

  const oneOffs = await db.select({ id: s.items.id, title: s.items.title, done: s.items.done })
    .from(s.items)
    .where(and(eq(s.items.userId, me.id), eq(s.items.year, y), eq(s.items.month, m)))
    .orderBy(asc(s.items.sort));

  return { day, goals, blocks, logs: todaysLogs.map((l) => ({ ...l, createdAt: l.createdAt.toISOString() })), oneOffs };
}

export const FIXED_CHECKS = ["meetup", "post", "budget"] as const;

export async function getMonths(me: User, year: number) {
  const plans = await db.select().from(s.monthPlans)
    .where(and(eq(s.monthPlans.householdId, me.householdId), eq(s.monthPlans.year, year)))
    .orderBy(asc(s.monthPlans.month));
  const actuals = await db.select().from(s.monthActuals)
    .where(and(eq(s.monthActuals.householdId, me.householdId), eq(s.monthActuals.year, year)));
  const gs = await db.select().from(s.goals).where(eq(s.goals.userId, me.id));
  const keyed = new Map(gs.filter((g) => g.key).map((g) => [g.key!, g]));
  const ids = ["gym", "video", ...FIXED_CHECKS].map((k) => keyed.get(k)?.id).filter((x): x is number => !!x);

  const counts = ids.length ? await db.select({
    goalId: s.logs.goalId, month: sql<number>`extract(month from ${s.logs.day})::int`, n: sql<number>`count(*)::int`,
  }).from(s.logs)
    .where(and(eq(s.logs.userId, me.id), inArray(s.logs.goalId, ids), between(s.logs.day, `${year}-01-01`, `${year}-12-31`)))
    .groupBy(s.logs.goalId, sql`2`) : [];
  const count = (key: string, month: number) => {
    const g = keyed.get(key);
    return g ? counts.find((c) => c.goalId === g.id && c.month === month)?.n ?? 0 : 0;
  };

  const items = await db.select({ id: s.items.id, title: s.items.title, done: s.items.done, month: s.items.month })
    .from(s.items)
    .where(and(eq(s.items.userId, me.id), eq(s.items.year, year), isNotNull(s.items.month)))
    .orderBy(asc(s.items.month), asc(s.items.sort));

  const months = plans.map((p) => ({
    month: p.month, name: p.name, quarter: p.quarter, how: p.how,
    gymTarget: p.gymTarget, videoTarget: p.videoTarget,
    pots: { buffer: p.buffer, invested: p.invested, travel: p.travel, japan: p.japan },
    total: p.buffer + p.invested + p.travel + p.japan,
    gym: count("gym", p.month), video: count("video", p.month),
    checks: Object.fromEntries(FIXED_CHECKS.map((k) => [k, count(k, p.month) > 0])) as Record<(typeof FIXED_CHECKS)[number], boolean>,
    actual: actuals.find((a) => a.month === p.month)?.total ?? null,
    items: items.filter((i) => i.month === p.month).map(({ id, title, done }) => ({ id, title, done })),
  }));
  const seasons = await db.select().from(s.seasons).where(eq(s.seasons.year, year)).orderBy(asc(s.seasons.quarter));
  return { months, seasons, hasGoals: keyed.has("gym") };
}

export async function getYear(me: User, year: number) {
  const areas = await db.select().from(s.areas).where(eq(s.areas.userId, me.id)).orderBy(asc(s.areas.sort));
  const seasons = await db.select().from(s.seasons).where(eq(s.seasons.year, year)).orderBy(asc(s.seasons.quarter));
  const items = await db.select().from(s.items)
    .where(and(eq(s.items.userId, me.id), eq(s.items.year, year), isNull(s.items.month)))
    .orderBy(asc(s.items.quarter), asc(s.items.sort));
  const trips = await db.select().from(s.trips)
    .where(and(eq(s.trips.householdId, me.householdId), eq(s.trips.year, year))).orderBy(asc(s.trips.month));
  return { areas, seasons, items, trips };
}

export async function getArea(me: User, key: string, year: number) {
  const areas = await db.select().from(s.areas).where(eq(s.areas.userId, me.id)).orderBy(asc(s.areas.sort));
  const i = areas.findIndex((a) => a.key === key);
  if (i < 0) return null;
  const area = areas[i];
  const habits = await db.select().from(s.habits).where(eq(s.habits.areaId, area.id)).orderBy(asc(s.habits.sort));
  const seasons = await db.select().from(s.seasons).where(eq(s.seasons.year, year)).orderBy(asc(s.seasons.quarter));
  const items = await db.select().from(s.items)
    .where(and(eq(s.items.areaId, area.id), eq(s.items.year, year), isNull(s.items.month)))
    .orderBy(asc(s.items.quarter), asc(s.items.sort));
  return {
    area, habits, seasons, items,
    prev: areas[(i + areas.length - 1) % areas.length], next: areas[(i + 1) % areas.length],
  };
}

export async function goalByKey(userId: number, key: string) {
  const [g] = await db.select().from(s.goals).where(and(eq(s.goals.userId, userId), eq(s.goals.key, key)));
  return g ?? null;
}

export { monthRange };
