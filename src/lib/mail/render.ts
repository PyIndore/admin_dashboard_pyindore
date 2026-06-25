/** Email HTML rendering — a robust, table-based, inline-styled layout (email-client safe) + per-type templates. */

import { marked } from "marked";
import type { MailConfig } from "./config";
import { preferencesUrl, unsubscribeUrl } from "./links";

const BLUE = "#306998";
const DARK = "#0d1b30";

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const fill = (tpl: string, vars: Record<string, string>) => tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? "");

const firstName = (name?: string | null) => (name?.trim() ? name.trim().split(/\s+/)[0] : "there");

const md = async (markdown: string): Promise<string> => marked.parse(markdown, { async: true });

function button(label: string, href: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0"><tr><td style="border-radius:10px;background:${BLUE}"><a href="${href}" style="display:inline-block;padding:12px 28px;color:#ffffff;text-decoration:none;font-weight:600;font-size:15px">${esc(label)}</a></td></tr></table>`;
}

interface LayoutOpts {
  contentHtml: string;
  footerAddress: string;
  preheader?: string;
  unsubscribeToken?: string; // present → marketing footer with unsubscribe + preferences
}

function layout(o: LayoutOpts): string {
  const pre = o.preheader
    ? `<span style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(o.preheader)}</span>`
    : "";
  const unsub = o.unsubscribeToken
    ? `<p style="margin:8px 0 0">You're receiving this because you joined PyIndore. <a href="${unsubscribeUrl(o.unsubscribeToken)}" style="color:#6b7c93">Unsubscribe</a> · <a href="${preferencesUrl(o.unsubscribeToken)}" style="color:#6b7c93">Email preferences</a>.</p>`
    : "";
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#f4f6fb;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1b2a41;line-height:1.6">
${pre}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6fb;padding:24px 12px">
<tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:14px;overflow:hidden">
<tr><td style="background:${DARK};padding:20px 28px">
<span style="font-size:20px;font-weight:700;color:#ffffff;letter-spacing:-.02em"><span style="color:#4a90d9">Py</span>Indore</span>
</td></tr>
<tr><td style="padding:28px;font-size:15px;color:#1b2a41">${o.contentHtml}</td></tr>
<tr><td style="padding:18px 28px;border-top:1px solid #edf1f7;color:#6b7c93;font-size:12px">
<p style="margin:0">${esc(o.footerAddress)}</p>${unsub}
</td></tr>
</table></td></tr></table></body></html>`;
}

// ── per-type templates ──

export async function renderWelcome(c: MailConfig, sub: { name?: string | null; unsubscribeToken: string }): Promise<RenderedEmail> {
  const name = firstName(sub.name);
  const body = fill(c.templates.welcomeBody, { name });
  return {
    subject: fill(c.templates.welcomeSubject, { name }),
    html: layout({ contentHtml: await md(body), footerAddress: c.footerAddress, unsubscribeToken: sub.unsubscribeToken }),
    text: `${body}\n\nUnsubscribe: ${unsubscribeUrl(sub.unsubscribeToken)}`,
  };
}

export async function renderConfirm(
  c: MailConfig,
  sub: { name?: string | null; confirmToken: string },
  confirmHref: string,
): Promise<RenderedEmail> {
  const intro = await md(fill(c.templates.confirmIntro, { name: firstName(sub.name) }));
  return {
    subject: c.templates.confirmSubject,
    html: layout({ contentHtml: intro + button("Confirm subscription", confirmHref), footerAddress: c.footerAddress }),
    text: `Confirm your subscription to PyIndore: ${confirmHref}`,
  };
}

export async function renderBroadcast(
  c: MailConfig,
  campaign: { subject: string; preheader?: string | null; body: string },
  sub: { unsubscribeToken: string },
): Promise<RenderedEmail> {
  return {
    subject: campaign.subject,
    html: layout({
      contentHtml: await md(campaign.body),
      footerAddress: c.footerAddress,
      preheader: campaign.preheader ?? undefined,
      unsubscribeToken: sub.unsubscribeToken,
    }),
    text: `${campaign.body}\n\nUnsubscribe: ${unsubscribeUrl(sub.unsubscribeToken)}`,
  };
}

export async function renderEvent(
  c: MailConfig,
  event: { title: string; description?: string; startsAt?: string | null; venue?: string | null; url?: string; registrationUrl?: string | null },
  sub: { unsubscribeToken: string },
): Promise<RenderedEmail> {
  const intro = await md(c.templates.eventIntro);
  const when = event.startsAt ? new Date(event.startsAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "";
  const card =
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:8px;border:1px solid #edf1f7;border-radius:12px"><tr><td style="padding:20px">` +
    `<h2 style="margin:0 0 8px;font-size:20px;color:${DARK}">${esc(event.title)}</h2>` +
    (when ? `<p style="margin:0 0 4px;color:#6b7c93;font-size:13px">📅 ${esc(when)}</p>` : "") +
    (event.venue ? `<p style="margin:0 0 12px;color:#6b7c93;font-size:13px">📍 ${esc(event.venue)}</p>` : "") +
    (event.description ? `<p style="margin:0 0 4px">${esc(event.description.slice(0, 240))}</p>` : "") +
    (event.url ? button("View event", event.url) : "") +
    `</td></tr></table>`;
  return {
    subject: fill(c.templates.eventSubject, { title: event.title }),
    html: layout({ contentHtml: intro + card, footerAddress: c.footerAddress, unsubscribeToken: sub.unsubscribeToken }),
    text: `${c.templates.eventIntro}\n\n${event.title}\n${when}\n${event.venue ?? ""}\n${event.url ?? ""}\n\nUnsubscribe: ${unsubscribeUrl(sub.unsubscribeToken)}`,
  };
}

export async function renderContactAutoReply(c: MailConfig, submission: { name: string }): Promise<RenderedEmail> {
  const body = fill(c.templates.contactAutoReplyBody, { name: firstName(submission.name) });
  return {
    subject: c.templates.contactAutoReplySubject,
    html: layout({ contentHtml: await md(body), footerAddress: c.footerAddress }),
    text: body,
  };
}

export async function renderLoginCode(c: MailConfig, opts: { code: string; name?: string | null }): Promise<RenderedEmail> {
  const content =
    `<p>Hi ${esc(firstName(opts.name))},</p>` +
    `<p>Your PyIndore admin login code is:</p>` +
    `<div style="font-size:30px;font-weight:700;letter-spacing:8px;color:${DARK};margin:18px 0">${esc(opts.code)}</div>` +
    `<p style="color:#6b7c93;font-size:13px">It expires in 10 minutes. If you didn't try to sign in, you can ignore this email.</p>`;
  return {
    subject: "Your PyIndore admin login code",
    html: layout({ contentHtml: content, footerAddress: c.footerAddress }),
    text: `Your PyIndore admin login code: ${opts.code} (expires in 10 minutes).`,
  };
}

export function renderContactAlert(
  c: MailConfig,
  submission: { name: string; email: string; type: string; message: string },
): RenderedEmail {
  const content =
    `<h2 style="margin:0 0 14px;font-size:18px;color:${DARK}">New contact message</h2>` +
    `<p style="margin:0 0 4px"><strong>From:</strong> ${esc(submission.name)} &lt;${esc(submission.email)}&gt;</p>` +
    `<p style="margin:0 0 14px"><strong>Type:</strong> ${esc(submission.type)}</p>` +
    `<p style="margin:0;white-space:pre-wrap">${esc(submission.message)}</p>`;
  return {
    subject: `New contact message from ${submission.name}`,
    html: layout({ contentHtml: content, footerAddress: c.footerAddress }),
    text: `New contact message\nFrom: ${submission.name} <${submission.email}>\nType: ${submission.type}\n\n${submission.message}`,
  };
}
