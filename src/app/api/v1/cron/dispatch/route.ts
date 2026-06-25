import { dispatchCampaigns } from "@/modules/campaigns";

/** Broadcast worker — drains queued campaign sends in batches. Guard with CRON_SECRET (Vercel Cron Bearer). */
async function run(request: Request): Promise<Response> {
  const secret = process.env.CRON_SECRET;
  const provided =
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ??
    new URL(request.url).searchParams.get("secret") ??
    "";
  if (!secret || provided !== secret) return new Response("Unauthorized", { status: 401 });
  const result = await dispatchCampaigns(100);
  return Response.json(result);
}

export const GET = run;
export const POST = run;
