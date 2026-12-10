import { and, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { handler, bad, json, str, num } from "@/lib/api";

export const PATCH = handler<{ params: Promise<{ id: string }> }>(async (me, req, { params }) => {
  const { id } = await params;
  const b = await req.json().catch(() => null);
  if (!/^\d+$/.test(id) || !b) return bad("bad request");
  const [it] = await db.select({ id: s.roadmapItems.id }).from(s.roadmapItems)
    .innerJoin(s.roadmapSprints, eq(s.roadmapItems.sprintId, s.roadmapSprints.id))
    .where(and(eq(s.roadmapItems.id, Number(id)), eq(s.roadmapSprints.userId, me.id)));
  if (!it) return bad("Not found", 404);
  const set: Partial<typeof s.roadmapItems.$inferInsert> = {};
  if (typeof b.done === "boolean") { set.done = b.done; set.doneAt = b.done ? new Date() : null; }
  if (b.label !== undefined) { const v = str(b.label, 300); if (v) set.label = v; }
  if (b.hours !== undefined) set.hours = b.hours === null ? null : num(b.hours);
  if (b.url !== undefined) set.url = str(b.url, 500) || null;
  if (Object.keys(set).length) await db.update(s.roadmapItems).set(set).where(eq(s.roadmapItems.id, it.id));
  return json({ ok: true });
});
