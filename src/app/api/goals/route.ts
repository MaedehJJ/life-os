import { handler, bad, json } from "@/lib/api";
import { createGoal } from "@/lib/wheel-store";

export const POST = handler(async (me, req) => {
  const r = await createGoal(me, await req.json().catch(() => null));
  return "error" in r ? bad(r.error) : json({ ok: true, goal: r.goal });
});
