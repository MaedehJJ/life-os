import { and, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { bad, handler, isISODate, json, str } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };
const own = (me: { id: number }, id: number) => and(eq(s.tasks.id, id), eq(s.tasks.userId, me.id));

export const PATCH = handler<Ctx>(async (me, req, { params }) => {
  const id = Number((await params).id);
  const b = await req.json().catch(() => ({}));
  const set: Partial<typeof s.tasks.$inferInsert> = {};
  if (typeof b.done === "boolean") set.done = b.done;
  if (b.title !== undefined) { const t = str(b.title, 300); if (!t) return bad("Title can't be empty"); set.title = t; }
  if (b.due !== undefined) set.due = isISODate(b.due) ? b.due : null;
  if (!Object.keys(set).length) return bad("Nothing to change");
  const [t] = await db.update(s.tasks).set(set).where(own(me, id)).returning();
  return t ? json(t) : bad("Not found", 404);
});

export const DELETE = handler<Ctx>(async (me, _req, { params }) => {
  const id = Number((await params).id);
  const [t] = await db.delete(s.tasks).where(own(me, id)).returning({ id: s.tasks.id });
  return t ? json({ ok: true }) : bad("Not found", 404);
});
