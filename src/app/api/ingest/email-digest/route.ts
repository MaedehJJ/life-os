import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { digestToTelegram, ingest, parseIngest, readIngestKey } from "@/lib/inbox";
import { send } from "@/lib/telegram";

export const maxDuration = 30;

/**
 * Written by the daily Claude scheduled task that reads Gmail. Auth: `Authorization: Bearer <ingest key>`,
 * the per-user signed key shown on More → Connections (derived from LINK_SECRET, so no new Vercel variable).
 * Body: { day?, summary_md, newsletters?[], thread_refs?[], tasks?[{ title, due?, source_ref, source_url? }], notify? }
 */
export async function POST(req: Request) {
  const key = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const userId = key ? readIngestKey(key) : null;
  if (!userId) return Response.json({ error: "Bad or missing ingest key" }, { status: 401 });
  const [me] = await db.select().from(s.users).where(eq(s.users.id, userId));
  if (!me) return Response.json({ error: "No such user" }, { status: 401 });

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
    }
    return Response.json({ digest_id: r.digest.id, day: r.digest.day, tasks_created: r.tasksCreated, tasks_skipped: r.tasksSkipped, telegram });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "Server error" }, { status: 500 });
  }
}
