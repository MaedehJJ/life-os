import { db, schema as s } from "@/db";
import { bad, handler, isISODate, json, str } from "@/lib/api";

/** Add a task by hand (Inbox page). */
export const POST = handler(async (me, req) => {
  const b = await req.json().catch(() => ({}));
  const title = str(b.title, 300);
  if (!title) return bad("Write the task first");
  const [t] = await db.insert(s.tasks).values({ userId: me.id, title, due: isISODate(b.due) ? b.due : null, source: "manual" }).returning();
  return json(t, 201);
});
