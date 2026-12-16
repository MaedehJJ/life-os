import { and, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { bad, handler, json, num, str } from "@/lib/api";
import { isMeal } from "@/lib/health";

type Ctx = { params: Promise<{ id: string }> };
const own = (me: { id: number }, id: number) => and(eq(s.foodEntries.userId, me.id), eq(s.foodEntries.id, id));

/** Correct an entry. Typing calories makes it "manual" (the task won't touch it again); asking again sends it back to the queue. */
export const PATCH = handler<Ctx>(async (me, req, { params }) => {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) return bad("Not found", 404);
  const b = await req.json().catch(() => ({}));
  const set: Partial<typeof s.foodEntries.$inferInsert> = {};
  if (isMeal(b.meal)) set.meal = b.meal;
  if (typeof b.note === "string") set.note = str(b.note, 400) || null;
  if (b.reestimate === true) Object.assign(set, { status: "pending", kcal: null, proteinG: null, carbsG: null, fatG: null, items: null, confidence: null, aiNote: null, estimatedAt: null });
  else if (b.kcal !== undefined) {
    const k = num(b.kcal);
    if (k == null || k < 0 || k > 6000) return bad("Calories look off");
    set.kcal = Math.round(k); set.status = "manual";
    const p = num(b.protein_g);
    if (p != null && p >= 0 && p <= 400) set.proteinG = p;
  }
  if (!Object.keys(set).length) return bad("Nothing to change");
  const rows = await db.update(s.foodEntries).set(set).where(own(me, id)).returning({ id: s.foodEntries.id });
  return rows.length ? json({ ok: true }) : bad("Not found", 404);
});

export const DELETE = handler<Ctx>(async (me, _req, { params }) => {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) return bad("Not found", 404);
  const rows = await db.delete(s.foodEntries).where(own(me, id)).returning({ id: s.foodEntries.id });
  return rows.length ? json({ ok: true }) : bad("Not found", 404);
});
