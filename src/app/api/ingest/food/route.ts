import { and, eq, gte, inArray } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { addDays, todayISO } from "@/lib/dates";
import { foodBetween, parseEstimate, sumDay, targets, type Estimate } from "@/lib/health";
import { send } from "@/lib/telegram";
import { ingestCaller } from "./auth";

export const maxDuration = 30;

/**
 * Written for the "Life OS food estimates" Claude scheduled task (every 6 hours, prompt in docs/food-estimate-task.md).
 * GET: meals waiting for an estimate (last 7 days), each with a photo URL on this same host.
 * POST: { estimates: [{ id, kcal, protein_g, carbs_g?, fat_g?, items?[{ name, grams?, kcal, protein? }], confidence?, note? }], notify? }
 */
export async function GET(req: Request) {
  const me = await ingestCaller(req);
  if (!me) return Response.json({ error: "Bad or missing ingest key" }, { status: 401 });
  const since = addDays(todayISO(me.timezone), -7);
  const rows = await db.select({
    id: s.foodEntries.id, day: s.foodEntries.day, meal: s.foodEntries.meal, note: s.foodEntries.note,
    hasPhoto: s.foodEntries.photo, createdAt: s.foodEntries.createdAt,
  }).from(s.foodEntries)
    .where(and(eq(s.foodEntries.userId, me.id), eq(s.foodEntries.status, "pending"), gte(s.foodEntries.day, since)))
    .orderBy(s.foodEntries.createdAt).limit(40);
  const origin = new URL(req.url).origin;
  const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: me.timezone, hour: "2-digit", minute: "2-digit" });
  return Response.json({
    person: me.name,
    targets: targets(me),
    pending: rows.map((r) => ({
      id: r.id, day: r.day, meal: r.meal, note: r.note, logged_at: fmt.format(r.createdAt),
      photo_url: r.hasPhoto ? `${origin}/api/ingest/food/${r.id}/photo` : null,
    })),
  });
}

export async function POST(req: Request) {
  const me = await ingestCaller(req);
  if (!me) return Response.json({ error: "Bad or missing ingest key" }, { status: 401 });
  const b = await req.json().catch(() => null) as { estimates?: unknown; notify?: unknown } | null;
  if (!b || !Array.isArray(b.estimates)) return Response.json({ error: "Body must be { estimates: [...] }" }, { status: 400 });
  const parsed: Estimate[] = [];
  for (const e of b.estimates.slice(0, 40)) {
    const p = parseEstimate(e);
    if (typeof p === "string") return Response.json({ error: p }, { status: 400 });
    parsed.push(p);
  }
  // Only pending rows of this person: an entry corrected by hand in the meantime is never overwritten.
  const updated: number[] = [];
  for (const e of parsed) {
    const rows = await db.update(s.foodEntries).set({
      status: "estimated", kcal: e.kcal, proteinG: e.protein_g, carbsG: e.carbs_g, fatG: e.fat_g, items: e.items,
      confidence: e.confidence, aiNote: e.note, estimatedAt: new Date(), photo: null,
    }).where(and(eq(s.foodEntries.id, e.id), eq(s.foodEntries.userId, me.id), eq(s.foodEntries.status, "pending")))
      .returning({ id: s.foodEntries.id });
    if (rows.length) updated.push(e.id);
  }

  let telegram: boolean | null = null;
  const chat = me.settings?.telegramChatId;
  if (b.notify === true && chat && updated.length) {
    const today = todayISO(me.timezone);
    const done = await db.select({ day: s.foodEntries.day, meal: s.foodEntries.meal, kcal: s.foodEntries.kcal, proteinG: s.foodEntries.proteinG, note: s.foodEntries.note })
      .from(s.foodEntries).where(inArray(s.foodEntries.id, updated));
    const t = targets(me);
    const day = sumDay(await foodBetween(me, today, today));
    const esc = (x: string) => x.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const lines = done.map((d) => `• ${d.day === today ? "" : `${d.day} `}${d.meal}${d.note ? ` (${esc(d.note.slice(0, 40))})` : ""}: ~${d.kcal} kcal, ${Math.round(d.proteinG ?? 0)} g protein`);
    const prod = process.env.VERCEL_PROJECT_PRODUCTION_URL;
    const origin = prod ? `https://${prod}` : new URL(req.url).origin;
    const msg = [`<b>Food estimates</b>`, ...lines, "",
      `Today so far: <b>${day.kcal.toLocaleString("en-GB")} / ${t.kcal.toLocaleString("en-GB")} kcal</b>, ${day.protein} / ${t.protein} g protein`,
      `<a href="${origin}/health">Open Health</a>`].join("\n");
    const out = await send(chat, msg);
    telegram = out.ok;
    if (!out.ok) console.error("food telegram", out.description);
  }
  return Response.json({ updated: updated.length, skipped: parsed.length - updated.length, telegram });
}
