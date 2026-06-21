import { z } from "zod";
import { type OpenApiContext, registerCrudOpenApi } from "@/lib/crud/crud-openapi";
import { makeCrudRoutes } from "@/lib/crud/crud-routes";
import { makeRepository } from "@/lib/crud/make-repository";
import {
  adminListQuerySchema,
  buildSeed,
  collectionSchemas,
  makeCrudService,
  publicListQuerySchema,
  toPublicDto,
} from "@/lib/crud/schema";

const fields = {
  name: z.string().trim().min(1).max(120),
  logoUrl: z.string().url().nullable().default(null),
  url: z.string().url(),
  tier: z.string().trim().max(40).nullable().default(null), // e.g. "gold" | "silver"
};

const { modelSchema, createSchema, updateSchema, publicDtoSchema } = collectionSchemas(fields);
export type Sponsor = z.infer<typeof modelSchema>;

const repo = makeRepository<Sponsor>({ resource: "sponsors", seed: buildSeed<Sponsor>([]) });

const service = makeCrudService(repo, toPublicDto<Sponsor>);

export const sponsorsRoutes = makeCrudRoutes(service, {
  publicListQuery: publicListQuerySchema,
  adminListQuery: adminListQuerySchema,
  createSchema,
  updateSchema,
});

export function registerSponsorsOpenApi(ctx: OpenApiContext) {
  registerCrudOpenApi({
    ...ctx,
    name: "Sponsor",
    plural: "sponsors",
    modelSchema,
    publicDtoSchema,
    createSchema,
    updateSchema,
    publicListQuery: publicListQuerySchema,
    adminListQuery: adminListQuerySchema,
  });
}
