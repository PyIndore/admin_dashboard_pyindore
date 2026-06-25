import { redirect } from "next/navigation";
import { PublicShell } from "@/components/public/shell";
import { Button, Input } from "@/components/ui";
import { INTERESTS } from "@/lib/mail/interests";
import { getByUnsubscribeToken, updatePreferencesByToken } from "@/modules/subscribers";

export const dynamic = "force-dynamic";

export default async function PreferencesPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; saved?: string }>;
}) {
  const { token, saved } = await searchParams;
  const sub = token ? await getByUnsubscribeToken(token) : null;

  if (!sub) {
    return (
      <PublicShell>
        <h1 className="text-xl font-bold text-dark-text mb-2">Invalid link</h1>
        <p className="text-dark-muted text-sm">This preferences link is not valid.</p>
      </PublicShell>
    );
  }

  async function save(formData: FormData) {
    "use server";
    const interests = formData.getAll("interests").map(String);
    const name = String(formData.get("name") ?? "").trim();
    await updatePreferencesByToken(token!, { interests, name: name || null });
    redirect(`/preferences?token=${encodeURIComponent(token!)}&saved=1`);
  }

  return (
    <PublicShell>
      <h1 className="text-xl font-bold text-dark-text mb-1">Email preferences</h1>
      <p className="text-dark-muted text-sm mb-5">{sub.email}</p>
      {saved && <p className="text-green-400 text-sm mb-4">Preferences saved.</p>}
      <form action={save} className="space-y-4">
        <div>
          <label className="text-[11px] font-semibold text-dark-muted uppercase tracking-wide block mb-1.5">Name</label>
          <Input name="name" defaultValue={sub.name ?? ""} placeholder="Your name" />
        </div>
        <div>
          <label className="text-[11px] font-semibold text-dark-muted uppercase tracking-wide block mb-2">Interests</label>
          <div className="grid grid-cols-2 gap-2">
            {INTERESTS.map((i) => (
              <label key={i.value} className="flex items-center gap-2 text-sm text-dark-muted cursor-pointer">
                <input
                  type="checkbox"
                  name="interests"
                  value={i.value}
                  defaultChecked={sub.interests.includes(i.value)}
                  className="accent-python-blue"
                />
                {i.label}
              </label>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-3 pt-1">
          <Button type="submit">Save preferences</Button>
          <a href={`/unsubscribe?token=${encodeURIComponent(token!)}`} className="text-sm text-dark-muted hover:text-red-300">
            Unsubscribe from all
          </a>
        </div>
      </form>
    </PublicShell>
  );
}
