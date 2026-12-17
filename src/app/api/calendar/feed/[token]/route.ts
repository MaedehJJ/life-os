import { buildFeed } from "@/lib/calendar";
import { userForKey } from "@/lib/keys";

/** Life OS as a subscribable calendar: secret-URL auth, like Google's own iCal addresses. */
export async function GET(req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const me = await userForKey("cal", token.replace(/\.ics$/, ""));
  if (!me) return new Response("not found", { status: 404 });
  const prod = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const body = await buildFeed(me, prod ? `https://${prod}` : new URL(req.url).origin);
  return new Response(body, { headers: { "content-type": "text/calendar; charset=utf-8", "cache-control": "private, max-age=900" } });
}
