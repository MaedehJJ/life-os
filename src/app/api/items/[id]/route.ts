import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { handler, bad } from "@/lib/api";

export const PATCH = handler<{ params: Promise<{ id: string }> }>(async (me, req, { params }) => {
  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!/^\d+$/.test(id) || typeof body?.done !== "boolean") return bad("done required");
  const rows = await db.update(s.items)
    .set({ done: body.done, doneAt: body.done ? new Date() : null })
    .where(and(eq(s.items.id, Number(id)), eq(s.items.userId, me.id)))
    .returning({ id: s.items.id });
  if (!rows.length) return bad("Not found", 404);
  return NextResponse.json({ ok: true });
});
