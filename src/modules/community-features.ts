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
  icon: z.string().trim().min(1).max(40), // emoji or icon key
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().min(1).max(500),
};

const { modelSchema, createSchema, updateSchema, publicDtoSchema } = collectionSchemas(fields);
export type CommunityFeature = z.infer<typeof modelSchema>;

const repo = makeRepository<CommunityFeature>({
  resource: "community-features",
  seed: buildSeed<CommunityFeature>([
    { icon: "💬", title: "Active Discussions", description: "Daily discussions, Q&A, and knowledge sharing in our online community." },
    { icon: "🤝", title: "Mentorship", description: "Connect with experienced developers who guide you on your Python journey." },
    { icon: "🚀", title: "Project Collaboration", description: "Find teammates for your projects or contribute to community initiatives." },
    { icon: "📚", title: "Learning Resources", description: "Curated tutorials, materials, and best practices shared by the community." },
    { icon: "🎯", title: "Career Opportunities", description: "Job openings, internships, and freelance work in the Python ecosystem." },
    { icon: "🏆", title: "Recognition", description: "Celebrate achievements and get recognised for your contributions." },
  ]),
});

const service = makeCrudService(repo, toPublicDto<CommunityFeature>);

export const communityFeaturesRoutes = makeCrudRoutes(service, {
  publicListQuery: publicListQuerySchema,
  adminListQuery: adminListQuerySchema,
  createSchema,
  updateSchema,
});

export function registerCommunityFeaturesOpenApi(ctx: OpenApiContext) {
  registerCrudOpenApi({
    ...ctx,
    name: "CommunityFeature",
    plural: "community-features",
    modelSchema,
    publicDtoSchema,
    createSchema,
    updateSchema,
    publicListQuery: publicListQuerySchema,
    adminListQuery: adminListQuerySchema,
  });
}
