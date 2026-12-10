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
  active: boolean("active").notNull().default(true),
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

export const reviews = pgTable("review", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  periodType: text("period_type").notNull(),
  day: date("day").notNull(),
  notes: text("notes"),
  wheelScores: jsonb("wheel_scores").$type<Record<string, number>>(),
});

export type User = typeof users.$inferSelect;
export type Area = typeof areas.$inferSelect;
export type Goal = typeof goals.$inferSelect;
export type Log = typeof logs.$inferSelect;
export type Item = typeof items.$inferSelect;
export type MonthPlan = typeof monthPlans.$inferSelect;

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
