/**
 * Route-handler factories so each resource's route files are 1–2 line
 * re-exports. Every handler runs inside `handle()` (error contract) and admin
 * handlers gate on `requireAdmin`.
 */

import type { z } from "zod";
import { handle } from "@/lib/api/route-handler";
import { jsonCreated, jsonNoContent, jsonOk } from "@/lib/api/responses";
import { parseJsonBody, parseQuery } from "@/lib/api/validate";
import { requireAdmin } from "@/lib/auth";
import type { CreateInput, CrudEntity, CrudService, UpdateInput } from "./crud-service";

interface IdCtx {
  params: Promise<{ id: string }>;
}
interface SlugCtx {
  params: Promise<{ slug: string }>;
}

export interface CrudRouteSchemas {
  publicListQuery: z.ZodTypeAny;
  adminListQuery: z.ZodTypeAny;
  createSchema: z.ZodTypeAny;
  updateSchema: z.ZodTypeAny;
}

export function makeCrudRoutes<T extends CrudEntity, P>(
  service: CrudService<T, P>,
  schemas: CrudRouteSchemas,
) {
  return {
    publicList: (request: Request) =>
      handle(request, async (requestId) => {
        const query = parseQuery(schemas.publicListQuery, new URL(request.url).searchParams);
        return jsonOk(await service.listPublished(query), requestId);
      }),

    publicGetBySlug: (request: Request, ctx: SlugCtx) =>
      handle(request, async (requestId) => {
        const { slug } = await ctx.params;
        return jsonOk(await service.getPublishedBySlug(slug), requestId);
      }),

    adminList: (request: Request) =>
      handle(request, async (requestId) => {
        requireAdmin(request);
        const query = parseQuery(schemas.adminListQuery, new URL(request.url).searchParams);
        return jsonOk(await service.listAll(query), requestId);
      }),

    adminCreate: (request: Request) =>
      handle(request, async (requestId) => {
        requireAdmin(request);
        const input = await parseJsonBody(schemas.createSchema, request);
        return jsonCreated(await service.create(input as CreateInput<T>), requestId);
      }),

    adminGet: (request: Request, ctx: IdCtx) =>
      handle(request, async (requestId) => {
        requireAdmin(request);
        const { id } = await ctx.params;
        return jsonOk(await service.getById(id), requestId);
      }),

    adminPatch: (request: Request, ctx: IdCtx) =>
      handle(request, async (requestId) => {
        requireAdmin(request);
        const { id } = await ctx.params;
        const input = await parseJsonBody(schemas.updateSchema, request);
        return jsonOk(await service.update(id, input as UpdateInput<T>), requestId);
      }),

    adminDelete: (request: Request, ctx: IdCtx) =>
      handle(request, async (requestId) => {
        requireAdmin(request);
        const { id } = await ctx.params;
        await service.remove(id);
        return jsonNoContent(requestId);
      }),
  };
}
