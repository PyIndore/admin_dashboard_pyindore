/**
 * Signed session + pending-login tokens. Format: `<userId>.<expiresAtMs>.<hmac>`.
 * The HMAC payload is namespaced (`session:` vs `pending:`) so a pending token can't
 * be used as a full session. Secret = ADMIN_SESSION_SECRET || ADMIN_API_TOKEN.
 */

import { createHmac, timingSafeEqual } from "node:crypto";
import { PENDING_MAX_AGE, SESSION_MAX_AGE } from "./constants";

const secret = () => process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_API_TOKEN || "pyindore-dev-secret";
const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

const safeEqual = (a: string, b: string) => {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
};

function make(kind: "session" | "pending", userId: string, maxAgeSec: number): string {
  const exp = String(Date.now() + maxAgeSec * 1000);
  return `${userId}.${exp}.${sign(`${kind}:${userId}.${exp}`)}`;
}

function verify(kind: "session" | "pending", token: string | undefined): { userId: string } | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [userId, exp, sig] = parts;
  if (!safeEqual(sig, sign(`${kind}:${userId}.${exp}`))) return null;
  if (Number(exp) <= Date.now()) return null;
  return { userId };
}

export const signSession = (userId: string) => make("session", userId, SESSION_MAX_AGE);
export const verifySession = (token?: string) => verify("session", token);
export const signPending = (userId: string) => make("pending", userId, PENDING_MAX_AGE);
export const verifyPending = (token?: string) => verify("pending", token);
