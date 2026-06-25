/** Admin user accounts + the lazy-seeded owner. The owner (admin@pyindore.com) is the only `owner` role. */

import { makeRepository } from "@/lib/crud/make-repository";
import { hashPassword, verifyPassword } from "./password";

export interface AdminUser {
  id: string;
  email: string;
  name: string | null;
  role: "owner" | "admin";
  passwordHash: string;
  status: "active" | "disabled";
  lastLoginAt: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export const OWNER_EMAIL = "admin@pyindore.com";
export const isOwnerEmail = (email: string) => email.trim().toLowerCase() === OWNER_EMAIL;

const repo = makeRepository<AdminUser>({ resource: "admin-users", seed: [] });
const now = () => new Date().toISOString();
const norm = (e: string) => e.trim().toLowerCase();

let seeded = false;
export async function seedOwner(): Promise<void> {
  if (seeded) return;
  seeded = true;
  const existing = await repo.findBy((u) => u.email === OWNER_EMAIL);
  if (!existing) {
    const pw = process.env.ADMIN_SEED_PASSWORD || "ChangeMe!123";
    await repo.create({
      id: crypto.randomUUID(),
      email: OWNER_EMAIL,
      name: "Owner",
      role: "owner",
      passwordHash: hashPassword(pw),
      status: "active",
      lastLoginAt: null,
      createdBy: null,
      createdAt: now(),
      updatedAt: now(),
    });
  }
}

export async function getByEmail(email: string): Promise<AdminUser | null> {
  await seedOwner();
  return repo.findBy((u) => u.email === norm(email));
}
export async function getById(id: string): Promise<AdminUser | null> {
  await seedOwner();
  return repo.findById(id);
}
export async function listUsers(): Promise<AdminUser[]> {
  await seedOwner();
  const { items } = await repo.list({ page: 1, pageSize: 1000 }, undefined, (a, b) => a.createdAt.localeCompare(b.createdAt));
  return items;
}
export async function verifyCredentials(email: string, password: string): Promise<AdminUser | null> {
  const u = await getByEmail(email);
  if (!u || u.status !== "active") return null;
  return verifyPassword(password, u.passwordHash) ? u : null;
}
export async function markLogin(id: string): Promise<void> {
  await repo.update(id, { lastLoginAt: now(), updatedAt: now() });
}

/** Always creates a regular `admin` (a second owner can't be created via the UI). */
export async function createUser(
  input: { email: string; name?: string | null; password: string },
  createdBy: string | null,
): Promise<AdminUser> {
  await seedOwner();
  const email = norm(input.email);
  if (await repo.findBy((u) => u.email === email)) throw new Error("A user with that email already exists.");
  return repo.create({
    id: crypto.randomUUID(),
    email,
    name: input.name ?? null,
    role: "admin",
    passwordHash: hashPassword(input.password),
    status: "active",
    lastLoginAt: null,
    createdBy,
    createdAt: now(),
    updatedAt: now(),
  });
}

export async function setStatus(id: string, status: "active" | "disabled"): Promise<AdminUser | null> {
  const u = await repo.findById(id);
  if (!u || u.role === "owner") return null; // never disable the owner
  return repo.update(id, { status, updatedAt: now() });
}
export async function setPassword(id: string, password: string): Promise<void> {
  await repo.update(id, { passwordHash: hashPassword(password), updatedAt: now() });
}
export async function deleteUser(id: string): Promise<boolean> {
  const u = await repo.findById(id);
  if (!u || u.role === "owner") return false; // never delete the owner
  return repo.delete(id);
}
