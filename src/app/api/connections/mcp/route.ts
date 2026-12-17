import { handler, json } from "@/lib/api";
import { bumpRev } from "@/lib/settings";

/** Reset the Claude connector link: bumps settings.mcpRev, so the old URL stops working at once. */
export const POST = handler(async (me) => {
  await bumpRev(me.id, "mcpRev");
  return json({ ok: true });
});
