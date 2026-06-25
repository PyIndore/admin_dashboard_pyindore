"use server";

import { revalidatePath } from "next/cache";
import { type Audience, audienceCount, type EventForNotify, notifyEvent } from "@/lib/mail/broadcast";
import { ApiError, apiDelete, apiGet, apiPatch, apiPost } from "./api";
import { logAudit } from "./audit";

export interface ActionResult {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string[]>;
}

function fail(e: unknown): ActionResult {
  if (e instanceof ApiError) return { ok: false, message: e.message, fieldErrors: e.fieldErrors };
  return { ok: false, message: "Something went wrong." };
}

// ── subscribers ──

export async function createSubscriber(payload: Record<string, unknown>): Promise<ActionResult> {
  try {
    await apiPost("/admin/subscribers", payload);
    revalidatePath("/subscribers");
    await logAudit({ action: "email.subscriber.create", targetType: "subscriber", summary: `Added subscriber ${payload.email ?? ""}` });
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function updateSubscriber(id: string, patch: Record<string, unknown>): Promise<ActionResult> {
  try {
    await apiPatch(`/admin/subscribers/${id}`, patch);
    revalidatePath("/subscribers");
    revalidatePath(`/subscribers/${id}`);
    await logAudit({ action: "email.subscriber.update", targetType: "subscriber", targetId: id, summary: "Updated a subscriber" });
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteSubscriber(id: string): Promise<ActionResult> {
  try {
    await apiDelete(`/admin/subscribers/${id}`);
    revalidatePath("/subscribers");
    await logAudit({ action: "email.subscriber.delete", targetType: "subscriber", targetId: id, summary: "Deleted a subscriber" });
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export interface ImportResult extends ActionResult {
  created?: number;
  skipped?: number;
}
export async function importSubscribers(
  rows: { email: string; name?: string; interests?: string[]; tags?: string[] }[],
): Promise<ImportResult> {
  try {
    const res = await apiPost<{ created: number; skipped: number }>("/admin/subscribers/import", { subscribers: rows });
    revalidatePath("/subscribers");
    await logAudit({ action: "email.subscriber.import", targetType: "subscriber", summary: `Imported ${res.created} subscribers` });
    return { ok: true, created: res.created, skipped: res.skipped };
  } catch (e) {
    return fail(e);
  }
}

// ── campaigns ──

export async function saveCampaign(
  id: string | undefined,
  payload: Record<string, unknown>,
): Promise<ActionResult & { id?: string }> {
  try {
    if (id) {
      await apiPatch(`/admin/campaigns/${id}`, payload);
      revalidatePath("/campaigns");
      revalidatePath(`/campaigns/${id}`);
      await logAudit({ action: "email.campaign.save", targetType: "campaign", targetId: id, summary: "Edited a campaign" });
      return { ok: true, id };
    }
    const c = await apiPost<{ id: string }>("/admin/campaigns", payload);
    revalidatePath("/campaigns");
    await logAudit({ action: "email.campaign.save", targetType: "campaign", targetId: c.id, summary: "Created a campaign" });
    return { ok: true, id: c.id };
  } catch (e) {
    return fail(e);
  }
}

export async function sendCampaign(id: string): Promise<ActionResult> {
  try {
    await apiPost(`/admin/campaigns/${id}/send`, {});
    revalidatePath("/campaigns");
    revalidatePath(`/campaigns/${id}`);
    await logAudit({ action: "email.campaign.send", targetType: "campaign", targetId: id, summary: "Sent a campaign" });
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function sendCampaignTest(id: string, email: string): Promise<ActionResult> {
  try {
    const r = await apiPost<{ ok: boolean; error?: string }>(`/admin/campaigns/${id}/send-test`, { email });
    await logAudit({ action: "email.campaign.test", targetType: "campaign", targetId: id, summary: `Sent a test to ${email}` });
    return r.ok ? { ok: true } : { ok: false, message: r.error || "Test send failed." };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteCampaign(id: string): Promise<ActionResult> {
  try {
    await apiDelete(`/admin/campaigns/${id}`);
    revalidatePath("/campaigns");
    await logAudit({ action: "email.campaign.delete", targetType: "campaign", targetId: id, summary: "Deleted a campaign" });
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function getAudienceCount(audience: Audience): Promise<number> {
  try {
    return await audienceCount(audience);
  } catch {
    return 0;
  }
}

// ── event notification ──

export async function notifyEventSubscribers(eventId: string): Promise<ActionResult & { sent?: number; recipients?: number }> {
  try {
    const event = await apiGet<EventForNotify>(`/admin/events/${eventId}`);
    const res = await notifyEvent(event);
    await logAudit({ action: "email.event.notify", targetType: "event", targetId: eventId, summary: `Notified ${res.sent} subscribers about "${event.title}"` });
    return { ok: true, sent: res.sent, recipients: res.recipients };
  } catch (e) {
    return fail(e);
  }
}

// ── mail settings ──

export async function saveMailConfig(patch: Record<string, unknown>): Promise<ActionResult> {
  try {
    await apiPatch("/admin/mail-config", patch);
    revalidatePath("/mail");
    await logAudit({ action: "email.config.update", targetType: "mail-config", summary: "Updated mail settings" });
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}
