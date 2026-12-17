/**
 * Applies the 17 Dec 2026 plan review to an existing database (Maede only; Ali's wheel is untouched).
 *   npm run db:plan-review
 *
 * 2027 now focuses on growth at work, community, health and YouTube; the rest stays small.
 * - Goals (by key, edits only): gym → 2 strength sessions/week, run → 2/week, roadmap → 300–360 min/week,
 *   video → 6/year, dutch → 120 min/week, dutchA1 due 31 Dec. The curiosity goal is deleted only if it
 *   has no logs (otherwise it's left alone and reported).
 * - Areas health, creativity, growth, career, dutch: goal/targets/habits text from seed/plan-2027.json.
 *   Career becomes Push (community), Dutch becomes Steady. Scores are not touched.
 * - Month plans (household): gym and video targets from the seed. Money pots are not touched.
 * - Season/month items: the renamed lines (6th video, Dutch hours, strength) by exact old title.
 * - Roadmap: explicit order, Azure and evaluation alternating first, then Tier 1, then Tier 4.
 * - Year stats on the vision; the letter itself is left as written.
 * - Schedule: Maede's week replaced from seed/week.json.
 * Never deletes logs or ticks. Safe to re-run.
 */
import "dotenv/config";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db, schema as s } from "../src/db";
import plan from "../seed/plan-2027.json";
import { weekBlocks } from "./week-blocks";

const YEAR = 2027;
const MONTH_NUM: Record<string, number> = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };

/** Her 10 Dec order for Azure/evaluation, now ahead of Tier 1. S1 sits with Tier 1, so its Python items ride along S2–S5. */
const SEQUENCE = ["s6", "s10", "s7", "s13", "s8", "s12", "s9", "s11", "s14", "s15", "s1", "s2", "s3", "s4", "s5"];

const GOALS: Record<string, Partial<typeof s.goals.$inferInsert>> = {
  gym: { title: "Strength sessions", type: "count", targetMin: 2, targetMax: null, unit: "sessions" },
  run: { title: "Morning runs", type: "count", targetMin: 2, targetMax: null, unit: "runs" },
  roadmap: { type: "range", targetMin: 300, targetMax: 360, unit: "min" },
  video: { targetMin: 6 },
  dutch: { type: "count", targetMin: 120, targetMax: null, unit: "min", tapValue: 60 },
  dutchA1: { dueDate: `${YEAR}-12-31` },
  run5k30: { niceToHave: true }, // a stretch on one run a week: shown as a bonus, not a target
};

const RENAMED: Record<string, string> = {
  "The 12th video goes online": "The 6th video goes online",
  "12th video goes online": "6th video goes online",
  "Gym 2–3 times a week, back in routine": "Strength twice a week and two morning runs, back in routine",
  "Pick one beginner course and start the four evening sessions": "Pick one beginner course and start the two weekly Dutch slots",
  "About 60 Dutch study hours: order at the bakery and the market in Dutch": "About 40 Dutch study hours: order at the bakery and the market in Dutch",
  "A1 reached: about 100 study hours, test with a free A1 practice exam": "About 70 Dutch study hours: halfway through the A1 stages",
  "Videography course on Saturday mornings": "Videography course in the Sunday creative block",
  "Entry 01, the Netherlands, live by the end of March": "Postcard 01, the Netherlands, live by the end of March",
  "Film Entry 01": "Film Postcard 01",
  "Entry 01 goes live": "Postcard 01 goes live",
  "About 130 study hours: a short conversation at work in Dutch": "A1 reached: about 100 study hours, test with a free A1 practice exam",
};

async function main() {
  const [me] = await db.select().from(s.users).where(eq(s.users.slug, "maede"));
  if (!me) throw new Error("No user 'maede'.");

  // Goals
  for (const [key, set] of Object.entries(GOALS)) {
    const r = await db.update(s.goals).set(set).where(and(eq(s.goals.userId, me.id), eq(s.goals.key, key))).returning({ id: s.goals.id });
    console.log(`goal ${key}: ${r.length ? "updated" : "not found"}`);
  }
  const [cur] = await db.select().from(s.goals).where(and(eq(s.goals.userId, me.id), eq(s.goals.key, "curiosity")));
  if (cur) {
    const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(s.logs).where(eq(s.logs.goalId, cur.id));
    if (n === 0) { await db.delete(s.goals).where(eq(s.goals.id, cur.id)); console.log("goal curiosity: deleted"); }
    else console.log(`goal curiosity: kept, it has ${n} logs (delete it on /goals if you want)`);
  }

  // Areas
  for (const key of ["health", "creativity", "growth", "career", "dutch"]) {
    const a = plan.areas.find((x) => x.id === key)!;
    const role = a.role === "Push" ? "push" : a.role === "Steady" ? "steady" : "project";
    const [row] = await db.update(s.areas).set({ role, roleLabel: a.role, goal: a.goal, looksLike: a.looks, doneWhen: a.done, targets: a.targets })
      .where(and(eq(s.areas.userId, me.id), eq(s.areas.key, key))).returning();
    if (!row) { console.log(`area ${key}: not found`); continue; }
    await db.delete(s.habits).where(eq(s.habits.areaId, row.id));
    await db.insert(s.habits).values(a.habits.map((h, j) => ({ areaId: row.id, title: h, sort: j })));
    console.log(`area ${key}: ${a.role}, ${a.habits.length} habits`);
  }

  // Month plans: gym and video targets only.
  for (const m of plan.months) {
    await db.update(s.monthPlans).set({ gymTarget: m.gym, videoTarget: m.video })
      .where(and(eq(s.monthPlans.householdId, me.householdId), eq(s.monthPlans.year, YEAR), eq(s.monthPlans.month, MONTH_NUM[m.m])));
  }
  console.log("month plans: gym and video targets updated");

  // Items
  const its = await db.select().from(s.items).where(and(eq(s.items.userId, me.id), eq(s.items.year, YEAR), inArray(s.items.title, Object.keys(RENAMED))));
  for (const it of its) await db.update(s.items).set({ title: RENAMED[it.title] }).where(eq(s.items.id, it.id));
  console.log(`items renamed: ${its.length}`);

  // Roadmap order (atomic jsonb merge, so a concurrent settings write isn't lost).
  await db.update(s.users).set({ settings: sql`${s.users.settings} || ${JSON.stringify({ roadmapSequence: SEQUENCE })}::jsonb` }).where(eq(s.users.id, me.id));
  console.log(`roadmap order: ${SEQUENCE.join(", ")}`);

  // Year stats
  if (me.vision) {
    await db.update(s.users).set({ vision: { ...me.vision, stats: plan.yearStats as [string, string][] } }).where(eq(s.users.id, me.id));
    console.log("vision stats updated (letter unchanged)");
  }

  // Schedule
  const blocks = weekBlocks(me.id);
  await db.delete(s.scheduleBlocks).where(eq(s.scheduleBlocks.userId, me.id));
  await db.insert(s.scheduleBlocks).values(blocks);
  console.log(`schedule: ${blocks.length} blocks`);
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
