import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { handler, bad, json } from "@/lib/api";
import { ALL_KEYS } from "@/lib/dutch-plan";

/** Tick or untick a Dutch roadmap step or stage task: { key: "d3-v2", done: true }. */
export const PUT = handler(async (me, req) => {
  const b = await req.json().catch(() => null);
  if (typeof b?.key !== "string" || !ALL_KEYS.has(b.key) || typeof b?.done !== "boolean") return bad("key (a Dutch step) and done are required");
  // Re-read so two quick ticks from different devices don't overwrite each other's settings.
  const [u] = await db.select({ settings: s.users.settings }).from(s.users).where(eq(s.users.id, me.id));
  const set = new Set(u?.settings?.dutchDone ?? []);
  if (b.done) set.add(b.key); else set.delete(b.key);
  const dutchDone = [...set].filter((k) => ALL_KEYS.has(k));
  await db.update(s.users).set({ settings: { ...(u?.settings ?? {}), dutchDone } }).where(eq(s.users.id, me.id));
  return json({ ok: true, dutchDone });
});
