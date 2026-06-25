/**
 * Registers the standard CRUD schemas + paths for a collection resource into
 * the OpenAPI registry, so each resource documents itself in one call and
 * `/api-docs` lists everything. The shared `ErrorResponse` schema and bearer
 * scheme are passed in (registered once, by the events openapi setup) to avoid
 * duplicate component registration.
 */

import type { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

/** Shared deps passed to every resource's OpenAPI registration. */
export interface OpenApiContext {
  registry: OpenAPIRegistry;
  bearer: string;
  errorResponse: z.ZodTypeAny;
}

export interface CrudOpenApiConfig extends OpenApiContext {
  name: string; // PascalCase, used for component names
  plural: string; // URL path segment
  modelSchema: z.ZodTypeAny;
  publicDtoSchema: z.ZodTypeAny;
  createSchema: z.ZodTypeAny;
  updateSchema: z.ZodTypeAny;
  publicListQuery: z.AnyZodObject;
  adminListQuery: z.AnyZodObject;
  slugDetail?: boolean; // adds GET /public/{plural}/{slug}
}

const paginated = (item: z.ZodTypeAny) =>
  z.object({
    items: z.array(item),
    page: z.number().int(),
    pageSize: z.number().int(),
    total: z.number().int(),
  });

export function registerCrudOpenApi(cfg: CrudOpenApiConfig): void {
  const { registry, name, plural } = cfg;
  const tagPublic = `${name} (public)`;
  const tagAdmin = `${name} (admin)`;
  const security = [{ [cfg.bearer]: [] }];
  const base = "/api/v1";

  const Model = registry.register(name, cfg.modelSchema);
  const Public = registry.register(`${name}Public`, cfg.publicDtoSchema);
  const Create = registry.register(`${name}Create`, cfg.createSchema);
  const Update = registry.register(`${name}Update`, cfg.updateSchema);
  const PaginatedModel = registry.register(`Paginated${name}`, paginated(Model));
  const PaginatedPublic = registry.register(`Paginated${name}Public`, paginated(Public));

  const json = (schema: z.ZodTypeAny) => ({ content: { "application/json": { schema } } });
  const err = (description: string) => ({ description, ...json(cfg.errorResponse) });

  registry.registerPath({
    method: "get",
    path: `${base}/public/${plural}`,
    tags: [tagPublic],
    summary: `List published ${plural}`,
    request: { query: cfg.publicListQuery },
    responses: { 200: { description: "OK", ...json(PaginatedPublic) }, 400: err("Invalid query") },
  });

  if (cfg.slugDetail) {
    registry.registerPath({
      method: "get",
      path: `${base}/public/${plural}/{slug}`,
      tags: [tagPublic],
      summary: `Get a published ${name} by slug`,
      request: { params: z.object({ slug: z.string() }) },
      responses: { 200: { description: "OK", ...json(Public) }, 404: err("Not found") },
    });
  }

  registry.registerPath({
    method: "get",
    path: `${base}/admin/${plural}`,
    tags: [tagAdmin],
    summary: `List all ${plural} (including drafts)`,
    security,
    request: { query: cfg.adminListQuery },
    responses: { 200: { description: "OK", ...json(PaginatedModel) }, 401: err("Unauthorized") },
  });

  registry.registerPath({
    method: "post",
    path: `${base}/admin/${plural}`,
    tags: [tagAdmin],
    summary: `Create a ${name}`,
    security,
    request: { body: json(Create) },
    responses: {
      201: { description: "Created", ...json(Model) },
      400: err("Validation error"),
      401: err("Unauthorized"),
      409: err("Conflict"),
    },
  });

  registry.registerPath({
    method: "get",
    path: `${base}/admin/${plural}/{id}`,
    tags: [tagAdmin],
    summary: `Get a ${name} by id`,
    security,
    request: { params: z.object({ id: z.string() }) },
    responses: {
      200: { description: "OK", ...json(Model) },
      401: err("Unauthorized"),
      404: err("Not found"),
    },
  });

  registry.registerPath({
    method: "patch",
    path: `${base}/admin/${plural}/{id}`,
    tags: [tagAdmin],
    summary: `Update a ${name}`,
    security,
    request: { params: z.object({ id: z.string() }), body: json(Update) },
    responses: {
      200: { description: "OK", ...json(Model) },
      400: err("Validation error"),
      401: err("Unauthorized"),
      404: err("Not found"),
      409: err("Conflict"),
    },
  });

  registry.registerPath({
    method: "delete",
    path: `${base}/admin/${plural}/{id}`,
    tags: [tagAdmin],
    summary: `Delete a ${name}`,
    security,
    request: { params: z.object({ id: z.string() }) },
    responses: {
      204: { description: "Deleted" },
      401: err("Unauthorized"),
      404: err("Not found"),
    },
  });
}
