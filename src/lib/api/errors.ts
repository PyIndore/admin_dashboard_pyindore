/**
 * Application error model and the public Error Contract.
 *
 * Every failure that reaches a client is an `AppError`. The central route
 * handler (see `route-handler.ts`) converts unknown throws into one of these,
 * so handlers can simply `throw` and trust the contract is honoured.
 */

export type ErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "INTERNAL_ERROR";

export const statusByCode: Record<ErrorCode, number> = {
  VALIDATION_ERROR: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_ERROR: 500,
};

export class AppError extends Error {
  readonly code: ErrorCode;
  /** Safe, client-facing extra context (e.g. field validation issues). */
  readonly details?: unknown;

  constructor(code: ErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.details = details;
  }

  get status(): number {
    return statusByCode[this.code];
  }
}

// Convenience throwers — keep call sites readable.
export const notFound = (message = "Resource not found") =>
  new AppError("NOT_FOUND", message);

export const unauthorized = (message = "Authentication required") =>
  new AppError("UNAUTHORIZED", message);

export const forbidden = (message = "Not allowed") =>
  new AppError("FORBIDDEN", message);

export const conflict = (message: string, details?: unknown) =>
  new AppError("CONFLICT", message, details);

export const validationError = (message = "Invalid request", details?: unknown) =>
  new AppError("VALIDATION_ERROR", message, details);
