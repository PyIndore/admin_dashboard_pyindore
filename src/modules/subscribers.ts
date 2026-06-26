/**
 * Community audience (mailing-list subscribers). Distinct from `members` (team/speakers).
 *
 * Service functions (`subscribe`, `confirmByToken`, `unsubscribeByToken`, …) are the
 * single source of truth — used by both the public API routes (for the community site)
 * and the hosted public pages (/join, /subscribe/confirm, /unsubscribe, /preferences).
 */

import { z } from "zod";
import { notFound } from "@/lib/api/errors";
import { handle } from "@/lib/api/route-handler";
import { jsonCreated, jsonNoContent, jsonOk, type Paginated } from "@/lib/api/responses";
import { parseJsonBody, parseQuery } from "@/lib/api/validate";
import { requireAdmin } from "@/lib/auth";
import type { OpenApiContext } from "@/lib/crud/crud-openapi";
import { makeRepository } from "@/lib/crud/make-repository";
import { pagination } from "@/lib/crud/schema";
import { getMailConfig } from "@/lib/mail/config";
import { appBaseUrl } from "@/lib/mail/links";
import { emailSendsRepo, sendConfirm, sendWelcome } from "@/lib/mail/send";

const STATUSES = ["pending", "subscribed", "unsubscribed", "bounced", "complained"] as const;

const subscriberSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string().nullable(),
  status: z.enum(STATUSES),
  interests: z.array(z.string()),
  experienceLevel: z.string().nullable(),
  tags: z.array(z.string()),
  source: z.string(),
  consentedAt: z.string().nullable(),
  confirmToken: z.string().nullable(),
  confirmedAt: z.string().nullable(),
  unsubscribeToken: z.string(),
  lastEmailedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Subscriber = z.infer<typeof subscriberSchema>;

const repo = makeRepository<Subscriber>({ resource: "subscribers", seed: [] });
export const subscribersRepo = repo;

// ── service ──

const now = () => new Date().toISOString();
const normEmail = (e: string) => e.trim().toLowerCase();

export interface SubscribeInput {
  email: string;
  name?: string | null;
  interests?: string[];
  experienceLevel?: string | null;
  source?: string;
}

/** Create or re-subscribe; sends confirm (double opt-in) or welcome. Idempotent for already-subscribed. */
export async function subscribe(input: SubscribeInput): Promise<{ status: string }> {
  const email = normEmail(input.email);
  const cfg = await getMailConfig();
  const existing = await repo.findBy((s) => s.email === email);
  const doubleOptIn = cfg.doubleOptIn;
  const status = doubleOptIn ? "pending" : "subscribed";
  const confirmToken = doubleOptIn ? crypto.randomUUID() : null;
  const ts = now();

  if (existing) {
    // Always enrich with any new profile data the caller provided — someone who gave only
    // their email via the newsletter and later joins (name/interests/level) must be updated,
    // not silently ignored. Don't overwrite a field that wasn't provided.
    const enrich = {
      name: input.name ?? existing.name,
      interests: input.interests?.length ? input.interests : existing.interests,
      experienceLevel: input.experienceLevel ?? existing.experienceLevel,
    };
    if (existing.status === "subscribed") {
      // Already in — just save the richer profile; no re-confirm / re-welcome.
      await repo.update(existing.id, { ...enrich, updatedAt: ts });
      return { status: "subscribed" };
    }
    const updated = await repo.update(existing.id, {
      ...enrich,
      status,
      confirmToken,
      consentedAt: status === "subscribed" ? ts : existing.consentedAt,
      updatedAt: ts,
    });
    if (updated) await afterSubscribe(updated, status, confirmToken);
    return { status };
  }

  const sub: Subscriber = {
    id: crypto.randomUUID(),
    email,
    name: input.name ?? null,
    status,
    interests: input.interests ?? [],
    experienceLevel: input.experienceLevel ?? null,
    tags: [],
    source: input.source ?? "join",
    consentedAt: status === "subscribed" ? ts : null,
    confirmToken,
    confirmedAt: null,
    unsubscribeToken: crypto.randomUUID(),
    lastEmailedAt: null,
    createdAt: ts,
    updatedAt: ts,
  };
  await repo.create(sub);
  await afterSubscribe(sub, status, confirmToken);
  return { status };
}

async function afterSubscribe(sub: Subscriber, status: string, confirmToken: string | null): Promise<void> {
  try {
    if (status === "subscribed") await sendWelcome(sub);
    else if (confirmToken) await sendConfirm({ ...sub, confirmToken });
  } catch {
    /* email failures shouldn't fail the signup */
  }
}

export async function confirmByToken(token: string): Promise<Subscriber | null> {
  const sub = await repo.findBy((s) => s.confirmToken === token);
  if (!sub) return null;
  const ts = now();
  const updated = await repo.update(sub.id, {
    status: "subscribed",
    confirmedAt: ts,
    consentedAt: sub.consentedAt ?? ts,
    confirmToken: null,
    updatedAt: ts,
  });
  if (updated && sub.status !== "subscribed") {
    try {
      await sendWelcome(updated);
    } catch {
      /* best effort */
    }
  }
  return updated;
}

export async function unsubscribeByToken(token: string): Promise<Subscriber | null> {
  const sub = await repo.findBy((s) => s.unsubscribeToken === token);
  if (!sub) return null;
  if (sub.status === "unsubscribed") return sub;
  return repo.update(sub.id, { status: "unsubscribed", updatedAt: now() });
}

export async function getByUnsubscribeToken(token: string): Promise<Subscriber | null> {
  return repo.findBy((s) => s.unsubscribeToken === token);
}

export async function updatePreferencesByToken(
  token: string,
  patch: { interests?: string[]; name?: string | null },
): Promise<Subscriber | null> {
  const sub = await repo.findBy((s) => s.unsubscribeToken === token);
  if (!sub) return null;
  return repo.update(sub.id, { ...patch, updatedAt: now() });
}

// ── public route: subscribe (honeypot + best-effort rate limit) ──

const subscribeBody = z
  .object({
    email: z.string().email(),
    name: z.string().trim().max(120).optional(),
    interests: z.array(z.string().max(40)).max(20).optional(),
    experienceLevel: z.enum(["beginner", "intermediate", "advanced"]).optional(),
    source: z.string().max(40).optional(),
    website: z.string().optional(), // honeypot — bots fill it
  })
  .strict();

const hits = new Map<string, number[]>();
function rateLimited(ip: string, limit = 5, windowMs = 60_000): boolean {
  const arr = (hits.get(ip) ?? []).filter((t) => Date.now() - t < windowMs);
  arr.push(Date.now());
  hits.set(ip, arr);
  return arr.length > limit;
}

const publicSubscribe = (request: Request) =>
  handle(request, async (requestId) => {
    const input = await parseJsonBody(subscribeBody, request);
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    if (input.website) return jsonCreated({ ok: true, status: "subscribed" }, requestId); // silently drop bots
    if (rateLimited(ip)) return jsonCreated({ ok: true, status: "pending" }, requestId); // soft-fail, no detail
    const { website: _hp, ...clean } = input;
    void _hp;
    const { status } = await subscribe(clean);
    return jsonCreated({ ok: true, status }, requestId);
  });

/** RFC 8058 one-click unsubscribe target (List-Unsubscribe-Post). POST unsubscribes; GET redirects to the page. */
const publicUnsubscribe = (request: Request) =>
  handle(request, async (requestId) => {
    const token = new URL(request.url).searchParams.get("token") ?? "";
    await unsubscribeByToken(token);
    if (request.method === "GET") {
      return Response.redirect(`${appBaseUrl()}/unsubscribe?token=${encodeURIComponent(token)}`, 302);
    }
    return jsonOk({ ok: true }, requestId);
  });

// ── admin routes ──

const adminCreate = z
  .object({
    email: z.string().email(),
    name: z.string().trim().max(120).optional(),
    interests: z.array(z.string()).optional(),
    experienceLevel: z.string().optional(),
    tags: z.array(z.string()).optional(),
    status: z.enum(STATUSES).optional(),
    source: z.string().optional(),
  })
  .strict();

const adminUpdate = z
  .object({
    name: z.string().nullable().optional(),
    status: z.enum(STATUSES).optional(),
    interests: z.array(z.string()).optional(),
    experienceLevel: z.string().nullable().optional(),
    tags: z.array(z.string()).optional(),
  })
  .strict()
  .refine((o) => Object.keys(o).length > 0, "Provide at least one field");

const listQuery = z.object({
  ...pagination,
  status: z.string().optional(),
  tag: z.string().optional(),
  interest: z.string().optional(),
  source: z.string().optional(),
  q: z.string().optional(),
});

const importBody = z.object({
  subscribers: z
    .array(
      z.object({
        email: z.string().email(),
        name: z.string().optional(),
        interests: z.array(z.string()).optional(),
        experienceLevel: z.string().optional(),
        tags: z.array(z.string()).optional(),
      }),
    )
    .max(5000),
});

interface IdCtx {
  params: Promise<{ id: string }>;
}

const adminList = (request: Request) =>
  handle(request, async (requestId) => {
    requireAdmin(request);
    const q = parseQuery(listQuery, new URL(request.url).searchParams);
    const term = q.q?.trim().toLowerCase();
    const filter = (s: Subscriber) =>
      (!q.status || s.status === q.status) &&
      (!q.source || s.source === q.source) &&
      (!q.tag || s.tags.includes(q.tag)) &&
      (!q.interest || s.interests.includes(q.interest)) &&
      (!term || s.email.toLowerCase().includes(term) || (s.name ?? "").toLowerCase().includes(term));
    const { items, total } = await repo.list(
      { page: q.page, pageSize: q.pageSize },
      filter,
      (a, b) => b.createdAt.localeCompare(a.createdAt),
    );
    const result: Paginated<Subscriber> = { items, page: q.page, pageSize: q.pageSize, total };
    return jsonOk(result, requestId);
  });

const adminGet = (request: Request, ctx: IdCtx) =>
  handle(request, async (requestId) => {
    requireAdmin(request);
    const { id } = await ctx.params;
    const found = await repo.findById(id);
    if (!found) throw notFound("Subscriber not found");
    const { items: history } = await emailSendsRepo.list(
      { page: 1, pageSize: 50 },
      (e) => e.subscriberId === id,
      (a, b) => (b.sentAt ?? "").localeCompare(a.sentAt ?? ""),
    );
    return jsonOk({ ...found, history }, requestId);
  });

const adminCreateHandler = (request: Request) =>
  handle(request, async (requestId) => {
    requireAdmin(request);
    const input = await parseJsonBody(adminCreate, request);
    const email = normEmail(input.email);
    const existing = await repo.findBy((s) => s.email === email);
    if (existing) {
      // Already exists — apply the provided fields rather than silently ignoring them.
      const updated = await repo.update(existing.id, {
        name: input.name ?? existing.name,
        interests: input.interests ?? existing.interests,
        experienceLevel: input.experienceLevel ?? existing.experienceLevel,
        tags: input.tags ?? existing.tags,
        status: input.status ?? existing.status,
        updatedAt: now(),
      });
      return jsonOk(updated ?? existing, requestId);
    }
    const ts = now();
    const sub: Subscriber = {
      id: crypto.randomUUID(),
      email,
      name: input.name ?? null,
      status: input.status ?? "subscribed",
      interests: input.interests ?? [],
      experienceLevel: input.experienceLevel ?? null,
      tags: input.tags ?? [],
      source: input.source ?? "manual",
      consentedAt: ts,
      confirmToken: null,
      confirmedAt: null,
      unsubscribeToken: crypto.randomUUID(),
      lastEmailedAt: null,
      createdAt: ts,
      updatedAt: ts,
    };
    await repo.create(sub);
    return jsonCreated(sub, requestId);
  });

const adminPatch = (request: Request, ctx: IdCtx) =>
  handle(request, async (requestId) => {
    requireAdmin(request);
    const { id } = await ctx.params;
    const input = await parseJsonBody(adminUpdate, request);
    const updated = await repo.update(id, { ...input, updatedAt: now() });
    if (!updated) throw notFound("Subscriber not found");
    return jsonOk(updated, requestId);
  });

const adminDelete = (request: Request, ctx: IdCtx) =>
  handle(request, async (requestId) => {
    requireAdmin(request);
    const { id } = await ctx.params;
    if (!(await repo.delete(id))) throw notFound("Subscriber not found");
    return jsonNoContent(requestId);
  });

const adminImport = (request: Request) =>
  handle(request, async (requestId) => {
    requireAdmin(request);
    const { subscribers } = await parseJsonBody(importBody, request);
    let created = 0;
    let skipped = 0;
    for (const row of subscribers) {
      const email = normEmail(row.email);
      if (await repo.findBy((s) => s.email === email)) {
        skipped++;
        continue;
      }
      const ts = now();
      await repo.create({
        id: crypto.randomUUID(),
        email,
        name: row.name ?? null,
        status: "subscribed",
        interests: row.interests ?? [],
        experienceLevel: row.experienceLevel ?? null,
        tags: row.tags ?? [],
        source: "import",
        consentedAt: ts,
        confirmToken: null,
        confirmedAt: null,
        unsubscribeToken: crypto.randomUUID(),
        lastEmailedAt: null,
        createdAt: ts,
        updatedAt: ts,
      });
      created++;
    }
    return jsonOk({ created, skipped }, requestId);
  });

const csvCell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

/** Build a CSV of all subscribers. Shared by the token-gated API export and the session-gated UI download. */
export async function subscribersCsv(): Promise<string> {
  const { items } = await repo.list({ page: 1, pageSize: 100000 });
  const header = "email,name,status,interests,experienceLevel,tags,source,createdAt";
  const rows = items.map((s) =>
    [s.email, s.name ?? "", s.status, s.interests.join("|"), s.experienceLevel ?? "", s.tags.join("|"), s.source, s.createdAt]
      .map((c) => csvCell(String(c)))
      .join(","),
  );
  return [header, ...rows].join("\n");
}

export const csvResponse = (csv: string) =>
  new Response(csv, {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="subscribers.csv"' },
  });

const adminExport = (request: Request) =>
  handle(request, async () => {
    requireAdmin(request);
    return csvResponse(await subscribersCsv());
  });

export const subscribersRoutes = {
  publicSubscribe,
  publicUnsubscribe,
  adminList,
  adminGet,
  adminCreate: adminCreateHandler,
  adminPatch,
  adminDelete,
  adminImport,
  adminExport,
};

// ── OpenAPI ──

export function registerSubscribersOpenApi(ctx: OpenApiContext) {
  const { registry } = ctx;
  const Model = registry.register("Subscriber", subscriberSchema);
  const Subscribe = registry.register("SubscribeRequest", subscribeBody);
  const json = (schema: z.ZodTypeAny) => ({ content: { "application/json": { schema } } });
  const err = (description: string) => ({ description, ...json(ctx.errorResponse) });
  const security = [{ [ctx.bearer]: [] }];

  registry.registerPath({
    method: "post",
    path: "/api/v1/public/subscribe",
    tags: ["Audience (public)"],
    summary: "Join the mailing list",
    request: { body: json(Subscribe) },
    responses: { 201: { description: "Accepted" }, 400: err("Validation error") },
  });
  registry.registerPath({
    method: "get",
    path: "/api/v1/admin/subscribers",
    tags: ["Audience (admin)"],
    summary: "List subscribers (filter: status, tag, interest, source, q)",
    security,
    request: { query: listQuery },
    responses: { 200: { description: "OK" }, 401: err("Unauthorized") },
  });
  registry.registerPath({
    method: "post",
    path: "/api/v1/admin/subscribers",
    tags: ["Audience (admin)"],
    summary: "Add a subscriber manually",
    security,
    request: { body: json(adminCreate) },
    responses: { 201: { description: "Created", ...json(Model) }, 401: err("Unauthorized") },
  });
  for (const method of ["get", "patch", "delete"] as const) {
    registry.registerPath({
      method,
      path: "/api/v1/admin/subscribers/{id}",
      tags: ["Audience (admin)"],
      summary: { get: "Get a subscriber", patch: "Update a subscriber", delete: "Delete a subscriber" }[method],
      security,
      request: { params: z.object({ id: z.string() }), ...(method === "patch" ? { body: json(adminUpdate) } : {}) },
      responses: { 200: { description: "OK", ...json(Model) }, 401: err("Unauthorized"), 404: err("Not found") },
    });
  }
}
