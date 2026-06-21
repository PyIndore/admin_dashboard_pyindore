import type { Identifiable, ListOptions, ListResult } from "./types";

/**
 * Storage interface shared by the in-memory and Drizzle implementations, so the
 * services don't know or care which backs them.
 */
export interface Repository<T extends Identifiable> {
  list(
    options: ListOptions,
    filter?: (item: T) => boolean,
    sort?: (a: T, b: T) => number,
  ): Promise<ListResult<T>>;
  findById(id: string): Promise<T | null>;
  findBy(predicate: (item: T) => boolean): Promise<T | null>;
  create(entity: T): Promise<T>;
  update(id: string, patch: Partial<T>): Promise<T | null>;
  delete(id: string): Promise<boolean>;
}
