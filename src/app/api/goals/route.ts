import { and, eq, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { handler, bad, json } from "@/lib/api";
import { parseGoal } from "./parse";

export const POST = handler(async (me, req) => {
  const b = await req.json().catch(() => null);
  const g = await parseGoal(me.id, b, true);
  if ("error" in g || !g.values) return bad(("error" in g && g.error) || "invalid");
  const [{ max }] = await db.select({ max: sql<number>`coalesce(max(${s.goals.sort}),-1)::int` }).from(s.goals).where(eq(s.goals.userId, me.id));
  const [row] = await db.insert(s.goals).values({ ...g.values, userId: me.id, sort: max + 1 } as typeof s.goals.$inferInsert).returning();
  return json({ ok: true, goal: row });
});
