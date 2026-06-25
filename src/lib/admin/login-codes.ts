/** Emailed one-time login codes + reusable env backup codes (used when email can't be delivered yet). */

import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import { makeRepository } from "@/lib/crud/make-repository";
import { CODE_MAX_ATTEMPTS, CODE_TTL_MS } from "./constants";

interface LoginCode {
  id: string;
  userId: string;
  codeHash: string;
  expiresAt: string;
  consumedAt: string | null;
  attempts: number;
  createdAt: string;
}

const repo = makeRepository<LoginCode>({ resource: "login-codes", seed: [] });
const now = () => new Date().toISOString();
const secret = () => process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_API_TOKEN || "pyindore-dev-secret";
const hashCode = (code: string) => createHash("sha256").update(`${secret()}:${code}`).digest("hex");

const constEq = (a: string, b: string) => {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
};

function backupCodes(): string[] {
  const raw =
    process.env.LOGIN_BACKUP_CODES ||
    "000000,111111,222222,333333,444444,555555,666666,777777,888888,999999";
  return raw.split(",").map((c) => c.trim()).filter(Boolean);
}

/** Generate a 6-digit code, store its hash, and return the plaintext (to email). */
export async function issueCode(userId: string): Promise<string> {
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await repo.create({
    id: crypto.randomUUID(),
    userId,
    codeHash: hashCode(code),
    expiresAt: new Date(Date.now() + CODE_TTL_MS).toISOString(),
    consumedAt: null,
    attempts: 0,
    createdAt: now(),
  });
  return code;
}

/** Valid if `code` matches an env backup code, or the user's latest unconsumed, unexpired OTP. */
export async function verifyCode(userId: string, code: string): Promise<boolean> {
  if (backupCodes().some((b) => constEq(b, code))) return true;

  const { items } = await repo.list(
    { page: 1, pageSize: 20 },
    (c) => c.userId === userId && !c.consumedAt,
    (a, b) => b.createdAt.localeCompare(a.createdAt),
  );
  const latest = items[0];
  if (!latest) return false;
  if (Date.parse(latest.expiresAt) <= Date.now()) return false;
  if (latest.attempts >= CODE_MAX_ATTEMPTS) return false;
  if (constEq(latest.codeHash, hashCode(code))) {
    await repo.update(latest.id, { consumedAt: now() });
    return true;
  }
  await repo.update(latest.id, { attempts: latest.attempts + 1 });
  return false;
}
