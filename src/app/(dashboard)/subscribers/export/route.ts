import { requireSession } from "@/lib/admin/current-user";
import { csvResponse, subscribersCsv } from "@/modules/subscribers";

// Session-gated CSV download for the admin browser (the /api/v1 export needs the bearer token).
export async function GET() {
  await requireSession();
  return csvResponse(await subscribersCsv());
}
