"use server";

import { requireSession } from "./current-user";
import { logAudit } from "./audit";

export interface RefreshResult {
  ok: boolean;
  message?: string;
}

/** The community site's cache-purge endpoint. Override with COMMUNITY_REVALIDATE_URL. */
function communityRevalidateUrl(): string {
  return (
    process.env.COMMUNITY_REVALIDATE_URL ||
    (process.env.NODE_ENV === "production"
      ? "https://www.pyindore.com/api/revalidate"
      : "http://localhost:3000/api/revalidate")
  );
}

/**
 * "Refresh site" header button: tells the community website to purge its ISR cache so
 * content edits show immediately. Server-to-server with the shared REVALIDATE_SECRET.
 * No-ops with a clear message when the secret is unset.
 */
export async function refreshWebsite(): Promise<RefreshResult> {
  await requireSession();
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) {
    return { ok: false, message: "Website refresh isn't configured (set REVALIDATE_SECRET)." };
  }
  try {
    const res = await fetch(communityRevalidateUrl(), {
      method: "POST",
      headers: { "x-revalidate-secret": secret },
      cache: "no-store",
    });
    if (!res.ok) {
      return { ok: false, message: `Website returned ${res.status}. Check REVALIDATE_SECRET / COMMUNITY_REVALIDATE_URL.` };
    }
  } catch (e) {
    return { ok: false, message: (e as Error).message || "Could not reach the website." };
  }
  await logAudit({ action: "website.refresh", summary: "Refreshed the public website cache" });
  return { ok: true };
}
