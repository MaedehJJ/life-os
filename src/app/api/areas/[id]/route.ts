import { and, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { handler, bad, json, str, intIn, isColour, strList } from "@/lib/api";
import { todayISO } from "@/lib/dates";

type Ctx = { params: Promise<{ id: string }> };
const own = async (userId: number, id: string) => {
  if (!/^\d+$/.test(id)) return null;
  const [a] = await db.select().from(s.areas).where(and(eq(s.areas.id, Number(id)), eq(s.areas.userId, userId)));
  return a ?? null;
};

export const PATCH = handler<Ctx>(async (me, req, { params }) => {
  const area = await own(me.id, (await params).id);
  if (!area) return bad("Not found", 404);
  const b = await req.json().catch(() => null);
  if (!b) return bad("body required");
  const set: Partial<typeof s.areas.$inferInsert> = {};
  if (b.name !== undefined) { const v = str(b.name, 60); if (!v) return bad("name required"); set.name = v; }
  if (b.shortName !== undefined) set.shortName = str(b.shortName, 20) || null;
  if (b.colour !== undefined) { if (!isColour(b.colour)) return bad("colour must be #rrggbb"); set.colour = b.colour; }
  if (b.role !== undefined) { if (!["push", "steady", "project"].includes(b.role)) return bad("bad role"); set.role = b.role; }
  if (b.roleLabel !== undefined) set.roleLabel = str(b.roleLabel, 30) ?? area.roleLabel;
  if (b.scoreTarget !== undefined) { const v = intIn(b.scoreTarget, 1, 10); if (v == null) return bad("scoreTarget 1-10"); set.scoreTarget = v; }
  for (const k of ["looksLike", "goal", "doneWhen"] as const) if (b[k] !== undefined) set[k] = str(b[k], 600) ?? "";
  if (b.targets !== undefined) set.targets = strList(b.targets) ?? [];
  if (b.niceToHave !== undefined) set.niceToHave = strList(b.niceToHave) ?? [];
  if (b.sort !== undefined) { const v = intIn(b.sort, 0, 1000); if (v != null) set.sort = v; }
  if (Object.keys(set).length) await db.update(s.areas).set(set).where(eq(s.areas.id, area.id));
  if (b.scoreNow !== undefined) {
    const v = intIn(b.scoreNow, 1, 10);
    if (v == null) return bad("scoreNow 1-10");
    await db.update(s.areas).set({ scoreNow: v }).where(eq(s.areas.id, area.id));
    await db.insert(s.areaScores).values({ areaId: area.id, day: todayISO(me.timezone), score: v })
      .onConflictDoUpdate({ target: [s.areaScores.areaId, s.areaScores.day], set: { score: v } });
  }
  if (b.habits !== undefined) {
    const hs = strList(b.habits) ?? [];
    await db.delete(s.habits).where(eq(s.habits.areaId, area.id));
    if (hs.length) await db.insert(s.habits).values(hs.map((t, i) => ({ areaId: area.id, title: t, sort: i })));
  }
  return json({ ok: true });
});

/** Deletes the area with its goals and their logs. Season items stay, unlinked. */
export const DELETE = handler<Ctx>(async (me, _req, { params }) => {
  const area = await own(me.id, (await params).id);
  if (!area) return bad("Not found", 404);
  await db.delete(s.areas).where(eq(s.areas.id, area.id));
  return json({ ok: true });
});
