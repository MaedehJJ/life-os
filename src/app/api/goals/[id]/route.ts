import { and, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { handler, bad, json } from "@/lib/api";
import { parseGoal } from "../parse";

type Ctx = { params: Promise<{ id: string }> };
const where = (userId: number, id: string) => and(eq(s.goals.id, Number(id)), eq(s.goals.userId, userId));

export const PATCH = handler<Ctx>(async (me, req, { params }) => {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return bad("Not found", 404);
  const g = await parseGoal(me.id, await req.json().catch(() => null), false);
  if ("error" in g || !g.values) return bad(("error" in g && g.error) || "invalid");
  const rows = await db.update(s.goals).set(g.values).where(where(me.id, id)).returning({ id: s.goals.id });
  return rows.length ? json({ ok: true }) : bad("Not found", 404);
});

/** Deletes the goal and its logs. Use active=false to hide a goal but keep history. */
export const DELETE = handler<Ctx>(async (me, _req, { params }) => {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return bad("Not found", 404);
  const rows = await db.delete(s.goals).where(where(me.id, id)).returning({ id: s.goals.id });
  return rows.length ? json({ ok: true }) : bad("Not found", 404);
});
