import { z } from "zod";
import type { OpenApiContext } from "@/lib/crud/crud-openapi";
import { makeSingleton, makeSingletonRoutes } from "@/lib/crud/singleton";
import { siteConfig as siteConfigTable } from "@/db/schema";

const link = z.object({ label: z.string(), url: z.string() });
const navLink = z.object({
  label: z.string(),
  href: z.string(),
  location: z.enum(["header", "footer"]),
  order: z.number().int(),
});

export const siteConfigSchema = z.object({
  brand: z.object({
    name: z.string(),
    logoUrl: z.string().nullable(),
    faviconUrl: z.string().nullable(),
    tagline: z.string(),
  }),
  theme: z.object({
    colors: z.record(z.string()), // brandPrimary, brandSecondary, accent, …
    background: z.string(),
    fonts: z.object({ heading: z.string(), body: z.string() }),
  }),
  seo: z.object({
    titleDefault: z.string(),
    descriptionDefault: z.string(),
    ogImage: z.string().nullable(),
  }),
  contact: z.object({ email: z.string(), location: z.string() }),
  header: z.object({ ctaLabel: z.string(), ctaHref: z.string() }),
  nav: z.array(navLink),
  footer: z.object({
    blurb: z.string(),
    resourceLinks: z.array(link),
    newsletterCopy: z.string(),
    copyright: z.string(),
    legalLinks: z.array(link),
    madeWithText: z.string(),
  }),
});

export type SiteConfig = z.infer<typeof siteConfigSchema>;

/** PATCH replaces whole top-level sections (shallow merge). */
const siteConfigPatchSchema = siteConfigSchema.partial();

const seed: SiteConfig = {
  brand: { name: "PyIndore", logoUrl: "/logo.png", faviconUrl: null, tagline: "The Python community in Indore, India" },
  theme: {
    colors: { brandPrimary: "#306998", brandSecondary: "#ffd43b", accent: "#4a90d9" },
    background: "#03081a",
    fonts: { heading: "Outfit", body: "Inter" },
  },
  seo: {
    titleDefault: "PyIndore — Python Community in Indore",
    descriptionDefault: "The official Python community in Indore, India. Join early, help shape the culture, and grow alongside fellow developers.",
    ogImage: null,
  },
  contact: { email: "contact@pyindore.org", location: "Indore, MP" },
  header: { ctaLabel: "Join Community", ctaHref: "https://admin.pyindore.com/join" },
  nav: [
    { label: "Home", href: "#home", location: "header", order: 0 },
    { label: "About", href: "#about", location: "header", order: 1 },
    { label: "Events", href: "#events", location: "header", order: 2 },
    { label: "Community", href: "#community", location: "header", order: 3 },
    { label: "Contact", href: "#contact", location: "header", order: 4 },
  ],
  footer: {
    blurb: "The official Python community in Indore, India. Empowering developers through knowledge sharing, collaboration, and innovation.",
    resourceLinks: [
      { label: "Python.org", url: "https://python.org" },
      { label: "PyPI", url: "https://pypi.org" },
      { label: "Python Docs", url: "https://docs.python.org" },
    ],
    newsletterCopy: "Stay updated with our latest events and announcements.",
    copyright: "© PyIndore. All rights reserved.",
    legalLinks: [
      { label: "Privacy", url: "#" },
      { label: "Terms", url: "#" },
    ],
    madeWithText: "Made with ❤️ by PyIndore Community",
  },
};

const singleton = makeSingleton<SiteConfig>({ table: siteConfigTable, seed });

export const siteConfigRoutes = makeSingletonRoutes(singleton, siteConfigPatchSchema);

export function registerSiteConfigOpenApi(ctx: OpenApiContext) {
  const { registry } = ctx;
  const SiteConfig = registry.register("SiteConfig", siteConfigSchema);
  const SiteConfigPatch = registry.register("SiteConfigPatch", siteConfigPatchSchema);
  const json = (schema: z.ZodTypeAny) => ({ content: { "application/json": { schema } } });
  const err = (description: string) => ({ description, ...json(ctx.errorResponse) });
  const security = [{ [ctx.bearer]: [] }];

  registry.registerPath({
    method: "get",
    path: "/api/v1/public/site",
    tags: ["Site config"],
    summary: "Get the public site configuration (brand, theme, SEO, nav, footer, contact)",
    responses: { 200: { description: "OK", ...json(SiteConfig) } },
  });
  registry.registerPath({
    method: "get",
    path: "/api/v1/admin/site",
    tags: ["Site config"],
    summary: "Get the site configuration",
    security,
    responses: { 200: { description: "OK", ...json(SiteConfig) }, 401: err("Unauthorized") },
  });
  registry.registerPath({
    method: "patch",
    path: "/api/v1/admin/site",
    tags: ["Site config"],
    summary: "Update the site configuration (top-level sections are replaced)",
    security,
    request: { body: json(SiteConfigPatch) },
    responses: { 200: { description: "OK", ...json(SiteConfig) }, 400: err("Validation error"), 401: err("Unauthorized") },
  });
}
