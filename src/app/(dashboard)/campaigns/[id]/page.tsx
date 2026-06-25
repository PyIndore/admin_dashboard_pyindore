import { notFound } from "next/navigation";
import { CampaignComposer } from "@/components/admin/campaign-composer";
import { apiGet } from "@/lib/admin/api";
import type { Campaign } from "@/modules/campaigns";

export const dynamic = "force-dynamic";

type Detail = Campaign & { computedStats?: Record<string, number> };

const STAT_FIELDS: { key: string; label: string }[] = [
  { key: "recipients", label: "Recipients" },
  { key: "sent", label: "Sent" },
  { key: "delivered", label: "Delivered" },
  { key: "opened", label: "Opened" },
  { key: "clicked", label: "Clicked" },
  { key: "bounced", label: "Bounced" },
  { key: "failed", label: "Failed" },
];

export default async function CampaignDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await apiGet<Detail>(`/admin/campaigns/${id}`).catch(() => null);
  if (!c) notFound();
  const editable = c.status === "draft" || c.status === "scheduled";

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight mb-1">{c.subject}</h1>
      <p className="text-dark-muted text-sm mb-6">
        Status: <span className="text-dark-text">{c.status}</span>
        {c.sentAt ? ` · sent ${new Date(c.sentAt).toLocaleString("en-IN")}` : ""}
      </p>

      {editable ? (
        <CampaignComposer initial={c} />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl">
          {STAT_FIELDS.map((f) => (
            <div key={f.key} className="liquid-glass rounded-2xl p-5">
              <div className="text-2xl font-bold tracking-tight text-gradient-blue">{c.computedStats?.[f.key] ?? 0}</div>
              <div className="text-dark-muted text-sm mt-1">{f.label}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
