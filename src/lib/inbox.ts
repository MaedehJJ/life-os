import "server-only";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import type { User } from "@/db/schema";
import { makeToken, readToken } from "./secret";
import { todayISO } from "./dates";

/**
 * Email digest ("Inbox"). A daily Claude scheduled task reads Gmail through its connector, writes a short
 * markdown digest plus tasks, and POSTs it to /api/ingest/email-digest with a per-user signed key.
 * The app stores it, turns tasks into rows (source = 'email'), and pushes the digest to the linked Telegram chat.
 */

export const ingestKey = (userId: number) => makeToken("email-ingest", userId, 32);
export const readIngestKey = (key: string) => readToken("email-ingest", key, 32);

export type Newsletter = { sender: string; title: string; summary: string; url?: string };
export type ThreadRef = { id: string; url?: string; subject?: string };
export type Digest = typeof s.emailDigests.$inferSelect;
export type Task = typeof s.tasks.$inferSelect;

const str = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
const url = (v: unknown) => { const u = str(v, 1000); return u && /^https:\/\//.test(u) ? u : undefined; };
const isDay = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);

export type IngestInput = {
  day: string; summaryMd: string; newsletters: Newsletter[]; threadRefs: ThreadRef[];
  tasks: { title: string; due: string | null; sourceRef: string; sourceUrl?: string }[];
  notify: boolean;
};

/** Validates the scheduled run's JSON. Returns a message on bad input. */
export function parseIngest(body: unknown, tz: string): IngestInput | string {
  if (!body || typeof body !== "object") return "Body must be JSON";
  const b = body as Record<string, unknown>;
  const summaryMd = str(b.summary_md, 12000);
  if (!summaryMd) return "summary_md is required";
  const list = (v: unknown, n: number) => (Array.isArray(v) ? v.slice(0, n) : []) as Record<string, unknown>[];
  const newsletters = list(b.newsletters, 30).flatMap((n) => {
    const title = str(n.title, 300), summary = str(n.summary, 1500);
    return title && summary ? [{ sender: str(n.sender, 200) ?? "", title, summary, url: url(n.url) }] : [];
  });
  const threadRefs = list(b.thread_refs, 200).flatMap((t) => {
    const id = str(t.id, 100);
    return id ? [{ id, url: url(t.url), subject: str(t.subject, 300) ?? undefined }] : [];
  });
  const tasks = list(b.tasks, 30).flatMap((t) => {
    const title = str(t.title, 300), ref = str(t.source_ref, 200);
    return title && ref ? [{ title, due: isDay(t.due) ? t.due : null, sourceRef: ref, sourceUrl: url(t.source_url) }] : [];
  });
  return { day: isDay(b.day) ? b.day : todayISO(tz), summaryMd, newsletters, threadRefs, tasks, notify: b.notify !== false };
}

/** Newsletter identity across days: the thread link, else sender + title. */
const nlKey = (n: Newsletter) => n.url ?? `${n.sender}|${n.title}`.toLowerCase();

/**
 * Forwarded mail (the majj2000 account, fetched into Gmail by "Check mail from other accounts") lands hours late
 * with its original date, so a 24-hour search misses it. The task therefore looks back 3 days for newsletters,
 * and this drops the ones an earlier day's digest already carried.
 */
async function newNewsletters(me: User, d: IngestInput) {
  if (!d.newsletters.length) return d.newsletters;
  const prev = await db.select({ day: s.emailDigests.day, newsletters: s.emailDigests.newsletters }).from(s.emailDigests)
    .where(and(eq(s.emailDigests.userId, me.id), sql`${s.emailDigests.day} < ${d.day}`, sql`${s.emailDigests.day} >= (${d.day}::date - 7)`));
  const seen = new Set(prev.flatMap((p) => ((p.newsletters ?? []) as Newsletter[]).map(nlKey)));
  return d.newsletters.filter((n) => !seen.has(nlKey(n)));
}

/** Upserts the day's digest; inserts new tasks and leaves existing ones (and their done state) alone. */
export async function ingest(me: User, input: IngestInput) {
  const d = { ...input, newsletters: await newNewsletters(me, input) };
  const [digest] = await db.insert(s.emailDigests)
    .values({ userId: me.id, day: d.day, summaryMd: d.summaryMd, newsletters: d.newsletters, threadRefs: d.threadRefs })
    .onConflictDoUpdate({
      target: [s.emailDigests.userId, s.emailDigests.day],
      set: { summaryMd: d.summaryMd, newsletters: d.newsletters, threadRefs: d.threadRefs, createdAt: sql`now()` },
    })
    .returning();
  // source_ref is unique across users, so namespace it by user.
  const rows = d.tasks.map((t) => ({ userId: me.id, title: t.title, due: t.due, source: "email", sourceUrl: t.sourceUrl ?? null, sourceRef: `${me.id}:${t.sourceRef}` }));
  const created = rows.length ? await db.insert(s.tasks).values(rows).onConflictDoNothing({ target: s.tasks.sourceRef }).returning({ id: s.tasks.id }) : [];
  return {
    digest, tasksCreated: created.length, tasksSkipped: rows.length - created.length,
    newsletters: d.newsletters, newslettersDropped: input.newsletters.length - d.newsletters.length,
  };
}

/** Gmail thread ids in the digests of the 4 days before `day`. */
export async function seenThreadIds(me: User, day: string) {
  const rows = await db.select({ refs: s.emailDigests.threadRefs }).from(s.emailDigests)
    .where(and(eq(s.emailDigests.userId, me.id), sql`${s.emailDigests.day} < ${day}`, sql`${s.emailDigests.day} >= (${day}::date - 4)`));
  return [...new Set(rows.flatMap((r) => r.refs.map((t) => t.id)))];
}

export async function recentDigests(me: User, n = 7) {
  return db.select().from(s.emailDigests).where(eq(s.emailDigests.userId, me.id)).orderBy(desc(s.emailDigests.day)).limit(n);
}

export async function openTasks(me: User) {
  return db.select().from(s.tasks).where(and(eq(s.tasks.userId, me.id), eq(s.tasks.done, false)))
    .orderBy(sql`${s.tasks.due} asc nulls last`, asc(s.tasks.createdAt));
}

export async function doneTasks(me: User, n = 10) {
  return db.select().from(s.tasks).where(and(eq(s.tasks.userId, me.id), eq(s.tasks.done, true))).orderBy(desc(s.tasks.createdAt)).limit(n);
}

/* ---- The digest's markdown subset: "## heading", "- bullet", **bold**, [text](https://…). ---- */

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const inline = (line: string) =>
  esc(line)
    .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, (_m, t, u) => `<a href="${u}">${t}</a>`)
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");

/** Telegram's HTML flavour (no lists or headings), capped below its 4096-character limit. */
export function digestToTelegram(d: Pick<Digest, "day" | "summaryMd">, origin: string, tasksCreated = 0) {
  const body = d.summaryMd.split("\n").map((l) => {
    const t = l.trim();
    if (/^#{1,3}\s/.test(t)) return `\n<b>${inline(t.replace(/^#+\s*/, ""))}</b>`;
    if (/^[-*]\s/.test(t)) return `• ${inline(t.slice(2))}`;
    return inline(t);
  }).join("\n").replace(/\n{3,}/g, "\n\n").trim();
  const foot = `\n\n${tasksCreated ? `${tasksCreated} new task${tasksCreated > 1 ? "s" : ""} added. ` : ""}<a href="${origin}/inbox">Open Inbox</a>`;
  const head = `<b>📬 Email digest</b> · ${esc(d.day)}\n`;
  const room = 4000 - head.length - foot.length;
  // Cut at a line break so no tag is left open.
  const text = body.length > room ? `${body.slice(0, body.lastIndexOf("\n", room))}\n…` : body;
  return head + text + foot;
}

/** Newsletter summaries as their own Telegram message (the digest message has no room left for them). */
export function newslettersToTelegram(day: string, list: Newsletter[], origin: string) {
  if (!list.length) return null;
  const head = `<b>📰 Newsletters</b> · ${esc(day)}\n`;
  const foot = `\n\n<a href="${origin}/inbox">Open Inbox</a>`;
  const items = list.map((n) =>
    `\n<b>${esc(n.title)}</b>${n.sender ? ` · ${esc(n.sender)}` : ""}\n${esc(n.summary)}${n.url ? ` <a href="${n.url}">Read</a>` : ""}`);
  let text = head, shown = 0;
  for (const it of items) {
    if (text.length + it.length + foot.length + 40 > 4000) break;
    text += it + "\n"; shown++;
  }
  if (shown < items.length) text += `\n…and ${items.length - shown} more in the app.`;
  return text.trimEnd() + foot;
}

export type MdBlock = { kind: "h"; html: string } | { kind: "ul"; items: string[] } | { kind: "p"; html: string };

/** Same subset for the web page: escaped HTML per block, so it can be rendered without a markdown library. */
export function digestBlocks(md: string): MdBlock[] {
  const out: MdBlock[] = [];
  for (const raw of md.split("\n")) {
    const t = raw.trim();
    if (!t) continue;
    if (/^#{1,3}\s/.test(t)) out.push({ kind: "h", html: inline(t.replace(/^#+\s*/, "")) });
    else if (/^[-*]\s/.test(t)) {
      const last = out[out.length - 1];
      if (last?.kind === "ul") last.items.push(inline(t.slice(2)));
      else out.push({ kind: "ul", items: [inline(t.slice(2))] });
    } else out.push({ kind: "p", html: inline(t) });
  }
  return out;
}
