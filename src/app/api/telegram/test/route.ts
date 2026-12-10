import { handler, bad, json } from "@/lib/api";
import { morningBrief, send } from "@/lib/telegram";

/** Send this morning's brief now, to check the connection. */
export const POST = handler(async (me, req) => {
  const chat = me.settings?.telegramChatId;
  if (!chat) return bad("Telegram isn't connected", 409);
  const r = await send(chat, await morningBrief(me, new URL(req.url).origin));
  return r.ok ? json({ ok: true }) : bad(r.description ?? "Telegram refused the message", 502);
});
