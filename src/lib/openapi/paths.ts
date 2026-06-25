/**
 * Registers every API operation. Paths are declared here once (mirroring the
 * route files) — the cost of zod-to-openapi vs. inferring routes, in exchange
 * for request/response schemas that come straight from our zod definitions.
 */

import { z } from "zod";
import { adminListQuerySchema, publicListQuerySchema } from "@/modules/events/event.schema";
import { BEARER, registry } from "./registry";
import {
  ErrorResponseSchema,
  EventCreateSchema,
  EventSchema,
  EventUpdateSchema,
  PaginatedEventsSchema,
  PaginatedPublicEventsSchema,
  PingResponseSchema,
  PublicEventDtoSchema,
} from "./schemas";

const json = (schema: z.ZodTypeAny) => ({ content: { "application/json": { schema } } });
const errorResponse = (description: string) => ({ description, ...json(ErrorResponseSchema) });
const adminSecurity = [{ [BEARER]: [] }];

// --- Health ---
registry.registerPath({
  method: "get",
  path: "/api/v1/public/ping",
  tags: ["Health"],
  summary: "Public liveness check",
  responses: { 200: { description: "OK", ...json(PingResponseSchema) } },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/admin/ping",
  tags: ["Health"],
  summary: "Protected liveness check",
  security: adminSecurity,
  responses: {
    200: { description: "OK", ...json(PingResponseSchema) },
    401: errorResponse("Missing or invalid admin token"),
  },
});

// --- Events (public) ---
registry.registerPath({
  method: "get",
  path: "/api/v1/public/events",
  tags: ["Events (public)"],
  summary: "List published events",
  request: { query: publicListQuerySchema },
  responses: {
    200: { description: "Published events (paginated)", ...json(PaginatedPublicEventsSchema) },
    400: errorResponse("Invalid query parameters"),
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/public/events/{slug}",
  tags: ["Events (public)"],
  summary: "Get a published event by slug",
  request: { params: z.object({ slug: z.string() }) },
  responses: {
    200: { description: "Event", ...json(PublicEventDtoSchema) },
    404: errorResponse("Event not found"),
  },
});

// --- Events (admin) ---
registry.registerPath({
  method: "get",
  path: "/api/v1/admin/events",
  tags: ["Events (admin)"],
  summary: "List all events (including drafts)",
  security: adminSecurity,
  request: { query: adminListQuerySchema },
  responses: {
    200: { description: "Events (paginated)", ...json(PaginatedEventsSchema) },
    401: errorResponse("Missing or invalid admin token"),
  },
});

registry.registerPath({
  method: "post",
  path: "/api/v1/admin/events",
  tags: ["Events (admin)"],
  summary: "Create an event",
  security: adminSecurity,
  request: { body: json(EventCreateSchema) },
  responses: {
    201: { description: "Created", ...json(EventSchema) },
    400: errorResponse("Validation error"),
    401: errorResponse("Missing or invalid admin token"),
    409: errorResponse("Slug already in use"),
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/admin/events/{id}",
  tags: ["Events (admin)"],
  summary: "Get an event by id",
  security: adminSecurity,
  request: { params: z.object({ id: z.string() }) },
  responses: {
    200: { description: "Event", ...json(EventSchema) },
    401: errorResponse("Missing or invalid admin token"),
    404: errorResponse("Event not found"),
  },
});

registry.registerPath({
  method: "patch",
  path: "/api/v1/admin/events/{id}",
  tags: ["Events (admin)"],
  summary: "Update an event",
  security: adminSecurity,
  request: { params: z.object({ id: z.string() }), body: json(EventUpdateSchema) },
  responses: {
    200: { description: "Updated", ...json(EventSchema) },
    400: errorResponse("Validation error"),
    401: errorResponse("Missing or invalid admin token"),
    404: errorResponse("Event not found"),
    409: errorResponse("Slug already in use"),
  },
});

registry.registerPath({
  method: "delete",
  path: "/api/v1/admin/events/{id}",
  tags: ["Events (admin)"],
  summary: "Delete an event",
  security: adminSecurity,
  request: { params: z.object({ id: z.string() }) },
  responses: {
    204: { description: "Deleted" },
    401: errorResponse("Missing or invalid admin token"),
    404: errorResponse("Event not found"),
  },
});
