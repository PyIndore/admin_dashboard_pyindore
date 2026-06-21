/**
 * OpenAPI registry. `extendZodWithOpenApi` patches zod so schemas can carry
 * OpenAPI metadata and be referenced by name; it must run before schemas are
 * registered. Importing this module first guarantees that order.
 */

import { extendZodWithOpenApi, OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

export const registry = new OpenAPIRegistry();

/** Name of the bearer security scheme; referenced by protected operations. */
export const BEARER = "bearerAuth";

registry.registerComponent("securitySchemes", BEARER, {
  type: "http",
  scheme: "bearer",
  description:
    "Admin API token. Send `Authorization: Bearer <ADMIN_API_TOKEN>`. TEMPORARY — see ARCHITECTURE.md Backlog.",
});
