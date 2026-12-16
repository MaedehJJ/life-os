import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { bad, handler, isISODate, json } from "@/lib/api";

/** Start date of the 12-week training block (users.settings.trainingStart; the block starts that week's Monday). */
export const PATCH = handler(async (me, req) => {
  const b = await req.json().catch(() => ({}));
  if (!isISODate(b.start)) return bad("Pick a start date");
  await db.update(s.users).set({ settings: { ...(me.settings ?? {}), trainingStart: b.start } }).where(eq(s.users.id, me.id));
  return json({ ok: true });
});
