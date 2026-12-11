import { handler, bad, json } from "@/lib/api";
import { setVision } from "@/lib/wheel-store";

export const PUT = handler(async (me, req) => {
  const r = await setVision(me, await req.json().catch(() => null));
  return "error" in r ? bad(r.error) : json({ ok: true });
});
