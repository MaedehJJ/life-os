import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import type { User } from "@/db/schema";
import { goalByKey } from "./data";
import { todayISO } from "./dates";
import { getRoadmap } from "./roadmap";
import { currentStage } from "./dutch-plan";

/** Shared by the app's /api/logs and the Telegram bot. Idempotent on clientId. */
export async function createLog(me: User, input: { goalKey: string; value?: number | null; meta?: Record<string, unknown> | null; day?: string; clientId?: string | null }) {
  const goal = await goalByKey(me, input.goalKey);
  if (!goal) return { error: "Unknown goal" as const };
  const day = input.day ?? todayISO(me.timezone);
  const value = input.value ?? 1;
  if (!(value >= 0 && value <= 10000)) return { error: "value out of range" as const };
  let meta = input.meta ?? null;
  // Study minutes count toward the current sprint unless the client named one.
  if (goal.key === "roadmap" && goal.userId === me.id && !meta?.sprint) {
    const { current } = await getRoadmap(me);
    if (current) meta = { ...(meta ?? {}), sprint: current.key };
  }
  // Dutch minutes count toward the current Dutch roadmap stage.
  if (goal.key === "dutch" && goal.userId === me.id && !meta?.stage) {
    const st = currentStage(me.settings?.dutchDone ?? []);
    if (st) meta = { ...(meta ?? {}), stage: st.key };
  }
  const [row] = await db.insert(s.logs)
    .values({ userId: me.id, goalId: goal.id, day, value, meta, clientId: input.clientId ?? null })
    .onConflictDoNothing({ target: s.logs.clientId })
    .returning();
  return { goal, log: row ?? null };
}

/** Delete the newest log of today (any goal). Returns what was removed. */
export async function undoLastToday(me: User) {
  const day = todayISO(me.timezone);
  const [last] = await db.select({ id: s.logs.id, title: s.goals.title, value: s.logs.value, unit: s.goals.unit }).from(s.logs)
    .innerJoin(s.goals, eq(s.logs.goalId, s.goals.id))
    .where(and(eq(s.logs.userId, me.id), eq(s.logs.day, day)))
    .orderBy(desc(s.logs.createdAt)).limit(1);
  if (last) await db.delete(s.logs).where(eq(s.logs.id, last.id));
  return last ?? null;
}
