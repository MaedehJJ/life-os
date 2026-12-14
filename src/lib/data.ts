import "server-only";
import { and, asc, between, eq, inArray, isNotNull, isNull, ne, or, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import type { Goal, User } from "@/db/schema";
import { monthRange, periodRange, todayISO, weekday, TZ } from "./dates";
import { getRoadmap } from "./roadmap";
import { currentStage } from "./dutch-plan";

/** Minutes are summed; everything else counts log rows. */
export const measure = (g: Pick<Goal, "unit">) => (g.unit === "min" ? "sum" : "count");

export type GoalProgress = {
  id: number; key: string | null; title: string; type: Goal["type"]; period: Goal["period"];
  unit: string | null; min: number | null; max: number | null; value: number; areaColour: string; areaName: string;
  logKind: "tap" | "minutes" | "run" | null; tapValue: number | null; areaKey: string;
  together: boolean; owner: string | null;
};

/** Household members' goals marked shared are visible (and loggable) to everyone in the household. */
const visibleTo = (me: Pick<User, "id" | "householdId">) => or(
  eq(s.goals.userId, me.id),
  and(eq(s.goals.shared, true), inArray(s.goals.userId,
    db.select({ id: s.users.id }).from(s.users).where(eq(s.users.householdId, me.householdId)))),
);

/**
 * My active goals plus the household's shared ones. If I have a goal with the same key as a partner's shared goal,
 * mine wins (keys drive the quick-log buttons), so the partner's copy is left out.
 */
async function goalsWithArea(me: User) {
  const rows = await db.select({ g: s.goals, colour: s.areas.colour, areaName: s.areas.name, areaKey: s.areas.key, owner: s.users.name })
    .from(s.goals).innerJoin(s.areas, eq(s.goals.areaId, s.areas.id)).innerJoin(s.users, eq(s.goals.userId, s.users.id))
    .where(and(visibleTo(me), eq(s.goals.active, true)))
    .orderBy(asc(s.goals.sort));
  const mine = rows.filter((r) => r.g.userId === me.id);
  const myKeys = new Set(mine.map((r) => r.g.key).filter(Boolean));
  return [...mine, ...rows.filter((r) => r.g.userId !== me.id && !(r.g.key && myKeys.has(r.g.key)))];
}

/** Shared-goal fields for the UI: `together` marks a shared goal, `owner` names the partner when it isn't mine. */
const sharing = (me: User, g: Goal, owner: string) => ({ together: g.shared, owner: g.userId === me.id ? null : owner });

/** Sums logs per goal from anyone (a shared goal counts both people's logs; goal ids are already scoped to the caller). */
async function sumLogs(goalIds: number[], from: string, to: string) {
  if (!goalIds.length) return new Map<number, { n: number; sum: number }>();
  const rows = await db.select({
    goalId: s.logs.goalId, n: sql<number>`count(*)::int`, sum: sql<number>`coalesce(sum(${s.logs.value}),0)::float`,
  }).from(s.logs)
    .where(and(inArray(s.logs.goalId, goalIds), between(s.logs.day, from, to)))
    .groupBy(s.logs.goalId);
  return new Map(rows.map((r) => [r.goalId, { n: r.n, sum: r.sum }]));
}

export async function getToday(me: User) {
  const day = todayISO(me.timezone || TZ);
  const [y, m] = day.split("-").map(Number);
  const { weekRange: wr, addDays: ad } = await import("./dates");
  // Everything that doesn't depend on the goal list starts now, in parallel (each query is a network round trip).
  const side = Promise.all([
    db.select().from(s.scheduleBlocks)
      .where(and(eq(s.scheduleBlocks.userId, me.id), eq(s.scheduleBlocks.weekday, weekday(day))))
      .orderBy(asc(s.scheduleBlocks.start)),
    db.select({
      id: s.logs.id, goalId: s.logs.goalId, value: s.logs.value, meta: s.logs.meta, clientId: s.logs.clientId,
      createdAt: s.logs.createdAt,
    }).from(s.logs).where(and(eq(s.logs.userId, me.id), eq(s.logs.day, day))).orderBy(asc(s.logs.createdAt)),
    db.select({ id: s.items.id, title: s.items.title, done: s.items.done })
      .from(s.items)
      .where(and(eq(s.items.userId, me.id), eq(s.items.year, y), eq(s.items.month, m)))
      .orderBy(asc(s.items.sort)),
    getRoadmap(me),
    db.select({ data: s.reviews.data }).from(s.reviews)
      .where(and(eq(s.reviews.userId, me.id), eq(s.reviews.periodType, "week"), eq(s.reviews.day, ad(wr(day)[0], -7)))),
  ]);
  const gs = await goalsWithArea(me);

  // Progress per goal over its own period containing today.
  const byPeriod = new Map<string, number[]>();
  for (const { g } of gs) byPeriod.set(g.period, [...(byPeriod.get(g.period) ?? []), g.id]);
  const progress = new Map<number, { n: number; sum: number }>();
  const sums = await Promise.all([...byPeriod].map(([period, ids]) => {
    const [from, to] = periodRange(period as Goal["period"], day);
    return sumLogs(ids, from, to);
  }));
  for (const m of sums) for (const [k, v] of m) progress.set(k, v);
  const goals: GoalProgress[] = gs.map(({ g, colour, areaName, areaKey, owner }) => {
    const p = progress.get(g.id) ?? { n: 0, sum: 0 };
    return {
      id: g.id, key: g.key, title: g.title, type: g.type, period: g.period, unit: g.unit,
      min: g.targetMin, max: g.targetMax, value: measure(g) === "sum" ? p.sum : p.n, areaColour: colour, areaName,
      logKind: g.logKind ?? null, tapValue: g.tapValue, areaKey, ...sharing(me, g, owner),
    };
  });

  const [blocks, todaysLogs, oneOffs, { current }, [prevWeek]] = await side;
  return { day, goals, blocks, nonNegotiables: prevWeek?.data?.nonNegotiables ?? [], sprint: current ? { key: current.key, title: current.title, order: current.seq } : null, dutchStage: (() => { const d = currentStage(me.settings?.dutchDone ?? []); return d ? { key: d.key, title: d.title, n: d.n } : null; })(), logs: todaysLogs.map((l) => ({ ...l, createdAt: l.createdAt.toISOString() })), oneOffs };
}

export const FIXED_CHECKS = ["meetup", "post", "budget"] as const;

export async function getMonths(me: User, year: number) {
  const [plans, actuals, gs, items, seasons] = await Promise.all([
    db.select().from(s.monthPlans)
      .where(and(eq(s.monthPlans.householdId, me.householdId), eq(s.monthPlans.year, year)))
      .orderBy(asc(s.monthPlans.month)),
    db.select().from(s.monthActuals)
      .where(and(eq(s.monthActuals.householdId, me.householdId), eq(s.monthActuals.year, year))),
    db.select().from(s.goals).where(eq(s.goals.userId, me.id)),
    db.select({ id: s.items.id, title: s.items.title, done: s.items.done, month: s.items.month })
      .from(s.items)
      .where(and(eq(s.items.userId, me.id), eq(s.items.year, year), isNotNull(s.items.month)))
      .orderBy(asc(s.items.month), asc(s.items.sort)),
    db.select().from(s.seasons).where(eq(s.seasons.year, year)).orderBy(asc(s.seasons.quarter)),
  ]);
  const keyed = new Map(gs.filter((g) => g.key).map((g) => [g.key!, g]));
  const ids = ["gym", "video", ...FIXED_CHECKS].map((k) => keyed.get(k)?.id).filter((x): x is number => !!x);

  const counts = ids.length ? await db.select({
    goalId: s.logs.goalId, month: sql<number>`extract(month from ${s.logs.day})::int`, n: sql<number>`count(*)::int`,
  }).from(s.logs)
    .where(and(inArray(s.logs.goalId, ids), between(s.logs.day, `${year}-01-01`, `${year}-12-31`)))
    .groupBy(s.logs.goalId, sql`2`) : [];
  const count = (key: string, month: number) => {
    const g = keyed.get(key);
    return g ? counts.find((c) => c.goalId === g.id && c.month === month)?.n ?? 0 : 0;
  };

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
  return { months, seasons, hasGoals: keyed.has("gym") };
}

export async function getYear(me: User, year: number) {
  const [areas, seasons, items, trips] = await Promise.all([
    db.select().from(s.areas).where(eq(s.areas.userId, me.id)).orderBy(asc(s.areas.sort)),
    db.select().from(s.seasons).where(eq(s.seasons.year, year)).orderBy(asc(s.seasons.quarter)),
    db.select().from(s.items)
      .where(and(eq(s.items.userId, me.id), eq(s.items.year, year), isNull(s.items.month)))
      .orderBy(asc(s.items.quarter), asc(s.items.sort)),
    db.select().from(s.trips)
      .where(and(eq(s.trips.householdId, me.householdId), eq(s.trips.year, year))).orderBy(asc(s.trips.month)),
  ]);
  return { areas, seasons, items, trips };
}

export async function getArea(me: User, key: string, year: number) {
  const areas = await db.select().from(s.areas).where(eq(s.areas.userId, me.id)).orderBy(asc(s.areas.sort));
  const i = areas.findIndex((a) => a.key === key);
  if (i < 0) return null;
  const area = areas[i];
  const day = todayISO(me.timezone);
  const [habits, seasons, items, gs, rm] = await Promise.all([
    db.select().from(s.habits).where(eq(s.habits.areaId, area.id)).orderBy(asc(s.habits.sort)),
    db.select().from(s.seasons).where(eq(s.seasons.year, year)).orderBy(asc(s.seasons.quarter)),
    db.select().from(s.items)
      .where(and(eq(s.items.areaId, area.id), eq(s.items.year, year), isNull(s.items.month)))
      .orderBy(asc(s.items.quarter), asc(s.items.sort)),
    db.select().from(s.goals).where(and(eq(s.goals.areaId, area.id), eq(s.goals.active, true))).orderBy(asc(s.goals.sort)),
    area.key === "growth" ? getRoadmap(me) : Promise.resolve(null),
  ]);
  // Goals in this area with progress for their current period.
  const goals = await Promise.all(gs.map(async (g) => {
    const [from, to] = periodRange(g.period, day);
    const p = (await sumLogs([g.id], from, to)).get(g.id) ?? { n: 0, sum: 0 };
    return { id: g.id, key: g.key, title: g.title, type: g.type, period: g.period, min: g.targetMin, max: g.targetMax,
      unit: g.unit, due: g.dueDate, nice: g.niceToHave, together: g.shared, value: measure(g) === "sum" ? p.sum : p.n, from, to };
  }));
  const sprint = rm?.current ?? null;
  return {
    area, habits, seasons, items, goals, sprint,
    prev: areas[(i + areas.length - 1) % areas.length], next: areas[(i + 1) % areas.length],
  };
}

/** My goal with this key, else a household member's shared goal with it. */
export async function goalByKey(me: Pick<User, "id" | "householdId">, key: string) {
  const gs = await db.select().from(s.goals).where(and(visibleTo(me), eq(s.goals.key, key)));
  return gs.find((g) => g.userId === me.id) ?? gs[0] ?? null;
}

export { monthRange };

/* ---------------- Week ---------------- */
export async function getWeek(me: User, anyDay: string) {
  const { weekRange, addDays } = await import("./dates");
  const [from, to] = weekRange(anyDay);
  const reviewsP = Promise.all([
    db.select().from(s.reviews)
      .where(and(eq(s.reviews.userId, me.id), eq(s.reviews.periodType, "week"), eq(s.reviews.day, from))),
    db.select().from(s.reviews)
      .where(and(eq(s.reviews.userId, me.id), eq(s.reviews.periodType, "week"), eq(s.reviews.day, addDays(from, -7)))),
  ]);
  const gs = (await goalsWithArea(me)).filter(({ g }) => g.period === "week" || (g.period === "month" && g.type === "boolean"));
  const ids = gs.map(({ g }) => g.id);
  const rows = ids.length ? await db.select({ goalId: s.logs.goalId, day: s.logs.day, value: s.logs.value })
    .from(s.logs).where(and(inArray(s.logs.goalId, ids), between(s.logs.day, from, to))) : [];
  const days = Array.from({ length: 7 }, (_, i) => addDays(from, i));
  const goals = gs.filter(({ g }) => g.period === "week").map(({ g, colour, areaName, owner }) => {
    const mine = rows.filter((r) => r.goalId === g.id);
    const value = measure(g) === "sum" ? mine.reduce((a, r) => a + r.value, 0) : mine.length;
    return {
      id: g.id, key: g.key, title: g.title, unit: g.unit, min: g.targetMin, max: g.targetMax, value, colour, areaName, ...sharing(me, g, owner),
      perDay: days.map((d) => { const r = mine.filter((x) => x.day === d); return measure(g) === "sum" ? r.reduce((a, x) => a + x.value, 0) : r.length; }),
    };
  });
  const [[review], [prevReview]] = await reviewsP;
  return { from, to, days, goals, review: review ?? null, lastWeeksPlan: prevReview?.data?.nonNegotiables ?? [] };
}

/* ---------------- Progress (charts) ---------------- */
export async function getProgress(me: User, year: number) {
  const gs = await db.select().from(s.goals).where(eq(s.goals.userId, me.id));
  const k = (key: string) => gs.find((g) => g.key === key);
  const range = (id?: number) => id ? db.select().from(s.logs)
    .where(and(eq(s.logs.goalId, id), between(s.logs.day, `${year - 1}-12-01`, `${year}-12-31`))).orderBy(asc(s.logs.day)) : Promise.resolve([]);
  const [gym, runs, dutch, duo, plans, actuals] = await Promise.all([range(k("gym")?.id), range(k("run")?.id),
    range(k("dutch")?.id), range(k("duolingo")?.id),
    db.select().from(s.monthPlans)
      .where(and(eq(s.monthPlans.householdId, me.householdId), eq(s.monthPlans.year, year))).orderBy(asc(s.monthPlans.month)),
    db.select().from(s.monthActuals)
      .where(and(eq(s.monthActuals.householdId, me.householdId), eq(s.monthActuals.year, year))),
  ]);
  return {
    gymGoal: k("gym") ? { min: k("gym")!.targetMin, max: k("gym")!.targetMax } : null,
    gymDays: gym.map((l) => l.day),
    runs: runs.map((l) => ({ day: l.day, km: l.value, minutes: Number((l.meta as { minutes?: number } | null)?.minutes) || null })),
    dutchGoal: k("dutch") ? { min: k("dutch")!.targetMin, max: k("dutch")!.targetMax } : null,
    dutch: dutch.map((l) => ({ day: l.day, minutes: l.value })),
    duolingoDays: duo.map((l) => l.day),
    savings: plans.map((p) => ({
      month: p.month, name: p.name, plan: p.buffer + p.invested + p.travel + p.japan,
      actual: actuals.find((a) => a.month === p.month)?.total ?? null,
    })),
  };
}

/* ---------------- Money ---------------- */
export async function getMoney(me: User, year: number) {
  const [plans, actuals, trips, budgets, entries] = await Promise.all([
    db.select().from(s.monthPlans)
      .where(and(eq(s.monthPlans.householdId, me.householdId), eq(s.monthPlans.year, year))).orderBy(asc(s.monthPlans.month)),
    db.select().from(s.monthActuals)
      .where(and(eq(s.monthActuals.householdId, me.householdId), eq(s.monthActuals.year, year))),
    db.select().from(s.trips)
      .where(and(eq(s.trips.householdId, me.householdId), eq(s.trips.year, year))).orderBy(asc(s.trips.month)),
    db.select().from(s.budgets).where(eq(s.budgets.householdId, me.householdId)),
    db.select().from(s.moneyEntries)
      .where(eq(s.moneyEntries.householdId, me.householdId)).orderBy(asc(s.moneyEntries.day)),
  ]);
  return {
    months: plans.map((p) => ({
      month: p.month, name: p.name, how: p.how, buffer: p.buffer, invested: p.invested, travel: p.travel, japan: p.japan,
      total: p.buffer + p.invested + p.travel + p.japan, actual: actuals.find((a) => a.month === p.month)?.total ?? null,
    })),
    trips, budgets: budgets.map((b) => ({ ...b, spent: entries.filter((e) => e.pot === b.pot && e.day <= b.to).reduce((a, e) => a + e.amount, 0) })),
    entries,
  };
}

/* ---------------- Reviews ---------------- */
export async function getReviews(me: User) {
  const [reviews, areas, scores] = await Promise.all([
    db.select().from(s.reviews).where(eq(s.reviews.userId, me.id)).orderBy(sql`${s.reviews.day} desc`),
    db.select().from(s.areas).where(eq(s.areas.userId, me.id)).orderBy(asc(s.areas.sort)),
    db.select({ s: s.areaScores }).from(s.areaScores).innerJoin(s.areas, eq(s.areaScores.areaId, s.areas.id))
      .where(eq(s.areas.userId, me.id)).orderBy(asc(s.areaScores.day)).then((r) => r.map((x) => x.s)),
  ]);
  return { reviews, areas, scores };
}

/* ---------------- Goals admin ---------------- */
export async function getGoalsAdmin(me: User) {
  const [areas, goals, partnerShared] = await Promise.all([
    db.select().from(s.areas).where(eq(s.areas.userId, me.id)).orderBy(asc(s.areas.sort)),
    db.select().from(s.goals).where(eq(s.goals.userId, me.id)).orderBy(asc(s.goals.sort)),
    db.select({ id: s.goals.id, title: s.goals.title, owner: s.users.name, active: s.goals.active }).from(s.goals)
      .innerJoin(s.users, eq(s.goals.userId, s.users.id))
      .where(and(eq(s.goals.shared, true), eq(s.users.householdId, me.householdId), ne(s.goals.userId, me.id)))
      .orderBy(asc(s.goals.sort)),
  ]);
  return { areas, goals, partnerShared, partner: await partnerName(me) };
}

/** The other household member's first name, for "Shared with …" labels. */
export async function partnerName(me: Pick<User, "id" | "householdId">) {
  const [p] = await db.select({ name: s.users.name }).from(s.users)
    .where(and(eq(s.users.householdId, me.householdId), ne(s.users.id, me.id))).limit(1);
  return p?.name ?? null;
}
