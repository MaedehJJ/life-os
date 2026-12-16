import { intIn, isColour, str } from "@/lib/api";
import type { HobbyStatus } from "@/db/schema";
import { CLUSTERS } from "@/lib/hobby-ideas";

const STATUSES: HobbyStatus[] = ["someday", "trying", "hooked", "paused", "dropped"];

/** Validated subset of hobby fields from a request body. Undefined = not sent. */
export function hobbyFields(b: Record<string, unknown>) {
  const out: {
    name?: string; emoji?: string; cluster?: string | null; colour?: string; status?: HobbyStatus; why?: string | null;
    firstStep?: string | null; needs?: string | null; tries?: number; lesson?: string | null; statusAt?: Date;
  } = {};
  if (b.name !== undefined) { const v = str(b.name, 60); if (v) out.name = v; }
  if (b.emoji !== undefined) { const v = str(b.emoji, 16); if (v) out.emoji = v; }
  if (b.cluster !== undefined) out.cluster = typeof b.cluster === "string" && b.cluster in CLUSTERS ? b.cluster : null;
  if (isColour(b.colour)) out.colour = b.colour;
  if (typeof b.status === "string" && STATUSES.includes(b.status as HobbyStatus)) { out.status = b.status as HobbyStatus; out.statusAt = new Date(); }
  for (const k of ["why", "firstStep", "needs", "lesson"] as const) {
    if (b[k] !== undefined) out[k] = str(b[k], 400) || null;
  }
  if (b.tries !== undefined) { const v = intIn(b.tries, 1, 20); if (v != null) out.tries = v; }
  return out;
}
