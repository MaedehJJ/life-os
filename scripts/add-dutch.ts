/**
 * Adds the Dutch area to an existing database without touching anything you've edited in the app.
 *   npm run db:dutch
 *
 * - Dutch area, habits and first score: only if there's no `dutch` area yet (re-running changes nothing).
 * - Goals dutch / duolingo / dutchA1: only if missing.
 * - Season items for Dutch: only if the area has none; "Ask Rabobank about paid Dutch lessons" moves to Dutch.
 * - Growth: drops the old "Dutch lessons, if Rabobank pays" habit and target (they now live under Dutch).
 * - Schedule: Maede's week is replaced from seed/week.json (same as `db:seed` does; the schedule isn't
 *   editable in the app), which adds the Dutch evenings, the Saturday hour and nightly Duolingo.
 * Never deletes logs, ticks or anything else.
 */
import "dotenv/config";
import { and, eq, isNull, like, sql } from "drizzle-orm";
import { db, schema as s } from "../src/db";
import plan from "../seed/plan-2027.json";
import { DUTCH_GOALS } from "./dutch-goals";
import { weekBlocks } from "./week-blocks";

const YEAR = 2027;
const ADDED = "2026-12-11";

async function main() {
  const [maede] = await db.select().from(s.users).where(eq(s.users.slug, "maede"));
  if (!maede) throw new Error("No user 'maede': run npm run db:seed first.");
  const a = plan.areas.find((x) => x.id === "dutch")!;

  // Area (+ habits and first score) only when new.
  let [area] = await db.select().from(s.areas).where(and(eq(s.areas.userId, maede.id), eq(s.areas.key, "dutch")));
  if (!area) {
    const [{ max }] = await db.select({ max: sql<number>`coalesce(max(${s.areas.sort}), -1)::int` }).from(s.areas)
      .where(eq(s.areas.userId, maede.id));
    [area] = await db.insert(s.areas).values({
      userId: maede.id, key: "dutch", name: a.name, shortName: null, colour: a.col, role: "project", roleLabel: a.role,
      scoreNow: a.now, scoreTarget: a.to, looksLike: a.looks, goal: a.goal, doneWhen: a.done, targets: a.targets,
      niceToHave: [], sort: max + 1,
    }).returning();
    await db.insert(s.habits).values(a.habits.map((h, j) => ({ areaId: area.id, title: h, sort: j })));
    await db.insert(s.areaScores).values({ areaId: area.id, day: ADDED, score: a.now }).onConflictDoNothing();
    console.log("Added the Dutch area.");
  } else console.log("Dutch area already there: left as it is.");

  // Goals, only the missing ones.
  const [{ gmax }] = await db.select({ gmax: sql<number>`coalesce(max(${s.goals.sort}), -1)::int` }).from(s.goals)
    .where(eq(s.goals.userId, maede.id));
  const added = await db.insert(s.goals).values(DUTCH_GOALS.map((g, i) => ({
    userId: maede.id, areaId: area.id, key: g.key, title: g.title, type: g.type, period: g.period,
    targetMin: g.min ?? null, targetMax: g.max ?? null, unit: g.unit ?? null, dueDate: g.due ?? null,
    niceToHave: g.nice ?? false, sort: gmax + 1 + i, logKind: g.log ?? null, tapValue: g.tap ?? null,
  }))).onConflictDoNothing().returning({ key: s.goals.key });
  console.log(`Goals added: ${added.map((g) => g.key).join(", ") || "none (already there)"}.`);

  // Growth no longer carries the "Dutch lessons if Rabobank pays" line.
  const [growth] = await db.select().from(s.areas).where(and(eq(s.areas.userId, maede.id), eq(s.areas.key, "growth")));
  if (growth) {
    await db.delete(s.habits).where(and(eq(s.habits.areaId, growth.id), like(s.habits.title, "Dutch lessons%")));
    const targets = growth.targets.filter((t) => !/Dutch lessons/.test(t));
    if (targets.length !== growth.targets.length) await db.update(s.areas).set({ targets }).where(eq(s.areas.id, growth.id));
  }

  // Season items.
  await db.update(s.items).set({ areaId: area.id })
    .where(and(eq(s.items.userId, maede.id), eq(s.items.year, YEAR), like(s.items.title, "Ask Rabobank about paid Dutch lessons%")));
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(s.items)
    .where(and(eq(s.items.userId, maede.id), eq(s.items.year, YEAR), eq(s.items.areaId, area.id), isNull(s.items.month),
      sql`${s.items.title} not like 'Ask Rabobank%'`));
  if (n === 0) {
    const rows = plan.seasonItems.filter((x) => x.a === "dutch" && !x.t.startsWith("Ask Rabobank"));
    await db.insert(s.items).values(rows.map((x, i) => ({
      userId: maede.id, year: YEAR, quarter: x.q, title: x.t, areaId: area.id, gate: false, sort: 900 + i,
    })));
    console.log(`Added ${rows.length} Dutch season items.`);
  }

  // Schedule: replace from week.json.
  const blocks = weekBlocks(maede.id);
  await db.delete(s.scheduleBlocks).where(eq(s.scheduleBlocks.userId, maede.id));
  await db.insert(s.scheduleBlocks).values(blocks);
  const dutch = blocks.filter((b) => b.category === "dutch").length;
  console.log(`Schedule: ${blocks.length} blocks, ${dutch} of them Dutch or Duolingo.`);
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
