import { and, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { str, isISODate, num, slugify } from "@/lib/api";

const TYPES = ["count", "range", "milestone", "boolean", "money"] as const;
const PERIODS = ["day", "week", "month", "year"] as const;
const KINDS = ["tap", "minutes", "run"] as const;

/** Validate a goal body. `full` = creating (title/area/type/period required). */
export async function parseGoal(userId: number, b: Record<string, unknown> | null, full: boolean) {
  if (!b) return { error: "body required" } as const;
  const v: Partial<typeof s.goals.$inferInsert> = {};
  if (full || b.title !== undefined) { const t = str(b.title, 120); if (!t) return { error: "title required" } as const; v.title = t; }
  if (full || b.areaId !== undefined) {
    const id = Number(b.areaId);
    const [a] = Number.isInteger(id) ? await db.select().from(s.areas).where(and(eq(s.areas.id, id), eq(s.areas.userId, userId))) : [];
    if (!a) return { error: "area required" } as const;
    v.areaId = a.id;
  }
  if (full || b.type !== undefined) { if (!TYPES.includes(b.type as never)) return { error: "bad type" } as const; v.type = b.type as never; }
  if (full || b.period !== undefined) { if (!PERIODS.includes(b.period as never)) return { error: "bad period" } as const; v.period = b.period as never; }
  for (const [k, col] of [["targetMin", "targetMin"], ["targetMax", "targetMax"], ["tapValue", "tapValue"]] as const) {
    if (b[k] !== undefined) { const n = b[k] === null || b[k] === "" ? null : num(b[k]); if (b[k] !== null && b[k] !== "" && n == null) return { error: `${k} must be a number` } as const; v[col] = n; }
  }
  if (v.targetMin != null && v.targetMax != null && v.targetMax < v.targetMin) return { error: "max below min" } as const;
  if (b.unit !== undefined) v.unit = str(b.unit, 20) || null;
  if (b.dueDate !== undefined) v.dueDate = isISODate(b.dueDate) ? b.dueDate : null;
  if (b.niceToHave !== undefined) v.niceToHave = !!b.niceToHave;
  if (b.active !== undefined) v.active = !!b.active;
  if (b.logKind !== undefined) v.logKind = KINDS.includes(b.logKind as never) ? (b.logKind as never) : null;
  if (full) {
    // Stable key so the goal can be logged from Today and the API.
    let key = slugify(String(v.title));
    const taken = await db.select({ key: s.goals.key }).from(s.goals).where(eq(s.goals.userId, userId));
    for (let i = 2; taken.some((t) => t.key === key); i++) key = `${slugify(String(v.title))}-${i}`;
    v.key = key;
  }
  return { values: v } as const;
}
