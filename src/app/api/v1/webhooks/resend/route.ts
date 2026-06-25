import { Webhook } from "svix";
import { emailSendsRepo } from "@/lib/mail/send";
import { subscribersRepo } from "@/modules/subscribers";

/**
 * Resend webhook → updates per-send status (powers campaign stats) and auto-suppresses
 * bounced/complained subscribers. Public but Svix-signature-verified (RESEND_WEBHOOK_SECRET).
 */

const STATUS_MAP: Record<string, string> = {
  "email.sent": "sent",
  "email.delivered": "delivered",
  "email.opened": "opened",
  "email.clicked": "clicked",
  "email.bounced": "bounced",
  "email.complained": "complained",
};
const RANK: Record<string, number> = { queued: 0, sent: 1, delivered: 2, opened: 3, clicked: 4 };

export async function POST(request: Request): Promise<Response> {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  if (!secret) return new Response("Webhook not configured", { status: 500 });

  const payload = await request.text();
  const headers = {
    "svix-id": request.headers.get("svix-id") ?? "",
    "svix-timestamp": request.headers.get("svix-timestamp") ?? "",
    "svix-signature": request.headers.get("svix-signature") ?? "",
  };

  let evt: { type?: string; data?: { email_id?: string } };
  try {
    evt = new Webhook(secret).verify(payload, headers) as typeof evt;
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }

  const status = evt.type ? STATUS_MAP[evt.type] : undefined;
  const emailId = evt.data?.email_id;
  if (!status || !emailId) return Response.json({ ok: true });

  const send = await emailSendsRepo.findBy((e) => e.providerId === emailId);
  if (send) {
    const terminal = status === "bounced" || status === "complained";
    const cur = RANK[send.status] ?? 0;
    const next = RANK[status] ?? 99;
    if (terminal || next > cur) {
      await emailSendsRepo.update(send.id, { status, updatedAt: new Date().toISOString() });
    }
    if (terminal && send.subscriberId) {
      await subscribersRepo.update(send.subscriberId, {
        status: status === "bounced" ? "bounced" : "complained",
        updatedAt: new Date().toISOString(),
      });
    }
  }
  return Response.json({ ok: true });
}
