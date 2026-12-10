import { db, schema as s } from "@/db";
import { handler, bad, json, str, isISODate } from "@/lib/api";
import { todayISO } from "@/lib/dates";

export const POST = handler(async (me, req) => {
  const b = await req.json().catch(() => null);
  const tool = str(b?.tool, 120);
  if (!tool || !["adopt", "watch", "skip"].includes(b?.verdict)) return bad("tool and verdict (adopt|watch|skip) required");
  const [row] = await db.insert(s.radarEntries).values({
    userId: me.id, day: isISODate(b.day) ? b.day : todayISO(me.timezone), tool, verdict: b.verdict, note: str(b.note, 1000) || null,
  }).returning();
  return json({ ok: true, entry: row });
});
