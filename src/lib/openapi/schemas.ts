/**
 * Registers the reusable schema components. Each `registry.register(name, …)`
 * makes the schema a named component, so paths reference it as `$ref` instead
 * of inlining. The event schemas are the same ones used for validation — one
 * source of truth for code and docs.
 */

import { z } from "zod";
import { eventSchema } from "@/modules/events/event.model";
import { publicEventDtoSchema } from "@/modules/events/event.dto";
import { createEventSchema, updateEventSchema } from "@/modules/events/event.schema";
import { registry } from "./registry";

export const EventSchema = registry.register("Event", eventSchema);
export const PublicEventDtoSchema = registry.register("PublicEventDto", publicEventDtoSchema);
export const EventCreateSchema = registry.register("EventCreate", createEventSchema);
export const EventUpdateSchema = registry.register("EventUpdate", updateEventSchema);

export const ErrorResponseSchema = registry.register(
  "ErrorResponse",
  z.object({
    error: z.object({
      code: z.string(),
      message: z.string(),
      details: z.unknown().optional(),
    }),
    requestId: z.string(),
  }),
);

const paginated = (item: z.ZodTypeAny) =>
  z.object({
    items: z.array(item),
    page: z.number().int(),
    pageSize: z.number().int(),
    total: z.number().int(),
  });

export const PaginatedEventsSchema = registry.register("PaginatedEvents", paginated(EventSchema));
export const PaginatedPublicEventsSchema = registry.register(
  "PaginatedPublicEvents",
  paginated(PublicEventDtoSchema),
);

export const PingResponseSchema = registry.register(
  "PingResponse",
  z.object({
    status: z.string(),
    service: z.string().optional(),
    scope: z.string().optional(),
    version: z.string().optional(),
    timestamp: z.string(),
  }),
);
