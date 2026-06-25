"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useToast } from "@/components/toast";
import { Button, Field, Input } from "@/components/ui";
import { addUser, removeUser, resetUserPassword, toggleUserStatus } from "@/lib/admin/user-actions";

export interface UserView {
  id: string;
  email: string;
  name: string | null;
  role: "owner" | "admin";
  status: "active" | "disabled";
  lastLoginAt: string | null;
  createdAt: string;
}

export function UserManager({ users, currentUserId }: { users: UserView[]; currentUserId: string }) {
  return (
    <div className="space-y-6">
      <AddUserForm />
      <div className="liquid-glass rounded-2xl overflow-x-auto">
        <table className="w-full text-sm min-w-[680px]">
          <thead>
            <tr className="text-left text-dark-tertiary text-[11px] uppercase tracking-wide border-b border-dark-border">
              <th className="px-4 py-3 font-semibold">Email</th>
              <th className="px-4 py-3 font-semibold">Name</th>
              <th className="px-4 py-3 font-semibold">Role</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Last login</th>
              <th className="px-4 py-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <UserRow key={u.id} u={u} isSelf={u.id === currentUserId} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AddUserForm() {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(undefined);
    const fd = new FormData(e.currentTarget);
    const form = e.currentTarget;
    start(async () => {
      const res = await addUser({
        email: String(fd.get("email") ?? "").trim(),
        name: String(fd.get("name") ?? "").trim() || undefined,
        password: String(fd.get("password") ?? ""),
      });
      if (res.ok) {
        toast("Admin added.");
        form.reset();
        router.refresh();
      } else setError(res.message || "Could not add user.");
    });
  }

  return (
    <form onSubmit={onSubmit} className="liquid-glass rounded-2xl p-6 max-w-xl space-y-4">
      <div className="text-[11px] font-semibold text-python-yellow uppercase tracking-widest">Add admin</div>
      <Field label="Email" required>
        <Input name="email" type="email" required placeholder="person@pyindore.com" />
      </Field>
      <Field label="Name">
        <Input name="name" placeholder="Full name" />
      </Field>
      <Field label="Initial password" required hint="At least 6 characters. They can use it with an emailed/backup code.">
        <Input name="password" type="text" required minLength={6} placeholder="set a password" />
      </Field>
      {error && <p className="text-red-400 text-sm">{error}</p>}
      <Button type="submit" disabled={pending}>
        {pending ? "Adding…" : "Add admin"}
      </Button>
    </form>
  );
}

function UserRow({ u, isSelf }: { u: UserView; isSelf: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [pw, setPw] = useState("");
  const isOwner = u.role === "owner";

  const run = (fn: () => Promise<{ ok: boolean; message?: string }>, okMsg: string) =>
    start(async () => {
      const res = await fn();
      if (res.ok) {
        toast(okMsg);
        router.refresh();
      } else toast(res.message || "Failed.", "error");
    });

  return (
    <tr className="border-b border-dark-border/50 last:border-0 align-top">
      <td className="px-4 py-3 text-dark-text">
        {u.email} {isSelf && <span className="text-dark-tertiary text-xs">(you)</span>}
      </td>
      <td className="px-4 py-3 text-dark-muted">{u.name || "—"}</td>
      <td className="px-4 py-3">
        <span className={`text-[11px] px-2 py-0.5 rounded-full ${isOwner ? "bg-python-yellow/15 text-python-yellow" : "bg-white/10 text-dark-muted"}`}>{u.role}</span>
      </td>
      <td className="px-4 py-3">
        <span className={`text-[11px] px-2 py-0.5 rounded-full ${u.status === "active" ? "bg-green-500/15 text-green-400" : "bg-white/10 text-dark-tertiary"}`}>{u.status}</span>
      </td>
      <td className="px-4 py-3 text-dark-tertiary">{u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString("en-IN") : "never"}</td>
      <td className="px-4 py-3">
        {isOwner ? (
          <span className="text-dark-tertiary text-xs block text-right">protected</span>
        ) : (
          <div className="flex flex-col items-end gap-1.5 text-xs">
            <div className="flex items-center gap-3">
              <button
                onClick={() => run(() => toggleUserStatus(u.id, u.status === "active" ? "disabled" : "active"), "Status updated.")}
                disabled={pending}
                className="text-dark-muted hover:text-dark-text cursor-pointer"
              >
                {u.status === "active" ? "Disable" : "Enable"}
              </button>
              <button onClick={() => setResetting((v) => !v)} className="text-python-blue-bright hover:underline cursor-pointer">
                Reset password
              </button>
              {confirming ? (
                <span className="flex items-center gap-1.5">
                  <button onClick={() => run(() => removeUser(u.id), "User removed.")} disabled={pending} className="text-red-400 hover:underline cursor-pointer">
                    Confirm
                  </button>
                  <button onClick={() => setConfirming(false)} className="text-dark-tertiary cursor-pointer">
                    ✕
                  </button>
                </span>
              ) : (
                <button onClick={() => setConfirming(true)} className="text-dark-muted hover:text-red-400 cursor-pointer">
                  Remove
                </button>
              )}
            </div>
            {resetting && (
              <div className="flex items-center gap-2">
                <Input value={pw} onChange={(e) => setPw(e.target.value)} placeholder="new password" className="h-8 py-1 text-xs w-40" />
                <button
                  onClick={() =>
                    run(async () => {
                      const res = await resetUserPassword(u.id, pw);
                      if (res.ok) {
                        setResetting(false);
                        setPw("");
                      }
                      return res;
                    }, "Password reset.")
                  }
                  disabled={pending || pw.length < 6}
                  className="text-python-blue-bright hover:underline cursor-pointer"
                >
                  Save
                </button>
              </div>
            )}
          </div>
        )}
      </td>
    </tr>
  );
}
