import { handler, bad, json } from "@/lib/api";
import { createArea } from "@/lib/wheel-store";

/** Create an area for the signed-in person. */
export const POST = handler(async (me, req) => {
  const r = await createArea(me, await req.json().catch(() => null));
  return "error" in r ? bad(r.error) : json({ ok: true, area: r.area });
});
