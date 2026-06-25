"use client";

import { useActionState } from "react";
import { PublicShell } from "@/components/public/shell";
import { Button, Field, Input, Select } from "@/components/ui";
import { EXPERIENCE_LEVELS, INTERESTS } from "@/lib/mail/interests";
import { joinAction } from "./actions";

export default function JoinPage() {
  const [state, action, pending] = useActionState(joinAction, undefined);

  if (state?.ok) {
    const pending2 = state.status === "pending";
    return (
      <PublicShell>
        <h1 className="text-xl font-bold text-dark-text mb-2">{pending2 ? "Almost there!" : "You're in 🎉"}</h1>
        <p className="text-dark-muted text-sm">
          {pending2
            ? "We've sent you a confirmation email — please click the link in it to finish joining."
            : "Thanks for joining PyIndore. Watch your inbox for meetups, workshops and talks."}
        </p>
      </PublicShell>
    );
  }

  return (
    <PublicShell>
      <h1 className="text-xl font-bold text-dark-text mb-1">Join PyIndore</h1>
      <p className="text-dark-muted text-sm mb-5">Get meetup announcements, workshops and talks in your inbox.</p>
      <form action={action} className="space-y-4">
        <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
        <Field label="Name">
          <Input name="name" placeholder="Your name" autoComplete="name" />
        </Field>
        <Field label="Email" required error={state?.error}>
          <Input name="email" type="email" required placeholder="you@example.com" autoComplete="email" />
        </Field>
        <Field label="Interests" hint="Optional — helps us send you relevant events.">
          <div className="grid grid-cols-2 gap-2">
            {INTERESTS.map((i) => (
              <label key={i.value} className="flex items-center gap-2 text-sm text-dark-muted cursor-pointer">
                <input type="checkbox" name="interests" value={i.value} className="accent-python-blue" />
                {i.label}
              </label>
            ))}
          </div>
        </Field>
        <Field label="Experience level">
          <Select name="experienceLevel" defaultValue="">
            <option value="">Prefer not to say</option>
            {EXPERIENCE_LEVELS.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </Select>
        </Field>
        <Button type="submit" disabled={pending} className="w-full">
          {pending ? "Joining…" : "Join the community"}
        </Button>
        <p className="text-dark-tertiary text-[11px] text-center">
          We&apos;ll only email you about PyIndore. Unsubscribe anytime.
        </p>
      </form>
    </PublicShell>
  );
}
