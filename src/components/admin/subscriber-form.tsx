"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useToast } from "@/components/toast";
import { Button, Field, Input, Select } from "@/components/ui";
import { createSubscriber, deleteSubscriber, updateSubscriber } from "@/lib/admin/mail-actions";
import { EXPERIENCE_LEVELS, INTERESTS } from "@/lib/mail/interests";
import type { Subscriber } from "@/modules/subscribers";

const STATUSES = ["subscribed", "pending", "unsubscribed", "bounced", "complained"];

export function SubscriberForm({ initial }: { initial?: Subscriber }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string>();
  const editing = Boolean(initial);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(undefined);
    const fd = new FormData(e.currentTarget);
    const payload = {
      email: String(fd.get("email") ?? "").trim(),
      name: String(fd.get("name") ?? "").trim() || null,
      interests: fd.getAll("interests").map(String),
      experienceLevel: String(fd.get("experienceLevel") ?? "") || null,
      tags: String(fd.get("tags") ?? "")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      status: String(fd.get("status") ?? "subscribed"),
    };
    start(async () => {
      const res = initial
        ? await updateSubscriber(initial.id, {
            name: payload.name,
            interests: payload.interests,
            experienceLevel: payload.experienceLevel,
            tags: payload.tags,
            status: payload.status,
          })
        : await createSubscriber(payload);
      if (res.ok) {
        toast(editing ? "Subscriber updated." : "Subscriber added.");
        router.push("/subscribers");
        router.refresh();
      } else setError(res.message || "Save failed.");
    });
  }

  function onDelete() {
    start(async () => {
      const res = await deleteSubscriber(initial!.id);
      if (res.ok) {
        toast("Subscriber deleted.");
        router.push("/subscribers");
        router.refresh();
      } else toast(res.message || "Delete failed.", "error");
    });
  }

  return (
    <form onSubmit={onSubmit} className="liquid-glass rounded-2xl p-6 max-w-xl space-y-4">
      <Field label="Email" required>
        <Input name="email" type="email" required defaultValue={initial?.email} readOnly={editing} className={editing ? "opacity-60" : ""} />
      </Field>
      <Field label="Name">
        <Input name="name" defaultValue={initial?.name ?? ""} placeholder="Full name" />
      </Field>
      <Field label="Status">
        <Select name="status" defaultValue={initial?.status ?? "subscribed"}>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Interests">
        <div className="grid grid-cols-2 gap-2">
          {INTERESTS.map((i) => (
            <label key={i.value} className="flex items-center gap-2 text-sm text-dark-muted cursor-pointer">
              <input
                type="checkbox"
                name="interests"
                value={i.value}
                defaultChecked={initial?.interests.includes(i.value)}
                className="accent-python-blue"
              />
              {i.label}
            </label>
          ))}
        </div>
      </Field>
      <Field label="Experience level">
        <Select name="experienceLevel" defaultValue={initial?.experienceLevel ?? ""}>
          <option value="">—</option>
          {EXPERIENCE_LEVELS.map((l) => (
            <option key={l.value} value={l.value}>
              {l.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Tags" hint="Comma-separated — your own labels for segmenting.">
        <Input name="tags" defaultValue={initial?.tags.join(", ") ?? ""} placeholder="volunteer, speaker, core" />
      </Field>

      {error && <p className="text-red-400 text-sm">{error}</p>}

      <div className="flex items-center gap-3 pt-1">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : editing ? "Save" : "Add subscriber"}
        </Button>
        <Button type="button" variant="ghost" onClick={() => router.push("/subscribers")}>
          Cancel
        </Button>
        {editing &&
          (confirming ? (
            <span className="ml-auto text-xs flex items-center gap-1.5">
              <button type="button" onClick={onDelete} disabled={pending} className="text-red-400 hover:underline cursor-pointer">
                Confirm delete
              </button>
              <button type="button" onClick={() => setConfirming(false)} className="text-dark-tertiary cursor-pointer">
                ✕
              </button>
            </span>
          ) : (
            <button type="button" onClick={() => setConfirming(true)} className="ml-auto text-xs text-dark-muted hover:text-red-400 cursor-pointer">
              Delete
            </button>
          ))}
      </div>
    </form>
  );
}
