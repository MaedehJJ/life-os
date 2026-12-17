/** A weekly target band from a goal (min..max). Pure, so it's unit-tested. */
export type Band = { min: number; max: number };

/** "2–3" or "3" (no max, or max equal to min). */
export const bandLabel = (b: Band) => (b.max > b.min ? `${b.min}–${b.max}` : `${b.min}`);

/** Score 0..1 for a weekly average: reaching the band's lower end counts as full, the upper end is flexibility. */
export const bandScore = (perWeek: number, b: Band) => (b.min > 0 ? Math.min(1, Math.max(0, perWeek / b.min)) : 1);

/** Band from a goal's target_min/target_max, falling back when the goal is missing or has no target. */
export function bandOf(goal: { targetMin: number | null; targetMax: number | null } | undefined, fallback: Band): Band {
  if (goal?.targetMin == null) return fallback;
  const min = goal.targetMin;
  return { min, max: Math.max(min, goal.targetMax ?? min) };
}
