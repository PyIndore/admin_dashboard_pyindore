import Link from "next/link";
import { Button, EmptyState } from "@/components/ui";
import { apiGet, type Paginated } from "@/lib/admin/api";
import type { Campaign } from "@/modules/campaigns";

export const dynamic = "force-dynamic";

const STATUS_COLORS: Record<string, string> = {
  draft: "bg-white/10 text-dark-muted",
  scheduled: "bg-amber-500/15 text-amber-400",
  sending: "bg-python-blue/20 text-python-blue-bright",
  sent: "bg-green-500/15 text-green-400",
  failed: "bg-red-500/15 text-red-400",
};

function audienceLabel(a: Campaign["audience"]): string {
  if (a.allSubscribed || (!a.tags?.length && !a.interests?.length)) return "All subscribers";
  return [...(a.interests ?? []), ...(a.tags ?? [])].join(", ");
}

export default async function CampaignsPage() {
  const data = await apiGet<Paginated<Campaign>>("/admin/campaigns").catch(
    () => ({ items: [], total: 0, page: 1, pageSize: 100 }) as Paginated<Campaign>,
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Campaigns</h1>
          <p className="text-dark-muted text-sm">Compose and send newsletters to your audience.</p>
        </div>
        <Link href="/campaigns/new">
          <Button>+ New campaign</Button>
        </Link>
      </div>

      {data.items.length === 0 ? (
        <EmptyState title="No campaigns yet" hint="Create your first newsletter or announcement." />
      ) : (
        <div className="liquid-glass rounded-2xl overflow-x-auto">
          <table className="w-full text-sm min-w-[680px]">
            <thead>
              <tr className="text-left text-dark-tertiary text-[11px] uppercase tracking-wide border-b border-dark-border">
                <th className="px-4 py-3 font-semibold">Subject</th>
                <th className="px-4 py-3 font-semibold">Audience</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Recipients</th>
                <th className="px-4 py-3 font-semibold">Opened</th>
                <th className="px-4 py-3 font-semibold">Date</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((c) => (
                <tr key={c.id} className="border-b border-dark-border/50 last:border-0 hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <Link href={`/campaigns/${c.id}`} className="text-dark-text hover:text-python-blue-bright">
                      {c.subject}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-dark-muted max-w-xs truncate">{audienceLabel(c.audience)}</td>
                  <td className="px-4 py-3">
                    <span className={`text-[11px] px-2 py-0.5 rounded-full ${STATUS_COLORS[c.status] ?? "bg-white/10 text-dark-muted"}`}>
                      {c.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-dark-muted">{c.stats?.recipients ?? "—"}</td>
                  <td className="px-4 py-3 text-dark-muted">{c.stats?.opened ?? "—"}</td>
                  <td className="px-4 py-3 text-dark-tertiary">
                    {new Date(c.sentAt ?? c.createdAt).toLocaleDateString("en-IN")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
