import { handle } from "@/lib/api/route-handler";
import { jsonOk } from "@/lib/api/responses";
import { parseQuery } from "@/lib/api/validate";
import { publicListQuerySchema } from "@/modules/events/event.schema";
import { listPublishedEvents } from "@/modules/events/events.service";

// GET /api/v1/public/events?when=upcoming|past&page=&pageSize=
// Public, read-only: published events only.
export async function GET(request: Request) {
  return handle(request, async (requestId) => {
    const query = parseQuery(publicListQuerySchema, new URL(request.url).searchParams);
    const result = await listPublishedEvents(query);
    return jsonOk(result, requestId);
  });
}
