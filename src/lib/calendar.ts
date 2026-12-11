import "server-only";
import ical from "node-ical";
import { asc, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import type { User } from "@/db/schema";
import { addDays, todayISO, TZ, weekRange } from "./dates";
import { getRoadmap, ROADMAP_START } from "./roadmap";

export type CalEvent = { title: string; start: number | null; end: number | null; allDay: boolean; location?: string };

/** Only Google's secret iCal addresses (or another https .ics) are accepted. */
export function validIcsUrl(v: unknown): v is string {
  if (typeof v !== "string" || v.length > 600) return false;
  try {
    const u = new URL(v.trim().replace(/^webcal:/, "https:"));
    return u.protocol === "https:" && (/\.ics$/i.test(u.pathname) || u.hostname === "calendar.google.com");
  } catch { return false; }
}

const localDay = (d: Date, tz: string) => new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
const localHours = (d: Date, tz: string) => {
  const [h, m] = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d).split(":").map(Number);
  return h + m / 60;
};

/** Events on `day` (local) from a subscribed calendar. Fetched through the data cache for 10 minutes. */
export async function eventsOn(url: string, day: string, tz = TZ): Promise<CalEvent[] | { error: string }> {
  let text: string;
  try {
    const res = await fetch(url.trim().replace(/^webcal:/, "https:"), { next: { revalidate: 600 }, signal: AbortSignal.timeout(6000) });
    if (!res.ok) return { error: `Calendar answered ${res.status}` };
    text = await res.text();
  } catch { return { error: "Couldn't reach the calendar" }; }
  const data = ical.sync.parseICS(text);
  const from = new Date(Date.parse(`${day}T00:00:00Z`) - 14 * 3600e3);
  const to = new Date(Date.parse(`${day}T00:00:00Z`) + 38 * 3600e3);
  const out: CalEvent[] = [];
  for (const v of Object.values(data)) {
    if (!v || v.type !== "VEVENT") continue;
    let instances;
    try { instances = ical.expandRecurringEvent(v, { from, to }); } catch { continue; }
    for (const e of instances) {
      const title = typeof e.summary === "string" ? e.summary : (e.summary as { val?: string })?.val ?? "Event";
      if (e.isFullDay) {
        // All-day: DTSTART is a floating date. Covers `day` if start <= day < end.
        const sd = e.start.toISOString().slice(0, 10), ed = e.end ? e.end.toISOString().slice(0, 10) : addDays(sd, 1);
        if (sd <= day && day < ed) out.push({ title, start: null, end: null, allDay: true });
        continue;
      }
      const sDay = localDay(e.start, tz), eDay = e.end ? localDay(new Date(e.end.getTime() - 1), tz) : sDay;
      if (!(sDay <= day && eDay >= day)) continue; // overlaps the local day
      const startsToday = localDay(e.start, tz) === day;
      const endsToday = e.end ? localDay(e.end, tz) === day : true;
      out.push({
        title, allDay: false,
        start: startsToday ? localHours(e.start, tz) : 0,
        end: e.end ? (endsToday ? localHours(e.end, tz) : 24) : null,
        location: typeof v.location === "string" && v.location ? v.location.slice(0, 120) : undefined,
      });
    }
  }
  return out.sort((a, b) => (a.allDay === b.allDay ? (a.start ?? 0) - (b.start ?? 0) : a.allDay ? -1 : 1));
}

/* ---------- Outgoing feed: Life OS -> any calendar app ---------- */
const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
const fold = (line: string) => line.length <= 74 ? line : line.match(/.{1,73}/g)!.join("\r\n ");
const ymd = (iso: string) => iso.replaceAll("-", "");
const hm = (h: number) => `${String(Math.floor(h)).padStart(2, "0")}${String(Math.round((h % 1) * 60)).padStart(2, "0")}00`;
const BYDAY = ["", "MO", "TU", "WE", "TH", "FR", "SA", "SU"];

/** The weekly plan as recurring events, plus each sprint's forecast end as an all-day event. */
export async function buildFeed(me: User, origin: string) {
  const tz = me.timezone || TZ;
  const [blocks, rm] = await Promise.all([
    db.select().from(s.scheduleBlocks).where(eq(s.scheduleBlocks.userId, me.id)).orderBy(asc(s.scheduleBlocks.weekday), asc(s.scheduleBlocks.start)),
    getRoadmap(me),
  ]);
  // The weekly plan is the 2027 routine: it starts with the roadmap on 4 Jan 2027 (or this week, if later).
  const thisMonday = weekRange(todayISO(tz))[0];
  const monday = thisMonday > ROADMAP_START ? thisMonday : ROADMAP_START;
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const L: string[] = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Life OS//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    `X-WR-CALNAME:Life OS · ${me.name}`, `X-WR-TIMEZONE:${tz}`, "REFRESH-INTERVAL;VALUE=DURATION:PT6H", "X-PUBLISHED-TTL:PT6H"];
  for (const b of blocks) {
    const first = addDays(monday, b.weekday - 1);
    L.push("BEGIN:VEVENT", `UID:block-${b.id}@life-os`, `DTSTAMP:${stamp}`,
      `DTSTART;TZID=${tz}:${ymd(first)}T${hm(b.start)}`, `DTEND;TZID=${tz}:${ymd(first)}T${hm(b.end)}`,
      `RRULE:FREQ=WEEKLY;BYDAY=${BYDAY[b.weekday]}`, `SUMMARY:${esc(b.label)}`, `CATEGORIES:${esc(b.category)}`,
      `URL:${origin}/today`, "TRANSP:TRANSPARENT", "END:VEVENT");
  }
  for (const sp of rm.sprints) {
    if (!sp.forecastEnd || sp.status === "done" || sp.status === "parked") continue;
    L.push("BEGIN:VEVENT", `UID:sprint-${sp.key}@life-os`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${ymd(sp.forecastEnd)}`, `DTEND;VALUE=DATE:${ymd(addDays(sp.forecastEnd, 1))}`,
      `SUMMARY:${esc(`Sprint ${sp.seq} ends (forecast): ${sp.title}`)}`, `URL:${origin}/roadmap/ai`, "TRANSP:TRANSPARENT", "END:VEVENT");
  }
  L.push("END:VCALENDAR");
  return L.map(fold).join("\r\n") + "\r\n";
}
