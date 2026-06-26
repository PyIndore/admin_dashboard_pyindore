"use client";

import { useTransition } from "react";
import { useToast } from "@/components/toast";
import { Button } from "@/components/ui";
import { refreshWebsite } from "@/lib/admin/website-actions";

/** Header button: purge the public website's cache so admin edits show right away. */
export function RefreshSiteButton() {
  const toast = useToast();
  const [pending, start] = useTransition();

  function go() {
    start(async () => {
      const res = await refreshWebsite();
      if (res.ok) toast("Site refreshed — changes are live.");
      else toast(res.message || "Could not refresh the site.", "error");
    });
  }

  return (
    <Button variant="secondary" size="sm" onClick={go} disabled={pending}>
      {pending ? "Refreshing…" : "Refresh site"}
    </Button>
  );
}
