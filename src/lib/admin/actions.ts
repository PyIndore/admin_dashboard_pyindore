"use server";

import { revalidatePath } from "next/cache";
import { ApiError, apiDelete, apiPatch, apiPost } from "./api";

export interface SaveResult {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string[]>;
}

export async function saveResource(
  resource: string,
  id: string | undefined,
  payload: Record<string, unknown>,
): Promise<SaveResult> {
  try {
    if (id) await apiPatch(`/admin/${resource}/${id}`, payload);
    else await apiPost(`/admin/${resource}`, payload);
    revalidatePath(`/${resource}`);
    return { ok: true };
  } catch (e) {
    if (e instanceof ApiError) return { ok: false, message: e.message, fieldErrors: e.fieldErrors };
    return { ok: false, message: "Unexpected error" };
  }
}

export async function deleteResource(resource: string, id: string): Promise<SaveResult> {
  try {
    await apiDelete(`/admin/${resource}/${id}`);
    revalidatePath(`/${resource}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, message: e instanceof ApiError ? e.message : "Delete failed" };
  }
}

export async function setResourceStatus(
  resource: string,
  id: string,
  status: "draft" | "published",
): Promise<SaveResult> {
  try {
    await apiPatch(`/admin/${resource}/${id}`, { status });
    revalidatePath(`/${resource}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, message: e instanceof ApiError ? e.message : "Update failed" };
  }
}

export async function setContactHandled(id: string, handled: boolean): Promise<SaveResult> {
  try {
    await apiPatch(`/admin/contact-submissions/${id}`, { handled });
    revalidatePath("/contact");
    return { ok: true };
  } catch (e) {
    return { ok: false, message: e instanceof ApiError ? e.message : "Update failed" };
  }
}

export async function saveSiteConfig(patch: Record<string, unknown>): Promise<SaveResult> {
  try {
    await apiPatch("/admin/site", patch);
    revalidatePath("/site");
    return { ok: true };
  } catch (e) {
    if (e instanceof ApiError) return { ok: false, message: e.message, fieldErrors: e.fieldErrors };
    return { ok: false, message: "Save failed" };
  }
}
