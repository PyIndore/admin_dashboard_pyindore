/**
 * Single place that decides which EventsRepository implementation the app uses:
 * Drizzle (Supabase) when DATABASE_URL is set, in-memory otherwise.
 */

import { isDbEnabled } from "@/db/client";
import { DrizzleEventsRepository } from "./events.repository.drizzle";
import type { EventsRepository } from "./events.repository";
import { InMemoryEventsRepository, createSeedEvents } from "./events.repository.memory";

let repository: EventsRepository | undefined;

export function getEventsRepository(): EventsRepository {
  if (!repository) {
    repository = isDbEnabled()
      ? new DrizzleEventsRepository()
      : new InMemoryEventsRepository(createSeedEvents());
  }
  return repository;
}
