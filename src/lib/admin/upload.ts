"use server";

/**
 * Server-side media upload for the admin UI. Files are uploaded to the public
 * Supabase Storage `media` bucket using the service (secret) key — which never
 * reaches the browser — and the resulting public URL is stored in the record's
 * image field (no DB schema change; the field still holds a URL string).
 *
 * Requires NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SECRET_KEY. Create the bucket
 * with `node --env-file=.env.local scripts/storage-setup.mjs`.
 */

import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "node:crypto";

const BUCKET = "media";
const MAX_BYTES = 8 * 1024 * 1024; // 8 MB (keep in sync with next.config bodySizeLimit)
const ALLOWED = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/svg+xml"];

export interface UploadResult {
  ok: boolean;
  url?: string;
  error?: string;
}

function storageClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

const sanitize = (s: string) => s.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "") || "misc";
const pad = (n: number) => String(n).padStart(2, "0");

export async function uploadMedia(formData: FormData): Promise<UploadResult> {
  const file = formData.get("file");
  const prefix = sanitize(String(formData.get("prefix") ?? "misc"));

  if (!(file instanceof File)) return { ok: false, error: "No file provided." };
  if (file.size === 0) return { ok: false, error: "File is empty." };
  if (file.size > MAX_BYTES) return { ok: false, error: "File too large (max 8 MB)." };
  if (!ALLOWED.includes(file.type)) return { ok: false, error: `Unsupported type: ${file.type || "unknown"}.` };

  const supabase = storageClient();
  if (!supabase) return { ok: false, error: "Uploads are not configured (set SUPABASE_SECRET_KEY)." };

  const ext = file.name.includes(".") ? file.name.split(".").pop()!.toLowerCase().replace(/[^a-z0-9]/g, "") : "bin";
  const now = new Date();
  const path = `${prefix}/${now.getFullYear()}/${pad(now.getMonth() + 1)}/${randomBytes(8).toString("hex")}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error } = await supabase.storage.from(BUCKET).upload(path, buffer, {
    contentType: file.type,
    upsert: false,
  });
  if (error) return { ok: false, error: error.message };

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return { ok: true, url: data.publicUrl };
}
