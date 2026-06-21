/**
 * Single place that decides which EventsRepository implementation the app uses.
 *
 * TEMPORARY: always the in-memory store, seeded once per process.
 * → ARCHITECTURE.md "Backlog": switch to a Supabase implementation here (e.g.
 *   based on env) without touching the service or routes.
 */

import type { EventsRepository } from "./events.repository";
import { InMemoryEventsRepository, createSeedEvents } from "./events.repository.memory";

let repository: EventsRepository | undefined;

export function getEventsRepository(): EventsRepository {
  if (!repository) {
    repository = new InMemoryEventsRepository(createSeedEvents());
  }
  return repository;
}
