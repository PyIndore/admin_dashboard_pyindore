"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sendLoginCode } from "@/lib/mail/send";
import { logAudit } from "./audit";
import { PENDING_COOKIE, PENDING_MAX_AGE, SESSION_COOKIE, SESSION_MAX_AGE } from "./constants";
import { getCurrentUser } from "./current-user";
import { issueCode, verifyCode } from "./login-codes";
import { signPending, signSession, verifyPending } from "./session";
import { getById, markLogin, verifyCredentials } from "./users";

export interface LoginState {
  stage: "password" | "code";
  email?: string;
  error?: string;
}

const cookieOpts = (maxAge: number) =>
  ({ httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge }) as const;

/** Step 1 — verify email + password, email a one-time code, move to the code stage. */
export async function startLogin(_prev: LoginState | undefined, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  if (!email || !password) return { stage: "password", error: "Enter your email and password." };

  const user = await verifyCredentials(email, password);
  if (!user) {
    await logAudit({ action: "auth.login.failed", summary: `Failed login for ${email}` });
    return { stage: "password", email, error: "Invalid email or password." };
  }

  const code = await issueCode(user.id);
  try {
    await sendLoginCode(user, code);
  } catch {
    /* delivery may fail (unverified domain) — backup codes cover this */
  }
  (await cookies()).set(PENDING_COOKIE, signPending(user.id), cookieOpts(PENDING_MAX_AGE));
  await logAudit({ action: "auth.code.sent", actor: { id: user.id, email: user.email }, summary: `Login code sent to ${user.email}` });
  return { stage: "code", email: user.email };
}

/** Step 2 — verify the emailed code (or a backup code) and start the session. */
export async function verifyLoginCode(_prev: LoginState | undefined, formData: FormData): Promise<LoginState> {
  const code = String(formData.get("code") || "").trim();
  const store = await cookies();
  const pending = verifyPending(store.get(PENDING_COOKIE)?.value);
  if (!pending) return { stage: "password", error: "Your sign-in session expired. Please start again." };

  if (!(await verifyCode(pending.userId, code))) return { stage: "code", error: "Invalid or expired code." };

  const user = await getById(pending.userId);
  if (!user || user.status !== "active") return { stage: "password", error: "Account unavailable." };

  store.set(SESSION_COOKIE, signSession(user.id), cookieOpts(SESSION_MAX_AGE));
  store.delete(PENDING_COOKIE);
  await markLogin(user.id);
  await logAudit({ action: "auth.login", actor: { id: user.id, email: user.email }, summary: `${user.email} signed in` });
  redirect("/");
}

export async function logout(): Promise<void> {
  const user = await getCurrentUser();
  if (user) await logAudit({ action: "auth.logout", actor: { id: user.id, email: user.email }, summary: `${user.email} signed out` });
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  store.delete(PENDING_COOKIE);
  redirect("/login");
}
