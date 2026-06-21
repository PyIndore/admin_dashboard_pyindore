/**
 * Request validation schemas for events. Types are inferred from these schemas
 * so the wire contract has a single source of truth.
 */

import { z } from "zod";
import { EVENT_STATUSES, EVENT_TYPES } from "./event.model";

const isoDateTime = z.string().datetime({ offset: true });

/** Base object shared by create (required) and update (partial). */
const eventInput = z
  .object({
    title: z.string().trim().min(1).max(200),
    description: z.string().trim().min(1).max(5000),
    type: z.enum(EVENT_TYPES),
    startsAt: isoDateTime,
    endsAt: isoDateTime.nullable().optional(),
    venue: z.string().trim().min(1).max(200),
    speaker: z.string().trim().min(1).max(200).nullable().optional(),
    coverImageUrl: z.string().url().nullable().optional(),
    registrationUrl: z.string().url().nullable().optional(),
    status: z.enum(EVENT_STATUSES).default("draft"),
    attendees: z.number().int().min(0).nullable().optional(),
    slug: z.string().trim().min(1).max(200).optional(),
  })
  .strict();

const endsAfterStarts = (data: { startsAt?: string; endsAt?: string | null }) =>
  !data.startsAt || !data.endsAt || data.endsAt >= data.startsAt;
const endsAfterStartsError = {
  path: ["endsAt"],
  message: "endsAt must be on or after startsAt",
};

export const createEventSchema = eventInput.refine(endsAfterStarts, endsAfterStartsError);

export const updateEventSchema = eventInput
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  })
  .refine(endsAfterStarts, endsAfterStartsError);

const pagination = {
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
};

export const publicListQuerySchema = z.object({
  when: z.enum(["upcoming", "past"]).optional(),
  ...pagination,
});

export const adminListQuerySchema = z.object({
  status: z.enum(EVENT_STATUSES).optional(),
  ...pagination,
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type PublicListQuery = z.infer<typeof publicListQuerySchema>;
export type AdminListQuery = z.infer<typeof adminListQuerySchema>;
