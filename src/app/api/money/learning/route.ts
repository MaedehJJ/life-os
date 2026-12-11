import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { handler, bad, json } from "@/lib/api";
import { TOPIC_IDS } from "@/lib/money-learning";

/** Mark a money-learning topic as learned or not. Per person, kept in users.settings.moneyLearned. */
export const PUT = handler(async (me, req) => {
  const b = await req.json().catch(() => null);
  const id = b?.id;
  if (typeof id !== "string" || !TOPIC_IDS.has(id) || typeof b?.done !== "boolean") return bad("Expected { id, done }");
  const settings = { ...(me.settings ?? {}) };
  const set = new Set((settings.moneyLearned ?? []).filter((x) => TOPIC_IDS.has(x)));
  if (b.done) set.add(id);
  else set.delete(id);
  settings.moneyLearned = [...set];
  await db.update(s.users).set({ settings }).where(eq(s.users.id, me.id));
  return json({ ok: true, learned: settings.moneyLearned });
});
