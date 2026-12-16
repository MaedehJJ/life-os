import "server-only";
import { and, asc, desc, eq, gte, lte, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import type { FoodEntry, FoodItem, User } from "@/db/schema";
import { addDays, weekRange } from "./dates";

/** Agreed with Maede on 16 Dec 2026: ~0.5 kg a week, so ~1,750 kcal and 110–130 g protein. Editable on /health. */
export const DEFAULT_KCAL = 1750;
export const DEFAULT_PROTEIN = 120;

export const MEALS = ["breakfast", "lunch", "dinner", "snack"] as const;
export type Meal = (typeof MEALS)[number];

export function targets(me: User) {
  return { kcal: me.settings?.kcalTarget ?? DEFAULT_KCAL, protein: me.settings?.proteinTarget ?? DEFAULT_PROTEIN };
}

/** Entries without photo bytes (the page only needs the thumbnail). */
const listCols = {
  id: s.foodEntries.id, day: s.foodEntries.day, meal: s.foodEntries.meal, note: s.foodEntries.note, thumb: s.foodEntries.thumb,
  status: s.foodEntries.status, kcal: s.foodEntries.kcal, proteinG: s.foodEntries.proteinG, carbsG: s.foodEntries.carbsG,
  fatG: s.foodEntries.fatG, items: s.foodEntries.items, confidence: s.foodEntries.confidence, aiNote: s.foodEntries.aiNote,
  createdAt: s.foodEntries.createdAt,
};
export type FoodRow = Pick<FoodEntry, keyof typeof listCols>;

/** withThumbs: today's list shows photos; week totals don't need ~30 KB per meal. */
export async function foodBetween(me: User, from: string, to: string, withThumbs = false): Promise<FoodRow[]> {
  const cols = withThumbs ? listCols : { ...listCols, thumb: sql<string | null>`null` };
  return db.select(cols).from(s.foodEntries)
    .where(and(eq(s.foodEntries.userId, me.id), gte(s.foodEntries.day, from), lte(s.foodEntries.day, to)))
    .orderBy(asc(s.foodEntries.day), asc(s.foodEntries.createdAt));
}

export function sumDay(rows: Pick<FoodRow, "kcal" | "proteinG" | "status">[]) {
  return {
    kcal: rows.reduce((a, r) => a + (r.kcal ?? 0), 0),
    protein: Math.round(rows.reduce((a, r) => a + (r.proteinG ?? 0), 0)),
    pending: rows.filter((r) => r.status === "pending").length,
  };
}

export function measuresSince(me: User, from: string) {
  return db.select().from(s.bodyMeasures)
    .where(and(eq(s.bodyMeasures.userId, me.id), gte(s.bodyMeasures.day, from)))
    .orderBy(asc(s.bodyMeasures.day));
}

/** Weekly (Mon–Sun) average of morning weights: day-to-day water swings of 1–2 kg are noise. */
export function weeklyWeights(rows: { day: string; weightKg: number | null }[]) {
  const by = new Map<string, number[]>();
  for (const r of rows) if (r.weightKg != null) {
    const w = weekRange(r.day)[0];
    by.set(w, [...(by.get(w) ?? []), r.weightKg]);
  }
  return [...by.entries()].sort(([a], [b]) => a.localeCompare(b))
    .map(([week, v]) => ({ week, avg: Math.round((v.reduce((a, x) => a + x, 0) / v.length) * 10) / 10, n: v.length }));
}

/** Gym and run logs from the existing goals, so training shows next to food without logging twice. */
export async function training(me: User, from: string, to: string) {
  const gs = await db.select().from(s.goals).where(eq(s.goals.userId, me.id));
  const ids = (k: string) => gs.find((g) => g.key === k)?.id;
  const get = (id?: number) => id
    ? db.select().from(s.logs).where(and(eq(s.logs.goalId, id), gte(s.logs.day, from), lte(s.logs.day, to))).orderBy(desc(s.logs.day))
    : Promise.resolve([]);
  const [gym, runs] = await Promise.all([get(ids("gym")), get(ids("run"))]);
  return {
    gym: gym.map((l) => l.day),
    runs: runs.map((l) => ({ day: l.day, km: l.value, minutes: Number((l.meta as { minutes?: number } | null)?.minutes) || null })),
  };
}

/* ---------- validation shared by the page API and the ingest API ---------- */

export const isMeal = (v: unknown): v is Meal => typeof v === "string" && (MEALS as readonly string[]).includes(v);

/** Resized on the phone before upload; these caps keep a year of photos well inside the Neon free tier. */
export const PHOTO_MAX = 700_000; // chars of data URL (~520 KB JPEG)
export const THUMB_MAX = 60_000;
export const isJpegDataUrl = (v: unknown, max: number): v is string =>
  typeof v === "string" && v.length <= max && /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(v);

const n = (v: unknown, lo: number, hi: number) => (typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi ? v : null);

export function parseItems(v: unknown): FoodItem[] | null {
  if (!Array.isArray(v)) return null;
  return v.slice(0, 20).flatMap((x) => {
    if (!x || typeof x !== "object") return [];
    const o = x as Record<string, unknown>;
    const name = typeof o.name === "string" ? o.name.trim().slice(0, 80) : "";
    const kcal = n(o.kcal, 0, 3000);
    if (!name || kcal == null) return [];
    const grams = n(o.grams, 0, 3000), protein = n(o.protein, 0, 300);
    return [{ name, kcal: Math.round(kcal), ...(grams != null ? { grams: Math.round(grams) } : {}), ...(protein != null ? { protein: Math.round(protein) } : {}) }];
  });
}

export type Estimate = {
  id: number; kcal: number; protein_g: number | null; carbs_g: number | null; fat_g: number | null;
  items: FoodItem[] | null; confidence: "low" | "medium" | "high" | null; note: string | null;
};

export function parseEstimate(v: unknown): Estimate | string {
  if (!v || typeof v !== "object") return "each estimate must be an object";
  const o = v as Record<string, unknown>;
  const id = typeof o.id === "number" && Number.isInteger(o.id) ? o.id : null;
  const kcal = n(o.kcal, 0, 6000);
  if (id == null) return "estimate.id is required";
  if (kcal == null) return `estimate ${id}: kcal must be a number 0–6000`;
  const conf = o.confidence === "low" || o.confidence === "medium" || o.confidence === "high" ? o.confidence : null;
  return {
    id, kcal: Math.round(kcal), protein_g: n(o.protein_g, 0, 400), carbs_g: n(o.carbs_g, 0, 800), fat_g: n(o.fat_g, 0, 400),
    items: parseItems(o.items), confidence: conf, note: typeof o.note === "string" ? o.note.trim().slice(0, 400) || null : null,
  };
}

export const pastWeek = (today: string) => [addDays(today, -6), today] as const;
