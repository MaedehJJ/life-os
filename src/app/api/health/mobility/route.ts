import { and, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { bad, handler, isISODate, json } from "@/lib/api";
import { goalByKey } from "@/lib/data";
import { todayISO } from "@/lib/dates";

/**
 * Tick (or untick) the daily mobility routine: one `log` row per day on the `mobility` goal, so it shows on
 * Week, Progress and in the export like every other habit.
 */
export const POST = handler(async (me, req) => {
  const b = await req.json().catch(() => ({}));
  const day = isISODate(b.day) ? b.day : todayISO(me.timezone);
  if (b.done !== true && b.done !== false) return bad("done must be true or false");
  const goal = await goalByKey(me, "mobility");
  if (!goal) return bad("There's no mobility goal yet. Add one with key “mobility” under Areas and goals.", 404);
  const sameDay = and(eq(s.logs.userId, me.id), eq(s.logs.goalId, goal.id), eq(s.logs.day, day));
  if (!b.done) {
    await db.delete(s.logs).where(sameDay);
    return json({ ok: true });
  }
  // One per day: the client id makes a double tap or an offline replay a no-op.
  await db.insert(s.logs).values({ userId: me.id, goalId: goal.id, day, value: 1, meta: { via: "mobility" }, clientId: `mobility:${me.id}:${day}` })
    .onConflictDoNothing({ target: s.logs.clientId });
  return json({ ok: true });
});
