import { NextResponse } from "next/server";
import { db, schema as s } from "@/db";
import { handler, bad, isISODate, num } from "@/lib/api";
import { goalByKey } from "@/lib/data";
import { todayISO } from "@/lib/dates";
import { getRoadmap } from "@/lib/roadmap";

/** Create a log. Idempotent on clientId so offline-queued writes can be replayed safely. */
export const POST = handler(async (me, req) => {
  const body = await req.json().catch(() => null);
  if (!body || typeof body.goalKey !== "string") return bad("goalKey required");
  const goal = await goalByKey(me.id, body.goalKey);
  if (!goal) return bad("Unknown goal", 404);
  const day = isISODate(body.day) ? body.day : todayISO(me.timezone);
  const value = num(body.value) ?? 1;
  if (value < 0 || value > 10000) return bad("value out of range");
  let meta: Record<string, unknown> | null = body.meta && typeof body.meta === "object" ? body.meta : null;
  // Study minutes count toward the current sprint unless the client named one.
  if (goal.key === "roadmap" && !meta?.sprint) {
    const { current } = await getRoadmap(me);
    if (current) meta = { ...(meta ?? {}), sprint: current.key };
  }
  const clientId = typeof body.clientId === "string" ? body.clientId.slice(0, 64) : null;
  const [row] = await db.insert(s.logs)
    .values({ userId: me.id, goalId: goal.id, day, value, meta, clientId })
    .onConflictDoNothing({ target: s.logs.clientId })
    .returning();
  return NextResponse.json({ ok: true, log: row ?? null });
});
