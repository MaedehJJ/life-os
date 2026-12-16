import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { bad, handler, isISODate, json } from "@/lib/api";
import { todayISO } from "@/lib/dates";

/** Tick (or untick) the daily mobility routine. Kept in users.settings.mobilityDays, last 120 days. */
export const POST = handler(async (me, req) => {
  const b = await req.json().catch(() => ({}));
  const day = isISODate(b.day) ? b.day : todayISO(me.timezone);
  if (b.done !== true && b.done !== false) return bad("done must be true or false");
  const set = new Set(me.settings?.mobilityDays ?? []);
  if (b.done) set.add(day); else set.delete(day);
  const mobilityDays = [...set].sort().slice(-120);
  await db.update(s.users).set({ settings: { ...(me.settings ?? {}), mobilityDays } }).where(eq(s.users.id, me.id));
  return json({ ok: true });
});
