/** Broadcasts / newsletters: compose in the admin, send to a segment, track stats. */

import { z } from "zod";
import { notFound } from "@/lib/api/errors";
import { handle } from "@/lib/api/route-handler";
import { jsonCreated, jsonNoContent, jsonOk, type Paginated } from "@/lib/api/responses";
import { parseJsonBody } from "@/lib/api/validate";
import { requireAdmin } from "@/lib/auth";
import type { OpenApiContext } from "@/lib/crud/crud-openapi";
import { makeRepository } from "@/lib/crud/make-repository";
import { type Audience, processCampaignBatch, queueCampaign, resolveAudience } from "@/lib/mail/broadcast";
import { getMailConfig } from "@/lib/mail/config";
import { sendEmail } from "@/lib/mail/mailer";
import { renderBroadcast } from "@/lib/mail/render";
import { emailSendsRepo } from "@/lib/mail/send";

const STATUSES = ["draft", "scheduled", "sending", "sent", "failed"] as const;

const audienceSchema = z.object({
  allSubscribed: z.boolean().optional(),
  tags: z.array(z.string()).optional(),
  interests: z.array(z.string()).optional(),
});

export interface Campaign {
  id: string;
  subject: string;
  preheader: string | null;
  body: string;
  audience: Audience;
  status: (typeof STATUSES)[number];
  scheduledAt: string | null;
  sentAt: string | null;
  stats: Record<string, number>;
  createdAt: string;
  updatedAt: string;
}

const campaignSchema = z.object({
  id: z.string(),
  subject: z.string(),
  preheader: z.string().nullable(),
  body: z.string(),
  audience: audienceSchema,
  status: z.enum(STATUSES),
  scheduledAt: z.string().nullable(),
  sentAt: z.string().nullable(),
  stats: z.record(z.number()),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const createSchema = z
  .object({
    subject: z.string().trim().min(1).max(200),
    preheader: z.string().max(200).optional(),
    body: z.string().default(""),
    audience: audienceSchema.optional(),
  })
  .strict();

const updateSchema = z
  .object({
    subject: z.string().trim().min(1).max(200).optional(),
    preheader: z.string().max(200).nullable().optional(),
    body: z.string().optional(),
    audience: audienceSchema.optional(),
    scheduledAt: z.string().nullable().optional(),
  })
  .strict()
  .refine((o) => Object.keys(o).length > 0, "Provide at least one field");

const sendTestSchema = z.object({ email: z.string().email() }).strict();

const repo = makeRepository<Campaign>({ resource: "campaigns", seed: [] });
const now = () => new Date().toISOString();

// ── service (also used by the cron worker) ──

export async function computeStats(campaignId: string): Promise<Record<string, number>> {
  const { items } = await emailSendsRepo.list({ page: 1, pageSize: 1_000_000 }, (e) => e.campaignId === campaignId);
  const by = (s: string) => items.filter((e) => e.status === s).length;
  return {
    recipients: items.length,
    queued: by("queued"),
    sent: by("sent"),
    delivered: by("delivered"),
    opened: by("opened"),
    clicked: by("clicked"),
    bounced: by("bounced"),
    failed: by("failed"),
  };
}

export async function sendCampaign(id: string): Promise<{ ok: boolean; error?: string; recipients?: number }> {
  const c = await repo.findById(id);
  if (!c) return { ok: false, error: "Campaign not found" };
  if (c.status === "sending" || c.status === "sent") return { ok: false, error: `Already ${c.status}` };
  const subs = await resolveAudience(c.audience);
  await repo.update(id, {
    status: "sending",
    sentAt: now(),
    stats: { recipients: subs.length, sent: 0, delivered: 0, opened: 0, clicked: 0, bounced: 0, failed: 0 },
    updatedAt: now(),
  });
  await queueCampaign(id, subs);
  const prog = await processCampaignBatch(c, 100); // first batch now; cron drains the rest
  if (prog.remaining === 0) await repo.update(id, { status: "sent", updatedAt: now() });
  return { ok: true, recipients: subs.length };
}

/** Cron tick: advance all in-flight campaigns by one batch. */
export async function dispatchCampaigns(maxPerTick = 100): Promise<{ campaigns: number; processed: number }> {
  const { items } = await repo.list({ page: 1, pageSize: 50 }, (c) => c.status === "sending");
  let processed = 0;
  for (const c of items) {
    const prog = await processCampaignBatch(c, maxPerTick);
    processed += prog.processed;
    if (prog.remaining === 0) await repo.update(c.id, { status: "sent", updatedAt: now() });
    if (processed >= maxPerTick) break;
  }
  return { campaigns: items.length, processed };
}

// ── routes ──

interface IdCtx {
  params: Promise<{ id: string }>;
}

const adminList = (request: Request) =>
  handle(request, async (requestId) => {
    requireAdmin(request);
    const { items, total } = await repo.list({ page: 1, pageSize: 100 }, undefined, (a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
    const result: Paginated<Campaign> = { items, page: 1, pageSize: 100, total };
    return jsonOk(result, requestId);
  });

const adminGet = (request: Request, ctx: IdCtx) =>
  handle(request, async (requestId) => {
    requireAdmin(request);
    const { id } = await ctx.params;
    const found = await repo.findById(id);
    if (!found) throw notFound("Campaign not found");
    return jsonOk({ ...found, computedStats: await computeStats(id) }, requestId);
  });

const adminCreate = (request: Request) =>
  handle(request, async (requestId) => {
    requireAdmin(request);
    const input = await parseJsonBody(createSchema, request);
    const ts = now();
    const campaign: Campaign = {
      id: crypto.randomUUID(),
      subject: input.subject,
      preheader: input.preheader ?? null,
      body: input.body ?? "",
      audience: input.audience ?? { allSubscribed: true },
      status: "draft",
      scheduledAt: null,
      sentAt: null,
      stats: {},
      createdAt: ts,
      updatedAt: ts,
    };
    await repo.create(campaign);
    return jsonCreated(campaign, requestId);
  });

const adminPatch = (request: Request, ctx: IdCtx) =>
  handle(request, async (requestId) => {
    requireAdmin(request);
    const { id } = await ctx.params;
    const existing = await repo.findById(id);
    if (!existing) throw notFound("Campaign not found");
    if (existing.status === "sending" || existing.status === "sent") {
      return jsonOk(existing, requestId); // don't edit a sent/sending campaign
    }
    const input = await parseJsonBody(updateSchema, request);
    const updated = await repo.update(id, { ...input, updatedAt: now() });
    return jsonOk(updated, requestId);
  });

const adminDelete = (request: Request, ctx: IdCtx) =>
  handle(request, async (requestId) => {
    requireAdmin(request);
    const { id } = await ctx.params;
    if (!(await repo.delete(id))) throw notFound("Campaign not found");
    return jsonNoContent(requestId);
  });

const adminSend = (request: Request, ctx: IdCtx) =>
  handle(request, async (requestId) => {
    requireAdmin(request);
    const { id } = await ctx.params;
    const res = await sendCampaign(id);
    if (!res.ok) throw notFound(res.error ?? "Could not send");
    return jsonOk({ ok: true, recipients: res.recipients }, requestId);
  });

const adminSendTest = (request: Request, ctx: IdCtx) =>
  handle(request, async (requestId) => {
    requireAdmin(request);
    const { id } = await ctx.params;
    const { email } = await parseJsonBody(sendTestSchema, request);
    const c = await repo.findById(id);
    if (!c) throw notFound("Campaign not found");
    const cfg = await getMailConfig();
    const rendered = await renderBroadcast(cfg, c, { unsubscribeToken: "preview" });
    const result = await sendEmail(cfg.sender, { to: email, ...rendered });
    return jsonOk({ ok: result.ok, error: result.error }, requestId);
  });

export const campaignsRoutes = {
  adminList,
  adminGet,
  adminCreate,
  adminPatch,
  adminDelete,
  adminSend,
  adminSendTest,
};

// ── OpenAPI ──

export function registerCampaignsOpenApi(ctx: OpenApiContext) {
  const { registry } = ctx;
  const Model = registry.register("Campaign", campaignSchema);
  const Create = registry.register("CampaignCreate", createSchema);
  const json = (schema: z.ZodTypeAny) => ({ content: { "application/json": { schema } } });
  const err = (description: string) => ({ description, ...json(ctx.errorResponse) });
  const security = [{ [ctx.bearer]: [] }];

  registry.registerPath({
    method: "get",
    path: "/api/v1/admin/campaigns",
    tags: ["Campaigns (admin)"],
    summary: "List campaigns",
    security,
    responses: { 200: { description: "OK" }, 401: err("Unauthorized") },
  });
  registry.registerPath({
    method: "post",
    path: "/api/v1/admin/campaigns",
    tags: ["Campaigns (admin)"],
    summary: "Create a campaign",
    security,
    request: { body: json(Create) },
    responses: { 201: { description: "Created", ...json(Model) }, 401: err("Unauthorized") },
  });
  registry.registerPath({
    method: "post",
    path: "/api/v1/admin/campaigns/{id}/send",
    tags: ["Campaigns (admin)"],
    summary: "Send a campaign to its audience",
    security,
    request: { params: z.object({ id: z.string() }) },
    responses: { 200: { description: "Sending" }, 401: err("Unauthorized"), 404: err("Not found") },
  });
  registry.registerPath({
    method: "post",
    path: "/api/v1/admin/campaigns/{id}/send-test",
    tags: ["Campaigns (admin)"],
    summary: "Send a test of the campaign to one address",
    security,
    request: { params: z.object({ id: z.string() }), body: json(sendTestSchema) },
    responses: { 200: { description: "Sent" }, 401: err("Unauthorized"), 404: err("Not found") },
  });
}
