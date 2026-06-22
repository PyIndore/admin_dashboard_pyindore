"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { MarkdownEditor } from "@/components/admin/markdown-editor";
import { useToast } from "@/components/toast";
import { Button, Field, Input } from "@/components/ui";
import {
  deleteCampaign,
  getAudienceCount,
  saveCampaign,
  sendCampaign,
  sendCampaignTest,
} from "@/lib/admin/mail-actions";
import type { Audience } from "@/lib/mail/broadcast";
import { INTERESTS } from "@/lib/mail/interests";
import type { Campaign } from "@/modules/campaigns";

export function CampaignComposer({ initial }: { initial?: Campaign }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const { register, watch, getValues } = useForm({
    defaultValues: { subject: initial?.subject ?? "", preheader: initial?.preheader ?? "", body: initial?.body ?? "" },
  });
  // eslint-disable-next-line react-hooks/incompatible-library -- watch() drives the live Markdown preview
  const bodyValue = watch("body") ?? "";

  const segmented = Boolean(initial?.audience && !initial.audience.allSubscribed && (initial.audience.tags?.length || initial.audience.interests?.length));
  const [mode, setMode] = useState<"all" | "segment">(segmented ? "segment" : "all");
  const [interests, setInterests] = useState<string[]>(initial?.audience?.interests ?? []);
  const [tags, setTags] = useState((initial?.audience?.tags ?? []).join(", "));
  const [count, setCount] = useState<number | null>(null);
  const [testEmail, setTestEmail] = useState("");
  const [confirmSend, setConfirmSend] = useState(false);

  function audience(): Audience {
    if (mode === "all") return { allSubscribed: true };
    return { interests, tags: tags.split(",").map((t) => t.trim()).filter(Boolean) };
  }

  useEffect(() => {
    let active = true;
    getAudienceCount(mode === "all" ? { allSubscribed: true } : { interests, tags: tags.split(",").map((t) => t.trim()).filter(Boolean) }).then(
      (c) => active && setCount(c),
    );
    return () => {
      active = false;
    };
  }, [mode, interests, tags]);

  function payload() {
    const v = getValues();
    return { subject: v.subject.trim(), preheader: v.preheader?.trim() || null, body: v.body, audience: audience() };
  }

  function ensureSaved(after: (id: string) => void) {
    if (!getValues().subject.trim()) {
      toast("A subject is required.", "error");
      return;
    }
    start(async () => {
      const res = await saveCampaign(initial?.id, payload());
      if (!res.ok || !res.id) {
        toast(res.message || "Save failed.", "error");
        return;
      }
      after(res.id);
    });
  }

  const saveDraft = () =>
    ensureSaved((id) => {
      toast("Draft saved.");
      router.push(`/campaigns/${id}`);
      router.refresh();
    });

  const send = () =>
    ensureSaved(async (id) => {
      const s = await sendCampaign(id);
      if (s.ok) {
        toast("Campaign is sending!");
        router.push(`/campaigns/${id}`);
        router.refresh();
      } else toast(s.message || "Send failed.", "error");
    });

  const sendTest = () => {
    if (!testEmail.trim()) return;
    ensureSaved(async (id) => {
      const t = await sendCampaignTest(id, testEmail.trim());
      toast(t.ok ? `Test sent to ${testEmail}.` : t.message || "Test failed.", t.ok ? "success" : "error");
      if (!initial?.id) router.replace(`/campaigns/${id}`);
    });
  };

  const onDelete = () =>
    start(async () => {
      if (!initial) return;
      const res = await deleteCampaign(initial.id);
      if (res.ok) {
        toast("Campaign deleted.");
        router.push("/campaigns");
        router.refresh();
      } else toast(res.message || "Delete failed.", "error");
    });

  const toggleInterest = (v: string) =>
    setInterests((cur) => (cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]));

  return (
    <div className="space-y-5 max-w-2xl">
      <div className="liquid-glass rounded-2xl p-6 space-y-4">
        <Field label="Subject" required>
          <Input {...register("subject")} placeholder="What's happening at PyIndore" />
        </Field>
        <Field label="Preheader" hint="Preview text shown after the subject in inboxes.">
          <Input {...register("preheader")} placeholder="Optional" />
        </Field>
        <Field label="Body">
          <MarkdownEditor registration={register("body")} value={bodyValue} placeholder="Write your email in Markdown…" />
        </Field>
      </div>

      <div className="liquid-glass rounded-2xl p-6 space-y-3">
        <div className="text-[11px] font-semibold text-python-yellow uppercase tracking-widest">Audience</div>
        <label className="flex items-center gap-2 text-sm text-dark-muted cursor-pointer">
          <input type="radio" checked={mode === "all"} onChange={() => setMode("all")} className="accent-python-blue" /> Everyone subscribed
        </label>
        <label className="flex items-center gap-2 text-sm text-dark-muted cursor-pointer">
          <input type="radio" checked={mode === "segment"} onChange={() => setMode("segment")} className="accent-python-blue" /> By segment
        </label>
        {mode === "segment" && (
          <div className="pl-6 space-y-3 pt-1">
            <div className="grid grid-cols-2 gap-2">
              {INTERESTS.map((i) => (
                <label key={i.value} className="flex items-center gap-2 text-sm text-dark-muted cursor-pointer">
                  <input type="checkbox" checked={interests.includes(i.value)} onChange={() => toggleInterest(i.value)} className="accent-python-blue" />
                  {i.label}
                </label>
              ))}
            </div>
            <Field label="Tags (any of)" hint="Comma-separated.">
              <Input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="volunteer, speaker" />
            </Field>
          </div>
        )}
        <p className="text-sm text-dark-text">
          {count === null ? "Calculating…" : `${count} recipient${count === 1 ? "" : "s"}`}
        </p>
      </div>

      <div className="liquid-glass rounded-2xl p-6 space-y-3">
        <div className="text-[11px] font-semibold text-python-yellow uppercase tracking-widest">Send a test</div>
        <div className="flex gap-2">
          <Input value={testEmail} onChange={(e) => setTestEmail(e.target.value)} type="email" placeholder="you@example.com" />
          <Button type="button" variant="secondary" onClick={sendTest} disabled={pending}>
            Send test
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button type="button" variant="secondary" onClick={saveDraft} disabled={pending}>
          Save draft
        </Button>
        {confirmSend ? (
          <span className="flex items-center gap-2 text-sm">
            <Button type="button" onClick={send} disabled={pending}>
              Confirm — send to {count ?? 0}
            </Button>
            <button type="button" onClick={() => setConfirmSend(false)} className="text-dark-tertiary cursor-pointer">
              Cancel
            </button>
          </span>
        ) : (
          <Button type="button" onClick={() => setConfirmSend(true)} disabled={pending || !count}>
            Send…
          </Button>
        )}
        {initial && (
          <button type="button" onClick={onDelete} disabled={pending} className="ml-auto text-xs text-dark-muted hover:text-red-400 cursor-pointer">
            Delete
          </button>
        )}
      </div>
    </div>
  );
}
