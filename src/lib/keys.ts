import "server-only";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import type { User } from "@/db/schema";
import { makeToken, readToken } from "./secret";

/**
 * Per-user secret links and keys, each with its own revision in users.settings so "Reset" on Connections
 * revokes just that one. Revision 0 signs exactly as before revisions existed, so existing keys keep working.
 */
type Rev = "ingestRev" | "calRev";
const purpose = (base: string, rev = 0) => (rev ? `${base}:${rev}` : base);
const KINDS = {
  ingest: { base: "email-ingest", rev: "ingestRev", len: 32 },
  cal: { base: "cal-feed", rev: "calRev", len: 24 },
} as const satisfies Record<string, { base: string; rev: Rev; len: number }>;
type Kind = keyof typeof KINDS;

export function keyFor(kind: Kind, u: Pick<User, "id" | "settings">) {
  const k = KINDS[kind];
  return makeToken(purpose(k.base, u.settings?.[k.rev] ?? 0), u.id, k.len);
}

/** The user a key or link belongs to, or null if it's malformed, forged or revoked. */
export async function userForKey(kind: Kind, token: string): Promise<User | null> {
  const m = /^(\d{1,9})[._]/.exec(token);
  if (!m) return null;
  const [u] = await db.select().from(s.users).where(eq(s.users.id, Number(m[1])));
  if (!u) return null;
  const k = KINDS[kind];
  return readToken(purpose(k.base, u.settings?.[k.rev] ?? 0), token, k.len) === u.id ? u : null;
}

/** `Authorization: Bearer <ingest key>` → its user. Used by every /api/ingest/* route and the export. */
export async function ingestCaller(req: Request) {
  const key = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  return key ? userForKey("ingest", key) : null;
}
