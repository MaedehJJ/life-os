import { timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { buildExport } from "@/lib/export";
import { readIngestKey } from "@/lib/inbox";

/**
 * Read-only export so Claude (or a script) can run the quarterly review from real data.
 *   GET /api/export?user=maede&year=2027   with   Authorization: Bearer <EXPORT_TOKEN>  (any user)
 *   GET /api/export?year=2027              with   Authorization: Bearer <ingest key>    (the key's own user;
 *   this is how the quarterly-review scheduled task reads it). Returns no secrets and no emails.
 */
const tokenOk = (header: string | null) => {
  const want = process.env.EXPORT_TOKEN;
  const got = header?.replace(/^Bearer\s+/i, "") ?? "";
  if (!want || want.length < 24 || !got) return false;
  const a = Buffer.from(got), b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
};

export async function GET(req: Request) {
  const auth = req.headers.get("authorization");
  const keyUser = readIngestKey(auth?.replace(/^Bearer\s+/i, "") ?? "");
  if (!keyUser && !tokenOk(auth)) return Response.json({ error: "unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const slug = url.searchParams.get("user") ?? "maede";
  const year = Number(url.searchParams.get("year") ?? 2027);
  if (!Number.isInteger(year) || year < 2020 || year > 2100) return Response.json({ error: "bad year" }, { status: 400 });
  const [me] = await db.select().from(s.users).where(keyUser ? eq(s.users.id, keyUser) : eq(s.users.slug, slug));
  if (!me) return Response.json({ error: "unknown user" }, { status: 404 });

  return Response.json(await buildExport(me, year));
}
