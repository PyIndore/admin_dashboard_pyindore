import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { seedState } from "@/db/schema";

/**
 * One-time seed guard. Resolves `true` for the FIRST caller that has never seeded
 * `resource` before (recording a persistent marker), and `false` forever after — so a
 * table the admin deliberately empties is never refilled on a later cold start.
 *
 * The marker insert (`onConflictDoNothing ... returning`) is also the lock: under
 * concurrent cold starts only one caller wins, so the seed can't run twice. If the
 * marker table is unavailable, returns `false` (skip seeding) rather than resurrecting.
 */
export async function claimSeed(resource: string): Promise<boolean> {
  try {
    const existing = await getDb().select().from(seedState).where(eq(seedState.resource, resource)).limit(1);
    if (existing.length > 0) return false;
    const claimed = await getDb().insert(seedState).values({ resource }).onConflictDoNothing().returning();
    return claimed.length > 0;
  } catch {
    return false;
  }
}
