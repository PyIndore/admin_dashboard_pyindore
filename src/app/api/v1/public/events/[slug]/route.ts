import { handle } from "@/lib/api/route-handler";
import { jsonOk } from "@/lib/api/responses";
import { getPublishedEventBySlug } from "@/modules/events/events.service";

// GET /api/v1/public/events/[slug] — published event detail or 404.
export async function GET(request: Request, ctx: { params: Promise<{ slug: string }> }) {
  return handle(request, async (requestId) => {
    const { slug } = await ctx.params;
    const event = await getPublishedEventBySlug(slug);
    return jsonOk(event, requestId);
  });
}
