"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
import { useForm } from "react-hook-form";
import { useToast } from "@/components/toast";
import { Button, Field, Input, Textarea } from "@/components/ui";
import { saveMailConfig } from "@/lib/admin/mail-actions";
import type { MailConfig } from "@/lib/mail/config";

export function MailSettingsForm({ config }: { config: MailConfig }) {
  const toast = useToast();
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<MailConfig>({ defaultValues: config });

  async function onSubmit(values: MailConfig) {
    const res = await saveMailConfig(values as any);
    toast(res.ok ? "Mail settings saved." : res.message || "Save failed.", res.ok ? "success" : "error");
  }

  const group = "text-[11px] font-semibold text-python-yellow uppercase tracking-widest mt-2 mb-1";
  const toggle = (name: keyof MailConfig, label: string, hint: string) => (
    <label className="flex items-start gap-2.5 text-sm text-dark-muted cursor-pointer">
      <input type="checkbox" {...register(name as any)} className="accent-python-blue mt-0.5" />
      <span>
        <span className="text-dark-text">{label}</span>
        <span className="block text-dark-tertiary text-xs">{hint}</span>
      </span>
    </label>
  );

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="liquid-glass rounded-2xl p-6 max-w-2xl space-y-4">
      <div className={group}>Sender</div>
      <Field label="From name">
        <Input {...register("sender.fromName")} />
      </Field>
      <Field label="From email" hint="Must be on a Resend-verified (sub)domain.">
        <Input type="email" {...register("sender.fromEmail")} />
      </Field>
      <Field label="Reply-to">
        <Input type="email" {...register("sender.replyTo")} />
      </Field>

      <div className={group}>Behaviour</div>
      <div className="space-y-3">
        {toggle("doubleOptIn", "Double opt-in", "Require a confirmation click before subscribing (recommended).")}
        {toggle("welcomeEnabled", "Welcome email", "Send a welcome email when someone joins / confirms.")}
        {toggle("eventNotifyEnabled", "Event notifications", "Allow emailing subscribers when an event is published.")}
        {toggle("contactAutoReplyEnabled", "Contact auto-reply", "Auto-reply to people who use the contact form.")}
      </div>
      <Field label="Contact alert email" hint="Where 'new contact message' alerts are sent.">
        <Input type="email" {...register("contactAlertEmail")} />
      </Field>

      <div className={group}>Footer</div>
      <Field label="Postal address" hint="Shown in email footers (anti-spam compliance).">
        <Input {...register("footerAddress")} />
      </Field>

      <div className={group}>Templates</div>
      <Field label="Welcome subject">
        <Input {...register("templates.welcomeSubject")} />
      </Field>
      <Field label="Welcome body" hint="Markdown · {{name}} is replaced.">
        <Textarea rows={4} {...register("templates.welcomeBody")} />
      </Field>
      <Field label="Confirm subject">
        <Input {...register("templates.confirmSubject")} />
      </Field>
      <Field label="Confirm intro" hint="Markdown, shown above the confirm button.">
        <Textarea rows={2} {...register("templates.confirmIntro")} />
      </Field>
      <Field label="Event subject" hint="{{title}} is replaced.">
        <Input {...register("templates.eventSubject")} />
      </Field>
      <Field label="Event intro" hint="Markdown, shown above the event card.">
        <Textarea rows={2} {...register("templates.eventIntro")} />
      </Field>
      <Field label="Contact auto-reply subject">
        <Input {...register("templates.contactAutoReplySubject")} />
      </Field>
      <Field label="Contact auto-reply body" hint="Markdown · {{name}} is replaced.">
        <Textarea rows={3} {...register("templates.contactAutoReplyBody")} />
      </Field>

      <Button type="submit" disabled={isSubmitting} className="mt-2">
        {isSubmitting ? "Saving…" : "Save mail settings"}
      </Button>
    </form>
  );
}
