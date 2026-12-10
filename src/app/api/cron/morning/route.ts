import { sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { safeEqual } from "@/lib/secret";
import { morningBrief, send } from "@/lib/telegram";

export const maxDuration = 30;

/** Vercel Cron (vercel.json), daily: the morning brief to everyone with Telegram connected. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const got = req.headers.get("authorization") ?? "";
  if (!secret || !safeEqual(got, `Bearer ${secret}`)) return new Response("forbidden", { status: 403 });
  const prod = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const origin = prod ? `https://${prod}` : new URL(req.url).origin;
  const users = await db.select().from(s.users).where(sql`${s.users.settings} ? 'telegramChatId'`);
  const results = await Promise.all(users.map(async (u) => {
    try { return (await send(u.settings!.telegramChatId!, await morningBrief(u, origin))).ok; } catch (e) { console.error(e); return false; }
  }));
  return Response.json({ sent: results.filter(Boolean).length, of: users.length });
}
