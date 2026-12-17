import { toggleInList } from "@/lib/settings";
import { handler, bad, json } from "@/lib/api";
import { ALL_KEYS } from "@/lib/dutch-plan";

/** Tick or untick a Dutch roadmap step or stage task: { key: "d3-v2", done: true }. */
export const PUT = handler(async (me, req) => {
  const b = await req.json().catch(() => null);
  if (typeof b?.key !== "string" || !ALL_KEYS.has(b.key) || typeof b?.done !== "boolean") return bad("key (a Dutch step) and done are required");
  const dutchDone = (await toggleInList(me.id, "dutchDone", b.key, b.done)).filter((k) => ALL_KEYS.has(k));
  return json({ ok: true, dutchDone });
});
