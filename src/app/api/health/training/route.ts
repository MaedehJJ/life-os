import { patchSettings } from "@/lib/settings";
import { bad, handler, isISODate, json } from "@/lib/api";

/** Start date of the 12-week training block (users.settings.trainingStart; the block starts that week's Monday). */
export const PATCH = handler(async (me, req) => {
  const b = await req.json().catch(() => ({}));
  if (!isISODate(b.start)) return bad("Pick a start date");
  await patchSettings(me.id, { trainingStart: b.start });
  return json({ ok: true });
});
