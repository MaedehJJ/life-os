import { addDays, todayISO } from "@/lib/dates";
import { measuresSince } from "@/lib/health";
import { blockWeek, recentTraining, trainingStart } from "@/lib/training";
import { ingestCaller } from "../food/auth";

/**
 * Read-only feed for Claude's coaching (same ingest key as the email digest and food estimates):
 * the last 28 days of gym and run logs with sets, effort, pain and notes, plus mobility days and the block week.
 */
export async function GET(req: Request) {
  const me = await ingestCaller(req);
  if (!me) return Response.json({ error: "Bad or missing ingest key" }, { status: 401 });
  const today = todayISO(me.timezone);
  const since = addDays(today, -28);
  const t = await recentTraining(me, since);
  const weights = (await measuresSince(me, since)).map((m) => ({ day: m.day, kg: m.weightKg, waist_cm: m.waistCm }));
  return Response.json({
    person: me.name, today, block_start: trainingStart(me), block_week: blockWeek(me, today),
    gym: t.gym, runs: t.runs,
    mobility_days: (me.settings?.mobilityDays ?? []).filter((d) => d >= since),
    weights,
  });
}
