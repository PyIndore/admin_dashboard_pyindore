/**
 * Public representation of an event — the only event shape that crosses the
 * public API boundary. Internal/admin-only fields (`status`, timestamps) are
 * intentionally dropped. The schema is derived from `eventSchema`, so it stays
 * in sync and feeds the OpenAPI docs.
 */

import { z } from "zod";
import { eventSchema, type Event } from "./event.model";

export const publicEventDtoSchema = eventSchema.omit({
  status: true,
  createdAt: true,
  updatedAt: true,
});

export type PublicEventDto = z.infer<typeof publicEventDtoSchema>;

export function toPublicEventDto(event: Event): PublicEventDto {
  return {
    id: event.id,
    slug: event.slug,
    title: event.title,
    description: event.description,
    type: event.type,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    venue: event.venue,
    speaker: event.speaker,
    coverImageUrl: event.coverImageUrl,
    registrationUrl: event.registrationUrl,
    attendees: event.attendees,
  };
}
