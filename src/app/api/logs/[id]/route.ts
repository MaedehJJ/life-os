import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { handler, bad } from "@/lib/api";

/** Delete by numeric id or by clientId (for logs created offline that never learned their id). */
export const DELETE = handler<{ params: Promise<{ id: string }> }>(async (me, _req, { params }) => {
  const { id } = await params;
  const where = /^\d+$/.test(id) ? eq(s.logs.id, Number(id)) : eq(s.logs.clientId, id);
  const rows = await db.delete(s.logs).where(and(eq(s.logs.userId, me.id), where)).returning({ id: s.logs.id });
  if (!rows.length) return bad("Not found", 404);
  return NextResponse.json({ ok: true });
});
