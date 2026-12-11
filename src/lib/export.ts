import "server-only";
import { and, asc, between, eq, inArray, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import type { User } from "@/db/schema";
import { getRoadmap } from "./roadmap";
import { getMoney } from "./data";

/** A year of one person's Life OS as plain JSON: used by GET /api/export and the AI quarterly review. */
export async function buildExport(me: User, year: number) {
  const areas = await db.select().from(s.areas).where(eq(s.areas.userId, me.id)).orderBy(asc(s.areas.sort));
  const scores = areas.length ? await db.select().from(s.areaScores).where(inArray(s.areaScores.areaId, areas.map((a) => a.id))).orderBy(asc(s.areaScores.day)) : [];
  const goals = await db.select().from(s.goals).where(eq(s.goals.userId, me.id)).orderBy(asc(s.goals.sort));
  const monthly = await db.select({
    goalId: s.logs.goalId, month: sql<number>`extract(month from ${s.logs.day})::int`,
    n: sql<number>`count(*)::int`, sum: sql<number>`coalesce(sum(${s.logs.value}),0)::float`,
  }).from(s.logs).where(and(eq(s.logs.userId, me.id), between(s.logs.day, `${year}-01-01`, `${year}-12-31`))).groupBy(s.logs.goalId, sql`2`);
  const runs = goals.find((g) => g.key === "run");
  const runLogs = runs ? await db.select({ day: s.logs.day, km: s.logs.value, meta: s.logs.meta }).from(s.logs)
    .where(and(eq(s.logs.goalId, runs.id), between(s.logs.day, `${year}-01-01`, `${year}-12-31`))).orderBy(asc(s.logs.day)) : [];
  const reviews = await db.select().from(s.reviews).where(eq(s.reviews.userId, me.id)).orderBy(asc(s.reviews.day));
  const items = await db.select().from(s.items).where(and(eq(s.items.userId, me.id), eq(s.items.year, year))).orderBy(asc(s.items.quarter), asc(s.items.month), asc(s.items.sort));
  const rm = await getRoadmap(me);
  const money = await getMoney(me, year);

  return {
    generatedAt: new Date().toISOString(), user: me.name, year, timezone: me.timezone,
    vision: me.vision ?? null,
    areas: areas.map((a) => ({
      key: a.key, name: a.name, role: a.roleLabel, scoreNow: a.scoreNow, scoreTarget: a.scoreTarget, goal: a.goal, targets: a.targets, doneWhen: a.doneWhen,
      scoreHistory: scores.filter((x) => x.areaId === a.id).map((x) => ({ day: x.day, score: x.score })),
    })),
    goals: goals.map((g) => ({
      key: g.key, title: g.title, area: areas.find((a) => a.id === g.areaId)?.key, type: g.type, period: g.period,
      targetMin: g.targetMin, targetMax: g.targetMax, unit: g.unit, dueDate: g.dueDate, active: g.active,
      byMonth: Object.fromEntries(monthly.filter((m) => m.goalId === g.id).map((m) => [m.month, g.unit === "min" ? m.sum : m.n])),
    })),
    runs: runLogs.map((r) => ({ day: r.day, km: r.km, minutes: (r.meta as { minutes?: number } | null)?.minutes ?? null })),
    items: items.map((i) => ({ title: i.title, quarter: i.quarter, month: i.month, gate: i.gate, done: i.done })),
    reviews: reviews.map((r) => ({ type: r.periodType, day: r.day, notes: r.notes, data: r.data, wheelScores: r.wheelScores })),
    roadmap: {
      tierOrder: rm.tierOrder, sprintHoursPerWeek: rm.pace, totals: rm.totals,
      current: rm.current && { seq: rm.current.seq, title: rm.current.title, forecastEnd: rm.current.forecastEnd },
      sprints: rm.sprints.map((x) => ({ seq: x.seq, key: x.key, title: x.title, tier: x.tier, status: x.status, planHours: x.planHours, doneHours: x.doneHours,
        loggedHours: +(x.loggedMinutes / 60).toFixed(1), projectDone: x.projectDone, projectUrl: x.projectUrl, articleDone: x.articleDone, articleUrl: x.articleUrl, forecastEnd: x.forecastEnd })),
    },
    money: {
      months: money.months, budgets: money.budgets.map(({ pot, title, amount, spent }) => ({ pot, title, amount, spent })),
      trips: money.trips.map((t) => ({ title: t.title, country: t.country, month: t.month, estCost: t.estCost, actualCost: t.actualCost, status: t.status })),
    },
  };
}
