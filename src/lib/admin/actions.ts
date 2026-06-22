"use server";

import { revalidatePath } from "next/cache";
import { ApiError, apiDelete, apiPatch, apiPost } from "./api";
import { logAudit } from "./audit";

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
    await logAudit({
      action: id ? "content.update" : "content.create",
      targetType: resource,
      targetId: id,
      summary: `${id ? "Updated" : "Created"} ${resource}`,
    });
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
    await logAudit({ action: "content.delete", targetType: resource, targetId: id, summary: `Deleted ${resource}` });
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
    await logAudit({ action: "content.status", targetType: resource, targetId: id, summary: `Set ${resource} ${status}` });
    return { ok: true };
  } catch (e) {
    return { ok: false, message: e instanceof ApiError ? e.message : "Update failed" };
  }
}

export async function setContactHandled(id: string, handled: boolean): Promise<SaveResult> {
  try {
    await apiPatch(`/admin/contact-submissions/${id}`, { handled });
    revalidatePath("/contact");
    await logAudit({ action: "contact.handled", targetType: "contact", targetId: id, summary: `Marked submission ${handled ? "handled" : "unhandled"}` });
    return { ok: true };
  } catch (e) {
    return { ok: false, message: e instanceof ApiError ? e.message : "Update failed" };
  }
}

export async function saveSiteConfig(patch: Record<string, unknown>): Promise<SaveResult> {
  try {
    await apiPatch("/admin/site", patch);
    revalidatePath("/site");
    await logAudit({ action: "site.update", targetType: "site", summary: "Updated site config" });
    return { ok: true };
  } catch (e) {
    if (e instanceof ApiError) return { ok: false, message: e.message, fieldErrors: e.fieldErrors };
    return { ok: false, message: "Save failed" };
  }
}
