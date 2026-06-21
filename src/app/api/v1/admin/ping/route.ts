import { handle } from "@/lib/api/route-handler";
import { jsonOk } from "@/lib/api/responses";
import { requireAdmin } from "@/lib/auth";

// Dummy protected endpoint — requires a valid admin bearer token.
export async function GET(request: Request) {
  return handle(request, async (requestId) => {
    requireAdmin(request);
    return jsonOk(
      { status: "ok", scope: "admin", timestamp: new Date().toISOString() },
      requestId,
    );
  });
}
