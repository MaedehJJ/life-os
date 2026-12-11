import { handler, bad, json } from "@/lib/api";
import { tg, telegramReady, webhookSecret } from "@/lib/telegram";

/** One tap in Connections: point the bot at this deployment and set its command menu. */
export const POST = handler(async (_me, req) => {
  if (!telegramReady()) return bad("Set TELEGRAM_BOT_TOKEN and LINK_SECRET in Vercel first", 409);
  const origin = new URL(req.url).origin;
  if (!origin.startsWith("https://")) return bad("The webhook needs the https production URL", 409);
  const r = await tg("setWebhook", { url: `${origin}/api/telegram/webhook`, secret_token: webhookSecret(), allowed_updates: ["message"], drop_pending_updates: true });
  if (!r.ok) return bad(r.description ?? "Telegram refused the webhook", 502);
  await tg("setMyCommands", { commands: [
    { command: "today", description: "Plan, calendar and progress" },
    { command: "gym", description: "Log a gym session" },
    { command: "run", description: "Log a run: /run 5.2 31" },
    { command: "study", description: "Log roadmap minutes: /study 45" },
    { command: "dutch", description: "Log Dutch study minutes: /dutch 30" },
    { command: "duo", description: "Tick tonight's Duolingo" },
    { command: "log", description: "Log any goal: /log datenight" },
    { command: "undo", description: "Remove today's last log" },
    { command: "plan", description: "Next week's 3 non-negotiables: /plan a; b; c" },
  ] });
  return json({ ok: true, url: `${origin}/api/telegram/webhook` });
});
