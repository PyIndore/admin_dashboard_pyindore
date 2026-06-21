/**
 * TEMPORARY admin authentication.
 *
 * Guards the `/api/v1/admin/*` surface with a single static bearer token
 * (`ADMIN_API_TOKEN`). This is a placeholder so we can build and test the admin
 * API before the real auth mechanism exists.
 *
 * → Tracked in ARCHITECTURE.md "Backlog": replace with real auth (Supabase Auth).
 */

import { timingSafeEqual } from "node:crypto";
import { AppError, unauthorized } from "./api/errors";

export function requireAdmin(request: Request): void {
  const expected = process.env.ADMIN_API_TOKEN;
  if (!expected) {
    throw new AppError("INTERNAL_ERROR", "Admin authentication is not configured");
  }

  const token = extractBearerToken(request);
  if (!token || !safeEqual(token, expected)) {
    throw unauthorized("Invalid or missing admin token");
  }
}

function extractBearerToken(request: Request): string | null {
  const header = request.headers.get("authorization");
  if (!header?.startsWith("Bearer ")) return null;
  const token = header.slice("Bearer ".length).trim();
  return token.length > 0 ? token : null;
}

/** Constant-time comparison to avoid leaking the token via timing. */
function safeEqual(a: string, b: string): boolean {
  const aBuf = Buffer.from(a);
  const bBuf = Buffer.from(b);
  if (aBuf.length !== bBuf.length) return false;
  return timingSafeEqual(aBuf, bBuf);
}
