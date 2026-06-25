"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useToast } from "@/components/toast";
import { deleteResource, setContactHandled } from "@/lib/admin/actions";

export interface Submission {
  id: string;
  name: string;
  email: string;
  type: string;
  message: string;
  handled: boolean;
  createdAt: string;
}

export function ContactRow({ s }: { s: Submission }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [confirming, setConfirming] = useState(false);

  const toggle = () =>
    start(async () => {
      const res = await setContactHandled(s.id, !s.handled);
      if (res.ok) {
        toast(s.handled ? "Marked unread." : "Marked handled.");
        router.refresh();
      } else toast(res.message || "Failed.", "error");
    });

  const del = () =>
    start(async () => {
      const res = await deleteResource("contact-submissions", s.id);
      if (res.ok) {
        toast("Deleted.");
        router.refresh();
      } else toast(res.message || "Failed.", "error");
    });

  return (
    <div className={`liquid-glass rounded-2xl p-5 ${s.handled ? "opacity-60" : ""}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-dark-text">{s.name}</span>
            <span className="text-dark-tertiary text-xs">{s.email}</span>
            <span className="section-chip">{s.type}</span>
            {!s.handled && <span className="w-2 h-2 rounded-full bg-python-yellow" />}
          </div>
          <p className="text-dark-muted text-sm mt-2 whitespace-pre-wrap">{s.message}</p>
          <p className="text-dark-tertiary text-xs mt-2">{new Date(s.createdAt).toLocaleString("en-IN")}</p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button onClick={toggle} disabled={pending} className="text-xs text-dark-muted hover:text-dark-text cursor-pointer">
            {s.handled ? "Mark unread" : "Mark handled"}
          </button>
          {confirming ? (
            <span className="text-xs flex items-center gap-1.5">
              <button onClick={del} disabled={pending} className="text-red-400 hover:underline cursor-pointer">
                Confirm
              </button>
              <button onClick={() => setConfirming(false)} className="text-dark-tertiary cursor-pointer">
                ✕
              </button>
            </span>
          ) : (
            <button onClick={() => setConfirming(true)} className="text-xs text-dark-muted hover:text-red-400 cursor-pointer">
              Delete
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
