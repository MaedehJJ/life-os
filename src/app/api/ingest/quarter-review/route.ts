import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { readIngestKey } from "@/lib/inbox";
import { todayISO } from "@/lib/dates";
import { isQuarterDay, parseAiReview, quarterStart, reviewToTelegram, saveAiReview } from "@/lib/review-store";
import { send } from "@/lib/telegram";

export const maxDuration = 30;

/**
 * Written by the quarterly-review Claude scheduled task (prompt in docs/quarterly-review-task.md), which reads
 * GET /api/export with the same per-user ingest key. Stores the draft on the quarter's review (data.ai) and sends it to Telegram.
 * Body: { quarterDay?, headline, lesson, joy, adjust, notes, areas: [{ key, score, why }], notify? }
 */
export async function POST(req: Request) {
  const key = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const userId = key ? readIngestKey(key) : null;
  if (!userId) return Response.json({ error: "Bad or missing ingest key" }, { status: 401 });
  const [me] = await db.select().from(s.users).where(eq(s.users.id, userId));
  if (!me) return Response.json({ error: "No such user" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const quarterDay = isQuarterDay(body?.quarterDay) ? body.quarterDay : quarterStart(todayISO(me.timezone));
  const areas = await db.select().from(s.areas).where(eq(s.areas.userId, me.id));
  const ai = parseAiReview(body, new Set(areas.map((a) => a.key)), "task");
  if (typeof ai === "string") return Response.json({ error: ai }, { status: 400 });

  try {
    await saveAiReview(me, quarterDay, ai);
    let telegram: boolean | null = null;
    const chat = me.settings?.telegramChatId;
    if (body?.notify !== false && chat) {
      const prod = process.env.VERCEL_PROJECT_PRODUCTION_URL;
      const origin = prod ? `https://${prod}` : new URL(req.url).origin;
      const names = new Map(areas.map((a) => [a.key, { name: a.shortName || a.name, score: a.scoreNow }]));
      const r = await send(chat, reviewToTelegram(ai, quarterDay, names, origin));
      telegram = r.ok;
      if (!r.ok) console.error("review telegram", r.description);
    }
    return Response.json({ ok: true, quarterDay, areas_scored: ai.areas.length, telegram });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "Server error" }, { status: 500 });
  }
}
