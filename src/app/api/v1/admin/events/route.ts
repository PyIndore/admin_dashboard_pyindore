import { handle } from "@/lib/api/route-handler";
import { jsonCreated, jsonOk } from "@/lib/api/responses";
import { parseJsonBody, parseQuery } from "@/lib/api/validate";
import { requireAdmin } from "@/lib/auth";
import { adminListQuerySchema, createEventSchema } from "@/modules/events/event.schema";
import { createEvent, listEvents } from "@/modules/events/events.service";

// GET /api/v1/admin/events?status=&page=&pageSize= — all events, incl. drafts.
export async function GET(request: Request) {
  return handle(request, async (requestId) => {
    requireAdmin(request);
    const query = parseQuery(adminListQuerySchema, new URL(request.url).searchParams);
    const result = await listEvents(query);
    return jsonOk(result, requestId);
  });
}

// POST /api/v1/admin/events — create an event.
export async function POST(request: Request) {
  return handle(request, async (requestId) => {
    requireAdmin(request);
    const input = await parseJsonBody(createEventSchema, request);
    const event = await createEvent(input);
    return jsonCreated(event, requestId);
  });
}
