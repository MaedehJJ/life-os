import "server-only";
import { eq, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import type { User } from "@/db/schema";
import { eventsOn } from "./calendar";
import { and, eq as eqd } from "drizzle-orm";
import { getToday, getWeek } from "./data";
import { addDays, fmtHours, longDate, todayISO, weekday, weekRange } from "./dates";
import { createLog, undoLastToday } from "./logs";
import { getRoadmap } from "./roadmap";
import { makeToken, readToken, sign } from "./secret";

const API = "https://api.telegram.org";
export const telegramReady = () => !!process.env.TELEGRAM_BOT_TOKEN && !!sign("tg-webhook", 0);
export const webhookSecret = () => sign("tg-webhook", 0, 40); // derived from LINK_SECRET, sent by Telegram on every update

export async function tg<T = unknown>(method: string, body: Record<string, unknown> = {}): Promise<{ ok: boolean; result?: T; description?: string }> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return { ok: false, description: "TELEGRAM_BOT_TOKEN is not set" };
  try {
    const res = await fetch(`${API}/bot${token}/${method}`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(8000),
    });
    return await res.json();
  } catch { return { ok: false, description: "Telegram didn't answer" }; }
}

export const send = (chatId: number, text: string) =>
  tg("sendMessage", { chat_id: chatId, text, parse_mode: "HTML", link_preview_options: { is_disabled: true } });

export async function botUsername(): Promise<string | null> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return null;
  try {
    const res = await fetch(`${API}/bot${token}/getMe`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(5000) });
    const j = await res.json();
    return j?.result?.username ?? null;
  } catch { return null; }
}

/** Deep-link payload for /start: "<userId>_<sig>" (Telegram allows [A-Za-z0-9_-], max 64). */
export const linkCode = (userId: number) => makeToken("tg-link", userId, 20)?.replace(".", "_") ?? null;

const h = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const HELP = [
  "<b>Life OS bot</b>",
  "/today: plan, calendar and progress",
  "/gym: log a gym session",
  "/run 5.2 31: log a run (km, minutes)",
  "/study 45: log roadmap minutes",
  "/dutch 30: log Dutch study minutes",
  "/duo: tick tonight's Duolingo",
  "/log &lt;goal&gt; [value]: any goal by key, e.g. /log datenight",
  "/undo: remove today's last log",
  "/plan a; b; c: next week's three non-negotiables",
].join("\n");

const fmtVal = (v: number, unit: string | null) => unit === "min" ? `${Math.round(v / 6) / 10} h` : `${v}`;

export async function morningBrief(me: User, origin: string) {
  const day = todayISO(me.timezone);
  const [t, events] = await Promise.all([
    getToday(me),
    me.settings?.calendarIcsUrl ? eventsOn(me.settings.calendarIcsUrl, day, me.timezone) : Promise.resolve(null),
  ]);
  const lines = [`<b>Good morning, ${h(me.name)}</b> · ${h(longDate(t.day))}`];
  if (events && !("error" in events) && events.length) {
    lines.push("", "<b>Calendar</b>", ...events.slice(0, 8).map((e) => `• ${e.allDay ? "All day" : `${fmtHours(e.start ?? 0)}`} ${h(e.title)}`));
  }
  if (t.blocks.length) lines.push("", "<b>Plan</b>", ...t.blocks.slice(0, 8).map((b) => `• ${fmtHours(b.start)}–${fmtHours(b.end)} ${h(b.label)}`));
  const week = t.goals.filter((g) => g.period === "week" && g.min != null);
  if (week.length) lines.push("", "<b>This week</b>", ...week.map((g) => `• ${h(g.title)}: ${fmtVal(g.value, g.unit)} / ${fmtVal(g.min!, g.unit)}${g.max && g.max !== g.min ? `–${fmtVal(g.max, g.unit)}` : ""}${g.value >= g.min! ? " ✓" : ""}`));
  if (t.sprint) {
    const rm = await getRoadmap(me);
    const next = rm.current?.items.find((i) => !i.done);
    lines.push("", `<b>Sprint ${t.sprint.order}</b>: ${h(t.sprint.title)}${next ? `\nNext: ${h(next.label)}` : ""}`);
  }
  if (t.nonNegotiables.length) lines.push("", "<b>Non-negotiables</b>", ...t.nonNegotiables.map((n: string) => `• ${h(n)}`));
  lines.push("", `<a href="${origin}/today">Open Today</a>`);
  return lines.join("\n");
}

/** Sunday evening: how the week went against the goals, and a nudge to plan the next one. */
export async function sundayNudge(me: User, origin: string) {
  const today = todayISO(me.timezone);
  const w = await getWeek(me, today);
  const lines = [`<b>Sunday review</b> · week of ${h(longDate(w.from))}`];
  const goals = w.goals.filter((g) => g.min != null);
  if (goals.length) {
    const hit = goals.filter((g) => g.value >= g.min!).length;
    lines.push("", `<b>${hit} of ${goals.length} weekly goals hit</b>`, ...goals.map((g) =>
      `${g.value >= g.min! ? "✓" : "·"} ${h(g.title)}: ${fmtVal(g.value, g.unit)} / ${fmtVal(g.min!, g.unit)}${g.max && g.max !== g.min ? `–${fmtVal(g.max, g.unit)}` : ""}`));
  }
  if (w.lastWeeksPlan.length) lines.push("", "<b>This week's non-negotiables</b>", ...w.lastWeeksPlan.map((n: string) => `• ${h(n)}`), "Did they happen?");
  const planned = w.review?.data?.nonNegotiables?.length ? w.review.data.nonNegotiables : null;
  lines.push("", planned
    ? `Next week is planned: ${planned.map((n: string) => h(n)).join("; ")}. Change it with /plan.`
    : "Pick next week's three non-negotiables:\n<code>/plan first; second; third</code>");
  lines.push("", `<a href="${origin}/week">Write the full review</a>`);
  return lines.join("\n");
}

/** Save up to three non-negotiables. On Monday they're for the week that just started, otherwise for next week. */
async function savePlan(me: User, items: string[]) {
  const today = todayISO(me.timezone);
  const monday = weekRange(today)[0];
  const reviewDay = weekday(today) === 1 ? addDays(monday, -7) : monday; // Today shows last week's review's plan
  const [existing] = await db.select().from(s.reviews)
    .where(and(eqd(s.reviews.userId, me.id), eqd(s.reviews.periodType, "week"), eqd(s.reviews.day, reviewDay)));
  const data = { ...(existing?.data ?? {}), nonNegotiables: items };
  await db.insert(s.reviews).values({ userId: me.id, periodType: "week", day: reviewDay, data, notes: existing?.notes ?? null, updatedAt: new Date() })
    .onConflictDoUpdate({ target: [s.reviews.userId, s.reviews.periodType, s.reviews.day], set: { data, updatedAt: new Date() } });
  return weekday(today) === 1 ? "this week" : "next week";
}

async function userForChat(chatId: number) {
  const [u] = await db.select().from(s.users).where(sql`(${s.users.settings}->>'telegramChatId')::bigint = ${chatId}`);
  return u ?? null;
}

/** Handle one Telegram update. Returns nothing; replies go out through sendMessage. */
export async function handleUpdate(update: { message?: { chat?: { id?: number; type?: string }; text?: string } }, origin: string) {
  const msg = update.message;
  const chatId = msg?.chat?.id;
  const text = msg?.text?.trim();
  if (!chatId || !text || msg?.chat?.type !== "private") return;
  const [cmdRaw, ...args] = text.split(/\s+/);
  const cmd = cmdRaw.toLowerCase().replace(/@\w+$/, "");

  if (cmd === "/start" && args[0]) {
    const id = readToken("tg-link", args[0].replace("_", "."), 20);
    if (!id) return void send(chatId, "That link isn't valid. Open Life OS → More → Connections and tap Connect Telegram again.");
    const [u] = await db.select().from(s.users).where(eq(s.users.id, id));
    if (!u) return void send(chatId, "No such Life OS account.");
    await db.update(s.users).set({ settings: { ...u.settings, telegramChatId: chatId } }).where(eq(s.users.id, u.id));
    return void send(chatId, `Connected to ${h(u.name)}'s Life OS. You'll get a short brief around 7:00.\n\n${HELP}`);
  }

  const me = await userForChat(chatId);
  if (!me) return void send(chatId, "This chat isn't linked yet. Open Life OS → More → Connections and tap Connect Telegram.");

  const n = (v?: string) => { const x = Number((v ?? "").replace(",", ".")); return Number.isFinite(x) && x > 0 ? x : null; };
  const logged = async (goalKey: string, value?: number | null, meta?: Record<string, unknown>) => {
    const r = await createLog(me, { goalKey, value, meta: meta ?? { via: "telegram" } });
    if ("error" in r) return send(chatId, r.error === "Unknown goal" ? `No goal with key “${h(goalKey)}”. Keys are on More → Areas and goals.` : h(r.error!));
    const t = await getToday(me);
    const g = t.goals.find((x) => x.key === goalKey);
    const progress = g && g.min != null ? ` · ${fmtVal(g.value, g.unit)} / ${fmtVal(g.min, g.unit)}${g.max && g.max !== g.min ? `–${fmtVal(g.max, g.unit)}` : ""} this ${g.period}` : "";
    return send(chatId, `✓ ${h(r.goal.title)}${value && goalKey !== "gym" && goalKey !== "duolingo" ? ` (${r.goal.unit === "min" ? `${value} min` : value})` : ""}${progress}`);
  };

  switch (cmd) {
    case "/help": case "/start": return void send(chatId, HELP);
    case "/today": return void send(chatId, await morningBrief(me, origin));
    case "/gym": return void logged("gym");
    case "/run": {
      const km = n(args[0]), min = n(args[1]);
      if (!km) return void send(chatId, "Usage: /run 5.2 31 (km, then minutes)");
      return void logged("run", km, { via: "telegram", ...(min ? { minutes: min } : {}) });
    }
    case "/study": {
      const min = n(args[0]) ?? 60;
      return void logged("roadmap", min);
    }
    case "/dutch": {
      const min = n(args[0]) ?? 30;
      return void logged("dutch", min);
    }
    case "/duo": case "/duolingo": return void logged("duolingo");
    case "/log": {
      if (!args[0]) return void send(chatId, "Usage: /log &lt;goal key&gt; [value]");
      return void logged(args[0].toLowerCase(), n(args[1]));
    }
    case "/plan": {
      const items = text.slice(cmdRaw.length).split(/[;\n]/).map((x) => x.trim()).filter(Boolean).slice(0, 3).map((x) => x.slice(0, 200));
      if (!items.length) return void send(chatId, "Usage: /plan first; second; third");
      const which = await savePlan(me, items);
      return void send(chatId, `Saved for ${which}:\n${items.map((x) => `• ${h(x)}`).join("\n")}\n\nThey'll show on Today.`);
    }
    case "/undo": {
      const r = await undoLastToday(me);
      return void send(chatId, r ? `Removed: ${h(r.title)}` : "Nothing logged today.");
    }
    default: return void send(chatId, `I didn't get that.\n\n${HELP}`);
  }
}
