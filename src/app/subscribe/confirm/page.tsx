import Link from "next/link";
import { PublicShell } from "@/components/public/shell";
import { confirmByToken } from "@/modules/subscribers";

export const dynamic = "force-dynamic";

export default async function ConfirmPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const sub = token ? await confirmByToken(token) : null;
  return (
    <PublicShell>
      {sub ? (
        <>
          <h1 className="text-xl font-bold text-dark-text mb-2">Subscription confirmed ✅</h1>
          <p className="text-dark-muted text-sm">
            Thanks{sub.name ? `, ${sub.name.split(" ")[0]}` : ""}! You&apos;ll now receive PyIndore updates at{" "}
            <span className="text-dark-text">{sub.email}</span>.
          </p>
        </>
      ) : (
        <>
          <h1 className="text-xl font-bold text-dark-text mb-2">Link expired or invalid</h1>
          <p className="text-dark-muted text-sm">
            This confirmation link is no longer valid. You can{" "}
            <Link href="/join" className="text-python-blue-bright hover:underline">
              join again
            </Link>
            .
          </p>
        </>
      )}
    </PublicShell>
  );
}
