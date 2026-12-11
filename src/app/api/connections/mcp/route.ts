import { eq, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { handler, json } from "@/lib/api";

/** Reset the Claude connector link: bumps settings.mcpRev, so the old URL stops working at once. */
export const POST = handler(async (me) => {
  await db.update(s.users)
    .set({ settings: sql`jsonb_set(${s.users.settings}, '{mcpRev}', to_jsonb(coalesce((${s.users.settings}->>'mcpRev')::int, 0) + 1))` })
    .where(eq(s.users.id, me.id));
  return json({ ok: true });
});
