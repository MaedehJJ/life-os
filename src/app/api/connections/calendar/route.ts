import { patchSettings } from "@/lib/settings";
import { handler, bad, json } from "@/lib/api";
import { eventsOn, validIcsUrl } from "@/lib/calendar";
import { todayISO } from "@/lib/dates";

/** Save (or clear with null) the secret iCal address of the person's Google Calendar. */
export const PUT = handler(async (me, req) => {
  const b = await req.json().catch(() => null);
  if (b?.icsUrl === null) await patchSettings(me.id, {}, ["calendarIcsUrl"]);
  else {
    if (!validIcsUrl(b?.icsUrl)) return bad("Paste the “Secret address in iCal format” (https://calendar.google.com/…/basic.ics)");
    const url = b.icsUrl.trim();
    const test = await eventsOn(url, todayISO(me.timezone), me.timezone);
    if ("error" in test) return bad(`${test.error}. Check the address and try again.`);
    await patchSettings(me.id, { calendarIcsUrl: url });
  }
  return json({ ok: true });
});
