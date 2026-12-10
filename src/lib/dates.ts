/** Date helpers. All "days" are ISO strings (YYYY-MM-DD) in the user's timezone. */

export const TZ = "Europe/Amsterdam";

export function todayISO(tz = TZ, now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** Current time as decimal hours (7.25 = 07:15) in tz. */
export function nowHours(tz = TZ, now = new Date()): number {
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now);
  const h = Number(p.find((x) => x.type === "hour")?.value ?? 0);
  const m = Number(p.find((x) => x.type === "minute")?.value ?? 0);
  return h + m / 60;
}

const toDate = (iso: string) => new Date(`${iso}T00:00:00Z`);
const toISO = (d: Date) => d.toISOString().slice(0, 10);

export function addDays(iso: string, n: number): string {
  const d = toDate(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return toISO(d);
}

/** 1 = Monday … 7 = Sunday */
export function weekday(iso: string): number {
  const d = toDate(iso).getUTCDay();
  return d === 0 ? 7 : d;
}

export function weekRange(iso: string): [string, string] {
  const start = addDays(iso, 1 - weekday(iso));
  return [start, addDays(start, 6)];
}

export function monthRange(year: number, month: number): [string, string] {
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const end = toISO(new Date(Date.UTC(year, month, 0)));
  return [start, end];
}

export function periodRange(period: "day" | "week" | "month" | "year", iso: string): [string, string] {
  const [y, m] = iso.split("-").map(Number);
  if (period === "day") return [iso, iso];
  if (period === "week") return weekRange(iso);
  if (period === "month") return monthRange(y, m);
  return [`${y}-01-01`, `${y}-12-31`];
}

export function fmtHours(h: number): string {
  const hh = Math.floor(h);
  const mm = Math.round((h - hh) * 60);
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

export function longDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(toDate(iso));
}

export const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export const isoOk = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
