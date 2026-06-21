"use client";

import { useRef, useState } from "react";
import { FiUploadCloud } from "react-icons/fi";
import { Spinner } from "@/components/ui";
import { uploadMedia } from "@/lib/admin/upload";

/** Drag-and-drop image uploader. Uploads to Supabase Storage and reports the public URL via onChange. */
export function ImageUpload({
  value,
  onChange,
  prefix,
}: {
  value: string | null | undefined;
  onChange: (url: string | null) => void;
  prefix: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);

  async function handleFile(file: File) {
    setError(null);
    setBusy(true);
    const fd = new FormData();
    fd.set("file", file);
    fd.set("prefix", prefix);
    const res = await uploadMedia(fd);
    setBusy(false);
    if (res.ok && res.url) onChange(res.url);
    else setError(res.error || "Upload failed.");
  }

  const pick = () => inputRef.current?.click();
  const onInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) handleFile(f);
    e.target.value = "";
  };
  const fileInput = <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={onInput} />;

  if (value) {
    return (
      <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={value} alt="" className="w-16 h-16 rounded-xl object-cover border border-dark-border bg-dark-bg/60" />
        <div className="flex-1 min-w-0">
          <p className="text-xs text-dark-muted truncate">{value}</p>
          <div className="flex gap-3 mt-1.5">
            <button type="button" onClick={pick} disabled={busy} className="text-xs text-python-blue-bright hover:underline cursor-pointer">
              {busy ? "Uploading…" : "Replace"}
            </button>
            <button type="button" onClick={() => onChange(null)} className="text-xs text-dark-muted hover:text-red-400 cursor-pointer">
              Remove
            </button>
          </div>
          {error && <p className="text-[11px] text-red-400 mt-1">{error}</p>}
        </div>
        {fileInput}
      </div>
    );
  }

  return (
    <div>
      <div
        onClick={pick}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          const f = e.dataTransfer.files?.[0];
          if (f) handleFile(f);
        }}
        className={`flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-7 text-center cursor-pointer transition-colors ${
          drag ? "border-python-blue/70 bg-python-blue/10" : "border-dark-border hover:border-python-blue/40 bg-dark-bg/40"
        }`}
      >
        {busy ? <Spinner /> : <FiUploadCloud className="w-6 h-6 text-dark-tertiary" />}
        <p className="text-xs text-dark-muted">{busy ? "Uploading…" : "Drag & drop an image, or click to choose"}</p>
        <p className="text-[10px] text-dark-tertiary">PNG, JPG, WebP, GIF, SVG · up to 8 MB</p>
      </div>
      {fileInput}
      {error && <p className="text-[11px] text-red-400 mt-1.5">{error}</p>}
    </div>
  );
}
