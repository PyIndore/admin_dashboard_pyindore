import { handle } from "@/lib/api/route-handler";
import { jsonNoContent, jsonOk } from "@/lib/api/responses";
import { parseJsonBody } from "@/lib/api/validate";
import { requireAdmin } from "@/lib/auth";
import { updateEventSchema } from "@/modules/events/event.schema";
import { deleteEvent, getEventById, updateEvent } from "@/modules/events/events.service";

type Ctx = { params: Promise<{ id: string }> };

// GET /api/v1/admin/events/[id] — full event (any status) or 404.
export async function GET(request: Request, ctx: Ctx) {
  return handle(request, async (requestId) => {
    requireAdmin(request);
    const { id } = await ctx.params;
    const event = await getEventById(id);
    return jsonOk(event, requestId);
  });
}

// PATCH /api/v1/admin/events/[id] — partial update.
export async function PATCH(request: Request, ctx: Ctx) {
  return handle(request, async (requestId) => {
    requireAdmin(request);
    const { id } = await ctx.params;
    const input = await parseJsonBody(updateEventSchema, request);
    const event = await updateEvent(id, input);
    return jsonOk(event, requestId);
  });
}

// DELETE /api/v1/admin/events/[id] — remove an event.
export async function DELETE(request: Request, ctx: Ctx) {
  return handle(request, async (requestId) => {
    requireAdmin(request);
    const { id } = await ctx.params;
    await deleteEvent(id);
    return jsonNoContent(requestId);
  });
}
