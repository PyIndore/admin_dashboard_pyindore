/** Resolve / require the signed-in user. Shared by server components, the auth actions, and audit logging. */

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE } from "./constants";
import { verifySession } from "./session";
import { type AdminUser, getById } from "./users";

export async function getCurrentUser(): Promise<AdminUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = verifySession(token);
  if (!session) return null;
  const user = await getById(session.userId);
  if (!user || user.status !== "active") return null;
  return user;
}

export async function requireSession(): Promise<AdminUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireOwner(): Promise<AdminUser> {
  const user = await requireSession();
  if (user.role !== "owner") redirect("/");
  return user;
}

export async function clientIp(): Promise<string | null> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
}
