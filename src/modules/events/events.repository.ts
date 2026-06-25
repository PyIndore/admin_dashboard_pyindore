/**
 * Persistence boundary for events. The service depends only on this interface,
 * so the storage backend can change without touching domain logic.
 *
 * Current implementation: in-memory (see `events.repository.memory.ts`).
 * → ARCHITECTURE.md "Backlog": add a Supabase implementation and switch in the
 *   factory.
 */

import type { Event, EventStatus } from "./event.model";

export interface EventListFilters {
  /** Filter by publication status (admin use). */
  status?: EventStatus;
  /** Temporal filter relative to now. */
  when?: "upcoming" | "past";
  page: number;
  pageSize: number;
}

export interface EventsRepository {
  list(filters: EventListFilters): Promise<{ items: Event[]; total: number }>;
  findById(id: string): Promise<Event | null>;
  findBySlug(slug: string): Promise<Event | null>;
  create(event: Event): Promise<Event>;
  update(id: string, patch: Partial<Event>): Promise<Event | null>;
  delete(id: string): Promise<boolean>;
}
