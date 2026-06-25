import { z } from "zod";
import { type OpenApiContext, registerCrudOpenApi } from "@/lib/crud/crud-openapi";
import { makeCrudRoutes } from "@/lib/crud/crud-routes";
import { makeRepository } from "@/lib/crud/make-repository";
import {
  adminListQuerySchema,
  buildSeed,
  makeCrudService,
  publicListQuerySchema,
  sluggedCollectionSchemas,
  toPublicDto,
} from "@/lib/crud/schema";

const fields = {
  title: z.string().trim().min(1).max(200),
  excerpt: z.string().trim().min(1).max(500),
  body: z.string().trim().min(1), // markdown
  coverImageUrl: z.string().url().nullable().default(null),
  author: z.string().trim().min(1).max(120),
  publishedAt: z.string().datetime({ offset: true }).nullable().default(null),
};

const { modelSchema, createSchema, updateSchema, publicDtoSchema } = sluggedCollectionSchemas(fields);
export type Post = z.infer<typeof modelSchema>;

const repo = makeRepository<Post>({
  resource: "posts",
  seed: buildSeed<Post>([
    {
      slug: "welcome-to-pyindore",
      title: "Welcome to PyIndore",
      excerpt: "We're starting a Python community in Indore — here's what we're about and how to get involved.",
      body: "# Welcome to PyIndore\n\nPyIndore is a new community for Python developers in Indore. Join us from the very beginning, help shape the culture, and grow alongside fellow developers.",
      coverImageUrl: null,
      author: "PyIndore Team",
      publishedAt: "2026-01-15T10:00:00Z",
    },
  ]),
});

const service = makeCrudService(repo, toPublicDto<Post>, { slugSource: (input) => input.title });

export const postsRoutes = makeCrudRoutes(service, {
  publicListQuery: publicListQuerySchema,
  adminListQuery: adminListQuerySchema,
  createSchema,
  updateSchema,
});

export function registerPostsOpenApi(ctx: OpenApiContext) {
  registerCrudOpenApi({
    ...ctx,
    name: "Post",
    plural: "posts",
    modelSchema,
    publicDtoSchema,
    createSchema,
    updateSchema,
    publicListQuery: publicListQuerySchema,
    adminListQuery: adminListQuerySchema,
    slugDetail: true,
  });
}
