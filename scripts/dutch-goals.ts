import type { Goal } from "../src/db/schema";

export type SeedGoal = {
  key: string; area: string; title: string; type: Goal["type"]; period: Goal["period"];
  min?: number; max?: number; unit?: string; due?: string; nice?: boolean;
  log?: "tap" | "minutes" | "run"; tap?: number;
};

/**
 * Dutch, added 11 Dec 2026; resized 17 Dec 2026 (plan review): Dutch is a small, steady habit, two 1-hour slots
 * a week (Tue 19:00 course, Sat 14:00 out loud) + Duolingo at bedtime. Over ~44 weeks at 85% that's ~77 h from
 * the slots, ~110 h with Duolingo most nights, so A1 (~100 h, see /dutch) lands around November.
 */
export const DUTCH_GOALS: SeedGoal[] = [
  { key: "dutch", area: "dutch", title: "Dutch study", type: "count", period: "week", min: 120, unit: "min", log: "minutes", tap: 60 },
  { key: "duolingo", area: "dutch", title: "Duolingo, every night", type: "count", period: "week", min: 7, unit: "nights", log: "tap", tap: 1 },
  { key: "dutchA1", area: "dutch", title: "Reach A1 (about 100 study hours)", type: "milestone", period: "year", due: "2027-12-31" },
];
