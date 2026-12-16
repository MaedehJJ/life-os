import { and, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { bad, handler, json } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };
const own = (uid: number, id: number) => and(eq(s.progressPhotos.userId, uid), eq(s.progressPhotos.id, id));

/** The image itself, only for its owner (Ali can't open Maede's photos and vice versa). */
export const GET = handler<Ctx>(async (me, _req, { params }) => {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) return bad("Not found", 404);
  const [row] = await db.select({ photo: s.progressPhotos.photo }).from(s.progressPhotos).where(own(me.id, id));
  const m = row ? /^data:(image\/[a-z]+);base64,(.+)$/.exec(row.photo) : null;
  if (!m) return bad("Not found", 404);
  return new Response(Buffer.from(m[2], "base64"), { headers: { "content-type": m[1], "cache-control": "private, max-age=31536000, immutable" } });
});

export const DELETE = handler<Ctx>(async (me, _req, { params }) => {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) return bad("Not found", 404);
  const rows = await db.delete(s.progressPhotos).where(own(me.id, id)).returning({ id: s.progressPhotos.id });
  return rows.length ? json({ ok: true }) : bad("Not found", 404);
});
