/**
 * Events domain logic. Routes call these functions; this layer owns the rules
 * (publish visibility, slug uniqueness, timestamps) and maps to public DTOs.
 */

import { conflict, notFound, validationError } from "@/lib/api/errors";
import type { Paginated } from "@/lib/api/responses";
import { slugify } from "@/lib/slug";
import { toPublicEventDto, type PublicEventDto } from "./event.dto";
import type { Event } from "./event.model";
import type {
  AdminListQuery,
  CreateEventInput,
  PublicListQuery,
  UpdateEventInput,
} from "./event.schema";
import { getEventsRepository } from "./events.repository.factory";

const repo = getEventsRepository;

// --- Public surface (published only, returns DTOs) ---

export async function listPublishedEvents(
  query: PublicListQuery,
): Promise<Paginated<PublicEventDto>> {
  const { items, total } = await repo().list({
    status: "published",
    when: query.when,
    page: query.page,
    pageSize: query.pageSize,
  });
  return {
    items: items.map(toPublicEventDto),
    page: query.page,
    pageSize: query.pageSize,
    total,
  };
}

export async function getPublishedEventBySlug(slug: string): Promise<PublicEventDto> {
  const event = await repo().findBySlug(slug);
  if (!event || event.status !== "published") throw notFound("Event not found");
  return toPublicEventDto(event);
}

// --- Admin surface (all statuses, returns full model) ---

export async function listEvents(query: AdminListQuery): Promise<Paginated<Event>> {
  const { items, total } = await repo().list({
    status: query.status,
    page: query.page,
    pageSize: query.pageSize,
  });
  return { items, page: query.page, pageSize: query.pageSize, total };
}

export async function getEventById(id: string): Promise<Event> {
  const event = await repo().findById(id);
  if (!event) throw notFound("Event not found");
  return event;
}

export async function createEvent(input: CreateEventInput): Promise<Event> {
  const now = new Date().toISOString();
  // Explicit slug is respected (or rejected on collision); a derived slug
  // auto-resolves to stay unique.
  const slug = input.slug
    ? await ensureSlugAvailable(input.slug)
    : await deriveUniqueSlug(input.title);

  const event: Event = {
    id: crypto.randomUUID(),
    slug,
    title: input.title,
    description: input.description,
    type: input.type,
    startsAt: input.startsAt,
    endsAt: input.endsAt ?? null,
    venue: input.venue,
    speaker: input.speaker ?? null,
    coverImageUrl: input.coverImageUrl ?? null,
    registrationUrl: input.registrationUrl ?? null,
    status: input.status,
    attendees: input.attendees ?? null,
    createdAt: now,
    updatedAt: now,
  };

  return repo().create(event);
}

export async function updateEvent(id: string, input: UpdateEventInput): Promise<Event> {
  const existing = await getEventById(id);

  // Slug only changes when explicitly provided — keeps public links stable.
  let slug = existing.slug;
  if (input.slug && input.slug !== existing.slug) {
    slug = await ensureSlugAvailable(input.slug, id);
  }

  const merged: Event = {
    ...existing,
    ...stripUndefined(input),
    slug,
    updatedAt: new Date().toISOString(),
  };

  // A new endsAt may now be combined with an existing startsAt (or vice versa).
  if (merged.endsAt && merged.endsAt < merged.startsAt) {
    throw validationError("endsAt must be on or after startsAt", {
      fieldErrors: { endsAt: ["endsAt must be on or after startsAt"] },
    });
  }

  const updated = await repo().update(id, merged);
  if (!updated) throw notFound("Event not found");
  return updated;
}

export async function deleteEvent(id: string): Promise<void> {
  const deleted = await repo().delete(id);
  if (!deleted) throw notFound("Event not found");
}

// --- Helpers ---

/** Derive a slug from a title, appending `-2`, `-3`, … until it's unused. */
async function deriveUniqueSlug(source: string): Promise<string> {
  const base = slugify(source) || "event";
  let candidate = base;
  let suffix = 2;
  while (await repo().findBySlug(candidate)) {
    candidate = `${base}-${suffix++}`;
  }
  return candidate;
}

/** Normalise an explicit slug and reject it if another event already owns it. */
async function ensureSlugAvailable(rawSlug: string, ignoreId?: string): Promise<string> {
  const slug = slugify(rawSlug) || "event";
  const found = await repo().findBySlug(slug);
  if (found && found.id !== ignoreId) {
    throw conflict(`Slug "${slug}" is already in use`, {
      fieldErrors: { slug: ["Slug is already in use"] },
    });
  }
  return slug;
}

function stripUndefined<T extends object>(obj: T): { [K in keyof T]?: Exclude<T[K], undefined> } {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) result[key] = value;
  }
  return result as { [K in keyof T]?: Exclude<T[K], undefined> };
}
