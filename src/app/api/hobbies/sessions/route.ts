import { and, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { bad, handler, intIn, isISODate, json, str } from "@/lib/api";
import { todayISO } from "@/lib/dates";
import { ownHobby } from "@/lib/hobbies";

/**
 * Log a go at a hobby. A Someday hobby moves to Trying on its first session.
 * Idempotent on clientId (safe to retry).
 */
export const POST = handler(async (me, req) => {
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object") return bad("Bad request");
  const hobbyId = intIn(b.hobbyId, 1, 2 ** 31 - 1);
  const minutes = intIn(b.minutes, 1, 24 * 60);
  const joy = intIn(b.joy, 1, 5);
  if (!hobbyId || !minutes || !joy) return bad("Pick a hobby, the minutes and how much fun it was");
  const hobby = await ownHobby(me, hobbyId);
  if (!hobby) return bad("Not found", 404);
  const day = isISODate(b.day) ? b.day : todayISO(me.timezone);
  const [row] = await db.insert(s.hobbySessions)
    .values({ userId: me.id, hobbyId, day, minutes, joy, note: str(b.note, 400) || null, clientId: typeof b.clientId === "string" ? b.clientId.slice(0, 64) : null })
    .onConflictDoNothing({ target: s.hobbySessions.clientId })
    .returning();
  let moved: string | null = null;
  if (hobby.status === "someday" || hobby.status === "paused") {
    await db.update(s.hobbies).set({ status: "trying", statusAt: new Date() }).where(and(eq(s.hobbies.id, hobby.id), eq(s.hobbies.userId, me.id)));
    moved = "trying";
  }
  return json({ ok: true, session: row ?? null, moved });
});
