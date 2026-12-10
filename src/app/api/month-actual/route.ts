import { NextResponse } from "next/server";
import { db, schema as s } from "@/db";
import { handler, bad, num } from "@/lib/api";

/** Shared household savings total for a month (null clears it). */
export const PUT = handler(async (me, req) => {
  const body = await req.json().catch(() => null);
  const year = num(body?.year), month = num(body?.month);
  const total = body?.total === null ? null : num(body?.total);
  if (!year || !month || month < 1 || month > 12) return bad("year, month required");
  if (total !== null && (total < 0 || total > 100_000_000)) return bad("total out of range");
  await db.insert(s.monthActuals)
    .values({ householdId: me.householdId, year, month, total: total === null ? null : Math.round(total) })
    .onConflictDoUpdate({
      target: [s.monthActuals.householdId, s.monthActuals.year, s.monthActuals.month],
      set: { total: total === null ? null : Math.round(total), updatedAt: new Date() },
    });
  return NextResponse.json({ ok: true });
});
