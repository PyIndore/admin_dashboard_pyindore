"use server";

import { revalidatePath } from "next/cache";
import { type Audience, audienceCount, type EventForNotify, notifyEvent } from "@/lib/mail/broadcast";
import { ApiError, apiDelete, apiGet, apiPatch, apiPost } from "./api";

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
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteSubscriber(id: string): Promise<ActionResult> {
  try {
    await apiDelete(`/admin/subscribers/${id}`);
    revalidatePath("/subscribers");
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
      return { ok: true, id };
    }
    const c = await apiPost<{ id: string }>("/admin/campaigns", payload);
    revalidatePath("/campaigns");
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
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function sendCampaignTest(id: string, email: string): Promise<ActionResult> {
  try {
    const r = await apiPost<{ ok: boolean; error?: string }>(`/admin/campaigns/${id}/send-test`, { email });
    return r.ok ? { ok: true } : { ok: false, message: r.error || "Test send failed." };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteCampaign(id: string): Promise<ActionResult> {
  try {
    await apiDelete(`/admin/campaigns/${id}`);
    revalidatePath("/campaigns");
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
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}
