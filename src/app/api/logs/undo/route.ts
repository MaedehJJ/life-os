import { NextResponse } from "next/server";
import { and, between, desc, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { handler, bad, isISODate } from "@/lib/api";
import { goalByKey } from "@/lib/data";

/** Remove the most recent log of a goal within [from, to]. Used by the month counters' "−". */
export const POST = handler(async (me, req) => {
  const body = await req.json().catch(() => null);
  if (!body || typeof body.goalKey !== "string" || !isISODate(body.from) || !isISODate(body.to)) return bad("goalKey, from, to required");
  const goal = await goalByKey(me.id, body.goalKey);
  if (!goal) return bad("Unknown goal", 404);
  const [last] = await db.select({ id: s.logs.id }).from(s.logs)
    .where(and(eq(s.logs.userId, me.id), eq(s.logs.goalId, goal.id), between(s.logs.day, body.from, body.to)))
    .orderBy(desc(s.logs.day), desc(s.logs.createdAt)).limit(1);
  if (last) await db.delete(s.logs).where(eq(s.logs.id, last.id));
  return NextResponse.json({ ok: true, removed: last?.id ?? null });
});
