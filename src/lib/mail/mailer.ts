/** Low-level Resend transport. Isolated so the provider is swappable; no-ops with a clear error when RESEND_API_KEY is unset. */

import { Resend } from "resend";

export interface Sender {
  fromName: string;
  fromEmail: string;
  replyTo: string;
}

export interface OutgoingEmail {
  to: string;
  subject: string;
  html: string;
  text: string;
  headers?: Record<string, string>;
  tags?: { name: string; value: string }[];
}

export interface SendResult {
  ok: boolean;
  id?: string;
  error?: string;
}

let client: Resend | null = null;
function resend(): Resend | null {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  if (!client) client = new Resend(key);
  return client;
}

export const isMailEnabled = () => Boolean(process.env.RESEND_API_KEY);

const fromLine = (s: Sender) => `${s.fromName} <${s.fromEmail}>`;

function payload(sender: Sender, e: OutgoingEmail) {
  return {
    from: fromLine(sender),
    to: e.to,
    replyTo: sender.replyTo,
    subject: e.subject,
    html: e.html,
    text: e.text,
    headers: e.headers,
    tags: e.tags,
  };
}

export async function sendEmail(sender: Sender, email: OutgoingEmail): Promise<SendResult> {
  const r = resend();
  if (!r) return { ok: false, error: "Email is not configured (set RESEND_API_KEY)." };
  const { data, error } = await r.emails.send(payload(sender, email));
  if (error) return { ok: false, error: error.message };
  return { ok: true, id: data?.id };
}

/** Batch send (Resend accepts up to 100 per call). Returns one result per input, in order. */
export async function sendBatch(sender: Sender, emails: OutgoingEmail[]): Promise<SendResult[]> {
  const r = resend();
  if (!r) return emails.map(() => ({ ok: false, error: "Email is not configured (set RESEND_API_KEY)." }));
  const { data, error } = await r.batch.send(emails.map((e) => payload(sender, e)));
  if (error) return emails.map(() => ({ ok: false, error: error.message }));
  const ids = (data?.data ?? []) as { id: string }[];
  return emails.map((_, i) => (ids[i] ? { ok: true, id: ids[i].id } : { ok: false, error: "No id returned" }));
}
