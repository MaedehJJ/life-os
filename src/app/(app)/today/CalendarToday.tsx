import { eventsOn } from "@/lib/calendar";
import { fmtHours } from "@/lib/dates";

/** Today's events from the person's Google Calendar (secret iCal address), above the Life OS plan. */
export default async function CalendarToday({ url, day, tz }: { url: string; day: string; tz: string }) {
  const events = await eventsOn(url, day, tz);
  if ("error" in events) return <p className="calnote">Calendar: {events.error}.</p>;
  if (!events.length) return <p className="calnote">Nothing in your calendar today.</p>;
  return (
    <ol className="day cal" aria-label="From your calendar">
      {events.map((e, i) => (
        <li key={i} className="blk">
          <time>{e.allDay ? "All day" : fmtHours(e.start ?? 0)}</time>
          <span className="cb" />
          <span className="lb">{e.title}<small>{e.allDay ? "Calendar" : `${fmtHours(e.start ?? 0)}${e.end != null ? `–${fmtHours(e.end)}` : ""} · Calendar`}{e.location ? ` · ${e.location}` : ""}</small></span>
          <span />
        </li>
      ))}
    </ol>
  );
}
