/** Shared types for the generic CRUD foundation. */

export interface Identifiable {
  id: string;
}

export interface ListOptions {
  page: number;
  pageSize: number;
}

export interface ListResult<T> {
  items: T[];
  total: number;
}
