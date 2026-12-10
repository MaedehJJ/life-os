import { NextResponse } from "next/server";
import { handler, bad, isISODate, num } from "@/lib/api";
import { createLog } from "@/lib/logs";

/** Create a log. Idempotent on clientId so offline-queued writes can be replayed safely. */
export const POST = handler(async (me, req) => {
  const body = await req.json().catch(() => null);
  if (!body || typeof body.goalKey !== "string") return bad("goalKey required");
  const r = await createLog(me, {
    goalKey: body.goalKey,
    value: num(body.value),
    meta: body.meta && typeof body.meta === "object" ? body.meta : null,
    day: isISODate(body.day) ? body.day : undefined,
    clientId: typeof body.clientId === "string" ? body.clientId.slice(0, 64) : null,
  });
  if ("error" in r) return bad(r.error!, r.error === "Unknown goal" ? 404 : 400);
  return NextResponse.json({ ok: true, log: r.log });
});
