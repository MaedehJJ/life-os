import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { bad, handler, intIn, json } from "@/lib/api";

/** Daily calorie and protein targets, per person (users.settings, no migration). */
export const PATCH = handler(async (me, req) => {
  const b = await req.json().catch(() => ({}));
  const kcal = intIn(b.kcal, 1000, 4000), protein = intIn(b.protein, 30, 300);
  if (kcal == null || protein == null) return bad("Calories 1,000–4,000 and protein 30–300 g");
  await db.update(s.users).set({ settings: { ...(me.settings ?? {}), kcalTarget: kcal, proteinTarget: protein } }).where(eq(s.users.id, me.id));
  return json({ ok: true });
});
