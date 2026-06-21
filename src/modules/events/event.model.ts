/**
 * The Event domain model — the canonical shape stored by the repository and
 * returned on the admin surface. Defined as a zod schema so it is the single
 * source of truth for both the TypeScript type and the OpenAPI docs. The public
 * surface gets a reduced DTO (see `event.dto.ts`).
 */

import { z } from "zod";

export const EVENT_TYPES = ["Workshop", "Seminar", "Meetup", "Talk", "Hackathon"] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const EVENT_STATUSES = ["draft", "published"] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

const isoDateTime = z.string().datetime({ offset: true });

export const eventSchema = z.object({
  id: z.string().uuid(),
  slug: z.string(), // unique, url-safe
  title: z.string(),
  description: z.string(),
  type: z.enum(EVENT_TYPES),
  startsAt: isoDateTime,
  endsAt: isoDateTime.nullable(),
  venue: z.string(),
  speaker: z.string().nullable(),
  coverImageUrl: z.string().url().nullable(),
  registrationUrl: z.string().url().nullable(),
  status: z.enum(EVENT_STATUSES), // admin-only concept
  attendees: z.number().int().nullable(), // populated for past events
  createdAt: isoDateTime,
  updatedAt: isoDateTime,
});

export type Event = z.infer<typeof eventSchema>;
