/**
 * In-memory EventsRepository — process-local, non-persistent. Good enough to
 * build and test the API against; resets on server restart.
 *
 * → ARCHITECTURE.md "Backlog": replace with a Supabase-backed implementation.
 */

import type { Event } from "./event.model";
import type { EventListFilters, EventsRepository } from "./events.repository";

const DAY_MS = 24 * 60 * 60 * 1000;
const isoInDays = (days: number) => new Date(Date.now() + days * DAY_MS).toISOString();
const hoursLater = (iso: string, hours: number) =>
  new Date(Date.parse(iso) + hours * 60 * 60 * 1000).toISOString();

const clone = (event: Event): Event => ({ ...event });

export class InMemoryEventsRepository implements EventsRepository {
  private readonly events = new Map<string, Event>();

  constructor(seed: Event[] = []) {
    for (const event of seed) this.events.set(event.id, clone(event));
  }

  async list(filters: EventListFilters): Promise<{ items: Event[]; total: number }> {
    const now = Date.now();
    let items = [...this.events.values()];

    if (filters.status) {
      items = items.filter((event) => event.status === filters.status);
    }
    if (filters.when === "upcoming") {
      items = items.filter((event) => Date.parse(event.startsAt) >= now);
    } else if (filters.when === "past") {
      items = items.filter((event) => Date.parse(event.endsAt ?? event.startsAt) < now);
    }

    // Upcoming: soonest first. Otherwise: most recent first.
    items.sort((a, b) => {
      const diff = Date.parse(a.startsAt) - Date.parse(b.startsAt);
      return filters.when === "upcoming" ? diff : -diff;
    });

    const total = items.length;
    const start = (filters.page - 1) * filters.pageSize;
    const page = items.slice(start, start + filters.pageSize).map(clone);
    return { items: page, total };
  }

  async findById(id: string): Promise<Event | null> {
    const event = this.events.get(id);
    return event ? clone(event) : null;
  }

  async findBySlug(slug: string): Promise<Event | null> {
    const event = [...this.events.values()].find((e) => e.slug === slug);
    return event ? clone(event) : null;
  }

  async create(event: Event): Promise<Event> {
    this.events.set(event.id, clone(event));
    return clone(event);
  }

  async update(id: string, patch: Partial<Event>): Promise<Event | null> {
    const existing = this.events.get(id);
    if (!existing) return null;
    const updated: Event = { ...existing, ...patch, id: existing.id };
    this.events.set(id, updated);
    return clone(updated);
  }

  async delete(id: string): Promise<boolean> {
    return this.events.delete(id);
  }
}

/** A small, illustrative dataset so the API returns meaningful data in dev. */
export function createSeedEvents(): Event[] {
  const now = new Date().toISOString();
  const upcomingWorkshopStart = isoInDays(14);
  const upcomingTalkStart = isoInDays(30);
  const pastMeetupStart = isoInDays(-21);
  const draftSeminarStart = isoInDays(45);

  return [
    {
      id: crypto.randomUUID(),
      slug: "intro-to-fastapi",
      title: "Intro to FastAPI",
      description: "Build a production-ready REST API in Python with FastAPI.",
      type: "Workshop",
      startsAt: upcomingWorkshopStart,
      endsAt: hoursLater(upcomingWorkshopStart, 3),
      venue: "T-Hub, Indore",
      speaker: "Asha Verma",
      coverImageUrl: null,
      registrationUrl: "https://lu.ma/pyindore",
      status: "published",
      attendees: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: crypto.randomUUID(),
      slug: "async-python-deep-dive",
      title: "Async Python Deep Dive",
      description: "Understanding asyncio, event loops, and concurrency in Python.",
      type: "Talk",
      startsAt: upcomingTalkStart,
      endsAt: hoursLater(upcomingTalkStart, 2),
      venue: "IIT Indore",
      speaker: "Rohan Mehta",
      coverImageUrl: null,
      registrationUrl: null,
      status: "published",
      attendees: null,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: crypto.randomUUID(),
      slug: "pyindore-launch-meetup",
      title: "PyIndore Launch Meetup",
      description: "Our very first community meetup — lightning talks and networking.",
      type: "Meetup",
      startsAt: pastMeetupStart,
      endsAt: hoursLater(pastMeetupStart, 3),
      venue: "91springboard, Indore",
      speaker: null,
      coverImageUrl: null,
      registrationUrl: null,
      status: "published",
      attendees: 42,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: crypto.randomUUID(),
      slug: "data-engineering-seminar",
      title: "Data Engineering Seminar",
      description: "A draft event — not yet published.",
      type: "Seminar",
      startsAt: draftSeminarStart,
      endsAt: hoursLater(draftSeminarStart, 4),
      venue: "TBD",
      speaker: null,
      coverImageUrl: null,
      registrationUrl: null,
      status: "draft",
      attendees: null,
      createdAt: now,
      updatedAt: now,
    },
  ];
}
