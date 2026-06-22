/** High-level mail orchestration: render → transmit (Resend) → log to `email_sends`. Called by API routes + triggers. */

import { makeRepository } from "@/lib/crud/make-repository";
import { getMailConfig } from "./config";
import { confirmUrl, unsubscribePostUrl } from "./links";
import { type SendResult, type Sender, sendEmail } from "./mailer";
import {
  renderConfirm,
  renderContactAlert,
  renderContactAutoReply,
  renderEvent,
  renderLoginCode,
  renderWelcome,
} from "./render";

export interface EmailSend {
  id: string;
  campaignId: string | null;
  subscriberId: string | null;
  email: string;
  kind: string;
  status: string;
  providerId: string | null;
  error: string | null;
  sentAt: string | null;
  updatedAt: string;
}
export const emailSendsRepo = makeRepository<EmailSend>({ resource: "email-sends", seed: [] });

export interface MailSubscriber {
  id: string;
  email: string;
  name?: string | null;
  unsubscribeToken: string;
}

function unsubHeaders(token: string): Record<string, string> {
  return {
    "List-Unsubscribe": `<${unsubscribePostUrl(token)}>`,
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
  };
}

async function record(row: {
  campaignId?: string | null;
  subscriberId?: string | null;
  email: string;
  kind: string;
  result: SendResult;
}): Promise<void> {
  const now = new Date().toISOString();
  await emailSendsRepo
    .create({
      id: crypto.randomUUID(),
      campaignId: row.campaignId ?? null,
      subscriberId: row.subscriberId ?? null,
      email: row.email,
      kind: row.kind,
      status: row.result.ok ? "sent" : "failed",
      providerId: row.result.id ?? null,
      error: row.result.error ?? null,
      sentAt: now,
      updatedAt: now,
    })
    .catch(() => {
      /* logging is best-effort */
    });
}

const send = (sender: Sender, to: string, e: { subject: string; html: string; text: string }, token?: string) =>
  sendEmail(sender, { to, ...e, headers: token ? unsubHeaders(token) : undefined });

export async function sendWelcome(sub: MailSubscriber): Promise<SendResult> {
  const c = await getMailConfig();
  const result = await send(c.sender, sub.email, await renderWelcome(c, sub), sub.unsubscribeToken);
  await record({ subscriberId: sub.id, email: sub.email, kind: "welcome", result });
  return result;
}

export async function sendConfirm(sub: MailSubscriber & { confirmToken: string }): Promise<SendResult> {
  const c = await getMailConfig();
  const result = await send(c.sender, sub.email, await renderConfirm(c, sub, confirmUrl(sub.confirmToken)));
  await record({ subscriberId: sub.id, email: sub.email, kind: "confirm", result });
  return result;
}

export async function sendLoginCode(user: { id: string; email: string; name?: string | null }, code: string): Promise<SendResult> {
  const c = await getMailConfig();
  const result = await send(c.sender, user.email, await renderLoginCode(c, { code, name: user.name }));
  await record({ subscriberId: null, email: user.email, kind: "login-code", result });
  return result;
}

export async function sendContactAutoReply(s: { name: string; email: string }): Promise<SendResult> {
  const c = await getMailConfig();
  if (!c.contactAutoReplyEnabled) return { ok: false, error: "Contact auto-reply disabled" };
  const result = await send(c.sender, s.email, await renderContactAutoReply(c, s));
  await record({ email: s.email, kind: "contact-autoreply", result });
  return result;
}

export async function sendContactAlert(s: { name: string; email: string; type: string; message: string }): Promise<SendResult> {
  const c = await getMailConfig();
  const result = await send(c.sender, c.contactAlertEmail, renderContactAlert(c, s));
  await record({ email: c.contactAlertEmail, kind: "contact-alert", result });
  return result;
}

export async function sendEventToSubscriber(
  event: { title: string; description?: string; startsAt?: string | null; venue?: string | null; url?: string },
  sub: MailSubscriber,
): Promise<SendResult> {
  const c = await getMailConfig();
  const result = await send(c.sender, sub.email, await renderEvent(c, event, sub), sub.unsubscribeToken);
  await record({ subscriberId: sub.id, email: sub.email, kind: "event", result });
  return result;
}
