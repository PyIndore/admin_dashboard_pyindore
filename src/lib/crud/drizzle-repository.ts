/**
 * Drizzle-backed repository. The content tables are small (a CMS), so it fetches
 * all rows and applies the JS filter/sort/paginate the services pass in — the
 * exact behaviour of the in-memory repo, so nothing upstream changes.
 *
 * On first access it lazily seeds an empty table — but only ONCE ever per resource
 * (tracked in `seed_state` via `claimSeed`), so a table the admin later empties is
 * not refilled. Seed content stays co-located with each module.
 *
 * The table is generic, so column access goes through small local casts.
 */

import { eq } from "drizzle-orm";
import type { PgTableWithColumns } from "drizzle-orm/pg-core";
import { getDb } from "@/db/client";
import type { Repository } from "./repository";
import { claimSeed } from "./seed-once";
import type { Identifiable, ListOptions, ListResult } from "./types";

/* eslint-disable @typescript-eslint/no-explicit-any */
type AnyTable = PgTableWithColumns<any>;

export class DrizzleRepository<T extends Identifiable> implements Repository<T> {
  private seeded = false;

  constructor(
    private readonly resource: string,
    private readonly table: AnyTable,
    private readonly seed: T[],
  ) {}

  private get idColumn() {
    return (this.table as any).id;
  }

  private async ensureSeeded(): Promise<void> {
    if (this.seeded) return;
    this.seeded = true;
    if (this.seed.length === 0) return;
    // Seed at most once, ever. If already claimed (or the marker table is unavailable),
    // never seed — so deleting every row stays deleted across cold starts.
    if (!(await claimSeed(this.resource))) return;
    const existing = await getDb().select().from(this.table).limit(1);
    if (existing.length === 0) {
      await getDb().insert(this.table).values(this.seed as any).onConflictDoNothing();
    }
  }

  async list(options: ListOptions, filter?: (item: T) => boolean, sort?: (a: T, b: T) => number): Promise<ListResult<T>> {
    await this.ensureSeeded();
    let items = (await getDb().select().from(this.table)) as unknown as T[];
    if (filter) items = items.filter(filter);
    if (sort) items = [...items].sort(sort);
    const total = items.length;
    const start = (options.page - 1) * options.pageSize;
    return { items: items.slice(start, start + options.pageSize), total };
  }

  async findById(id: string): Promise<T | null> {
    await this.ensureSeeded();
    const rows = (await getDb().select().from(this.table).where(eq(this.idColumn, id)).limit(1)) as unknown as T[];
    return rows[0] ?? null;
  }

  async findBy(predicate: (item: T) => boolean): Promise<T | null> {
    await this.ensureSeeded();
    const items = (await getDb().select().from(this.table)) as unknown as T[];
    return items.find(predicate) ?? null;
  }

  async create(entity: T): Promise<T> {
    const rows = (await getDb().insert(this.table).values(entity as any).returning()) as unknown as T[];
    return rows[0];
  }

  async update(id: string, patch: Partial<T>): Promise<T | null> {
    const rows = (await getDb()
      .update(this.table)
      .set(patch as any)
      .where(eq(this.idColumn, id))
      .returning()) as unknown as T[];
    return rows[0] ?? null;
  }

  async delete(id: string): Promise<boolean> {
    const rows = await getDb().delete(this.table).where(eq(this.idColumn, id)).returning();
    return rows.length > 0;
  }
}
