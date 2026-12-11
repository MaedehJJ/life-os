import Anthropic from "@anthropic-ai/sdk";
import { handler, bad, isISODate, json } from "@/lib/api";
import { aiReady, draftQuarterReview } from "@/lib/review-ai";
import { saveAiReview } from "@/lib/review-store";

export const maxDuration = 120;

/** Optional path (needs ANTHROPIC_API_KEY): Claude drafts the review in-app. The default path is the scheduled task. */
export const POST = handler(async (me, req) => {
  if (!aiReady()) return bad("Set ANTHROPIC_API_KEY in Vercel to turn on drafts", 409);
  const b = await req.json().catch(() => null);
  if (!isISODate(b?.quarterDay) || !/-(01|04|07|10)-01$/.test(b.quarterDay)) return bad("quarterDay must be the first day of a quarter");
  try {
    const draft = await draftQuarterReview(me, b.quarterDay);
    await saveAiReview(me, b.quarterDay, { ...draft, generatedAt: new Date().toISOString(), source: "api" });
    return json({ ok: true, draft });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return bad("Claude is rate-limited right now; try again in a minute", 429);
    if (e instanceof Anthropic.AuthenticationError) return bad("ANTHROPIC_API_KEY was rejected", 502);
    if (e instanceof Anthropic.APIError) return bad(`Claude API error ${e.status ?? ""}`.trim(), 502);
    if (e instanceof Error) return bad(e.message, 502);
    throw e;
  }
});
