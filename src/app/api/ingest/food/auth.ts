import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { readIngestKey } from "@/lib/inbox";

/** Same per-user ingest key as the email digest (More → Connections), so the cloud environment needs no new secret. */
export async function ingestCaller(req: Request) {
  const key = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const userId = key ? readIngestKey(key) : null;
  if (!userId) return null;
  const [me] = await db.select().from(s.users).where(eq(s.users.id, userId));
  return me ?? null;
}
