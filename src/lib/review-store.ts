import "server-only";
import { and, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import type { AiReview, User } from "@/db/schema";

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export const quarterStart = (iso: string) => {
  const [y, m] = iso.split("-").map(Number);
  return `${y}-${String(Math.floor((m - 1) / 3) * 3 + 1).padStart(2, "0")}-01`;
};
export const isQuarterDay = (v: unknown): v is string => typeof v === "string" && /^\d{4}-(01|04|07|10)-01$/.test(v);

/** Validate a draft from the scheduled task (or the API path). Returns an error string or the clean draft. */
export function parseAiReview(b: unknown, areaKeys: Set<string>, source: AiReview["source"]): AiReview | string {
  if (!b || typeof b !== "object") return "JSON body required";
  const o = b as Record<string, unknown>;
  const headline = str(o.headline, 600), lesson = str(o.lesson, 2000), adjust = str(o.adjust, 2000);
  if (!headline || !lesson || !adjust) return "headline, lesson and adjust are required";
  const areas = Array.isArray(o.areas) ? o.areas : [];
  return {
    headline, lesson, adjust, joy: str(o.joy, 400), notes: str(o.notes, 6000),
    areas: areas.flatMap((a) => {
      const x = a as Record<string, unknown>;
      const key = str(x?.key, 40), score = Number(x?.score);
      if (!areaKeys.has(key) || !Number.isFinite(score)) return [];
      return [{ key, score: Math.min(10, Math.max(1, Math.round(score))), why: str(x.why, 300) }];
    }),
    generatedAt: new Date().toISOString(), source,
  };
}

/** Store Claude's draft on the quarter's review without touching what the person wrote. */
export async function saveAiReview(me: User, quarterDay: string, ai: AiReview) {
  const [existing] = await db.select().from(s.reviews)
    .where(and(eq(s.reviews.userId, me.id), eq(s.reviews.periodType, "quarter"), eq(s.reviews.day, quarterDay)));
  const data = { ...(existing?.data ?? {}), ai };
  await db.insert(s.reviews).values({ userId: me.id, periodType: "quarter", day: quarterDay, data, notes: existing?.notes ?? null, updatedAt: new Date() })
    .onConflictDoUpdate({ target: [s.reviews.userId, s.reviews.periodType, s.reviews.day], set: { data, updatedAt: new Date() } });
}

const h = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function reviewToTelegram(ai: AiReview, quarterDay: string, areaNames: Map<string, { name: string; score: number }>, origin: string) {
  const q = `Q${Math.floor((Number(quarterDay.slice(5, 7)) - 1) / 3) + 1} ${quarterDay.slice(0, 4)}`;
  const lines = [`<b>Quarterly review · ${q}</b>`, "", h(ai.headline)];
  if (ai.areas.length) {
    lines.push("", "<b>Wheel, suggested</b>", ...ai.areas.map((a) => {
      const cur = areaNames.get(a.key);
      const d = cur ? a.score - cur.score : 0;
      return `• ${h(cur?.name ?? a.key)} ${a.score}${d ? ` (${d > 0 ? "+" : ""}${d})` : ""}: ${h(a.why)}`;
    }));
  }
  lines.push("", "<b>Adjust</b>", h(ai.adjust));
  if (ai.joy) lines.push("", `<b>A small joy for next season:</b> ${h(ai.joy)}`);
  lines.push("", `<a href="${origin}/reviews">Open the draft in Reviews</a>, edit it, then save.`);
  const out = lines.join("\n");
  return out.length > 4000 ? out.slice(0, 3990) + "…" : out;
}
