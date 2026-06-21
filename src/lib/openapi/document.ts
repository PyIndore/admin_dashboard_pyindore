/**
 * Builds the OpenAPI 3.0 document from the registry (schemas + paths) and
 * memoizes it. Importing `./schemas` and `./paths` for their side effects is
 * what populates the registry before generation.
 */

import { OpenApiGeneratorV3 } from "@asteasolutions/zod-to-openapi";
import { registry } from "./registry";
import "./schemas";
import "./paths";
import "./resources";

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
      // `servers` is injected per-request in the openapi.json route so "Try it
      // out" targets whatever origin the docs are served from (any port / prod).
      tags: [{ name: "Health" }, { name: "Events (public)" }, { name: "Events (admin)" }],
    });
  }
  return cached;
}
