import "server-only";
import { and, desc, eq, gte, inArray } from "drizzle-orm";
import { db, schema as s } from "@/db";
import type { User } from "@/db/schema";
import { addDays, weekRange, weekday } from "./dates";
import { bandOf } from "./bands";
import { DEFAULT_START, WEEKS, dayPlan, type DayPlan } from "./training-plan";

export type SetLog = { kg?: number | null; reps?: number | null };
export type GymMeta = { session?: "A" | "B"; week?: number; sets?: Record<string, SetLog[]>; effort?: number; pain?: number; painWhere?: string; notes?: string; minutes?: number };
export type RunMeta = { minutes?: number; week?: number; effort?: number; pain?: number; painWhere?: string; notes?: string; plan?: string; track?: [number, number, number][]; gpsKm?: number; kmUnknown?: boolean };

export const trainingStart = (me: User) => me.settings?.trainingStart ?? DEFAULT_START;

/** Week 1..12 of the block (0 = not started yet, 13+ = finished). Week starts on the Monday of the start date. */
export function blockWeek(me: User, day: string) {
  const start = weekRange(trainingStart(me))[0];
  const diff = Math.floor((Date.parse(day) - Date.parse(start)) / 864e5);
  return diff < 0 ? 0 : Math.floor(diff / 7) + 1;
}
export const planWeek = (w: number) => Math.min(WEEKS, Math.max(1, w));

/** Weekly bands for the training habits, read from the goals (Areas and goals), so every screen shows the same target. */
export async function habitBands(me: User) {
  const gs = await db.select({ key: s.goals.key, targetMin: s.goals.targetMin, targetMax: s.goals.targetMax }).from(s.goals)
    .where(and(eq(s.goals.userId, me.id), inArray(s.goals.key, ["gym", "run", "mobility"])));
  const g = (k: string) => gs.find((x) => x.key === k);
  return {
    gym: bandOf(g("gym"), { min: 2, max: 2 }),
    run: bandOf(g("run"), { min: 2, max: 2 }),
    mobility: bandOf(g("mobility"), { min: 5, max: 7 }),
  };
}

async function goalIds(me: User) {
  const gs = await db.select({ id: s.goals.id, key: s.goals.key }).from(s.goals)
    .where(and(eq(s.goals.userId, me.id), inArray(s.goals.key, ["gym", "run", "mobility"])));
  const id = (k: string) => gs.find((g) => g.key === k)?.id;
  return { gym: id("gym"), run: id("run"), mobility: id("mobility") };
}

export async function recentTraining(me: User, since: string) {
  const ids = await goalIds(me);
  const want = [ids.gym, ids.run, ids.mobility].filter((x): x is number => !!x);
  if (!want.length) return { gym: [], runs: [], mobility: [] as string[] };
  const rows = await db.select().from(s.logs)
    .where(and(eq(s.logs.userId, me.id), inArray(s.logs.goalId, want), gte(s.logs.day, since))).orderBy(desc(s.logs.day), desc(s.logs.createdAt));
  return {
    gym: rows.filter((r) => r.goalId === ids.gym).map((r) => ({ id: r.id, day: r.day, meta: (r.meta ?? {}) as GymMeta })),
    runs: rows.filter((r) => r.goalId === ids.run).map((r) => ({ id: r.id, day: r.day, km: r.value, meta: (r.meta ?? {}) as RunMeta })),
    /** Days with the 10-minute mobility routine done (a `mobility` goal log per day). */
    mobility: [...new Set(rows.filter((r) => r.goalId === ids.mobility).map((r) => r.day))],
  };
}

/** Last logged sets per exercise key (from the newest gym log that has it), to pre-fill weights. */
export async function lastSets(me: User): Promise<Record<string, { day: string; sets: SetLog[] }>> {
  const { gym } = await recentTraining(me, "2000-01-01");
  const out: Record<string, { day: string; sets: SetLog[] }> = {};
  for (const g of gym) for (const [k, v] of Object.entries(g.meta.sets ?? {})) if (!out[k] && v?.some((x) => x.kg != null || x.reps != null)) out[k] = { day: g.day, sets: v };
  return out;
}

export type WeekDay = { day: string; weekday: number; plan: DayPlan; done: { gym: boolean; run: boolean; mobility: boolean } };

export async function thisWeek(me: User, today: string) {
  const [mon] = weekRange(today);
  const week = blockWeek(me, today);
  const t = await recentTraining(me, mon);
  const mob = new Set(t.mobility);
  const days: WeekDay[] = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(mon, i);
    return {
      day, weekday: weekday(day), plan: dayPlan(planWeek(week || 1), weekday(day)),
      done: { gym: t.gym.some((g) => g.day === day), run: t.runs.some((r) => r.day === day), mobility: mob.has(day) },
    };
  });
  return { week, days, gymCount: t.gym.length, runCount: t.runs.length, mobilityCount: days.filter((d) => d.done.mobility).length };
}
