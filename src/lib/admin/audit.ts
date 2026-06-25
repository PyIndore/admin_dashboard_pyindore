/** Append-only activity log. `logAudit` is best-effort and never throws into the caller. */

import { makeRepository } from "@/lib/crud/make-repository";
import { clientIp, getCurrentUser } from "./current-user";

export interface AuditEntry {
  id: string;
  userId: string | null;
  userEmail: string | null;
  action: string;
  targetType: string | null;
  targetId: string | null;
  summary: string | null;
  meta: Record<string, unknown> | null;
  ip: string | null;
  createdAt: string;
}

const repo = makeRepository<AuditEntry>({ resource: "audit-log", seed: [] });

export async function logAudit(e: {
  action: string;
  targetType?: string;
  targetId?: string;
  summary?: string;
  meta?: Record<string, unknown>;
  actor?: { id: string; email: string }; // pass explicitly when the session cookie isn't readable yet (login)
}): Promise<void> {
  try {
    const actor = e.actor ?? (await getCurrentUser());
    await repo.create({
      id: crypto.randomUUID(),
      userId: actor?.id ?? null,
      userEmail: actor?.email ?? null,
      action: e.action,
      targetType: e.targetType ?? null,
      targetId: e.targetId ?? null,
      summary: e.summary ?? null,
      meta: e.meta ?? null,
      ip: await clientIp(),
      createdAt: new Date().toISOString(),
    });
  } catch {
    /* logging must never break the action */
  }
}

export async function listAudit(opts: { page?: number; pageSize?: number; q?: string; action?: string } = {}) {
  const page = opts.page ?? 1;
  const pageSize = opts.pageSize ?? 100;
  const q = opts.q?.toLowerCase();
  const { items, total } = await repo.list(
    { page, pageSize },
    (e) =>
      (!opts.action || e.action.startsWith(opts.action)) &&
      (!q || (e.userEmail ?? "").toLowerCase().includes(q) || (e.summary ?? "").toLowerCase().includes(q) || e.action.includes(q)),
    (a, b) => b.createdAt.localeCompare(a.createdAt),
  );
  return { items, total, page, pageSize };
}
