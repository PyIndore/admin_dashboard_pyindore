import { handle } from "@/lib/api/route-handler";
import { jsonOk } from "@/lib/api/responses";

// Dummy public endpoint — no auth. Establishes the public surface + envelope.
export async function GET(request: Request) {
  return handle(request, async (requestId) =>
    jsonOk(
      {
        status: "ok",
        service: "pyindore-admin-api",
        version: "v1",
        timestamp: new Date().toISOString(),
      },
      requestId,
    ),
  );
}
