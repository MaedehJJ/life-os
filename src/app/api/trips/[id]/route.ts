import { and, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { handler, bad, json, intIn, num } from "@/lib/api";

export const PATCH = handler<{ params: Promise<{ id: string }> }>(async (me, req, { params }) => {
  const { id } = await params;
  const b = await req.json().catch(() => null);
  if (!/^\d+$/.test(id) || !b) return bad("bad request");
  const set: Partial<typeof s.trips.$inferInsert> = {};
  if (b.actualCost !== undefined) set.actualCost = b.actualCost === null ? null : intIn(b.actualCost, 0, 1_000_000);
  if (b.leaveDays !== undefined) set.leaveDays = b.leaveDays === null ? null : num(b.leaveDays);
  if (b.status !== undefined) { if (!["planned", "booked", "done", "cancelled"].includes(b.status)) return bad("bad status"); set.status = b.status; }
  const rows = await db.update(s.trips).set(set).where(and(eq(s.trips.id, Number(id)), eq(s.trips.householdId, me.householdId))).returning({ id: s.trips.id });
  return rows.length ? json({ ok: true }) : bad("Not found", 404);
});
