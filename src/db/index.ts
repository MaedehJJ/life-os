import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { drizzle as drizzlePg, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { neon } from "@neondatabase/serverless";
import { Pool } from "pg";
import * as schema from "./schema";

type DB = NodePgDatabase<typeof schema>;
let instance: DB | null = null;

/** Connects on first use, so builds (and envs without DATABASE_URL) don't fail at import time. */
function connect(): DB {
  if (instance) return instance;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  // Neon's HTTP driver in production; plain node-postgres for a local Postgres during development.
  const isLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
  // Both expose the same query builder; typed as one so unions don't break method signatures.
  // (Don't use db.transaction(): neon-http doesn't support interactive transactions.)
  instance = (isLocal
    ? drizzlePg(new Pool({ connectionString: url }), { schema })
    : drizzleNeon(neon(url), { schema })) as unknown as DB;
  return instance;
}

export const db = new Proxy({} as DB, {
  get(_t, prop) {
    const real = connect();
    const v = Reflect.get(real as object, prop);
    return typeof v === "function" ? v.bind(real) : v;
  },
});

export { schema };
