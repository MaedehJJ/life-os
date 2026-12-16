import { and, eq, isNull } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { bad, handler, isISODate, json, num } from "@/lib/api";
import { todayISO } from "@/lib/dates";

/** Morning weight and/or waist for a day (one row per day; a second entry overwrites). null clears a value. */
export const POST = handler(async (me, req) => {
  const b = await req.json().catch(() => ({}));
  const day = isISODate(b.day) ? b.day : todayISO(me.timezone);
  const w = b.weight_kg === null ? null : num(b.weight_kg);
  const c = b.waist_cm === null ? null : num(b.waist_cm);
  const hp = b.hips_cm === null ? null : num(b.hips_cm);
  if (hp != null && (hp < 50 || hp > 220)) return bad("Hips look off");
  if (w != null && (w < 30 || w > 250)) return bad("Weight looks off");
  if (c != null && (c < 40 || c > 200)) return bad("Waist looks off");
  const set: { weightKg?: number | null; waistCm?: number | null; hipsCm?: number | null } = {};
  if (b.hips_cm !== undefined) set.hipsCm = hp;
  if (b.weight_kg !== undefined) set.weightKg = w;
  if (b.waist_cm !== undefined) set.waistCm = c;
  if (!Object.keys(set).length) return bad("Enter a weight, waist or hips");
  await db.insert(s.bodyMeasures).values({ userId: me.id, day, ...set })
    .onConflictDoUpdate({ target: [s.bodyMeasures.userId, s.bodyMeasures.day], set });
  await db.delete(s.bodyMeasures).where(and(eq(s.bodyMeasures.userId, me.id), eq(s.bodyMeasures.day, day),
    isNull(s.bodyMeasures.weightKg), isNull(s.bodyMeasures.waistCm), isNull(s.bodyMeasures.hipsCm))); // a row that ended up empty
  return json({ ok: true });
});
