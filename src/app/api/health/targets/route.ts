import { patchSettings } from "@/lib/settings";
import { bad, handler, intIn, json } from "@/lib/api";

/** Daily calorie and protein targets, per person (users.settings, no migration). */
export const PATCH = handler(async (me, req) => {
  const b = await req.json().catch(() => ({}));
  const kcal = intIn(b.kcal, 1000, 4000), protein = intIn(b.protein, 30, 300);
  if (kcal == null || protein == null) return bad("Calories 1,000–4,000 and protein 30–300 g");
  await patchSettings(me.id, { kcalTarget: kcal, proteinTarget: protein });
  return json({ ok: true });
});
