import { and, eq, max } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { bad, handler, json } from "@/lib/api";
import { hobbyFields } from "./fields";

/** Add a hobby to the lab. */
export const POST = handler(async (me, req) => {
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object") return bad("Bad request");
  const f = hobbyFields(b);
  if (!f.name) return bad("Give it a name");
  const [dupe] = await db.select({ id: s.hobbies.id }).from(s.hobbies).where(and(eq(s.hobbies.userId, me.id), eq(s.hobbies.name, f.name)));
  if (dupe) return bad("That one is already in your lab");
  const [{ top }] = await db.select({ top: max(s.hobbies.sort) }).from(s.hobbies).where(eq(s.hobbies.userId, me.id));
  const [row] = await db.insert(s.hobbies).values({ ...f, name: f.name, userId: me.id, sort: (top ?? 0) + 1 }).returning();
  return json({ ok: true, hobby: row });
});
