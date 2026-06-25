import { z } from "zod";
import { type OpenApiContext, registerCrudOpenApi } from "@/lib/crud/crud-openapi";
import { makeCrudRoutes } from "@/lib/crud/crud-routes";
import { makeRepository } from "@/lib/crud/make-repository";
import {
  adminListQuerySchema,
  buildSeed,
  collectionSchemas,
  makeCrudService,
  publicListQuerySchema,
  toPublicDto,
} from "@/lib/crud/schema";

const fields = {
  platform: z.string().trim().min(1).max(40), // e.g. "telegram" — the site resolves the icon
  label: z.string().trim().min(1).max(60),
  description: z.string().trim().max(120).nullable().default(null),
  url: z.string().url(),
};

const { modelSchema, createSchema, updateSchema, publicDtoSchema } = collectionSchemas(fields);
export type SocialLink = z.infer<typeof modelSchema>;

const repo = makeRepository<SocialLink>({
  resource: "social-links",
  seed: buildSeed<SocialLink>([
    { platform: "telegram", label: "Telegram", description: "Daily discussions", url: "https://t.me/pyindore" },
    { platform: "whatsapp", label: "WhatsApp", description: "Community chat", url: "https://chat.whatsapp.com/CHZQsawCv9YGjYw2MFtcRu" },
    { platform: "linkedin", label: "LinkedIn", description: "Professional network", url: "https://www.linkedin.com/company/pyindore" },
    { platform: "github", label: "GitHub", description: "Open source", url: "https://github.com/pyindore" },
    { platform: "meetup", label: "Meetup", description: "Event RSVPs", url: "https://www.meetup.com/pyindore" },
    { platform: "luma", label: "Luma", description: "Events", url: "https://lu.ma/pyindore" },
    { platform: "twitter", label: "Twitter", description: "Follow us", url: "https://twitter.com/pyindore" },
  ]),
});

const service = makeCrudService(repo, toPublicDto<SocialLink>);

export const socialLinksRoutes = makeCrudRoutes(service, {
  publicListQuery: publicListQuerySchema,
  adminListQuery: adminListQuerySchema,
  createSchema,
  updateSchema,
});

export function registerSocialLinksOpenApi(ctx: OpenApiContext) {
  registerCrudOpenApi({
    ...ctx,
    name: "SocialLink",
    plural: "social-links",
    modelSchema,
    publicDtoSchema,
    createSchema,
    updateSchema,
    publicListQuery: publicListQuerySchema,
    adminListQuery: adminListQuerySchema,
  });
}
