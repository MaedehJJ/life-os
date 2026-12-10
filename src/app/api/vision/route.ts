import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { handler, bad, json, str, strList } from "@/lib/api";

export const PUT = handler(async (me, req) => {
  const b = await req.json().catch(() => null);
  const letter = strList(b?.letter, 12, 2000);
  if (!letter?.length) return bad("letter required");
  const stats = Array.isArray(b?.stats)
    ? b.stats.filter((x: unknown) => Array.isArray(x) && x.length === 2).slice(0, 8).map((x: unknown[]) => [String(x[0]).slice(0, 20), String(x[1]).slice(0, 60)] as [string, string])
    : me.vision?.stats ?? [];
  const vision = {
    title: str(b?.title, 60) || `My ${new Date().getFullYear() + 1}`, letter, sign: str(b?.sign, 60) || me.name,
    stats, note: str(b?.note, 400) || undefined,
  };
  await db.update(s.users).set({ vision }).where(eq(s.users.id, me.id));
  return json({ ok: true });
});
