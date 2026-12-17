import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { handler, bad, json } from "@/lib/api";
import { YT_KEYS } from "@/lib/youtube-plan";

/** Tick or untick a YouTube roadmap step: { key: "y2-shots", done: true }. */
export const PUT = handler(async (me, req) => {
  const b = await req.json().catch(() => null);
  if (typeof b?.key !== "string" || !YT_KEYS.has(b.key) || typeof b?.done !== "boolean") return bad("key (a YouTube roadmap step) and done are required");
  // Re-read so two quick ticks from different devices don't overwrite each other's settings.
  const [u] = await db.select({ settings: s.users.settings }).from(s.users).where(eq(s.users.id, me.id));
  const set = new Set(u?.settings?.youtubeDone ?? []);
  if (b.done) set.add(b.key); else set.delete(b.key);
  const youtubeDone = [...set].filter((k) => YT_KEYS.has(k));
  await db.update(s.users).set({ settings: { ...(u?.settings ?? {}), youtubeDone } }).where(eq(s.users.id, me.id));
  return json({ ok: true, youtubeDone });
});
