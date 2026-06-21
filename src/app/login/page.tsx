"use client";

import Image from "next/image";
import { useActionState } from "react";
import { login } from "@/lib/admin/auth";
import { Button, Field, Input } from "@/components/ui";

export default function LoginPage() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <div className="min-h-screen grid place-items-center px-4">
      <form action={action} className="liquid-glass rounded-2xl p-8 w-full max-w-sm">
        <div className="flex items-center gap-2.5 mb-7 justify-center">
          <Image src="/logo.png" alt="PyIndore" width={30} height={38} className="object-contain logo-glow" priority />
          <span className="text-xl font-bold tracking-tight">
            <span className="text-gradient-blue">Py</span>
            <span className="text-dark-text">Indore</span> <span className="text-dark-muted font-medium">Admin</span>
          </span>
        </div>
        <Field label="Admin Token" required error={state?.error}>
          <Input name="token" type="password" autoFocus autoComplete="off" placeholder="ADMIN_API_TOKEN" />
        </Field>
        <Button type="submit" disabled={pending} className="w-full mt-5">
          {pending ? "Signing in…" : "Sign in"}
        </Button>
        <p className="text-dark-tertiary text-xs mt-4 text-center">Enter your ADMIN_API_TOKEN to continue.</p>
      </form>
    </div>
  );
}
