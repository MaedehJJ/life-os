/**
 * Idempotent seed: safe to run again. Upserts by natural keys and never deletes logs,
 * ticked items or entered savings actuals.
 *   DATABASE_URL=... MAEDE_EMAIL=... ALI_EMAIL=... npm run db:seed
 */
import "dotenv/config";
import { and, eq, sql } from "drizzle-orm";
import { db, schema as s } from "../src/db";
import plan from "../seed/plan-2027.json";
import week from "../seed/week.json";
import roadmap from "../seed/roadmap.json";

const YEAR = 2027;
const PLAN_DATE = "2026-12-10";
const ROADMAP_SEQUENCE = ["s1", "s2", "s6", "s10", "s7", "s13", "s8", "s12", "s9", "s11", "s14", "s15", "s3", "s4", "s5"]; // then Tier 4 // handoff date of the plan (docs/context.md)
const MONTH_NUM: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
};
const WEEKDAY: Record<string, number> = { mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6, sun: 7 };

const VISION = {
  title: "My 2027",
  letter: [
    "It's December 2027, and our life in the Netherlands finally feels like ours.",
    "I wake at seven in our sage and olive home in Utrecht. Three mornings a week I run before the city is busy, then I spend an hour on my roadmap before work. Training is simply what I do now: the gym two or three times a week, and a run on the mornings I'm home.",
    "At Rabobank I do work I'm proud of, I gave a talk at a meetup, and twelve videos of our life and travels are online. Ali and I saw six new countries this year, from Venice to the fjords of Norway. We have six months of costs set aside, our money is invested, and Japan is already on its way.",
    "I didn't wait for life to start. I lived the small moments, in every season.",
  ],
  sign: "Maede",
  stats: plan.yearStats as [string, string][],
  note: "Money figures assume Ali starts in February at €90k gross without the 30% ruling (about €4,150 net a month), and a 6-month buffer of about €23k.",
};

/** Goals for logging. Every target here comes from seed/plan-2027.json, seed/week.json or docs/context.md. */
const GOALS: {
  key: string; area: string; title: string; type: s.Goal["type"]; period: s.Goal["period"];
  min?: number; max?: number; unit?: string; due?: string; nice?: boolean;
  log?: "tap" | "minutes" | "run"; tap?: number;
}[] = [
  { key: "gym", area: "health", title: "Gym sessions", type: "range", period: "week", min: 2, max: 3, unit: "sessions", log: "tap", tap: 1 },
  { key: "run", area: "health", title: "Morning runs", type: "count", period: "week", min: 3, unit: "runs", log: "run" },
  { key: "run5k", area: "health", title: "Run 5 km without stopping", type: "milestone", period: "year", due: `${YEAR}-06-30` },
  { key: "run5k30", area: "health", title: "Run 5 km in under 30 minutes", type: "milestone", period: "year", due: `${YEAR}-12-31` },
  { key: "roadmap", area: "growth", title: "AI Engineering Roadmap", type: "range", period: "week", min: 240, max: 300, unit: "min", log: "minutes", tap: 60 },
  { key: "curiosity", area: "growth", title: "Curiosity box", type: "count", period: "week", min: 2, unit: "sessions", log: "tap", tap: 30 },
  { key: "creative", area: "creativity", title: "Sunday creative block", type: "count", period: "week", min: 1, unit: "blocks", log: "tap", tap: 1 },
  { key: "video", area: "creativity", title: "YouTube videos", type: "count", period: "year", min: 12, unit: "videos" },
  { key: "datenight", area: "relationship", title: "Date night", type: "count", period: "week", min: 1, unit: "nights", log: "tap", tap: 1 },
  { key: "meetup", area: "career", title: "One tech meetup", type: "boolean", period: "month" },
  { key: "post", area: "career", title: "One LinkedIn post", type: "boolean", period: "month" },
  { key: "budget", area: "finances", title: "Budget check-in on date night", type: "boolean", period: "month" },
];

const TRIPS = [
  { title: "Belgium, train weekend", country: "Belgium", month: 2, estCost: 400 },
  { title: "Venice, King's Day weekend", country: "Italy", month: 4, estCost: 900 },
  { title: "Norway, about a week", country: "Norway", month: 6, estCost: 3000 },
  { title: "Paris, summer weekend by train", country: "France", month: 8, estCost: 800 },
  { title: "Vienna", country: "Austria", month: 9, estCost: 1000 },
  { title: "Christmas markets", country: "Germany", month: 12, estCost: 500 },
];

const blockGoal = (label: string): string | null => {
  if (/^Run\b/.test(label)) return "run";
  if (/^Gym\b/.test(label)) return "gym";
  if (/Roadmap/.test(label)) return "roadmap";
  if (/Curiosity/.test(label)) return "curiosity";
  if (/Creative block/.test(label)) return "creative";
  if (/Date night/.test(label)) return "datenight";
  return null;
};

async function main() {
  const maedeEmail = process.env.MAEDE_EMAIL?.trim().toLowerCase() || null;
  const aliEmail = process.env.ALI_EMAIL?.trim().toLowerCase() || null;

  // Household
  let [hh] = await db.select().from(s.households).where(eq(s.households.name, "Maede & Ali"));
  if (!hh) [hh] = await db.insert(s.households).values({ name: "Maede & Ali" }).returning();

  // Users
  const upsertUser = async (slug: string, name: string, email: string | null, vision: typeof VISION | null) => {
    const [u] = await db.insert(s.users)
      .values({ slug, name, email, householdId: hh.id, vision })
      .onConflictDoUpdate({
        target: s.users.slug,
        set: { name, householdId: hh.id, ...(email ? { email } : {}), ...(vision ? { vision } : {}) },
      })
      .returning();
    return u;
  };
  const maede = await upsertUser("maede", "Maede", maedeEmail, VISION);
  // Sprint order Maede chose on 10 Dec 2026: Azure and evaluation are both top priority, so they alternate
  // after S1-S2, and S3-S5 follow. Only set if she hasn't changed the order in the app.
  if (!maede.settings?.roadmapSequence) {
    await db.update(s.users).set({ settings: { ...maede.settings, roadmapSequence: ROADMAP_SEQUENCE } }).where(eq(s.users.id, maede.id));
  }
  await upsertUser("ali", "Ali", aliEmail, null); // Ali starts with an empty wheel

  // Areas + habits
  const areaId: Record<string, number> = {};
  for (const [i, a] of plan.areas.entries()) {
    const role = a.role === "Push" ? "push" : a.role === "Steady" ? "steady" : "project";
    const values = {
      userId: maede.id, key: a.id, name: a.name, shortName: (a as { short?: string }).short ?? null,
      colour: a.col, role, roleLabel: a.role, scoreNow: a.now, scoreTarget: a.to,
      looksLike: a.looks, goal: a.goal, doneWhen: a.done, targets: a.targets,
      niceToHave: (a as { nice?: string[] }).nice ?? [], sort: i,
    } as const;
    const [row] = await db.insert(s.areas).values(values)
      .onConflictDoUpdate({ target: [s.areas.userId, s.areas.key], set: values })
      .returning();
    areaId[a.id] = row.id;
    await db.delete(s.habits).where(eq(s.habits.areaId, row.id));
    await db.insert(s.habits).values(a.habits.map((h, j) => ({ areaId: row.id, title: h, sort: j })));
  }

  // Score history: the plan's "now" scores, dated the day the plan was made (only if no history yet).
  for (const id of Object.values(areaId)) {
    await db.insert(s.areaScores).values({
      areaId: id, day: PLAN_DATE, score: plan.areas.find((a) => areaId[a.id] === id)!.now,
    }).onConflictDoNothing();
  }

  // Goals
  for (const [i, g] of GOALS.entries()) {
    const values = {
      userId: maede.id, areaId: areaId[g.area], key: g.key, title: g.title, type: g.type, period: g.period,
      targetMin: g.min ?? null, targetMax: g.max ?? null, unit: g.unit ?? null, dueDate: g.due ?? null,
      niceToHave: g.nice ?? false, sort: i, logKind: g.log ?? null, tapValue: g.tap ?? null,
    };
    await db.insert(s.goals).values(values)
      .onConflictDoUpdate({ target: [s.goals.userId, s.goals.key], set: values });
  }

  // Seasons
  for (const q of plan.seasons) {
    const values = { year: YEAR, quarter: q.q, name: q.name, theme: q.theme, months: q.months, colour: q.col };
    await db.insert(s.seasons).values(values)
      .onConflictDoUpdate({ target: [s.seasons.year, s.seasons.quarter], set: values });
  }

  // Items: only seeded once, so ticks survive re-runs.
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(s.items)
    .where(and(eq(s.items.userId, maede.id), eq(s.items.year, YEAR)));
  if (n === 0) {
    const seasonRows = plan.seasonItems.map((x, i) => ({
      userId: maede.id, year: YEAR, quarter: x.q, title: x.t,
      areaId: "a" in x && x.a ? areaId[x.a as string] : null, gate: "gate" in x && !!x.gate, sort: i,
    }));
    const monthRows = plan.months.flatMap((m) => m.x.map((t, i) => ({
      userId: maede.id, year: YEAR, quarter: m.q, month: MONTH_NUM[m.m], title: t, sort: i,
    })));
    await db.insert(s.items).values([...seasonRows, ...monthRows]);
  }

  // Month plans (household)
  for (const m of plan.months) {
    const values = {
      householdId: hh.id, year: YEAR, month: MONTH_NUM[m.m], name: m.name, quarter: m.q,
      gymTarget: m.gym, videoTarget: m.video, buffer: m.buf, invested: m.inv, travel: m.tf, japan: m.jp, how: m.how,
    };
    await db.insert(s.monthPlans).values(values)
      .onConflictDoUpdate({ target: [s.monthPlans.householdId, s.monthPlans.year, s.monthPlans.month], set: values });
  }

  // Trips (once)
  const [{ t }] = await db.select({ t: sql<number>`count(*)::int` }).from(s.trips).where(eq(s.trips.householdId, hh.id));
  if (t === 0) await db.insert(s.trips).values(TRIPS.map((x) => ({ ...x, householdId: hh.id, year: YEAR })));

  // Schedule (replace)
  await db.delete(s.scheduleBlocks).where(eq(s.scheduleBlocks.userId, maede.id));
  const days = week.days as Record<string, unknown>;
  const resolve = (d: string): { s: number; e: number; l: string; c: string }[] => {
    const v = days[d];
    if (Array.isArray(v)) return v;
    const m = /^same as (\w+)/.exec(String(v));
    if (!m) throw new Error(`Can't read week.json day ${d}`);
    return resolve(m[1]);
  };
  const blocks = Object.keys(WEEKDAY).flatMap((d) => resolve(d).map((b) => ({
    userId: maede.id, weekday: WEEKDAY[d], start: b.s, end: b.e, label: b.l, category: b.c, goalKey: blockGoal(b.l),
  })));
  // Thursday: once-a-month meetup note from week.json
  await db.insert(s.scheduleBlocks).values(blocks);

  // Q1 house budget (docs/context.md: finished by 31 March within €1,500)
  await db.insert(s.budgets).values({
    householdId: hh.id, pot: "house", title: "Q1 house budget", amount: 1500, from: `${YEAR}-01-01`, to: `${YEAR}-03-31`,
  }).onConflictDoNothing();

  // AI Engineering Roadmap: upsert plan fields, never touch progress (done flags, URLs).
  type Core = (typeof roadmap.sprints)[number];
  type T4 = (typeof roadmap.tier4)[number];
  const sprintRows: { key: string; order: number; tier: number; tierName: string; title: string; goal: string;
    project: Core["project"] | null; article: Core["article"] | null; projectHours: number; articleHours: number;
    parked: boolean; note: string | null; items: { key: string; label: string; hours: number | null; url: string | null }[] }[] = [
    ...roadmap.sprints.map((x: Core) => ({
      key: x.id, order: x.order, tier: x.tier, tierName: x.tierName, title: x.title, goal: x.goal,
      project: x.project, article: x.article, projectHours: x.project.hours ?? 8,
      articleHours: (x.article as { hours?: number }).hours ?? Math.max(0, x.hours - x.studyHours - (x.project.hours ?? 8)),
      parked: false, note: null,
      items: x.items.map((i) => ({ key: i.id, label: i.label, hours: i.hours, url: i.url ?? null })),
    })),
    ...roadmap.tier4.map((x: T4) => ({
      key: x.id, order: x.order, tier: x.tier, tierName: x.tierName, title: x.title, goal: x.goal,
      project: null, article: null, projectHours: x.projectHours, articleHours: x.articleHours,
      parked: x.parked, note: x.note,
      items: x.itemIds.map((id) => ({ key: id, label: id.replace(/-/g, " "), hours: null, url: null })),
    })),
  ];
  for (const r of sprintRows) {
    const { items: its, ...plan } = r;
    const [row] = await db.insert(s.roadmapSprints).values({ userId: maede.id, ...plan })
      .onConflictDoUpdate({ target: [s.roadmapSprints.userId, s.roadmapSprints.key], set: plan })
      .returning();
    for (const [j, it] of its.entries()) {
      await db.insert(s.roadmapItems).values({ sprintId: row.id, ...it, sort: j })
        .onConflictDoUpdate({ target: [s.roadmapItems.sprintId, s.roadmapItems.key], set: { label: it.label, hours: it.hours, url: it.url, sort: j } });
    }
  }

  console.log(`Seeded household ${hh.id}: Maede (${maedeEmail ?? "no email yet"}), Ali (${aliEmail ?? "no email yet"}); ` +
    `${plan.areas.length} areas, ${GOALS.length} goals, ${blocks.length} schedule blocks.`);
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
