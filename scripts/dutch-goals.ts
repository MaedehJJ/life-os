import type { Goal } from "../src/db/schema";

export type SeedGoal = {
  key: string; area: string; title: string; type: Goal["type"]; period: Goal["period"];
  min?: number; max?: number; unit?: string; due?: string; nice?: boolean;
  log?: "tap" | "minutes" | "run"; tap?: number;
};

/**
 * Dutch, added 11 Dec 2026 (Maede: total beginner, ~3 h a week + nightly Duolingo).
 * 3 h = four 30-min evening sessions + one Saturday hour (seed/week.json). The range starts at 2.5 h so the
 * monthly Thursday meetup or one missed evening still counts as a good week. Duolingo is counted in nights,
 * not minutes, and isn't part of the 3 h. A1 ≈ 80–120 study hours, so ~100 h by the end of September at
 * this pace (trip weeks off); A2 (≈180–250 h) is a 2028 milestone.
 */
export const DUTCH_GOALS: SeedGoal[] = [
  { key: "dutch", area: "dutch", title: "Dutch study", type: "range", period: "week", min: 150, max: 210, unit: "min", log: "minutes", tap: 30 },
  { key: "duolingo", area: "dutch", title: "Duolingo, every night", type: "count", period: "week", min: 7, unit: "nights", log: "tap", tap: 1 },
  { key: "dutchA1", area: "dutch", title: "Reach A1 (about 100 study hours)", type: "milestone", period: "year", due: "2027-09-30" },
];
