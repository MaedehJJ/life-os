import { and, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { handler, bad, json } from "@/lib/api";

export const DELETE = handler<{ params: Promise<{ id: string }> }>(async (me, _req, { params }) => {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return bad("Not found", 404);
  const rows = await db.delete(s.radarEntries).where(and(eq(s.radarEntries.id, Number(id)), eq(s.radarEntries.userId, me.id))).returning({ id: s.radarEntries.id });
  return rows.length ? json({ ok: true }) : bad("Not found", 404);
});
