import { timingSafeEqual } from "node:crypto";
import { and, asc, between, eq, inArray, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { getRoadmap } from "@/lib/roadmap";
import { getMoney } from "@/lib/data";

/**
 * Read-only export so Claude (or a script) can run the quarterly review from real data.
 *   GET /api/export?user=maede&year=2027   with   Authorization: Bearer <EXPORT_TOKEN>
 * Disabled unless EXPORT_TOKEN is set. Returns no secrets and no emails.
 */
const tokenOk = (header: string | null) => {
  const want = process.env.EXPORT_TOKEN;
  const got = header?.replace(/^Bearer\s+/i, "") ?? "";
  if (!want || want.length < 24 || !got) return false;
  const a = Buffer.from(got), b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
};

export async function GET(req: Request) {
  if (!tokenOk(req.headers.get("authorization"))) return Response.json({ error: "unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const slug = url.searchParams.get("user") ?? "maede";
  const year = Number(url.searchParams.get("year") ?? 2027);
  if (!Number.isInteger(year) || year < 2020 || year > 2100) return Response.json({ error: "bad year" }, { status: 400 });
  const [me] = await db.select().from(s.users).where(eq(s.users.slug, slug));
  if (!me) return Response.json({ error: "unknown user" }, { status: 404 });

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

  return Response.json({
    generatedAt: new Date().toISOString(), user: me.name, year,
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
  });
}
