import { getOpenApiDocument } from "@/lib/openapi/document";
import { docsEnabled } from "@/lib/openapi/enabled";

// GET /api/v1/openapi.json — the generated OpenAPI 3.0 spec.
// `servers` is set to the request's own origin so Swagger UI "Try it out"
// targets the same host/port the docs are served from (works on any port and
// behind a proxy), instead of a hardcoded URL.
export function GET(request: Request) {
  if (!docsEnabled) return new Response("Not Found", { status: 404 });

  const url = new URL(request.url);
  const proto = request.headers.get("x-forwarded-proto") ?? url.protocol.replace(/:$/, "");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? url.host;

  const document = { ...getOpenApiDocument(), servers: [{ url: `${proto}://${host}` }] };
  return Response.json(document);
}
