import Link from "next/link";
import { SubscriberFilters } from "@/components/admin/subscriber-filters";
import { ImportSubscribers } from "@/components/admin/subscriber-import";
import { Button, EmptyState } from "@/components/ui";
import { apiGet, type Paginated } from "@/lib/admin/api";
import { interestLabel } from "@/lib/mail/interests";
import type { Subscriber } from "@/modules/subscribers";

export const dynamic = "force-dynamic";

const STATUS_COLORS: Record<string, string> = {
  subscribed: "bg-green-500/15 text-green-400",
  pending: "bg-amber-500/15 text-amber-400",
  unsubscribed: "bg-white/10 text-dark-tertiary",
  bounced: "bg-red-500/15 text-red-400",
  complained: "bg-red-500/15 text-red-400",
};
function Badge({ status }: { status: string }) {
  return <span className={`text-[11px] px-2 py-0.5 rounded-full ${STATUS_COLORS[status] ?? "bg-white/10 text-dark-muted"}`}>{status}</span>;
}

export default async function SubscribersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const qs = new URLSearchParams();
  for (const k of ["q", "status", "interest", "source", "page"]) if (sp[k]) qs.set(k, sp[k]!);
  qs.set("pageSize", "50");
  const data = await apiGet<Paginated<Subscriber>>(`/admin/subscribers?${qs.toString()}`).catch(
    () => ({ items: [], total: 0, page: 1, pageSize: 50 }) as Paginated<Subscriber>,
  );

  return (
    <div>
      <div className="flex items-start justify-between mb-6 gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Subscribers</h1>
          <p className="text-dark-muted text-sm">{data.total} total</p>
        </div>
        <div className="flex items-center gap-2">
          <ImportSubscribers />
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- route handler download, not a page */}
          <a href="/subscribers/export">
            <Button variant="secondary" size="sm">
              Export CSV
            </Button>
          </a>
          <Link href="/subscribers/new">
            <Button size="sm">+ Add</Button>
          </Link>
        </div>
      </div>

      <SubscriberFilters />

      {data.items.length === 0 ? (
        <EmptyState title="No subscribers yet" hint="Share your /join link, import a CSV, or add one manually." />
      ) : (
        <div className="liquid-glass rounded-2xl overflow-x-auto">
          <table className="w-full text-sm min-w-[760px]">
            <thead>
              <tr className="text-left text-dark-tertiary text-[11px] uppercase tracking-wide border-b border-dark-border">
                <th className="px-4 py-3 font-semibold">Email</th>
                <th className="px-4 py-3 font-semibold">Name</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Interests</th>
                <th className="px-4 py-3 font-semibold">Tags</th>
                <th className="px-4 py-3 font-semibold">Source</th>
                <th className="px-4 py-3 font-semibold">Joined</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((s) => (
                <tr key={s.id} className="border-b border-dark-border/50 last:border-0 hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <Link href={`/subscribers/${s.id}`} className="text-dark-text hover:text-python-blue-bright">
                      {s.email}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-dark-muted">{s.name || "—"}</td>
                  <td className="px-4 py-3">
                    <Badge status={s.status} />
                  </td>
                  <td className="px-4 py-3 text-dark-muted">{s.interests.map(interestLabel).join(", ") || "—"}</td>
                  <td className="px-4 py-3 text-dark-muted">{s.tags.join(", ") || "—"}</td>
                  <td className="px-4 py-3 text-dark-tertiary">{s.source}</td>
                  <td className="px-4 py-3 text-dark-tertiary">{new Date(s.createdAt).toLocaleDateString("en-IN")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
