/**
 * Response builders that enforce the API's wire conventions:
 * - success payloads are returned directly (lists are paginated objects),
 * - every response carries an `x-request-id` header for tracing,
 * - errors follow the Error Contract `{ error: { code, message, details? }, requestId }`.
 */

import { AppError } from "./errors";

const REQUEST_ID_HEADER = "x-request-id";

function withRequestId(requestId: string, init?: ResponseInit): ResponseInit {
  return { ...init, headers: { ...init?.headers, [REQUEST_ID_HEADER]: requestId } };
}

export function jsonOk<T>(data: T, requestId: string, status = 200): Response {
  return Response.json(data, withRequestId(requestId, { status }));
}

export function jsonCreated<T>(data: T, requestId: string): Response {
  return jsonOk(data, requestId, 201);
}

export function jsonNoContent(requestId: string): Response {
  return new Response(null, withRequestId(requestId, { status: 204 }));
}

export function jsonError(error: AppError, requestId: string): Response {
  return Response.json(
    {
      error: { code: error.code, message: error.message, details: error.details },
      requestId,
    },
    withRequestId(requestId, { status: error.status }),
  );
}

/** Shape of a paginated list response. */
export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}
