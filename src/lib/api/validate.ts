/**
 * Boundary validation helpers. Both throw on invalid input — a thrown
 * `ZodError` is turned into a `VALIDATION_ERROR` by the central route handler,
 * and a malformed JSON body is reported the same way.
 */

import { z } from "zod";
import { validationError } from "./errors";

export async function parseJsonBody<TSchema extends z.ZodTypeAny>(
  schema: TSchema,
  request: Request,
): Promise<z.infer<TSchema>> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw validationError("Request body must be valid JSON");
  }
  return schema.parse(raw);
}

export function parseQuery<TSchema extends z.ZodTypeAny>(
  schema: TSchema,
  searchParams: URLSearchParams,
): z.infer<TSchema> {
  return schema.parse(Object.fromEntries(searchParams));
}
