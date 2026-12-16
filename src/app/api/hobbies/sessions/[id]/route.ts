import { and, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { bad, handler, json } from "@/lib/api";

export const DELETE = handler<{ params: Promise<{ id: string }> }>(async (me, _req, { params }) => {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return bad("Not found", 404);
  const rows = await db.delete(s.hobbySessions).where(and(eq(s.hobbySessions.id, Number(id)), eq(s.hobbySessions.userId, me.id))).returning({ id: s.hobbySessions.id });
  if (!rows.length) return bad("Not found", 404);
  return json({ ok: true });
});
