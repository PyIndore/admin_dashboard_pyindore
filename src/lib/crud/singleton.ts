/**
 * Singleton (one record) resources like SiteConfig. PATCH does a shallow
 * top-level merge (a provided section replaces that whole section).
 *
 * In-memory or Drizzle-backed (a single-row `{ id, value }` table) depending on
 * whether DATABASE_URL is set; lazily seeds the row on first read.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
import { eq } from "drizzle-orm";
import type { PgTableWithColumns } from "drizzle-orm/pg-core";
import type { z } from "zod";
import { handle } from "@/lib/api/route-handler";
import { jsonOk } from "@/lib/api/responses";
import { parseJsonBody } from "@/lib/api/validate";
import { requireAdmin } from "@/lib/auth";
import { getDb, isDbEnabled } from "@/db/client";

export interface Singleton<T> {
  get(): Promise<T>;
  update(patch: Partial<T>): Promise<T>;
}

export class InMemorySingleton<T> implements Singleton<T> {
  private value: T;

  constructor(initial: T) {
    this.value = structuredClone(initial);
  }

  async get(): Promise<T> {
    return structuredClone(this.value);
  }

  async update(patch: Partial<T>): Promise<T> {
    this.value = { ...this.value, ...patch };
    return this.get();
  }
}

/** Drizzle singleton over a `{ id, value(jsonb) }` table; row id is always 1. */
export class DrizzleSingleton<T> implements Singleton<T> {
  constructor(
    private readonly table: PgTableWithColumns<any>,
    private readonly seed: T,
  ) {}

  async get(): Promise<T> {
    const rows = (await getDb().select().from(this.table).where(eq((this.table as any).id, 1)).limit(1)) as Array<{ value: T }>;
    if (rows[0]) return rows[0].value;
    await getDb().insert(this.table).values({ id: 1, value: this.seed } as any).onConflictDoNothing();
    return this.seed;
  }

  async update(patch: Partial<T>): Promise<T> {
    const next = { ...(await this.get()), ...patch };
    await getDb().update(this.table).set({ value: next } as any).where(eq((this.table as any).id, 1));
    return next;
  }
}

export function makeSingleton<T>(opts: { table: PgTableWithColumns<any>; seed: T }): Singleton<T> {
  return isDbEnabled() ? new DrizzleSingleton<T>(opts.table, opts.seed) : new InMemorySingleton<T>(opts.seed);
}

export function makeSingletonRoutes<T>(singleton: Singleton<T>, patchSchema: z.ZodTypeAny) {
  return {
    publicGet: (request: Request) =>
      handle(request, async (requestId) => jsonOk(await singleton.get(), requestId)),

    adminGet: (request: Request) =>
      handle(request, async (requestId) => {
        requireAdmin(request);
        return jsonOk(await singleton.get(), requestId);
      }),

    adminPatch: (request: Request) =>
      handle(request, async (requestId) => {
        requireAdmin(request);
        const patch = await parseJsonBody(patchSchema, request);
        return jsonOk(await singleton.update(patch as Partial<T>), requestId);
      }),
  };
}
