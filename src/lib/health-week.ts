import "server-only";
import { and, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import type { User } from "@/db/schema";
import { addDays, todayISO, weekRange, weekday } from "./dates";
import { foodBetween, measuresSince, sumDay, targets, weeklyWeights } from "./health";
import { blockWeek, habitBands, planWeek, recentTraining } from "./training";
import { bandLabel, bandScore } from "./bands";
import { dayPlan } from "./training-plan";

/**
 * The week the Sunday check-in is about: on Sunday it's the week ending today, otherwise the last full week.
 */
export function checkinWeek(today: string): [string, string] {
  const [mon, sun] = weekRange(today);
  return weekday(today) === 7 ? [mon, sun] : [addDays(mon, -7), addDays(mon, -1)];
}

export async function weekCheckin(me: User, from: string, to: string) {
  const t = targets(me);
  const [train, food, measures] = await Promise.all([
    recentTraining(me, from),
    foodBetween(me, from, to),
    measuresSince(me, addDays(from, -14)),
  ]);
  const gym = train.gym.filter((g) => g.day <= to);
  const runs = train.runs.filter((r) => r.day <= to);
  const bw = planWeek(blockWeek(me, from) || 1);
  let plannedRuns = 0, plannedGym = 0;
  for (let d = 1; d <= 7; d++) { const p = dayPlan(bw, d); if (p.kind === "run" && !p.optional) plannedRuns++; if (p.kind === "A" || p.kind === "B") plannedGym++; }
  const mobility = train.mobility.filter((d) => d >= from && d <= to).length;
  const days = Array.from({ length: 7 }, (_, i) => addDays(from, i)).map((d) => sumDay(food.filter((f) => f.day === d)));
  const logged = days.filter((d) => d.kcal > 0);
  const avgKcal = logged.length ? Math.round(logged.reduce((a, d) => a + d.kcal, 0) / logged.length) : null;
  const avgProtein = logged.length ? Math.round(logged.reduce((a, d) => a + d.protein, 0) / logged.length) : null;
  const onTarget = logged.filter((d) => d.kcal >= t.kcal * 0.85 && d.kcal <= t.kcal * 1.1).length;
  const weeks = weeklyWeights(measures);
  const thisW = weeks.find((w) => w.week === from), prevW = weeks.find((w) => w.week === addDays(from, -7));
  const waist = [...measures].reverse().find((m) => m.waistCm != null && m.day <= to);
  const pains = [...gym.map((g) => ({ day: g.day, pain: g.meta.pain, where: g.meta.painWhere })), ...runs.map((r) => ({ day: r.day, pain: r.meta.pain, where: r.meta.painWhere }))]
    .filter((p) => (p.pain ?? 0) >= 3);
  return {
    from, to, blockWeek: blockWeek(me, from), targets: t,
    gym: gym.length, plannedGym, runs: runs.length, plannedRuns,
    runKm: Math.round(runs.reduce((a, r) => a + r.km, 0) * 10) / 10,
    mobility, foodDays: logged.length, avgKcal, avgProtein, onTarget,
    weight: thisW?.avg ?? null, weightChange: thisW && prevW ? Math.round((thisW.avg - prevW.avg) * 10) / 10 : null,
    waist: waist?.waistCm ?? null, pains,
  };
}
export type Checkin = Awaited<ReturnType<typeof weekCheckin>>;

/**
 * Health score for the wheel (1–10) from the last 4 weeks of data, transparent on /health:
 * strength 30%, runs 25%, mobility 15% (weekly average vs the lower end of each goal's band = full: gym 2–3, runs 2–3, mobility 5–7),
 * food 20% (days within 85–110% of the calorie target, 5+/week = full), weight 10% (weekly-average trend:
 * losing 0.2–0.8 kg/week = full, flat = half, gaining = low). A part with no data at all counts as 0, except weight.
 */
export async function healthScore(me: User, today: string) {
  const from = addDays(weekRange(today)[0], -28), to = addDays(weekRange(today)[0], -1);
  const t = targets(me);
  const [train, food, measures, band] = await Promise.all([recentTraining(me, from), foodBetween(me, from, to), measuresSince(me, addDays(from, -7)), habitBands(me)]);
  const gym = train.gym.filter((g) => g.day <= to).length / 4;
  const runs = train.runs.filter((r) => r.day <= to).length / 4;
  const mob = train.mobility.filter((d) => d >= from && d <= to).length / 4;
  const byDay = new Map<string, number>();
  for (const f of food) byDay.set(f.day, (byDay.get(f.day) ?? 0) + (f.kcal ?? 0));
  const onT = [...byDay.values()].filter((k) => k >= t.kcal * 0.85 && k <= t.kcal * 1.1).length / 4;
  const ws = weeklyWeights(measures.filter((m) => m.day <= to));
  const slope = ws.length >= 2 ? (ws.at(-1)!.avg - ws[0].avg) / Math.max(1, (Date.parse(ws.at(-1)!.week) - Date.parse(ws[0].week)) / (7 * 864e5)) : null;
  const wScore = slope == null ? null : slope <= -0.2 && slope >= -0.8 ? 1 : slope < -0.8 ? 0.7 : slope <= 0.1 ? 0.5 : 0.2;
  const parts = [
    { key: "strength", label: "Strength sessions", weight: 0.3, value: bandScore(gym, band.gym), detail: `${gym.toFixed(1)} a week (aim ${bandLabel(band.gym)})` },
    { key: "runs", label: "Runs", weight: 0.25, value: bandScore(runs, band.run), detail: `${runs.toFixed(1)} a week (aim ${bandLabel(band.run)})` },
    { key: "mobility", label: "Mobility", weight: 0.15, value: bandScore(mob, band.mobility), detail: `${mob.toFixed(1)} days a week (aim ${bandLabel(band.mobility)})` },
    { key: "food", label: "Calories on target", weight: 0.2, value: Math.min(1, onT / 5), detail: `${onT.toFixed(1)} days a week (aim 5+)` },
    ...(wScore != null ? [{ key: "weight", label: "Weight trend", weight: 0.1, value: wScore, detail: `${slope! > 0 ? "+" : ""}${slope!.toFixed(2)} kg a week` }] : []),
  ];
  const wsum = parts.reduce((a, p) => a + p.weight, 0);
  const score = Math.max(1, Math.min(10, Math.round(1 + 9 * parts.reduce((a, p) => a + p.weight * p.value, 0) / wsum)));
  const hasData = train.gym.length + train.runs.length + food.length > 0;
  return { score, parts, from, to, hasData };
}

/** Sunday cron: write the data score into the Health area (and its history) once the block has run 2+ weeks. */
export async function applyHealthScore(me: User) {
  if (me.settings?.healthAutoScore === false) return null;
  const today = todayISO(me.timezone);
  if (blockWeek(me, today) < 3) return null;
  const h = await healthScore(me, today);
  if (!h.hasData) return null;
  const [area] = await db.select().from(s.areas).where(and(eq(s.areas.userId, me.id), eq(s.areas.key, "health")));
  if (!area) return null;
  await db.update(s.areas).set({ scoreNow: h.score }).where(eq(s.areas.id, area.id));
  await db.insert(s.areaScores).values({ areaId: area.id, day: today, score: h.score })
    .onConflictDoUpdate({ target: [s.areaScores.areaId, s.areaScores.day], set: { score: h.score } });
  return h.score;
}
