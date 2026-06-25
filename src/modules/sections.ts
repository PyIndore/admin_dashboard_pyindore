import { z } from "zod";
import type { OpenApiContext } from "@/lib/crud/crud-openapi";
import { makeCrudRoutes } from "@/lib/crud/crud-routes";
import { handle } from "@/lib/api/route-handler";
import { jsonOk } from "@/lib/api/responses";
import { makeRepository } from "@/lib/crud/make-repository";
import {
  adminListQuerySchema,
  buildSeed,
  collectionSchemas,
  makeCrudService,
  publicListQuerySchema,
  toPublicDto,
} from "@/lib/crud/schema";

const cta = z.object({ label: z.string(), href: z.string() });

const fields = {
  page: z.string().trim().min(1).max(40).default("home"),
  key: z.string().trim().min(1).max(60), // hero | about | events-intro | community-intro | contact-intro
  eyebrow: z.string().trim().max(120).nullable().default(null),
  heading: z.string().trim().max(300).nullable().default(null),
  subheading: z.string().trim().max(500).nullable().default(null),
  body: z.string().trim().max(5000).nullable().default(null),
  ctas: z.array(cta).default([]),
  items: z.array(z.record(z.unknown())).default([]), // pills, mission items, accent tiles, …
  data: z.record(z.unknown()).default({}), // escape hatch for section-specific content
};

const { modelSchema, createSchema, updateSchema, publicDtoSchema } = collectionSchemas(fields);
export type Section = z.infer<typeof modelSchema>;

const repo = makeRepository<Section>({
  resource: "sections",
  seed: buildSeed<Section>([
    {
      page: "home",
      key: "hero",
      eyebrow: "Python Community · Indore, India",
      heading: "Build with Python. In Indore.",
      subheading: "A new Python community forming in Indore. Join us from the very beginning, help shape the culture, and grow alongside fellow developers.",
      body: null,
      ctas: [
        { label: "Join the Community", href: "#community" },
        { label: "View Events", href: "#events" },
      ],
      items: [{ label: "Free to Join" }, { label: "Open to All" }, { label: "Indore, MP" }],
      data: {},
    },
    {
      page: "home",
      key: "about",
      eyebrow: "What We Do",
      heading: "Empowering Python developers in Central India",
      subheading: "We are a community of Python enthusiasts in Indore dedicated to promoting Python through collaboration, education, and innovation.",
      body: "PyIndore aims to build a strong ecosystem for Python developers in Central India. We believe in the power of community-driven learning.",
      ctas: [],
      items: [
        { label: "Monthly Tech Talks" },
        { label: "Hands-on Workshops" },
        { label: "Networking Events" },
        { label: "Mentorship Programs" },
      ],
      data: {},
    },
    { page: "home", key: "events-intro", eyebrow: "Events & Workshops", heading: "Learn, connect, and grow together", subheading: null, body: null, ctas: [], items: [], data: {} },
    { page: "home", key: "community-intro", eyebrow: "Community", heading: "Be part of something bigger", subheading: null, body: null, ctas: [], items: [], data: {} },
    { page: "home", key: "contact-intro", eyebrow: "Contact", heading: "Get in touch", subheading: null, body: null, ctas: [], items: [], data: {} },
  ]),
});

const service = makeCrudService(repo, toPublicDto<Section>);

const adminRoutes = makeCrudRoutes(service, {
  publicListQuery: publicListQuerySchema,
  adminListQuery: adminListQuerySchema,
  createSchema,
  updateSchema,
});

/** Public: published sections for the home page, ordered. Returns a plain array. */
const publicHome = (request: Request) =>
  handle(request, async (requestId) => {
    const { items } = await service.listPublished({ page: 1, pageSize: 200 });
    return jsonOk(
      items.filter((s) => s.page === "home"),
      requestId,
    );
  });

export const sectionsRoutes = {
  publicHome,
  adminList: adminRoutes.adminList,
  adminCreate: adminRoutes.adminCreate,
  adminGet: adminRoutes.adminGet,
  adminPatch: adminRoutes.adminPatch,
  adminDelete: adminRoutes.adminDelete,
};

export function registerSectionsOpenApi(ctx: OpenApiContext) {
  const { registry } = ctx;
  const Section = registry.register("Section", modelSchema);
  const SectionPublic = registry.register("SectionPublic", publicDtoSchema);
  const SectionCreate = registry.register("SectionCreate", createSchema);
  const SectionUpdate = registry.register("SectionUpdate", updateSchema);
  const PaginatedSection = registry.register(
    "PaginatedSection",
    z.object({ items: z.array(Section), page: z.number().int(), pageSize: z.number().int(), total: z.number().int() }),
  );

  const json = (schema: z.ZodTypeAny) => ({ content: { "application/json": { schema } } });
  const err = (description: string) => ({ description, ...json(ctx.errorResponse) });
  const security = [{ [ctx.bearer]: [] }];
  const tagPublic = "Sections (public)";
  const tagAdmin = "Sections (admin)";

  registry.registerPath({
    method: "get",
    path: "/api/v1/public/pages/home",
    tags: [tagPublic],
    summary: "Published content sections for the home page",
    responses: { 200: { description: "OK", content: { "application/json": { schema: z.array(SectionPublic) } } } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/admin/sections",
    tags: [tagAdmin],
    summary: "List all sections (including drafts)",
    security,
    request: { query: adminListQuerySchema },
    responses: { 200: { description: "OK", ...json(PaginatedSection) }, 401: err("Unauthorized") },
  });
  registry.registerPath({
    method: "post",
    path: "/api/v1/admin/sections",
    tags: [tagAdmin],
    summary: "Create a section",
    security,
    request: { body: json(SectionCreate) },
    responses: { 201: { description: "Created", ...json(Section) }, 400: err("Validation error"), 401: err("Unauthorized") },
  });
  registry.registerPath({
    method: "get",
    path: "/api/v1/admin/sections/{id}",
    tags: [tagAdmin],
    summary: "Get a section by id",
    security,
    request: { params: z.object({ id: z.string() }) },
    responses: { 200: { description: "OK", ...json(Section) }, 401: err("Unauthorized"), 404: err("Not found") },
  });
  registry.registerPath({
    method: "patch",
    path: "/api/v1/admin/sections/{id}",
    tags: [tagAdmin],
    summary: "Update a section",
    security,
    request: { params: z.object({ id: z.string() }), body: json(SectionUpdate) },
    responses: { 200: { description: "OK", ...json(Section) }, 400: err("Validation error"), 401: err("Unauthorized"), 404: err("Not found") },
  });
  registry.registerPath({
    method: "delete",
    path: "/api/v1/admin/sections/{id}",
    tags: [tagAdmin],
    summary: "Delete a section",
    security,
    request: { params: z.object({ id: z.string() }) },
    responses: { 204: { description: "Deleted" }, 401: err("Unauthorized"), 404: err("Not found") },
  });
}
