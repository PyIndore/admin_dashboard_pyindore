import Link from "next/link";
import { redirect } from "next/navigation";
import { PublicShell } from "@/components/public/shell";
import { Button } from "@/components/ui";
import { getByUnsubscribeToken, unsubscribeByToken } from "@/modules/subscribers";

export const dynamic = "force-dynamic";

export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; done?: string }>;
}) {
  const { token, done } = await searchParams;
  const sub = token ? await getByUnsubscribeToken(token) : null;

  if (!sub) {
    return (
      <PublicShell>
        <h1 className="text-xl font-bold text-dark-text mb-2">Invalid link</h1>
        <p className="text-dark-muted text-sm">This unsubscribe link is not valid.</p>
      </PublicShell>
    );
  }

  if (done || sub.status === "unsubscribed") {
    return (
      <PublicShell>
        <h1 className="text-xl font-bold text-dark-text mb-2">You&apos;ve been unsubscribed</h1>
        <p className="text-dark-muted text-sm">
          {sub.email} will no longer receive PyIndore emails. Changed your mind?{" "}
          <Link href="/join" className="text-python-blue-bright hover:underline">
            Re-subscribe
          </Link>
          .
        </p>
      </PublicShell>
    );
  }

  async function unsubscribe() {
    "use server";
    await unsubscribeByToken(token!);
    redirect(`/unsubscribe?token=${encodeURIComponent(token!)}&done=1`);
  }

  return (
    <PublicShell>
      <h1 className="text-xl font-bold text-dark-text mb-2">Unsubscribe</h1>
      <p className="text-dark-muted text-sm mb-5">
        Stop receiving PyIndore emails at <span className="text-dark-text">{sub.email}</span>?
      </p>
      <form action={unsubscribe} className="flex items-center gap-3">
        <Button type="submit" variant="danger">
          Unsubscribe
        </Button>
        <a href={`/preferences?token=${encodeURIComponent(token!)}`} className="text-sm text-dark-muted hover:text-dark-text">
          Manage preferences instead
        </a>
      </form>
    </PublicShell>
  );
}
