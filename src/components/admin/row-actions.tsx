"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useToast } from "@/components/toast";
import { deleteResource, setResourceStatus } from "@/lib/admin/actions";

export function RowActions({
  resource,
  id,
  status,
  singular,
}: {
  resource: string;
  id: string;
  status: string;
  singular: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [confirming, setConfirming] = useState(false);

  const toggle = () =>
    start(async () => {
      const res = await setResourceStatus(resource, id, status === "published" ? "draft" : "published");
      if (res.ok) {
        toast("Status updated.");
        router.refresh();
      } else toast(res.message || "Failed.", "error");
    });

  const del = () =>
    start(async () => {
      const res = await deleteResource(resource, id);
      if (res.ok) {
        toast(`${singular} deleted.`);
        router.refresh();
      } else toast(res.message || "Failed.", "error");
    });

  return (
    <div className="flex items-center justify-end gap-3">
      <button onClick={toggle} disabled={pending} className="text-xs text-dark-muted hover:text-dark-text cursor-pointer">
        {status === "published" ? "Unpublish" : "Publish"}
      </button>
      <Link href={`/${resource}/${id}/edit`} className="text-xs text-python-blue-bright hover:underline">
        Edit
      </Link>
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
  );
}
