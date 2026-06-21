/**
 * Builds the OpenAPI 3.0 document from the registry (schemas + paths) and
 * memoizes it. Importing `./schemas` and `./paths` for their side effects is
 * what populates the registry before generation.
 */

import { OpenApiGeneratorV3 } from "@asteasolutions/zod-to-openapi";
import { registry } from "./registry";
import "./schemas";
import "./paths";

let cached: ReturnType<OpenApiGeneratorV3["generateDocument"]> | undefined;

export function getOpenApiDocument() {
  if (!cached) {
    cached = new OpenApiGeneratorV3(registry.definitions).generateDocument({
      openapi: "3.0.3",
      info: {
        title: "PyIndore Admin API",
        version: "1.0.0",
        description:
          "Public read + admin read/write API for PyIndore community content. " +
          "Admin operations require a bearer token (Authorize → paste ADMIN_API_TOKEN).",
      },
      servers: [{ url: "http://localhost:3001", description: "Local development" }],
      tags: [{ name: "Health" }, { name: "Events (public)" }, { name: "Events (admin)" }],
    });
  }
  return cached;
}
