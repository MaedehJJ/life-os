import "server-only";
import { and, asc, desc, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import type { Hobby, HobbyStatus, User } from "@/db/schema";
import { addDays, todayISO, weekRange } from "./dates";

export const STATUSES: HobbyStatus[] = ["someday", "trying", "hooked", "paused", "dropped"];

export type HobbyCard = Hobby & {
  sessions: number;
  minutes: number;
  joyAvg: number | null;
  joys: number[]; // last 8, oldest first
  lastDay: string | null;
};

export type HobbySessionRow = { id: number; hobbyId: number; day: string; minutes: number; joy: number; note: string | null };

/** Everything the /hobbies page needs in two queries. */
export async function hobbyLab(me: User) {
  const [list, sessions] = await Promise.all([
    db.select().from(s.hobbies).where(eq(s.hobbies.userId, me.id)).orderBy(asc(s.hobbies.sort), asc(s.hobbies.id)),
    db.select({ id: s.hobbySessions.id, hobbyId: s.hobbySessions.hobbyId, day: s.hobbySessions.day, minutes: s.hobbySessions.minutes, joy: s.hobbySessions.joy, note: s.hobbySessions.note })
      .from(s.hobbySessions).where(eq(s.hobbySessions.userId, me.id))
      .orderBy(desc(s.hobbySessions.day), desc(s.hobbySessions.createdAt)),
  ]);
  const cards: HobbyCard[] = list.map((h) => {
    const mine = sessions.filter((x) => x.hobbyId === h.id);
    const joySum = mine.reduce((a, x) => a + x.joy, 0);
    return {
      ...h,
      sessions: mine.length,
      minutes: mine.reduce((a, x) => a + x.minutes, 0),
      joyAvg: mine.length ? Math.round((joySum / mine.length) * 10) / 10 : null,
      joys: mine.slice(0, 8).map((x) => x.joy).reverse(),
      lastDay: mine[0]?.day ?? null,
    };
  });

  const today = todayISO(me.timezone);
  const month = today.slice(0, 7), year = today.slice(0, 4);
  const minutesMonth = sessions.filter((x) => x.day.startsWith(month)).reduce((a, x) => a + x.minutes, 0);
  const minutesYear = sessions.filter((x) => x.day.startsWith(year)).reduce((a, x) => a + x.minutes, 0);

  // Weekly streak: consecutive weeks with at least one session, counting back from this week
  // (this week may still be empty without breaking the streak).
  const weeks = new Set(sessions.map((x) => weekRange(x.day)[0]));
  let w = weekRange(today)[0];
  if (!weeks.has(w)) w = addDays(w, -7);
  let streak = 0;
  while (weeks.has(w)) { streak++; w = addDays(w, -7); }

  const rated = cards.filter((c) => c.sessions >= 2 && c.joyAvg != null).sort((a, b) => b.joyAvg! - a.joyAvg! || b.sessions - a.sessions);
  return {
    today, cards, recent: sessions.slice(0, 12) as HobbySessionRow[],
    stats: {
      minutesMonth, minutesYear, streak,
      tried: cards.filter((c) => c.sessions > 0).length,
      total: cards.length,
      hooked: cards.filter((c) => c.status === "hooked").length,
      favourite: rated[0] ? { name: rated[0].name, emoji: rated[0].emoji, joy: rated[0].joyAvg! } : null,
    },
  };
}

export async function ownHobby(me: User, id: number) {
  const [h] = await db.select().from(s.hobbies).where(and(eq(s.hobbies.id, id), eq(s.hobbies.userId, me.id)));
  return h ?? null;
}
