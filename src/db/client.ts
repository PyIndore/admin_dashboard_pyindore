/**
 * Lazy Drizzle client. The connection is created on first use, so the app runs
 * fine without `DATABASE_URL` (the repositories fall back to in-memory then).
 * `prepare: false` keeps it compatible with the Supabase connection pooler.
 */

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

let cached: ReturnType<typeof drizzle<typeof schema>> | undefined;

export function isDbEnabled(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export function getDb() {
  if (!cached) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    const client = postgres(url, { ssl: "require", prepare: false });
    cached = drizzle(client, { schema });
  }
  return cached;
}
