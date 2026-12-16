import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { isISODate } from "@/lib/api";
import { send } from "@/lib/telegram";
import { ingestCaller } from "../food/auth";

/**
 * Sunday coaching note from the "Life OS weekly health check-in" Claude task (prompt in docs/health-checkin-task.md).
 * Body: { week: "YYYY-MM-DD" (Monday), text: "plain text, short paragraphs, '- ' bullets", notify?: true }.
 * Kept in users.settings.coachNotes (last 12, one per week) and shown on /health; sent to Telegram with notify.
 */
export async function POST(req: Request) {
  const me = await ingestCaller(req);
  if (!me) return Response.json({ error: "Bad or missing ingest key" }, { status: 401 });
  const b = await req.json().catch(() => null) as { week?: unknown; text?: unknown; notify?: unknown } | null;
  if (!b || !isISODate(b.week) || typeof b.text !== "string" || !b.text.trim()) return Response.json({ error: "Body must be { week: 'YYYY-MM-DD', text }" }, { status: 400 });
  const text = b.text.trim().slice(0, 3000);
  const notes = [...(me.settings?.coachNotes ?? []).filter((n) => n.week !== b.week), { week: b.week as string, text, at: new Date().toISOString() }]
    .sort((x, y) => x.week.localeCompare(y.week)).slice(-12);
  await db.update(s.users).set({ settings: { ...(me.settings ?? {}), coachNotes: notes } }).where(eq(s.users.id, me.id));
  let telegram: boolean | null = null;
  if (b.notify === true && me.settings?.telegramChatId) {
    const prod = process.env.VERCEL_PROJECT_PRODUCTION_URL;
    const origin = prod ? `https://${prod}` : new URL(req.url).origin;
    const esc = (x: string) => x.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const out = await send(me.settings.telegramChatId, `<b>Weekly health check-in</b>\n\n${esc(text).replace(/^- /gm, "• ")}\n\n<a href="${origin}/health">Open Health</a>`);
    telegram = out.ok;
    if (!out.ok) console.error("coach note telegram", out.description);
  }
  return Response.json({ saved: true, telegram });
}
