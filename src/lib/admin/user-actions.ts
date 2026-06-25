"use server";

import { revalidatePath } from "next/cache";
import { logAudit } from "./audit";
import { getCurrentUser } from "./current-user";
import { createUser, deleteUser, setPassword, setStatus } from "./users";

export interface UserActionResult {
  ok: boolean;
  message?: string;
}

async function ownerOnly(): Promise<{ id: string; email: string } | null> {
  const user = await getCurrentUser();
  return user && user.role === "owner" ? { id: user.id, email: user.email } : null;
}

export async function addUser(input: { email: string; name?: string; password: string }): Promise<UserActionResult> {
  const owner = await ownerOnly();
  if (!owner) return { ok: false, message: "Only the owner can manage users." };
  if (!input.email.trim() || (input.password ?? "").length < 6)
    return { ok: false, message: "Email and a password of at least 6 characters are required." };
  try {
    const u = await createUser({ email: input.email, name: input.name || null, password: input.password }, owner.id);
    await logAudit({ action: "user.create", targetType: "admin_user", targetId: u.id, summary: `Created admin ${u.email}` });
    revalidatePath("/users");
    return { ok: true };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Could not create the user." };
  }
}

export async function toggleUserStatus(id: string, status: "active" | "disabled"): Promise<UserActionResult> {
  const owner = await ownerOnly();
  if (!owner) return { ok: false, message: "Only the owner can manage users." };
  const u = await setStatus(id, status);
  if (!u) return { ok: false, message: "That user can't be changed." };
  await logAudit({ action: "user.status", targetType: "admin_user", targetId: id, summary: `Set ${u.email} ${status}` });
  revalidatePath("/users");
  return { ok: true };
}

export async function removeUser(id: string): Promise<UserActionResult> {
  const owner = await ownerOnly();
  if (!owner) return { ok: false, message: "Only the owner can manage users." };
  if (id === owner.id) return { ok: false, message: "You can't remove yourself." };
  const ok = await deleteUser(id);
  if (!ok) return { ok: false, message: "That user can't be removed." };
  await logAudit({ action: "user.delete", targetType: "admin_user", targetId: id, summary: "Removed an admin user" });
  revalidatePath("/users");
  return { ok: true };
}

export async function resetUserPassword(id: string, password: string): Promise<UserActionResult> {
  const owner = await ownerOnly();
  if (!owner) return { ok: false, message: "Only the owner can manage users." };
  if ((password ?? "").length < 6) return { ok: false, message: "Password must be at least 6 characters." };
  await setPassword(id, password);
  await logAudit({ action: "user.password", targetType: "admin_user", targetId: id, summary: "Reset a user's password" });
  return { ok: true };
}
