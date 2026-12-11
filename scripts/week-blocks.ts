import week from "../seed/week.json";

export const WEEKDAY: Record<string, number> = { mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6, sun: 7 };

/** Which goal a schedule block logs to (Today's inline "Log" button). */
export const blockGoal = (label: string): string | null => {
  if (/^Run\b/.test(label)) return "run";
  if (/^Gym\b/.test(label)) return "gym";
  if (/Roadmap/.test(label)) return "roadmap";
  if (/Curiosity/.test(label)) return "curiosity";
  if (/Creative block/.test(label)) return "creative";
  if (/Date night/.test(label)) return "datenight";
  if (/^Duolingo/.test(label)) return "duolingo";
  if (/^Dutch/.test(label)) return "dutch";
  return null;
};

/** seed/week.json as schedule_block rows for one user ("same as mon" days resolved). */
export function weekBlocks(userId: number) {
  const days = week.days as Record<string, unknown>;
  const resolve = (d: string): { s: number; e: number; l: string; c: string }[] => {
    const v = days[d];
    if (Array.isArray(v)) return v;
    const m = /^same as (\w+)/.exec(String(v));
    if (!m) throw new Error(`Can't read week.json day ${d}`);
    return resolve(m[1]);
  };
  return Object.keys(WEEKDAY).flatMap((d) => resolve(d).map((b) => ({
    userId, weekday: WEEKDAY[d], start: b.s, end: b.e, label: b.l, category: b.c, goalKey: blockGoal(b.l),
  })));
}
