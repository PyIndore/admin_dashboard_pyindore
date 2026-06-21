/**
 * Session signing for the admin UI. The login credential is the existing
 * `ADMIN_API_TOKEN` (same as the protected API); on success it is exchanged for
 * a signed, httpOnly cookie so the raw token never persists in the browser.
 *
 * → ARCHITECTURE.md Backlog: replace with Supabase Auth (email/password).
 */

import { createHmac, timingSafeEqual } from "node:crypto";
import { SESSION_MAX_AGE } from "./constants";

const secret = () => process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_API_TOKEN || "pyindore-dev-secret";

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

const safeEqual = (a: string, b: string) => {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
};

/** Signed session value: `<expiresAtMs>.<hmac>`. */
export function signSession(): string {
  const exp = String(Date.now() + SESSION_MAX_AGE * 1000);
  return `${exp}.${sign(exp)}`;
}

export function verifySession(token: string | undefined): boolean {
  if (!token) return false;
  const dot = token.lastIndexOf(".");
  if (dot < 1) return false;
  const exp = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  return safeEqual(sig, sign(exp)) && Number(exp) > Date.now();
}

/** Validate a submitted token against `ADMIN_API_TOKEN`. */
export function isValidAdminToken(token: string): boolean {
  const expected = process.env.ADMIN_API_TOKEN || "";
  return expected.length > 0 && safeEqual(token, expected);
}
