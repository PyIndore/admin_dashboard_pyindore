// Creates (or ensures) the public Supabase Storage `media` bucket used by the
// admin UI's drag-and-drop uploads. Idempotent.
//
// Run: node --env-file=.env.local scripts/storage-setup.mjs

import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL and/or SUPABASE_SECRET_KEY (service role key).");
  process.exit(1);
}

const BUCKET = "media";
const supabase = createClient(url, key, { auth: { persistSession: false } });

const { data: buckets, error: listErr } = await supabase.storage.listBuckets();
if (listErr) {
  console.error("listBuckets failed:", listErr.message);
  process.exit(1);
}

if (buckets.some((b) => b.name === BUCKET)) {
  const { error } = await supabase.storage.updateBucket(BUCKET, { public: true, fileSizeLimit: "8MB" });
  if (error) {
    console.error("updateBucket failed:", error.message);
    process.exit(1);
  }
  console.log(`Bucket '${BUCKET}' already existed — ensured public + 8MB limit.`);
} else {
  const { error } = await supabase.storage.createBucket(BUCKET, { public: true, fileSizeLimit: "8MB" });
  if (error) {
    console.error("createBucket failed:", error.message);
    process.exit(1);
  }
  console.log(`Created public bucket '${BUCKET}' (8MB limit).`);
}
