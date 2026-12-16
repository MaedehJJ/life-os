import { and, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { bad, handler, json } from "@/lib/api";
import { hobbyFields } from "../fields";

type Ctx = { params: Promise<{ id: string }> };
const idOf = async (ctx: Ctx) => { const { id } = await ctx.params; return /^\d+$/.test(id) ? Number(id) : null; };

/** Edit a hobby, including moving it between shelves (status). */
export const PATCH = handler<Ctx>(async (me, req, ctx) => {
  const id = await idOf(ctx);
  if (!id) return bad("Not found", 404);
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object") return bad("Bad request");
  const f = hobbyFields(b);
  if (!Object.keys(f).length) return bad("Nothing to change");
  const rows = await db.update(s.hobbies).set(f).where(and(eq(s.hobbies.id, id), eq(s.hobbies.userId, me.id))).returning();
  if (!rows.length) return bad("Not found", 404);
  return json({ ok: true, hobby: rows[0] });
});

/** Remove a hobby and its sessions. */
export const DELETE = handler<Ctx>(async (me, _req, ctx) => {
  const id = await idOf(ctx);
  if (!id) return bad("Not found", 404);
  const rows = await db.delete(s.hobbies).where(and(eq(s.hobbies.id, id), eq(s.hobbies.userId, me.id))).returning({ id: s.hobbies.id });
  if (!rows.length) return bad("Not found", 404);
  return json({ ok: true });
});
