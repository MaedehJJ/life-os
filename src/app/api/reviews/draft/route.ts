import Anthropic from "@anthropic-ai/sdk";
import { handler, bad, isISODate, json } from "@/lib/api";
import { aiReady, draftQuarterReview } from "@/lib/review-ai";

export const maxDuration = 120;

/** Claude drafts the quarterly review from the person's own export. Nothing is saved: the form fills in for editing. */
export const POST = handler(async (me, req) => {
  if (!aiReady()) return bad("Set ANTHROPIC_API_KEY in Vercel to turn on drafts", 409);
  const b = await req.json().catch(() => null);
  if (!isISODate(b?.quarterDay) || !/-(01|04|07|10)-01$/.test(b.quarterDay)) return bad("quarterDay must be the first day of a quarter");
  try {
    return json({ ok: true, draft: await draftQuarterReview(me, b.quarterDay) });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return bad("Claude is rate-limited right now; try again in a minute", 429);
    if (e instanceof Anthropic.AuthenticationError) return bad("ANTHROPIC_API_KEY was rejected", 502);
    if (e instanceof Anthropic.APIError) return bad(`Claude API error ${e.status ?? ""}`.trim(), 502);
    if (e instanceof Error) return bad(e.message, 502);
    throw e;
  }
});
