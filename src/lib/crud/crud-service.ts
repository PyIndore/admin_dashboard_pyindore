/**
 * Generic CRUD service for "ordered, publishable collection" resources. A
 * resource gets all of list/get/create/update/delete behaviour (timestamps,
 * publish-visibility, ordering, optional unique slug) by constructing one of
 * these with its repository + public-DTO mapper.
 *
 * The few internal casts are the price of the generic core; resource modules
 * stay fully typed.
 */

import { conflict, notFound } from "@/lib/api/errors";
import type { Paginated } from "@/lib/api/responses";
import { resolveUniqueSlug, slugify } from "@/lib/slug";
import type { InMemoryRepository } from "./in-memory-repository";
import type { Identifiable } from "./types";

export type Status = "draft" | "published";

/** Fields the service manages on every collection entity. */
export interface CrudEntity extends Identifiable {
  status: Status;
  order: number;
  createdAt: string;
  updatedAt: string;
}

type ServerManaged = "id" | "createdAt" | "updatedAt";

/** Validated create input: resource fields + status/order; slug is optional (auto-derived). */
export type CreateInput<T extends CrudEntity> = Omit<T, ServerManaged | "slug"> & { slug?: string };
/** Validated update input: any subset of the above. */
export type UpdateInput<T extends CrudEntity> = Partial<Omit<T, ServerManaged>>;

export interface ListQuery {
  page: number;
  pageSize: number;
  status?: Status;
}

export interface CrudServiceOptions<T extends CrudEntity> {
  /** When set, create/update derive and enforce a unique `slug` from this field. */
  slugSource?: (input: CreateInput<T>) => string;
}

const byOrder = <T extends CrudEntity>(a: T, b: T) => a.order - b.order;
const slugOf = (entity: object): string | undefined => (entity as { slug?: string }).slug;

export class CrudService<T extends CrudEntity, P> {
  constructor(
    private readonly repo: InMemoryRepository<T>,
    private readonly toPublicDto: (entity: T) => P,
    private readonly options: CrudServiceOptions<T> = {},
  ) {}

  // --- Public surface (published only, returns DTOs) ---

  async listPublished(query: ListQuery): Promise<Paginated<P>> {
    const { items, total } = await this.repo.list(
      { page: query.page, pageSize: query.pageSize },
      (e) => e.status === "published",
      byOrder,
    );
    return { items: items.map(this.toPublicDto), page: query.page, pageSize: query.pageSize, total };
  }

  async getPublishedBySlug(slug: string): Promise<P> {
    const entity = await this.repo.findBy((e) => slugOf(e) === slug);
    if (!entity || entity.status !== "published") throw notFound();
    return this.toPublicDto(entity);
  }

  // --- Admin surface (all statuses, full model) ---

  async listAll(query: ListQuery): Promise<Paginated<T>> {
    const { items, total } = await this.repo.list(
      { page: query.page, pageSize: query.pageSize },
      query.status ? (e) => e.status === query.status : undefined,
      byOrder,
    );
    return { items, page: query.page, pageSize: query.pageSize, total };
  }

  async getById(id: string): Promise<T> {
    const entity = await this.repo.findById(id);
    if (!entity) throw notFound();
    return entity;
  }

  async create(input: CreateInput<T>): Promise<T> {
    const now = new Date().toISOString();
    const base: Record<string, unknown> = { ...input };

    if (this.options.slugSource) {
      const explicit = typeof base.slug === "string" ? base.slug : undefined;
      base.slug = explicit
        ? await this.ensureSlugAvailable(explicit)
        : await this.deriveSlug(this.options.slugSource(input));
    }

    const entity = { ...base, id: crypto.randomUUID(), createdAt: now, updatedAt: now } as unknown as T;
    return this.repo.create(entity);
  }

  async update(id: string, input: UpdateInput<T>): Promise<T> {
    const existing = await this.getById(id);
    const patch = stripUndefined(input);

    if (this.options.slugSource && typeof patch.slug === "string" && patch.slug !== slugOf(existing)) {
      patch.slug = await this.ensureSlugAvailable(patch.slug, id);
    }

    const updated = await this.repo.update(id, {
      ...(patch as Partial<T>),
      updatedAt: new Date().toISOString(),
    } as Partial<T>);
    if (!updated) throw notFound();
    return updated;
  }

  async remove(id: string): Promise<void> {
    if (!(await this.repo.delete(id))) throw notFound();
  }

  // --- Slug helpers (only used when slugSource is configured) ---

  private deriveSlug(source: string): Promise<string> {
    return resolveUniqueSlug(source, async (s) => (await this.repo.findBy((e) => slugOf(e) === s)) !== null);
  }

  private async ensureSlugAvailable(raw: string, ignoreId?: string): Promise<string> {
    const slug = slugify(raw) || "item";
    const found = await this.repo.findBy((e) => slugOf(e) === slug);
    if (found && found.id !== ignoreId) {
      throw conflict(`Slug "${slug}" is already in use`, {
        fieldErrors: { slug: ["Slug is already in use"] },
      });
    }
    return slug;
  }
}

function stripUndefined<T extends object>(obj: T): { [K in keyof T]?: Exclude<T[K], undefined> } & { slug?: string } {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) result[key] = value;
  }
  return result as { [K in keyof T]?: Exclude<T[K], undefined> } & { slug?: string };
}
