import { bad, handler, json } from "@/lib/api";
import { bumpRev } from "@/lib/settings";

/**
 * Revoke one secret: { which: "ingest" } (the key Claude's scheduled tasks use) or { which: "calendar" }
 * (the subscribed feed address). The old one stops working at once; Connections shows the new one.
 */
export const POST = handler(async (me, req) => {
  const b = await req.json().catch(() => null);
  const which = b?.which === "ingest" ? "ingestRev" : b?.which === "calendar" ? "calRev" : null;
  if (!which) return bad("which must be ingest or calendar");
  await bumpRev(me.id, which);
  return json({ ok: true });
});
