import { handler, json } from "@/lib/api";
import { patchSettings } from "@/lib/settings";

/** Disconnect this person's Telegram chat. */
export const DELETE = handler(async (me) => {
  await patchSettings(me.id, {}, ["telegramChatId"]);
  return json({ ok: true });
});
