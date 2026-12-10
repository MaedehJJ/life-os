import { and, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { handler, bad, json, str } from "@/lib/api";

/** Ship the project, publish the article (with links), or park/unpark a sprint. */
export const PATCH = handler<{ params: Promise<{ id: string }> }>(async (me, req, { params }) => {
  const { id } = await params;
  const b = await req.json().catch(() => null);
  if (!/^\d+$/.test(id) || !b) return bad("bad request");
  const set: Partial<typeof s.roadmapSprints.$inferInsert> = {};
  for (const k of ["projectDone", "articleDone", "parked"] as const) if (typeof b[k] === "boolean") set[k] = b[k];
  for (const k of ["projectUrl", "articleUrl"] as const) if (b[k] !== undefined) {
    const v = str(b[k], 500);
    if (v && !/^https?:\/\//.test(v)) return bad(`${k} must be a link`);
    set[k] = v || null;
  }
  if (!Object.keys(set).length) return bad("nothing to change");
  const rows = await db.update(s.roadmapSprints).set(set)
    .where(and(eq(s.roadmapSprints.id, Number(id)), eq(s.roadmapSprints.userId, me.id))).returning({ id: s.roadmapSprints.id });
  return rows.length ? json({ ok: true }) : bad("Not found", 404);
});
