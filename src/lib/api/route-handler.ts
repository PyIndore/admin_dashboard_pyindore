/**
 * `handle()` wraps the body of a route in a single place that:
 * - assigns a request id (reusing an inbound `x-request-id` if present),
 * - runs the handler,
 * - converts any thrown error into the documented Error Contract.
 *
 * Route files keep their natural Next signatures and call `handle` inside, so
 * dynamic params stay correctly typed (`await ctx.params`).
 *
 *   export async function GET(request: Request) {
 *     return handle(request, async (requestId) => jsonOk(data, requestId));
 *   }
 */

import { ZodError } from "zod";
import { AppError } from "./errors";
import { jsonError } from "./responses";

const REQUEST_ID_HEADER = "x-request-id";

export async function handle(
  request: Request,
  fn: (requestId: string) => Promise<Response>,
): Promise<Response> {
  const requestId = request.headers.get(REQUEST_ID_HEADER) ?? crypto.randomUUID();
  try {
    return await fn(requestId);
  } catch (error) {
    return jsonError(toAppError(error, requestId), requestId);
  }
}

function toAppError(error: unknown, requestId: string): AppError {
  if (error instanceof AppError) return error;
  if (error instanceof ZodError) {
    return new AppError("VALIDATION_ERROR", "Invalid request", error.flatten());
  }
  // Unexpected: log with the request id for correlation, return a generic
  // message so internals never reach the client.
  console.error(`[${requestId}] Unhandled error:`, error);
  return new AppError("INTERNAL_ERROR", "Something went wrong");
}
