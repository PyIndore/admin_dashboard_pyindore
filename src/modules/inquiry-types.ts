import { z } from "zod";
import { type OpenApiContext, registerCrudOpenApi } from "@/lib/crud/crud-openapi";
import { makeCrudRoutes } from "@/lib/crud/crud-routes";
import { InMemoryRepository } from "@/lib/crud/in-memory-repository";
import {
  adminListQuerySchema,
  buildSeed,
  collectionSchemas,
  makeCrudService,
  publicListQuerySchema,
  toPublicDto,
} from "@/lib/crud/schema";

const fields = {
  value: z.string().trim().min(1).max(40), // submitted by the contact form
  label: z.string().trim().min(1).max(80),
};

const { modelSchema, createSchema, updateSchema, publicDtoSchema } = collectionSchemas(fields);
export type InquiryType = z.infer<typeof modelSchema>;

const repo = new InMemoryRepository<InquiryType>(
  buildSeed<InquiryType>([
    { value: "general", label: "General Inquiry" },
    { value: "speaker", label: "Become a Speaker" },
    { value: "partnership", label: "Partnership" },
    { value: "volunteer", label: "Volunteer" },
  ]),
);

const service = makeCrudService(repo, toPublicDto<InquiryType>);

export const inquiryTypesRoutes = makeCrudRoutes(service, {
  publicListQuery: publicListQuerySchema,
  adminListQuery: adminListQuerySchema,
  createSchema,
  updateSchema,
});

export function registerInquiryTypesOpenApi(ctx: OpenApiContext) {
  registerCrudOpenApi({
    ...ctx,
    name: "InquiryType",
    plural: "inquiry-types",
    modelSchema,
    publicDtoSchema,
    createSchema,
    updateSchema,
    publicListQuery: publicListQuerySchema,
    adminListQuery: adminListQuerySchema,
  });
}
