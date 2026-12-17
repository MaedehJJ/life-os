import {
  pgTable, pgEnum, serial, text, integer, boolean, date, timestamp, jsonb, real, uniqueIndex, index,
} from "drizzle-orm/pg-core";

export const areaRole = pgEnum("area_role", ["push", "steady", "project"]);
export const goalType = pgEnum("goal_type", ["count", "range", "milestone", "boolean", "money"]);
export const goalPeriod = pgEnum("goal_period", ["day", "week", "month", "year"]);

export const households = pgTable("household", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
});

/** One row per person. clerk_id is linked on first sign-in by matching email. */
export const users = pgTable("app_user", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(), // "maede" | "ali"
  clerkId: text("clerk_id").unique(),
  email: text("email").unique(),
  name: text("name").notNull(),
  householdId: integer("household_id").notNull().references(() => households.id),
  timezone: text("timezone").notNull().default("Europe/Amsterdam"),
  /** Vision letter paragraphs + year stats for the Year view. Null = not written yet. */
  /** Per-person settings, e.g. roadmap tier order (open decision: evaluation before Azure). */
  settings: jsonb("settings").$type<{ roadmapTierOrder?: number[]; roadmapInterleave?: boolean; roadmapSequence?: string[]; sprintHoursPerWeek?: number; pythonSpread?: boolean; telegramChatId?: number; calendarIcsUrl?: string; moneyLearned?: string[]; dutchDone?: string[]; youtubeDone?: string[]; mcpRev?: number; ingestRev?: number; calRev?: number; kcalTarget?: number; proteinTarget?: number; trainingStart?: string; coachNotes?: { week: string; text: string; at: string }[]; healthAutoScore?: boolean }>().notNull().default({}),
  vision: jsonb("vision").$type<{ title: string; letter: string[]; sign: string; stats: [string, string][]; note?: string } | null>(),
});

export const areas = pgTable("area", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  key: text("key").notNull(), // stable slug, used in URLs
  name: text("name").notNull(),
  shortName: text("short_name"),
  colour: text("colour").notNull(),
  role: areaRole("role").notNull(),
  roleLabel: text("role_label").notNull(), // "Push", "Steady", "Q1 project"
  scoreNow: integer("score_now").notNull(),
  scoreTarget: integer("score_target").notNull(),
  looksLike: text("looks_like").notNull().default(""),
  goal: text("goal").notNull().default(""),
  doneWhen: text("done_when").notNull().default(""),
  targets: jsonb("targets").$type<string[]>().notNull().default([]),
  niceToHave: jsonb("nice_to_have").$type<string[]>().notNull().default([]),
  sort: integer("sort").notNull().default(0),
}, (t) => [uniqueIndex("area_user_key").on(t.userId, t.key)]);

export const habits = pgTable("habit", {
  id: serial("id").primaryKey(),
  areaId: integer("area_id").notNull().references(() => areas.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  schedule: text("schedule"), // free-form rule for now, e.g. "mon,wed,fri 07:00"
  sort: integer("sort").notNull().default(0),
});

/**
 * Goals are data. `key` lets the quick-log buttons find the right goal without hardcoding ids.
 * Progress is always derived from `log` rows for the current period; never stored here.
 */
export const goals = pgTable("goal", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  areaId: integer("area_id").notNull().references(() => areas.id, { onDelete: "cascade" }),
  key: text("key"),
  title: text("title").notNull(),
  type: goalType("type").notNull(),
  period: goalPeriod("period").notNull(),
  targetMin: real("target_min"),
  targetMax: real("target_max"),
  unit: text("unit"),
  dueDate: date("due_date"),
  niceToHave: boolean("nice_to_have").notNull().default(false),
  /** How Today logs it: tap = one tap (value from tapValue), minutes = minute presets, run = km + minutes. Null = not on Today. */
  logKind: text("log_kind").$type<"tap" | "minutes" | "run" | null>(),
  tapValue: real("tap_value"),
  active: boolean("active").notNull().default(true),
  /** Shared with the household: shows on the partner's Today/Week too, and logs from either person count. */
  shared: boolean("shared").notNull().default(false),
  sort: integer("sort").notNull().default(0),
}, (t) => [uniqueIndex("goal_user_key").on(t.userId, t.key)]);

/** run: value = km, meta = { minutes }. roadmap/curiosity: value = minutes. gym etc: value = 1. */
export const logs = pgTable("log", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  goalId: integer("goal_id").notNull().references(() => goals.id, { onDelete: "cascade" }),
  day: date("day").notNull(),
  value: real("value").notNull().default(1),
  meta: jsonb("meta").$type<Record<string, unknown>>(),
  note: text("note"),
  clientId: text("client_id").unique(), // idempotency key for offline-queued writes
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("log_user_day").on(t.userId, t.day)]);

/** Season items (quarter set) and month one-offs (month set). gate = checkpoint row. */
export const items = pgTable("item", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  areaId: integer("area_id").references(() => areas.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  year: integer("year").notNull(),
  quarter: integer("quarter"),
  month: integer("month"), // 1-12
  day: date("day"),
  gate: boolean("gate").notNull().default(false),
  done: boolean("done").notNull().default(false),
  doneAt: timestamp("done_at", { withTimezone: true }),
  sort: integer("sort").notNull().default(0),
});

export const seasons = pgTable("season", {
  id: serial("id").primaryKey(),
  year: integer("year").notNull(),
  quarter: integer("quarter").notNull(),
  name: text("name").notNull(),
  theme: text("theme").notNull(),
  months: text("months").notNull(),
  colour: text("colour").notNull(),
}, (t) => [uniqueIndex("season_year_q").on(t.year, t.quarter)]);

/** Planned month-end balances and per-month counter targets (shared by the household). */
export const monthPlans = pgTable("month_plan", {
  id: serial("id").primaryKey(),
  householdId: integer("household_id").notNull().references(() => households.id),
  year: integer("year").notNull(),
  month: integer("month").notNull(),
  name: text("name").notNull(),
  quarter: integer("quarter").notNull(),
  gymTarget: integer("gym_target").notNull(),
  videoTarget: integer("video_target").notNull(),
  buffer: integer("buffer").notNull(),
  invested: integer("invested").notNull(),
  travel: integer("travel").notNull(),
  japan: integer("japan").notNull(),
  how: text("how").notNull(),
}, (t) => [uniqueIndex("month_plan_hh_ym").on(t.householdId, t.year, t.month)]);

export const monthActuals = pgTable("month_actual", {
  id: serial("id").primaryKey(),
  householdId: integer("household_id").notNull().references(() => households.id),
  year: integer("year").notNull(),
  month: integer("month").notNull(),
  total: integer("total"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("month_actual_hh_ym").on(t.householdId, t.year, t.month)]);

export const trips = pgTable("trip", {
  id: serial("id").primaryKey(),
  householdId: integer("household_id").notNull().references(() => households.id),
  title: text("title").notNull(),
  country: text("country"),
  year: integer("year").notNull(),
  month: integer("month").notNull(),
  estCost: integer("est_cost"),
  actualCost: integer("actual_cost"),
  leaveDays: real("leave_days"),
  status: text("status").notNull().default("planned"),
});

export const scheduleBlocks = pgTable("schedule_block", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  weekday: integer("weekday").notNull(), // 1 = Mon … 7 = Sun
  start: real("start").notNull(), // decimal hours
  end: real("end").notNull(),
  label: text("label").notNull(),
  category: text("category").notNull(),
  /** Which quick-log goal this block maps to (e.g. "gym"), so Today can put the button inline. */
  goalKey: text("goal_key"),
});

/** Claude's quarterly review draft (scheduled task or in-app button). Kept apart from what the person writes. */
export type AiReview = {
  /** lesson = "looking back: what held, what slipped" (key kept for stored data) */
  headline: string; lesson: string; joy: string; adjust: string; notes: string;
  areas: { key: string; score: number; why: string }[]; generatedAt: string; source: "task" | "api";
};

/** periodType: week | month | quarter. day = period start. data holds structured answers. */
export const reviews = pgTable("review", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  periodType: text("period_type").notNull(),
  day: date("day").notNull(),
  notes: text("notes"),
  data: jsonb("data").$type<{ nonNegotiables?: string[]; joy?: string; adjust?: string; wins?: string; lesson?: string; ai?: AiReview }>(),
  wheelScores: jsonb("wheel_scores").$type<Record<string, number>>(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("review_user_period_day").on(t.userId, t.periodType, t.day)]);

/** Every re-score of an area, so the wheel has a history. area.score_now holds the latest. */
export const areaScores = pgTable("area_score", {
  id: serial("id").primaryKey(),
  areaId: integer("area_id").notNull().references(() => areas.id, { onDelete: "cascade" }),
  day: date("day").notNull(),
  score: integer("score").notNull(),
}, (t) => [uniqueIndex("area_score_area_day").on(t.areaId, t.day)]);

/* ---- AI Engineering Roadmap ---- */
export const roadmapSprints = pgTable("roadmap_sprint", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  key: text("key").notNull(), // "s1", "b1"
  order: integer("order").notNull(), // original order within the plan
  tier: integer("tier").notNull(),
  tierName: text("tier_name").notNull(),
  title: text("title").notNull(),
  goal: text("goal").notNull().default(""),
  project: jsonb("project").$type<{ repo?: string; title?: string; detail?: string; deliverable?: string; acceptance?: string[] } | null>(),
  article: jsonb("article").$type<{ title?: string; angle?: string; detail?: string; acceptance?: string[] } | null>(),
  projectHours: real("project_hours").notNull().default(8),
  articleHours: real("article_hours").notNull().default(3),
  projectDone: boolean("project_done").notNull().default(false),
  projectUrl: text("project_url"),
  articleDone: boolean("article_done").notNull().default(false),
  articleUrl: text("article_url"),
  parked: boolean("parked").notNull().default(false),
  note: text("note"),
  /** Tier 4 items have no hours in the seed; this is the plan's study estimate for them. */
  studyHoursOverride: real("study_hours_override"),
}, (t) => [uniqueIndex("roadmap_sprint_user_key").on(t.userId, t.key)]);

export const roadmapItems = pgTable("roadmap_item", {
  id: serial("id").primaryKey(),
  sprintId: integer("sprint_id").notNull().references(() => roadmapSprints.id, { onDelete: "cascade" }),
  key: text("key").notNull(),
  label: text("label").notNull(),
  hours: real("hours"),
  url: text("url"),
  done: boolean("done").notNull().default(false),
  doneAt: timestamp("done_at", { withTimezone: true }),
  sort: integer("sort").notNull().default(0),
}, (t) => [uniqueIndex("roadmap_item_sprint_key").on(t.sprintId, t.key)]);

/** Weekly radar: one tool tried on a real task, with a verdict. */
export const radarEntries = pgTable("radar_entry", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  day: date("day").notNull(),
  tool: text("tool").notNull(),
  verdict: text("verdict").$type<"adopt" | "watch" | "skip">().notNull(),
  note: text("note"),
});

/* ---- Money ---- */
/** Real spending/saving entries against a pot, e.g. Q1 house budget purchases. */
export const moneyEntries = pgTable("money_entry", {
  id: serial("id").primaryKey(),
  householdId: integer("household_id").notNull().references(() => households.id),
  pot: text("pot").notNull(), // "house" | "travel" | other
  day: date("day").notNull(),
  amount: integer("amount").notNull(), // euros, positive = spent
  note: text("note"),
  createdBy: integer("created_by").references(() => users.id),
});

/** Household-level budgets (e.g. house Q1 €1,500). */
export const budgets = pgTable("budget", {
  id: serial("id").primaryKey(),
  householdId: integer("household_id").notNull().references(() => households.id),
  pot: text("pot").notNull(),
  title: text("title").notNull(),
  amount: integer("amount").notNull(),
  from: date("from").notNull(),
  to: date("to").notNull(),
}, (t) => [uniqueIndex("budget_hh_pot_from").on(t.householdId, t.pot, t.from)]);

export type User = typeof users.$inferSelect;
export type Area = typeof areas.$inferSelect;
export type Goal = typeof goals.$inferSelect;
export type Log = typeof logs.$inferSelect;
export type Item = typeof items.$inferSelect;
export type MonthPlan = typeof monthPlans.$inferSelect;
export type Sprint = typeof roadmapSprints.$inferSelect;
export type RoadmapItem = typeof roadmapItems.$inferSelect;

/* ---- Room for the email digest (backlog: project files backlog/email-control-panel.md). Unused in stage 1. ---- */

/** One digest per user per day, written by a scheduled run via a secret-guarded ingest route. */
export const emailDigests = pgTable("email_digest", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  day: date("day").notNull(),
  summaryMd: text("summary_md").notNull(),
  newsletters: jsonb("newsletters").$type<unknown[]>().notNull().default([]),
  threadRefs: jsonb("thread_refs").$type<{ id: string; url?: string; subject?: string }[]>().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("email_digest_user_day").on(t.userId, t.day)]);

/** Loose to-dos, typed by hand or coming from email. */
export const tasks = pgTable("task", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  areaId: integer("area_id").references(() => areas.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  due: date("due"),
  done: boolean("done").notNull().default(false),
  source: text("source").notNull().default("manual"), // manual | email
  sourceUrl: text("source_url"),
  sourceRef: text("source_ref").unique(), // e.g. Gmail thread id, for idempotent ingest
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ---- Health: food log (photo → calorie estimate by a Claude scheduled task) and body measurements ---- */

export type FoodItem = { name: string; grams?: number; kcal: number; protein?: number };

/**
 * One meal or snack. status: pending (waiting for the Claude task), estimated (filled by the task),
 * manual (numbers typed or corrected by the person). photo = resized JPEG data URL, dropped once estimated;
 * thumb stays for the list.
 */
export const foodEntries = pgTable("food_entry", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  day: date("day").notNull(),
  meal: text("meal").$type<"breakfast" | "lunch" | "dinner" | "snack">().notNull(),
  note: text("note"),
  photo: text("photo"),
  thumb: text("thumb"),
  status: text("status").$type<"pending" | "estimated" | "manual">().notNull().default("pending"),
  kcal: integer("kcal"),
  proteinG: real("protein_g"),
  carbsG: real("carbs_g"),
  fatG: real("fat_g"),
  items: jsonb("items").$type<FoodItem[]>(),
  confidence: text("confidence").$type<"low" | "medium" | "high">(),
  aiNote: text("ai_note"),
  estimatedAt: timestamp("estimated_at", { withTimezone: true }),
  clientId: text("client_id").unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("food_user_day").on(t.userId, t.day), index("food_status").on(t.status)]);

/** Morning weight and weekly waist, one row per person per day. */
export const bodyMeasures = pgTable("body_measure", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  day: date("day").notNull(),
  weightKg: real("weight_kg"),
  waistCm: real("waist_cm"),
  hipsCm: real("hips_cm"),
}, (t) => [uniqueIndex("body_measure_user_day").on(t.userId, t.day)]);

export type FoodEntry = typeof foodEntries.$inferSelect;
export type BodyMeasure = typeof bodyMeasures.$inferSelect;

/** Monthly progress photos (front and side), resized on the phone. Private: served only to their owner. */
export const progressPhotos = pgTable("progress_photo", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  day: date("day").notNull(),
  pose: text("pose").$type<"front" | "side">().notNull(),
  photo: text("photo").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("progress_photo_user_day").on(t.userId, t.day)]);
export type ProgressPhoto = typeof progressPhotos.$inferSelect;
/* ---- Hobby lab: hobbies to experiment with, and the sessions spent on them ---- */

export type HobbyStatus = "someday" | "trying" | "hooked" | "paused" | "dropped";

/**
 * A hobby is an experiment: it starts on the Someday shelf, moves to Trying, and after `tries`
 * sessions gets a verdict (hooked, paused or dropped). `lesson` = what she learned, kept when dropped.
 */
export const hobbies = pgTable("hobby", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  emoji: text("emoji").notNull().default("✨"),
  colour: text("colour").notNull().default("#e3a72f"),
  /** move | make | taste | explore | express | reflect (src/lib/hobby-ideas.ts); null for her own. */
  cluster: text("cluster"),
  status: text("status").$type<HobbyStatus>().notNull().default("someday"),
  why: text("why"),
  firstStep: text("first_step"),
  needs: text("needs"),
  tries: integer("tries").notNull().default(3),
  lesson: text("lesson"),
  sort: integer("sort").notNull().default(0),
  statusAt: timestamp("status_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("hobby_user").on(t.userId), uniqueIndex("hobby_user_name").on(t.userId, t.name)]);

/** One go at a hobby: minutes spent and how much fun it was (joy 1–5). */
export const hobbySessions = pgTable("hobby_session", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  hobbyId: integer("hobby_id").notNull().references(() => hobbies.id, { onDelete: "cascade" }),
  day: date("day").notNull(),
  minutes: integer("minutes").notNull(),
  joy: integer("joy").notNull(),
  note: text("note"),
  clientId: text("client_id").unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("hobby_session_user_day").on(t.userId, t.day)]);

export type Hobby = typeof hobbies.$inferSelect;
export type HobbySession = typeof hobbySessions.$inferSelect;

/* ---- YouTube: the video pipeline (Idea → Script → Film → Edit → Published) ---- */

/**
 * One video, from a one-line idea to published. Moving a video to "published" logs 1 on the `video` goal
 * (so the Month checklist and the year's 12-video goal fill); `logId` points at that log so moving it back,
 * or deleting the video, removes the log again.
 */
export const videos = pgTable("video", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  stage: text("stage").$type<"idea" | "script" | "film" | "edit" | "published">().notNull().default("idea"),
  /** travel | life | books | update | slow | city | other (src/lib/youtube-plan.ts) */
  kind: text("kind"),
  note: text("note"),
  url: text("url"),
  publishedOn: date("published_on"),
  logId: integer("log_id").references(() => logs.id, { onDelete: "set null" }),
  clientId: text("client_id").unique(),
  stageAt: timestamp("stage_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("video_user").on(t.userId)]);
export type Video = typeof videos.$inferSelect;
