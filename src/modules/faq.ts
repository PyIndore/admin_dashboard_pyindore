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
  question: z.string().trim().min(1).max(300),
  answer: z.string().trim().min(1).max(2000),
};

const { modelSchema, createSchema, updateSchema, publicDtoSchema } = collectionSchemas(fields);
export type Faq = z.infer<typeof modelSchema>;

const repo = makeRepository<Faq>({
  resource: "faq",
  seed: buildSeed<Faq>([
    {
      question: "How do I join PyIndore?",
      answer: "Join our Telegram group or follow us on social media to get started. Everyone from beginners to experts is welcome.",
    },
    {
      question: "Are events free?",
      answer: "Most of our events are free. Premium workshops may charge a small fee to cover venue and material costs.",
    },
    {
      question: "Can I speak at an event?",
      answer: "Absolutely. We welcome speakers of all experience levels — contact us with your topic idea and we'll help you prepare.",
    },
  ]),
});

const service = makeCrudService(repo, toPublicDto<Faq>);

export const faqRoutes = makeCrudRoutes(service, {
  publicListQuery: publicListQuerySchema,
  adminListQuery: adminListQuerySchema,
  createSchema,
  updateSchema,
});

export function registerFaqOpenApi(ctx: OpenApiContext) {
  registerCrudOpenApi({
    ...ctx,
    name: "Faq",
    plural: "faq",
    modelSchema,
    publicDtoSchema,
    createSchema,
    updateSchema,
    publicListQuery: publicListQuerySchema,
    adminListQuery: adminListQuerySchema,
  });
}
