import { getOpenApiDocument } from "@/lib/openapi/document";
import { docsEnabled } from "@/lib/openapi/enabled";

// GET /api/v1/openapi.json — the generated OpenAPI 3.0 spec.
export function GET() {
  if (!docsEnabled) return new Response("Not Found", { status: 404 });
  return Response.json(getOpenApiDocument());
}
