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
  name: z.string().trim().min(1).max(120),
  role: z.string().trim().min(1).max(120),
  content: z.string().trim().min(1).max(2000),
  avatarUrl: z.string().url().nullable().default(null),
};

const { modelSchema, createSchema, updateSchema, publicDtoSchema } = collectionSchemas(fields);
export type Testimonial = z.infer<typeof modelSchema>;

const repo = makeRepository<Testimonial>({
  resource: "testimonials",
  seed: buildSeed<Testimonial>([
    {
      name: "Aakash Verma",
      role: "Software Engineer",
      content: "PyIndore's workshops and community helped me grow into a confident Python developer.",
      avatarUrl: null,
    },
    {
      name: "Sneha Agarwal",
      role: "Data Scientist",
      content: "The mentorship at PyIndore connected me with professionals who guided my data science journey.",
      avatarUrl: null,
    },
  ]),
});

const service = makeCrudService(repo, toPublicDto<Testimonial>);

export const testimonialsRoutes = makeCrudRoutes(service, {
  publicListQuery: publicListQuerySchema,
  adminListQuery: adminListQuerySchema,
  createSchema,
  updateSchema,
});

export function registerTestimonialsOpenApi(ctx: OpenApiContext) {
  registerCrudOpenApi({
    ...ctx,
    name: "Testimonial",
    plural: "testimonials",
    modelSchema,
    publicDtoSchema,
    createSchema,
    updateSchema,
    publicListQuery: publicListQuerySchema,
    adminListQuery: adminListQuerySchema,
  });
}
