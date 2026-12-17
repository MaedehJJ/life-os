import "server-only";
import { eq, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import type { User } from "@/db/schema";

type Settings = NonNullable<User["settings"]>;

/**
 * Change some keys of users.settings in ONE statement (`settings || patch - removed`), so two writes close
 * together (offline replay, a scheduled task while you tick something) can't overwrite each other's keys.
 * Never spread a stale `me.settings` into an update.
 */
export async function patchSettings(userId: number, patch: Partial<Settings>, remove: (keyof Settings)[] = []) {
  let expr = sql`coalesce(${s.users.settings}, '{}'::jsonb) || ${JSON.stringify(patch)}::jsonb`;
  for (const k of remove) expr = sql`(${expr}) - ${k as string}`;
  const [u] = await db.update(s.users).set({ settings: expr }).where(eq(s.users.id, userId)).returning({ settings: s.users.settings });
  return (u?.settings ?? {}) as Settings;
}

/** Toggle one entry of a string-list setting (Dutch ticks, YouTube ticks, money topics) in one statement. */
export async function toggleInList(userId: number, key: "dutchDone" | "youtubeDone" | "moneyLearned", value: string, on: boolean) {
  const cur = sql`coalesce(${s.users.settings}->${key}, '[]'::jsonb)`;
  const next = on
    ? sql`case when ${cur} ? ${value} then ${cur} else ${cur} || to_jsonb(${value}::text) end`
    : sql`${cur} - ${value}`;
  const [u] = await db.update(s.users)
    .set({ settings: sql`jsonb_set(coalesce(${s.users.settings}, '{}'::jsonb), ${`{${key}}`}::text[], ${next})` })
    .where(eq(s.users.id, userId)).returning({ settings: s.users.settings });
  return ((u?.settings as Settings | undefined)?.[key] ?? []) as string[];
}

/** Bump a token revision (mcpRev, ingestRev, calRev): the old link or key stops working at once. */
export async function bumpRev(userId: number, key: "mcpRev" | "ingestRev" | "calRev") {
  await db.update(s.users)
    .set({ settings: sql`jsonb_set(coalesce(${s.users.settings}, '{}'::jsonb), ${`{${key}}`}::text[], to_jsonb(coalesce((${s.users.settings}->>${key})::int, 0) + 1))` })
    .where(eq(s.users.id, userId));
}
