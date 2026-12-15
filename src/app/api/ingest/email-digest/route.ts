import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { digestToTelegram, ingest, newslettersToTelegram, parseIngest, readIngestKey, seenThreadIds } from "@/lib/inbox";
import { todayISO } from "@/lib/dates";
import { send } from "@/lib/telegram";

export const maxDuration = 30;

/**
 * Written by the daily Claude scheduled task that reads Gmail. Auth: `Authorization: Bearer <ingest key>`,
 * the per-user signed key shown on More → Connections (derived from LINK_SECRET, so no new Vercel variable).
 * Body: { day?, summary_md, newsletters?[], thread_refs?[], tasks?[{ title, due?, source_ref, source_url? }], notify? }
 */
async function caller(req: Request) {
  const key = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const userId = key ? readIngestKey(key) : null;
  if (!userId) return null;
  const [me] = await db.select().from(s.users).where(eq(s.users.id, userId));
  return me ?? null;
}

/**
 * Thread ids the last 4 days' digests already covered, so the run can look back 3 days (late forwarded mail)
 * without repeating itself.
 */
export async function GET(req: Request) {
  const me = await caller(req);
  if (!me) return Response.json({ error: "Bad or missing ingest key" }, { status: 401 });
  return Response.json({ seen_thread_ids: await seenThreadIds(me, todayISO(me.timezone)) });
}

export async function POST(req: Request) {
  const me = await caller(req);
  if (!me) return Response.json({ error: "Bad or missing ingest key" }, { status: 401 });

  const parsed = parseIngest(await req.json().catch(() => null), me.timezone);
  if (typeof parsed === "string") return Response.json({ error: parsed }, { status: 400 });

  try {
    const r = await ingest(me, parsed);
    let telegram: boolean | null = null;
    const chat = me.settings?.telegramChatId;
    if (parsed.notify && chat) {
      const prod = process.env.VERCEL_PROJECT_PRODUCTION_URL;
      const origin = prod ? `https://${prod}` : new URL(req.url).origin;
      const out = await send(chat, digestToTelegram(r.digest, origin, r.tasksCreated));
      telegram = out.ok;
      if (!out.ok) console.error("digest telegram", out.description);
      const nl = newslettersToTelegram(r.digest.day, r.newsletters, origin);
      if (nl) {
        const o2 = await send(chat, nl);
        if (!o2.ok) { telegram = false; console.error("newsletter telegram", o2.description); }
      }
    }
    return Response.json({
      digest_id: r.digest.id, day: r.digest.day, tasks_created: r.tasksCreated, tasks_skipped: r.tasksSkipped,
      newsletters: r.newsletters.length, newsletters_already_sent: r.newslettersDropped, telegram,
    });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "Server error" }, { status: 500 });
  }
}
