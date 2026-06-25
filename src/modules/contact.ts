import { after } from "next/server";
import { z } from "zod";
import { notFound } from "@/lib/api/errors";
import { handle } from "@/lib/api/route-handler";
import { jsonCreated, jsonNoContent, jsonOk, type Paginated } from "@/lib/api/responses";
import { parseJsonBody, parseQuery } from "@/lib/api/validate";
import { requireAdmin } from "@/lib/auth";
import type { OpenApiContext } from "@/lib/crud/crud-openapi";
import { makeRepository } from "@/lib/crud/make-repository";
import { pagination } from "@/lib/crud/schema";
import { sendContactAlert, sendContactAutoReply } from "@/lib/mail/send";

const contactSubmissionSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  email: z.string().email(),
  type: z.string(), // matches an InquiryType value
  message: z.string(),
  handled: z.boolean(),
  createdAt: z.string().datetime({ offset: true }),
});
export type ContactSubmission = z.infer<typeof contactSubmissionSchema>;

const createSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    email: z.string().email(),
    type: z.string().trim().min(1).max(40),
    message: z.string().trim().min(1).max(5000),
  })
  .strict();

const updateSchema = z.object({ handled: z.boolean() }).strict();
const listQuerySchema = z.object({ ...pagination, handled: z.enum(["true", "false"]).optional() });
const okSchema = z.object({ ok: z.literal(true) });

const repo = makeRepository<ContactSubmission>({ resource: "contact-submissions", seed: [] });

interface IdCtx {
  params: Promise<{ id: string }>;
}

const publicCreate = (request: Request) =>
  handle(request, async (requestId) => {
    const input = await parseJsonBody(createSchema, request);
    await repo.create({
      id: crypto.randomUUID(),
      ...input,
      handled: false,
      createdAt: new Date().toISOString(),
    });
    // Fire the auto-reply + admin alert after the response (non-blocking, best-effort).
    after(async () => {
      try {
        await sendContactAutoReply({ name: input.name, email: input.email });
        await sendContactAlert(input);
      } catch {
        /* email failures must not affect the submission */
      }
    });
    return jsonCreated({ ok: true }, requestId);
  });

const adminList = (request: Request) =>
  handle(request, async (requestId) => {
    requireAdmin(request);
    const query = parseQuery(listQuerySchema, new URL(request.url).searchParams);
    const filter =
      query.handled === undefined
        ? undefined
        : (s: ContactSubmission) => s.handled === (query.handled === "true");
    const { items, total } = await repo.list(
      { page: query.page, pageSize: query.pageSize },
      filter,
      (a, b) => b.createdAt.localeCompare(a.createdAt), // newest first
    );
    const result: Paginated<ContactSubmission> = { items, page: query.page, pageSize: query.pageSize, total };
    return jsonOk(result, requestId);
  });

const adminGet = (request: Request, ctx: IdCtx) =>
  handle(request, async (requestId) => {
    requireAdmin(request);
    const { id } = await ctx.params;
    const found = await repo.findById(id);
    if (!found) throw notFound("Submission not found");
    return jsonOk(found, requestId);
  });

const adminPatch = (request: Request, ctx: IdCtx) =>
  handle(request, async (requestId) => {
    requireAdmin(request);
    const { id } = await ctx.params;
    const input = await parseJsonBody(updateSchema, request);
    const updated = await repo.update(id, input);
    if (!updated) throw notFound("Submission not found");
    return jsonOk(updated, requestId);
  });

const adminDelete = (request: Request, ctx: IdCtx) =>
  handle(request, async (requestId) => {
    requireAdmin(request);
    const { id } = await ctx.params;
    if (!(await repo.delete(id))) throw notFound("Submission not found");
    return jsonNoContent(requestId);
  });

export const contactRoutes = { publicCreate, adminList, adminGet, adminPatch, adminDelete };

export function registerContactOpenApi(ctx: OpenApiContext) {
  const { registry } = ctx;
  const Model = registry.register("ContactSubmission", contactSubmissionSchema);
  const Create = registry.register("ContactSubmissionCreate", createSchema);
  const Update = registry.register("ContactSubmissionUpdate", updateSchema);
  const Ok = registry.register("OkResponse", okSchema);
  const Paginated = registry.register(
    "PaginatedContactSubmission",
    z.object({ items: z.array(Model), page: z.number().int(), pageSize: z.number().int(), total: z.number().int() }),
  );

  const json = (schema: z.ZodTypeAny) => ({ content: { "application/json": { schema } } });
  const err = (description: string) => ({ description, ...json(ctx.errorResponse) });
  const security = [{ [ctx.bearer]: [] }];

  registry.registerPath({
    method: "post",
    path: "/api/v1/public/contact",
    tags: ["Contact (public)"],
    summary: "Submit a contact-form message",
    request: { body: json(Create) },
    responses: { 201: { description: "Received", ...json(Ok) }, 400: err("Validation error") },
  });
  registry.registerPath({
    method: "get",
    path: "/api/v1/admin/contact-submissions",
    tags: ["Contact (admin)"],
    summary: "List contact submissions",
    security,
    request: { query: listQuerySchema },
    responses: { 200: { description: "OK", ...json(Paginated) }, 401: err("Unauthorized") },
  });
  registry.registerPath({
    method: "get",
    path: "/api/v1/admin/contact-submissions/{id}",
    tags: ["Contact (admin)"],
    summary: "Get a contact submission",
    security,
    request: { params: z.object({ id: z.string() }) },
    responses: { 200: { description: "OK", ...json(Model) }, 401: err("Unauthorized"), 404: err("Not found") },
  });
  registry.registerPath({
    method: "patch",
    path: "/api/v1/admin/contact-submissions/{id}",
    tags: ["Contact (admin)"],
    summary: "Mark a submission handled / unhandled",
    security,
    request: { params: z.object({ id: z.string() }), body: json(Update) },
    responses: {
      200: { description: "OK", ...json(Model) },
      400: err("Validation error"),
      401: err("Unauthorized"),
      404: err("Not found"),
    },
  });
  registry.registerPath({
    method: "delete",
    path: "/api/v1/admin/contact-submissions/{id}",
    tags: ["Contact (admin)"],
    summary: "Delete a contact submission",
    security,
    request: { params: z.object({ id: z.string() }) },
    responses: { 204: { description: "Deleted" }, 401: err("Unauthorized"), 404: err("Not found") },
  });
}
