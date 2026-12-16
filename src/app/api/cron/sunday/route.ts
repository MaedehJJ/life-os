import { db, schema as s } from "@/db";
import { safeEqual } from "@/lib/secret";
import { send, sundayNudge } from "@/lib/telegram";
import { applyHealthScore } from "@/lib/health-week";

export const maxDuration = 30;

/** Vercel Cron (vercel.json), Sundays: week tally + nudge to set next week's non-negotiables. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const got = req.headers.get("authorization") ?? "";
  if (!secret || !safeEqual(got, `Bearer ${secret}`)) return new Response("forbidden", { status: 403 });
  const prod = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const origin = prod ? `https://${prod}` : new URL(req.url).origin;
  // Health area score from the last 4 weeks of training, food and weight (skipped until the block has run 2 weeks).
  const everyone = await db.select().from(s.users);
  const scores = await Promise.all(everyone.map((u) => applyHealthScore(u).catch((e) => { console.error(e); return null; })));
  const users = everyone.filter((u) => u.settings?.telegramChatId);
  const results = await Promise.all(users.map(async (u) => {
    try { return (await send(u.settings!.telegramChatId!, await sundayNudge(u, origin))).ok; } catch (e) { console.error(e); return false; }
  }));
  return Response.json({ sent: results.filter(Boolean).length, of: users.length, healthScores: scores });
}
