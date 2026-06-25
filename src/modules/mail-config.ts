/** Admin-only mail settings (sender identity, opt-in mode, templates). Singleton, like SiteConfig. */

import { z } from "zod";
import type { OpenApiContext } from "@/lib/crud/crud-openapi";
import { makeSingletonRoutes } from "@/lib/crud/singleton";
import { mailConfigSingleton } from "@/lib/mail/config";

const templatesSchema = z.object({
  welcomeSubject: z.string(),
  welcomeBody: z.string(),
  confirmSubject: z.string(),
  confirmIntro: z.string(),
  eventSubject: z.string(),
  eventIntro: z.string(),
  contactAutoReplySubject: z.string(),
  contactAutoReplyBody: z.string(),
});

const patchSchema = z
  .object({
    sender: z.object({ fromName: z.string().min(1), fromEmail: z.string().email(), replyTo: z.string().email() }).optional(),
    doubleOptIn: z.boolean().optional(),
    welcomeEnabled: z.boolean().optional(),
    eventNotifyEnabled: z.boolean().optional(),
    contactAutoReplyEnabled: z.boolean().optional(),
    contactAlertEmail: z.string().email().optional(),
    footerAddress: z.string().optional(),
    templates: templatesSchema.optional(),
  })
  .strict()
  .refine((o) => Object.keys(o).length > 0, "Provide at least one field");

const routes = makeSingletonRoutes(mailConfigSingleton, patchSchema);
export const mailConfigRoutes = { adminGet: routes.adminGet, adminPatch: routes.adminPatch };

export function registerMailConfigOpenApi(ctx: OpenApiContext) {
  const { registry } = ctx;
  const Patch = registry.register("MailConfigUpdate", patchSchema);
  const json = (schema: z.ZodTypeAny) => ({ content: { "application/json": { schema } } });
  const err = (description: string) => ({ description, ...json(ctx.errorResponse) });
  const security = [{ [ctx.bearer]: [] }];

  registry.registerPath({
    method: "get",
    path: "/api/v1/admin/mail-config",
    tags: ["Mail settings (admin)"],
    summary: "Get mail settings",
    security,
    responses: { 200: { description: "OK" }, 401: err("Unauthorized") },
  });
  registry.registerPath({
    method: "patch",
    path: "/api/v1/admin/mail-config",
    tags: ["Mail settings (admin)"],
    summary: "Update mail settings (shallow top-level merge)",
    security,
    request: { body: json(Patch) },
    responses: { 200: { description: "OK" }, 400: err("Validation error"), 401: err("Unauthorized") },
  });
}
