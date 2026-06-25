"use client";

import Image from "next/image";
import { useActionState } from "react";
import { startLogin, verifyLoginCode } from "@/lib/admin/auth";
import { Button, Field, Input } from "@/components/ui";

export default function LoginPage() {
  const [pw, pwAction, pwPending] = useActionState(startLogin, undefined);
  const [code, codeAction, codePending] = useActionState(verifyLoginCode, undefined);

  // code step can bounce back to "password" (expired); otherwise the password step advances to "code".
  const stage = code?.stage === "password" ? "password" : pw?.stage === "code" ? "code" : "password";
  const passwordError = pw?.error ?? (code?.stage === "password" ? code.error : undefined);

  return (
    <div className="min-h-screen grid place-items-center px-4">
      <div className="liquid-glass rounded-2xl p-8 w-full max-w-sm">
        <div className="flex items-center gap-2.5 mb-7 justify-center">
          <Image src="/logo.png" alt="PyIndore" width={30} height={38} className="object-contain logo-glow" priority />
          <span className="text-xl font-bold tracking-tight">
            <span className="text-gradient-blue">Py</span>
            <span className="text-dark-text">Indore</span> <span className="text-dark-muted font-medium">Admin</span>
          </span>
        </div>

        {stage === "password" ? (
          <form action={pwAction} className="space-y-4">
            <Field label="Email" required error={passwordError}>
              <Input name="email" type="email" autoFocus required defaultValue={pw?.email} placeholder="admin@pyindore.com" autoComplete="username" />
            </Field>
            <Field label="Password" required>
              <Input name="password" type="password" required autoComplete="current-password" />
            </Field>
            <Button type="submit" disabled={pwPending} className="w-full">
              {pwPending ? "Checking…" : "Continue"}
            </Button>
          </form>
        ) : (
          <form action={codeAction} className="space-y-4">
            <p className="text-dark-muted text-sm">
              We emailed a 6-digit code to <span className="text-dark-text">{pw?.email}</span>. Enter it to finish signing in.
            </p>
            <Field label="Login code" required error={code?.stage === "code" ? code.error : undefined}>
              <Input
                name="code"
                inputMode="numeric"
                autoFocus
                required
                maxLength={6}
                placeholder="••••••"
                autoComplete="one-time-code"
                className="tracking-[0.5em] text-center"
              />
            </Field>
            <Button type="submit" disabled={codePending} className="w-full">
              {codePending ? "Verifying…" : "Sign in"}
            </Button>
            <p className="text-dark-tertiary text-[11px] text-center">
              Didn&apos;t get it? Use a backup code, or{" "}
              <button
                type="button"
                onClick={() => window.location.assign("/login")}
                className="text-python-blue-bright hover:underline cursor-pointer"
              >
                start over
              </button>
              .
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
