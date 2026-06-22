/** Broadcast engine: resolve an audience, queue per-recipient sends (idempotent), and send in batches. */

import { subscribersRepo, type Subscriber } from "@/modules/subscribers";
import { getMailConfig } from "./config";
import { unsubscribePostUrl } from "./links";
import { type OutgoingEmail, sendBatch } from "./mailer";
import { renderBroadcast } from "./render";
import { emailSendsRepo, type EmailSend, sendEventToSubscriber } from "./send";

export interface Audience {
  allSubscribed?: boolean;
  tags?: string[];
  interests?: string[];
}
export interface BroadcastCampaign {
  id: string;
  subject: string;
  preheader?: string | null;
  body: string;
}

const now = () => new Date().toISOString();

const unsubHeaders = (token: string): Record<string, string> => ({
  "List-Unsubscribe": `<${unsubscribePostUrl(token)}>`,
  "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
});

/** Subscribed contacts matching the segment. Empty/`allSubscribed` filter = everyone subscribed. */
export async function resolveAudience(a: Audience): Promise<Subscriber[]> {
  const noFilter = !a.tags?.length && !a.interests?.length;
  const { items } = await subscribersRepo.list({ page: 1, pageSize: 1_000_000 }, (s) => {
    if (s.status !== "subscribed") return false;
    if (a.allSubscribed || noFilter) return true;
    return Boolean(a.tags?.some((t) => s.tags.includes(t)) || a.interests?.some((i) => s.interests.includes(i)));
  });
  return items;
}

export const audienceCount = async (a: Audience): Promise<number> => (await resolveAudience(a)).length;

export interface EventForNotify {
  id: string;
  title: string;
  description?: string;
  startsAt?: string | null;
  venue?: string | null;
  registrationUrl?: string | null;
}

/** Email all subscribed contacts about an event (admin-triggered from the event editor). */
export async function notifyEvent(event: EventForNotify): Promise<{ recipients: number; sent: number; failed: number }> {
  const cfg = await getMailConfig();
  if (!cfg.eventNotifyEnabled) return { recipients: 0, sent: 0, failed: 0 };
  const subs = await resolveAudience({ allSubscribed: true });
  let sent = 0;
  let failed = 0;
  for (const s of subs) {
    const r = await sendEventToSubscriber(
      { title: event.title, description: event.description, startsAt: event.startsAt, venue: event.venue, url: event.registrationUrl ?? undefined },
      s,
    );
    if (r.ok) sent++;
    else failed++;
  }
  return { recipients: subs.length, sent, failed };
}

/** Insert a queued row per recipient; idempotent via the unique (campaignId, subscriberId). */
export async function queueCampaign(campaignId: string, subscribers: Subscriber[]): Promise<number> {
  let queued = 0;
  for (const s of subscribers) {
    try {
      await emailSendsRepo.create({
        id: crypto.randomUUID(),
        campaignId,
        subscriberId: s.id,
        email: s.email,
        kind: "broadcast",
        status: "queued",
        providerId: null,
        error: null,
        sentAt: null,
        updatedAt: now(),
      });
      queued++;
    } catch {
      /* duplicate — already queued for this campaign */
    }
  }
  return queued;
}

/** Render + send up to `limit` queued recipients for a campaign. Returns progress (remaining still queued). */
export async function processCampaignBatch(
  campaign: BroadcastCampaign,
  limit = 100,
): Promise<{ processed: number; sent: number; failed: number; remaining: number }> {
  const cfg = await getMailConfig();
  const { items: queued } = await emailSendsRepo.list(
    { page: 1, pageSize: limit },
    (e) => e.campaignId === campaign.id && e.status === "queued",
  );
  if (queued.length === 0) return { processed: 0, sent: 0, failed: 0, remaining: 0 };

  const emails: OutgoingEmail[] = [];
  const rows: EmailSend[] = [];
  for (const row of queued) {
    const sub = row.subscriberId ? await subscribersRepo.findById(row.subscriberId) : null;
    if (!sub || sub.status !== "subscribed") {
      await emailSendsRepo.update(row.id, { status: "failed", error: "suppressed", updatedAt: now() });
      continue;
    }
    const r = await renderBroadcast(cfg, campaign, sub);
    emails.push({ to: sub.email, subject: r.subject, html: r.html, text: r.text, headers: unsubHeaders(sub.unsubscribeToken) });
    rows.push(row);
  }

  let sent = 0;
  let failed = 0;
  if (emails.length > 0) {
    const results = await sendBatch(cfg.sender, emails);
    for (let i = 0; i < rows.length; i++) {
      const res = results[i];
      const ok = Boolean(res?.ok);
      await emailSendsRepo.update(rows[i].id, {
        status: ok ? "sent" : "failed",
        providerId: res?.id ?? null,
        error: ok ? null : (res?.error ?? "send failed"),
        sentAt: now(),
        updatedAt: now(),
      });
      if (ok) sent++;
      else failed++;
    }
  }

  const { total: remaining } = await emailSendsRepo.list(
    { page: 1, pageSize: 1 },
    (e) => e.campaignId === campaign.id && e.status === "queued",
  );
  return { processed: queued.length, sent, failed, remaining };
}
