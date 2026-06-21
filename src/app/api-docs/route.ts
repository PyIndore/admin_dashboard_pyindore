import { docsEnabled } from "@/lib/openapi/enabled";

/**
 * GET /api-docs — vanilla Swagger UI rendering the spec at /api/v1/openapi.json.
 *
 * Swagger UI is loaded from the jsDelivr CDN rather than bundled: the prebuilt
 * bundle ships its own React and runs outside our module graph, which sidesteps
 * the known React 19 / Turbopack issues with `swagger-ui-react`. To run fully
 * offline, vendor `swagger-ui-dist` assets into `public/` and point at those.
 */
const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>PyIndore Admin API — Docs</title>
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui-bundle.js" crossorigin></script>
    <script>
      window.ui = SwaggerUIBundle({
        url: "/api/v1/openapi.json",
        dom_id: "#swagger-ui",
        deepLinking: true,
        presets: [SwaggerUIBundle.presets.apis],
      });
    </script>
  </body>
</html>`;

export function GET() {
  if (!docsEnabled) return new Response("Not Found", { status: 404 });
  return new Response(html, {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}
