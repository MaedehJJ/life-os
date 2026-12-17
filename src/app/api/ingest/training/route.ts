import { runFor } from "@/lib/training-plan";
import { addDays, todayISO } from "@/lib/dates";
import { foodBetween, measuresSince, sumDay } from "@/lib/health";
import { checkinWeek, healthScore, weekCheckin } from "@/lib/health-week";
import { blockWeek, recentTraining, trainingStart } from "@/lib/training";
import { ingestCaller } from "../food/auth";

/**
 * Read-only feed for Claude's coaching (same ingest key as the email digest and food estimates):
 * the last 28 days of gym and run logs with sets, effort, pain and notes, mobility days, weights, 14 days of food totals,
 * the Sunday check-in numbers, the health score and the last coach notes.
 */
export async function GET(req: Request) {
  const me = await ingestCaller(req);
  if (!me) return Response.json({ error: "Bad or missing ingest key" }, { status: 401 });
  const today = todayISO(me.timezone);
  const since = addDays(today, -28);
  const t = await recentTraining(me, since);
  const weights = (await measuresSince(me, since)).map((m) => ({ day: m.day, kg: m.weightKg, waist_cm: m.waistCm, hips_cm: m.hipsCm }));
  const [cf, ct] = checkinWeek(today);
  const food = await foodBetween(me, addDays(today, -13), today);
  const foodDays = [...new Set(food.map((f) => f.day))].sort().map((d) => ({ day: d, ...sumDay(food.filter((f) => f.day === d)) }));
  const [checkin, score] = await Promise.all([weekCheckin(me, cf, ct), healthScore(me, today)]);
  return Response.json({
    person: me.name, today, block_start: trainingStart(me), block_week: blockWeek(me, today),
    plan: "Current schedule (overrides any older schedule in a prompt): 2 strength sessions a week (A Monday, B Wednesday, ~1 h at Basic-Fit) and 2 outdoor 30-min morning runs/walks, Tuesday and Friday at 8:00; other days rest, a walk and 10-min mobility. Score aims: 2 strength, 2 runs, 5+ mobility days.",
    run_this_week: runFor(blockWeek(me, today)),
    gym: t.gym, runs: t.runs.map((r) => ({ ...r, meta: { ...r.meta, track: undefined } })),
    mobility_days: (me.settings?.mobilityDays ?? []).filter((d) => d >= since),
    weights, food_days: foodDays, checkin_week: checkin, health_score: score,
    coach_notes: (me.settings?.coachNotes ?? []).slice(-3),
  });
}
