import { toggleInList } from "@/lib/settings";
import { handler, bad, json } from "@/lib/api";
import { TOPIC_IDS } from "@/lib/money-learning";

/** Mark a money-learning topic as learned or not. Per person, kept in users.settings.moneyLearned. */
export const PUT = handler(async (me, req) => {
  const b = await req.json().catch(() => null);
  const id = b?.id;
  if (typeof id !== "string" || !TOPIC_IDS.has(id) || typeof b?.done !== "boolean") return bad("Expected { id, done }");
  const learned = (await toggleInList(me.id, "moneyLearned", id, b.done)).filter((x) => TOPIC_IDS.has(x));
  return json({ ok: true, learned });
});
