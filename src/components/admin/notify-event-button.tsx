"use client";

import { useState, useTransition } from "react";
import { useToast } from "@/components/toast";
import { Button } from "@/components/ui";
import { notifyEventSubscribers } from "@/lib/admin/mail-actions";

export function NotifyEventButton({ eventId }: { eventId: string }) {
  const toast = useToast();
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState(false);

  function go() {
    start(async () => {
      const res = await notifyEventSubscribers(eventId);
      setConfirm(false);
      if (res.ok) toast(`Notified ${res.sent ?? 0} of ${res.recipients ?? 0} subscribers.`);
      else toast(res.message || "Could not send.", "error");
    });
  }

  return (
    <div className="liquid-glass rounded-2xl p-5 max-w-2xl mt-5">
      <h3 className="font-semibold text-sm mb-1">Notify subscribers</h3>
      <p className="text-dark-muted text-sm mb-3">Email all subscribers about this event. Save your edits first.</p>
      {confirm ? (
        <div className="flex items-center gap-3">
          <Button size="sm" onClick={go} disabled={pending}>
            {pending ? "Sending…" : "Confirm — send now"}
          </Button>
          <button type="button" onClick={() => setConfirm(false)} className="text-dark-tertiary text-sm cursor-pointer">
            Cancel
          </button>
        </div>
      ) : (
        <Button variant="secondary" size="sm" onClick={() => setConfirm(true)}>
          Notify subscribers
        </Button>
      )}
    </div>
  );
}
