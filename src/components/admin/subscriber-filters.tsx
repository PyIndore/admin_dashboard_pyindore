"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Input, Select } from "@/components/ui";
import { INTERESTS } from "@/lib/mail/interests";

const STATUSES = ["subscribed", "pending", "unsubscribed", "bounced", "complained"];

export function SubscriberFilters() {
  const router = useRouter();
  const sp = useSearchParams();

  function set(key: string, value: string) {
    const next = new URLSearchParams(sp.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("page");
    router.push(`/subscribers?${next.toString()}`);
  }

  return (
    <div className="flex flex-wrap gap-3 mb-4">
      <Input
        defaultValue={sp.get("q") ?? ""}
        placeholder="Search email or name…  (Enter)"
        className="max-w-xs"
        onKeyDown={(e) => {
          if (e.key === "Enter") set("q", (e.target as HTMLInputElement).value.trim());
        }}
      />
      <Select defaultValue={sp.get("status") ?? ""} onChange={(e) => set("status", e.target.value)} className="max-w-[170px]">
        <option value="">All statuses</option>
        {STATUSES.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </Select>
      <Select defaultValue={sp.get("interest") ?? ""} onChange={(e) => set("interest", e.target.value)} className="max-w-[170px]">
        <option value="">All interests</option>
        {INTERESTS.map((i) => (
          <option key={i.value} value={i.value}>
            {i.label}
          </option>
        ))}
      </Select>
    </div>
  );
}
