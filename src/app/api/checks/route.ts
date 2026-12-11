import { NextResponse } from "next/server";
import { and, between, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { handler, bad, num } from "@/lib/api";
import { goalByKey } from "@/lib/data";
import { monthRange } from "@/lib/dates";

/** Set a monthly yes/no goal (meetup, LinkedIn post, budget check-in). Idempotent. */
export const PUT = handler(async (me, req) => {
  const body = await req.json().catch(() => null);
  const year = num(body?.year), month = num(body?.month);
  if (!body || typeof body.goalKey !== "string" || !year || !month || month < 1 || month > 12) return bad("goalKey, year, month required");
  const goal = await goalByKey(me, body.goalKey);
  if (!goal || goal.type !== "boolean") return bad("Unknown check", 404);
  const [from, to] = monthRange(year, month);
  // A shared check is one tick for the household: unticking clears it whoever ticked it.
  const inMonth = and(goal.shared ? undefined : eq(s.logs.userId, me.id), eq(s.logs.goalId, goal.id), between(s.logs.day, from, to));
  await db.delete(s.logs).where(inMonth);
  if (body.done) await db.insert(s.logs).values({ userId: me.id, goalId: goal.id, day: from, value: 1 });
  return NextResponse.json({ ok: true });
});
