import { and, eq, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { handler, bad, json, str, intIn, isColour, slugify, strList } from "@/lib/api";
import { todayISO } from "@/lib/dates";

/** Create an area for the signed-in person. */
export const POST = handler(async (me, req) => {
  const b = await req.json().catch(() => null);
  const name = str(b?.name, 60);
  if (!name) return bad("name required");
  const colour = isColour(b?.colour) ? b.colour : "#6f8f3a";
  const now = intIn(b?.scoreNow, 1, 10) ?? 5, to = intIn(b?.scoreTarget, 1, 10) ?? now;
  const role = ["push", "steady", "project"].includes(b?.role) ? b.role : "steady";
  let key = slugify(name);
  const taken = await db.select({ key: s.areas.key }).from(s.areas).where(eq(s.areas.userId, me.id));
  for (let i = 2; taken.some((t) => t.key === key); i++) key = `${slugify(name)}-${i}`;
  const [{ max }] = await db.select({ max: sql<number>`coalesce(max(${s.areas.sort}),-1)::int` }).from(s.areas).where(eq(s.areas.userId, me.id));
  const [row] = await db.insert(s.areas).values({
    userId: me.id, key, name, shortName: str(b?.shortName, 20) || null, colour, role,
    roleLabel: str(b?.roleLabel, 30) || (role === "push" ? "Push" : role === "steady" ? "Steady" : "Project"),
    scoreNow: now, scoreTarget: to, looksLike: str(b?.looksLike, 400) ?? "", goal: str(b?.goal, 400) ?? "",
    doneWhen: str(b?.doneWhen, 400) ?? "", targets: strList(b?.targets) ?? [], niceToHave: strList(b?.niceToHave) ?? [],
    sort: max + 1,
  }).returning();
  const habits = strList(b?.habits) ?? [];
  if (habits.length) await db.insert(s.habits).values(habits.map((t, i) => ({ areaId: row.id, title: t, sort: i })));
  await db.insert(s.areaScores).values({ areaId: row.id, day: todayISO(me.timezone), score: now }).onConflictDoNothing();
  return json({ ok: true, area: row });
});
