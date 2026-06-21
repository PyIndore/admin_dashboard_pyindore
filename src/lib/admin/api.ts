/**
 * Server-side client for the admin UI. It consumes this app's own `/api/v1`
 * over HTTP with the `ADMIN_API_TOKEN` — so the UI reuses the exact validated
 * API (error contract included) and the API modules stay untouched. The token
 * never reaches the browser (these run only in Server Components / Actions).
 */

import { headers } from "next/headers";

export interface ApiErrorBody {
  error: { code: string; message: string; details?: unknown };
  requestId?: string;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: ApiErrorBody | null,
  ) {
    super(body?.error?.message || `Request failed (${status})`);
    this.name = "ApiError";
  }
  /** zod field errors, when present (for form display). */
  get fieldErrors(): Record<string, string[]> | undefined {
    const d = this.body?.error?.details as { fieldErrors?: Record<string, string[]> } | undefined;
    return d?.fieldErrors;
  }
}

async function baseUrl(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3001";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${await baseUrl()}/api/v1${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.ADMIN_API_TOKEN ?? ""}`,
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  if (!res.ok) {
    let parsed: ApiErrorBody | null = null;
    try {
      parsed = (await res.json()) as ApiErrorBody;
    } catch {
      /* non-JSON error */
    }
    throw new ApiError(res.status, parsed);
  }
  return res.status === 204 ? (null as T) : ((await res.json()) as T);
}

export const apiGet = <T>(path: string) => request<T>("GET", path);
export const apiPost = <T>(path: string, body: unknown) => request<T>("POST", path, body);
export const apiPatch = <T>(path: string, body: unknown) => request<T>("PATCH", path, body);
export const apiDelete = (path: string) => request<null>("DELETE", path);

/** Convenience for paginated list responses. */
export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}
