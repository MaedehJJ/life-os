/** Pure goal maths (no DB), shared by Today, Week, Month, Progress and the bot, and unit-tested. */

/** Minute goals add up their values; everything else counts log rows (one gym session = one row). */
export const measure = (g: { unit: string | null }) => (g.unit === "min" ? "sum" : "count");
