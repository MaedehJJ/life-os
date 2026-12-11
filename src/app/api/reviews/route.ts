import { and, eq, inArray } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { handler, bad, json, isISODate, str, strList, intIn } from "@/lib/api";
import { todayISO } from "@/lib/dates";

/**
 * Upsert a review for (periodType, day). A monthly review may carry wheelScores
 * ({ areaKey: 1-10 }); those also update each area's current score and its history.
 */
export const PUT = handler(async (me, req) => {
  const b = await req.json().catch(() => null);
  if (!b || !["week", "month", "quarter"].includes(b.periodType) || !isISODate(b.day)) return bad("periodType and day required");
  const data = {
    nonNegotiables: strList(b.data?.nonNegotiables, 3, 200) ?? undefined,
    joy: str(b.data?.joy, 400) ?? undefined, adjust: str(b.data?.adjust, 2000) ?? undefined,
    wins: str(b.data?.wins, 2000) ?? undefined, lesson: str(b.data?.lesson, 2000) ?? undefined,
  };
  let wheel: Record<string, number> | null = null;
  if (b.wheelScores && typeof b.wheelScores === "object") {
    wheel = {};
    for (const [k, v] of Object.entries(b.wheelScores)) { const n = intIn(v, 1, 10); if (n != null) wheel[k.slice(0, 40)] = n; }
  }
  // Keep Claude's draft (data.ai) when the person saves their own review over it.
  const [prev] = await db.select({ data: s.reviews.data }).from(s.reviews)
    .where(and(eq(s.reviews.userId, me.id), eq(s.reviews.periodType, b.periodType), eq(s.reviews.day, b.day)));
  if (prev?.data?.ai) Object.assign(data, { ai: prev.data.ai });
  const values = { notes: str(b.notes, 8000), data, wheelScores: wheel, updatedAt: new Date() };
  await db.insert(s.reviews).values({ userId: me.id, periodType: b.periodType, day: b.day, ...values })
    .onConflictDoUpdate({ target: [s.reviews.userId, s.reviews.periodType, s.reviews.day], set: values });

  if (wheel && Object.keys(wheel).length) {
    const areas = await db.select().from(s.areas).where(and(eq(s.areas.userId, me.id), inArray(s.areas.key, Object.keys(wheel))));
    for (const a of areas) {
      const score = wheel[a.key];
      await db.update(s.areas).set({ scoreNow: score }).where(eq(s.areas.id, a.id));
      // History is dated the day you scored, not the review period's start.
      await db.insert(s.areaScores).values({ areaId: a.id, day: todayISO(me.timezone), score })
        .onConflictDoUpdate({ target: [s.areaScores.areaId, s.areaScores.day], set: { score } });
    }
  }
  return json({ ok: true });
});
