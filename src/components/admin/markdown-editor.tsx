"use client";

import type { UseFormRegisterReturn } from "react-hook-form";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useState } from "react";
import { Textarea } from "@/components/ui";

/** Textarea with a Write / Preview toggle. `value` (from the form's watch) drives the live preview. */
export function MarkdownEditor({
  registration,
  value,
  placeholder,
}: {
  registration: UseFormRegisterReturn;
  value: string;
  placeholder?: string;
}) {
  const [tab, setTab] = useState<"write" | "preview">("write");
  return (
    <div>
      <div className="flex items-center gap-1 mb-1.5">
        <Tab active={tab === "write"} onClick={() => setTab("write")}>
          Write
        </Tab>
        <Tab active={tab === "preview"} onClick={() => setTab("preview")}>
          Preview
        </Tab>
        <span className="ml-auto text-[10px] text-dark-tertiary uppercase tracking-wide">Markdown supported</span>
      </div>
      {/* Keep the textarea mounted (hidden) so RHF keeps its value when toggling. */}
      <div className={tab === "write" ? "" : "hidden"}>
        <Textarea {...registration} rows={10} placeholder={placeholder} />
      </div>
      {tab === "preview" && (
        <div className="md liquid-glass rounded-xl px-4 py-3 min-h-[16rem] text-sm">
          {value && value.trim() ? (
            <Markdown remarkPlugins={[remarkGfm]}>{value}</Markdown>
          ) : (
            <span className="text-dark-tertiary">Nothing to preview yet.</span>
          )}
        </div>
      )}
    </div>
  );
}

function Tab({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-xs px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
        active ? "bg-python-blue/20 text-dark-text" : "text-dark-muted hover:text-dark-text"
      }`}
    >
      {children}
    </button>
  );
}
