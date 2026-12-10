import { handleUpdate, webhookSecret } from "@/lib/telegram";
import { safeEqual } from "@/lib/secret";

/** Telegram -> Life OS. Authenticated by the secret_token we registered with setWebhook. */
export async function POST(req: Request) {
  const expected = webhookSecret();
  const got = req.headers.get("x-telegram-bot-api-secret-token") ?? "";
  if (!expected || !safeEqual(got, expected)) return new Response("forbidden", { status: 403 });
  const update = await req.json().catch(() => null);
  try {
    if (update) await handleUpdate(update, new URL(req.url).origin);
  } catch (e) {
    console.error("telegram update failed", e);
  }
  return Response.json({ ok: true }); // always 200, or Telegram retries the same update
}
