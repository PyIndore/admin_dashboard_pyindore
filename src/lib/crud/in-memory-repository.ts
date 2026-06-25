/**
 * Generic in-memory store used by every collection resource. Process-local and
 * non-persistent (same trade-off as the Events repository); deep-clones on the
 * boundary so callers can't mutate stored state.
 *
 * → ARCHITECTURE.md "Backlog": swap for Supabase-backed repositories.
 */

import type { Repository } from "./repository";
import type { Identifiable, ListOptions, ListResult } from "./types";

const clone = <T>(value: T): T => structuredClone(value);

export class InMemoryRepository<T extends Identifiable> implements Repository<T> {
  protected readonly items = new Map<string, T>();

  constructor(seed: T[] = []) {
    for (const item of seed) this.items.set(item.id, clone(item));
  }

  async list(
    options: ListOptions,
    filter?: (item: T) => boolean,
    sort?: (a: T, b: T) => number,
  ): Promise<ListResult<T>> {
    let items = [...this.items.values()];
    if (filter) items = items.filter(filter);
    if (sort) items.sort(sort);

    const total = items.length;
    const start = (options.page - 1) * options.pageSize;
    return { items: items.slice(start, start + options.pageSize).map(clone), total };
  }

  async findById(id: string): Promise<T | null> {
    const item = this.items.get(id);
    return item ? clone(item) : null;
  }

  async findBy(predicate: (item: T) => boolean): Promise<T | null> {
    const item = [...this.items.values()].find(predicate);
    return item ? clone(item) : null;
  }

  async create(entity: T): Promise<T> {
    this.items.set(entity.id, clone(entity));
    return clone(entity);
  }

  async update(id: string, patch: Partial<T>): Promise<T | null> {
    const existing = this.items.get(id);
    if (!existing) return null;
    const updated: T = { ...existing, ...patch, id: existing.id };
    this.items.set(id, updated);
    return clone(updated);
  }

  async delete(id: string): Promise<boolean> {
    return this.items.delete(id);
  }
}
