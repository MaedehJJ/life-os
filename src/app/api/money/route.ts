import { db, schema as s } from "@/db";
import { handler, bad, json, str, isISODate, intIn } from "@/lib/api";
import { todayISO } from "@/lib/dates";

/** Record spending against a household pot (e.g. the Q1 house budget). */
export const POST = handler(async (me, req) => {
  const b = await req.json().catch(() => null);
  const pot = str(b?.pot, 30), amount = intIn(b?.amount, 1, 1_000_000);
  if (!pot || amount == null) return bad("pot and a whole-euro amount required");
  const [row] = await db.insert(s.moneyEntries).values({
    householdId: me.householdId, pot, amount, day: isISODate(b.day) ? b.day : todayISO(me.timezone), note: str(b.note, 300) || null, createdBy: me.id,
  }).returning();
  return json({ ok: true, entry: row });
});
