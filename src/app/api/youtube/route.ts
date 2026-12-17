import { toggleInList } from "@/lib/settings";
import { handler, bad, json } from "@/lib/api";
import { YT_KEYS } from "@/lib/youtube-plan";

/** Tick or untick a YouTube roadmap step: { key: "y2-shots", done: true }. */
export const PUT = handler(async (me, req) => {
  const b = await req.json().catch(() => null);
  if (typeof b?.key !== "string" || !YT_KEYS.has(b.key) || typeof b?.done !== "boolean") return bad("key (a YouTube roadmap step) and done are required");
  const youtubeDone = (await toggleInList(me.id, "youtubeDone", b.key, b.done)).filter((k) => YT_KEYS.has(k));
  return json({ ok: true, youtubeDone });
});
