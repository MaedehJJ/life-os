import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { handler, json } from "@/lib/api";

/** Disconnect this person's Telegram chat. */
export const DELETE = handler(async (me) => {
  const settings = { ...(me.settings ?? {}) };
  delete settings.telegramChatId;
  await db.update(s.users).set({ settings }).where(eq(s.users.id, me.id));
  return json({ ok: true });
});
