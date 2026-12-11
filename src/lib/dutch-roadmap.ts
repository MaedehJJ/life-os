import "server-only";
import { and, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import type { User } from "@/db/schema";
import { addDays, todayISO } from "./dates";
import { DUTCH_STAGES, DUTCH_START, currentStage, stageHours, type DutchStage } from "./dutch-plan";

export type DutchStageView = DutchStage & {
  hours: number; loggedMinutes: number; stepsDone: number; taskDone: boolean;
  status: "done" | "current" | "next"; forecastEnd: string | null;
  doneKeys: string[];
};

/** Stages with ticks (users.settings.dutchDone), logged minutes per stage and a forecast at the weekly pace. */
export async function getDutchRoadmap(me: User) {
  const done = new Set(me.settings?.dutchDone ?? []);
  const [goal] = await db.select().from(s.goals).where(and(eq(s.goals.userId, me.id), eq(s.goals.key, "dutch")));
  const logs = goal ? await db.select({ value: s.logs.value, meta: s.logs.meta, day: s.logs.day }).from(s.logs)
    .where(and(eq(s.logs.userId, me.id), eq(s.logs.goalId, goal.id))) : [];
  const byStage = new Map<string, number>();
  for (const l of logs) {
    const k = (l.meta as { stage?: string } | null)?.stage;
    if (k) byStage.set(k, (byStage.get(k) ?? 0) + l.value);
  }
  const totalMinutes = logs.reduce((a, l) => a + l.value, 0);
  // Pace: the middle of the weekly goal's range (150–210 min → 3 h), so editing the goal reflows the dates.
  const pace = goal?.targetMin ? ((goal.targetMin + (goal.targetMax ?? goal.targetMin)) / 2) / 60 : 3;
  // Realistic, not ideal: six trips, holidays and sick weeks cost about one week in seven.
  const effective = pace * (6 / 7);

  const cur = currentStage(done);
  const today = todayISO(me.timezone);
  let cursor = today < DUTCH_START ? DUTCH_START : today;
  let seenCurrent = false;
  const stages: DutchStageView[] = DUTCH_STAGES.map((st) => {
    const hours = stageHours(st);
    const loggedMinutes = byStage.get(st.key) ?? 0;
    const stepsDone = st.steps.filter((x) => done.has(x.key)).length;
    const taskDone = done.has(st.task.key);
    const isCurrent = cur?.key === st.key;
    if (isCurrent) seenCurrent = true;
    const status = !seenCurrent ? "done" : isCurrent ? "current" : "next";
    let forecastEnd: string | null = null;
    if (status !== "done") {
      // Remaining: planned minus logged on this stage; a stage that's over its hours but not ticked off gets one more hour.
      const left = Math.max(hours - loggedMinutes / 60, 1);
      cursor = addDays(cursor, Math.ceil((left / effective) * 7));
      forecastEnd = cursor;
    }
    return { ...st, hours, loggedMinutes, stepsDone, taskDone, status, forecastEnd, doneKeys: [...st.steps.map((x) => x.key), st.task.key].filter((k) => done.has(k)) };
  });
  const a1 = stages.filter((x) => x.level === "A1");
  return {
    stages, current: stages.find((x) => x.status === "current") ?? null, pace, totalMinutes,
    a1End: a1.every((x) => x.status === "done") ? "done" : a1[a1.length - 1].forecastEnd,
    a2End: stages.every((x) => x.status === "done") ? "done" : stages[stages.length - 1].forecastEnd,
  };
}
