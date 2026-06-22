"use server";

import { subscribe } from "@/modules/subscribers";

export interface JoinState {
  ok?: boolean;
  status?: string;
  error?: string;
}

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export async function joinAction(_prev: JoinState | undefined, formData: FormData): Promise<JoinState> {
  if (formData.get("website")) return { ok: true, status: "subscribed" }; // honeypot
  const email = String(formData.get("email") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  if (!EMAIL_RE.test(email)) return { error: "Please enter a valid email address." };
  const interests = formData.getAll("interests").map(String);
  const experienceLevel = String(formData.get("experienceLevel") ?? "") || null;
  try {
    const { status } = await subscribe({ email, name: name || null, interests, experienceLevel, source: "join" });
    return { ok: true, status };
  } catch {
    return { error: "Something went wrong. Please try again." };
  }
}
