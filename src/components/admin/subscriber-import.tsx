"use client";

import { useRouter } from "next/navigation";
import { useRef, useTransition } from "react";
import { useToast } from "@/components/toast";
import { Button } from "@/components/ui";
import { importSubscribers } from "@/lib/admin/mail-actions";

/** Reads a CSV (header row with at least an `email` column, or `email,name` columns) and bulk-imports. */
export function ImportSubscribers() {
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const rows = parseCsv(String(reader.result));
      if (!rows.length) {
        toast("No valid emails found in that file.", "error");
        return;
      }
      start(async () => {
        const res = await importSubscribers(rows);
        if (res.ok) {
          toast(`Imported ${res.created} subscriber${res.created === 1 ? "" : "s"} (skipped ${res.skipped}).`);
          router.refresh();
        } else toast(res.message || "Import failed.", "error");
      });
    };
    reader.readAsText(file);
  }

  return (
    <>
      <Button variant="secondary" size="sm" onClick={() => inputRef.current?.click()} disabled={pending}>
        {pending ? "Importing…" : "Import CSV"}
      </Button>
      <input ref={inputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={onFile} />
    </>
  );
}

function parseCsv(text: string): { email: string; name?: string }[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) return [];
  const header = lines[0].toLowerCase().split(",").map((h) => h.trim().replace(/^"|"$/g, ""));
  const emailIdx = header.indexOf("email");
  const nameIdx = header.indexOf("name");
  const hasHeader = emailIdx !== -1;
  const rows: { email: string; name?: string }[] = [];
  for (let i = hasHeader ? 1 : 0; i < lines.length; i++) {
    const cols = lines[i].split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
    const email = hasHeader ? cols[emailIdx] : cols[0];
    const name = hasHeader ? (nameIdx !== -1 ? cols[nameIdx] : undefined) : cols[1];
    if (email && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) rows.push({ email, name: name || undefined });
  }
  return rows;
}
