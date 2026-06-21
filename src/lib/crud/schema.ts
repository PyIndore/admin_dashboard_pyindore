/**
 * Shared schema building blocks so each collection resource only declares its
 * own fields. `collectionSchemas(fields)` returns the model/create/update/DTO
 * schemas; `toPublicDto` and `buildSeed` cover the common runtime bits.
 */

import { z } from "zod";
import { CrudService, type CrudEntity, type CrudServiceOptions } from "./crud-service";
import type { InMemoryRepository } from "./in-memory-repository";

export const STATUSES = ["draft", "published"] as const;
const isoDateTime = z.string().datetime({ offset: true });

const collectionMeta = {
  status: z.enum(STATUSES).default("draft"),
  order: z.coerce.number().int().default(0),
};

const entityMeta = {
  id: z.string().uuid(),
  status: z.enum(STATUSES),
  order: z.number().int(),
  createdAt: isoDateTime,
  updatedAt: isoDateTime,
};

export const pagination = {
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
};

/** Identical across resources — shared instances are fine (used inline). */
export const publicListQuerySchema = z.object({ ...pagination });
export const adminListQuerySchema = z.object({ ...pagination, status: z.enum(STATUSES).optional() });

const nonEmptyUpdate = { message: "Provide at least one field to update" } as const;

/** Compose the four schemas from a resource's own field shape. */
export function collectionSchemas<F extends z.ZodRawShape>(fields: F) {
  const writable = z.object({ ...fields, ...collectionMeta }).strict();
  const updateSchema = writable.partial().refine((data) => Object.keys(data).length > 0, nonEmptyUpdate);
  const modelSchema = z.object({ ...entityMeta, ...fields });
  const publicDtoSchema = modelSchema.omit({ status: true, createdAt: true, updatedAt: true });
  return { createSchema: writable, updateSchema, modelSchema, publicDtoSchema };
}

/**
 * Like `collectionSchemas` but the model gains a required `slug` and
 * create/update gain an optional one (the service auto-derives it when omitted).
 */
export function sluggedCollectionSchemas<F extends z.ZodRawShape>(fields: F) {
  const writable = z
    .object({ ...fields, ...collectionMeta, slug: z.string().trim().min(1).max(200).optional() })
    .strict();
  const updateSchema = writable.partial().refine((data) => Object.keys(data).length > 0, nonEmptyUpdate);
  const modelSchema = z.object({ ...entityMeta, slug: z.string(), ...fields });
  const publicDtoSchema = modelSchema.omit({ status: true, createdAt: true, updatedAt: true });
  return { createSchema: writable, updateSchema, modelSchema, publicDtoSchema };
}

/** Drop admin-only fields for the public surface. Works for any collection entity. */
export function toPublicDto<T extends CrudEntity>(entity: T): Omit<T, "status" | "createdAt" | "updatedAt"> {
  const copy = { ...entity } as Record<string, unknown>;
  delete copy.status;
  delete copy.createdAt;
  delete copy.updatedAt;
  return copy as Omit<T, "status" | "createdAt" | "updatedAt">;
}

/** Build seed entities from resource fields; fills id/timestamps, defaults status=published, order=index. */
export function buildSeed<T extends CrudEntity>(
  items: Array<Omit<T, "id" | "status" | "order" | "createdAt" | "updatedAt"> & Partial<Pick<T, "status" | "order">>>,
): T[] {
  const now = new Date().toISOString();
  return items.map(
    (item, index) =>
      ({ id: crypto.randomUUID(), status: "published", order: index, createdAt: now, updatedAt: now, ...item }) as unknown as T,
  );
}

/** Construct a typed CRUD service (infers entity + DTO types from the args). */
export function makeCrudService<T extends CrudEntity, P>(
  repo: InMemoryRepository<T>,
  mapPublic: (entity: T) => P,
  options?: CrudServiceOptions<T>,
): CrudService<T, P> {
  return new CrudService<T, P>(repo, mapPublic, options);
}
