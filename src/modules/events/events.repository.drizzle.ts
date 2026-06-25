/**
 * Drizzle-backed events repository. Mirrors the in-memory filtering (events is a
 * small table) so the service is unchanged. Seeds an empty table at most once ever
 * (via `claimSeed`), so events the admin deletes are not resurrected on a cold start.
 */

import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { events as eventsTable } from "@/db/schema";
import { claimSeed } from "@/lib/crud/seed-once";
import type { Event } from "./event.model";
import type { EventListFilters, EventsRepository } from "./events.repository";
import { createSeedEvents } from "./events.repository.memory";

export class DrizzleEventsRepository implements EventsRepository {
  private seeded = false;

  private async ensureSeeded(): Promise<void> {
    if (this.seeded) return;
    this.seeded = true;
    if (!(await claimSeed("events"))) return;
    const existing = await getDb().select().from(eventsTable).limit(1);
    if (existing.length === 0) {
      await getDb().insert(eventsTable).values(createSeedEvents()).onConflictDoNothing();
    }
  }

  async list(filters: EventListFilters): Promise<{ items: Event[]; total: number }> {
    await this.ensureSeeded();
    const now = Date.now();
    let items = (await getDb().select().from(eventsTable)) as Event[];

    if (filters.status) items = items.filter((e) => e.status === filters.status);
    if (filters.when === "upcoming") {
      items = items.filter((e) => Date.parse(e.startsAt) >= now);
    } else if (filters.when === "past") {
      items = items.filter((e) => Date.parse(e.endsAt ?? e.startsAt) < now);
    }

    items.sort((a, b) => {
      const diff = Date.parse(a.startsAt) - Date.parse(b.startsAt);
      return filters.when === "upcoming" ? diff : -diff;
    });

    const total = items.length;
    const start = (filters.page - 1) * filters.pageSize;
    return { items: items.slice(start, start + filters.pageSize), total };
  }

  async findById(id: string): Promise<Event | null> {
    await this.ensureSeeded();
    const rows = (await getDb().select().from(eventsTable).where(eq(eventsTable.id, id)).limit(1)) as Event[];
    return rows[0] ?? null;
  }

  async findBySlug(slug: string): Promise<Event | null> {
    await this.ensureSeeded();
    const rows = (await getDb().select().from(eventsTable).where(eq(eventsTable.slug, slug)).limit(1)) as Event[];
    return rows[0] ?? null;
  }

  async create(event: Event): Promise<Event> {
    const rows = (await getDb().insert(eventsTable).values(event).returning()) as Event[];
    return rows[0];
  }

  async update(id: string, patch: Partial<Event>): Promise<Event | null> {
    const rows = (await getDb().update(eventsTable).set(patch).where(eq(eventsTable.id, id)).returning()) as Event[];
    return rows[0] ?? null;
  }

  async delete(id: string): Promise<boolean> {
    const rows = await getDb().delete(eventsTable).where(eq(eventsTable.id, id)).returning();
    return rows.length > 0;
  }
}
