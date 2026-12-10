import { and, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { handler, bad, json } from "@/lib/api";

export const DELETE = handler<{ params: Promise<{ id: string }> }>(async (me, _req, { params }) => {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return bad("Not found", 404);
  const rows = await db.delete(s.moneyEntries).where(and(eq(s.moneyEntries.id, Number(id)), eq(s.moneyEntries.householdId, me.householdId))).returning({ id: s.moneyEntries.id });
  return rows.length ? json({ ok: true }) : bad("Not found", 404);
});
