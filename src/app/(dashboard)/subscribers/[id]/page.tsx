import { notFound } from "next/navigation";
import { SubscriberForm } from "@/components/admin/subscriber-form";
import { apiGet } from "@/lib/admin/api";
import type { Subscriber } from "@/modules/subscribers";

export const dynamic = "force-dynamic";

interface HistoryRow {
  id: string;
  kind: string;
  status: string;
  sentAt: string | null;
  error: string | null;
}
type Detail = Subscriber & { history?: HistoryRow[] };

export default async function SubscriberDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sub = await apiGet<Detail>(`/admin/subscribers/${id}`).catch(() => null);
  if (!sub) notFound();
  const history = sub.history ?? [];

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight mb-1">{sub.email}</h1>
      <p className="text-dark-muted text-sm mb-6">
        Joined {new Date(sub.createdAt).toLocaleDateString("en-IN")} · source {sub.source}
      </p>
      <div className="grid lg:grid-cols-[1fr_320px] gap-6 items-start">
        <SubscriberForm initial={sub} />
        <div className="liquid-glass rounded-2xl p-5">
          <h3 className="font-semibold text-sm mb-3">Email history</h3>
          {history.length === 0 ? (
            <p className="text-dark-tertiary text-sm">No emails sent yet.</p>
          ) : (
            <ul className="divide-y divide-dark-border">
              {history.map((h) => (
                <li key={h.id} className="py-2.5 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-dark-text capitalize">{h.kind}</span>
                    <span className={h.status === "failed" || h.status === "bounced" ? "text-red-400 text-xs" : "text-dark-muted text-xs"}>
                      {h.status}
                    </span>
                  </div>
                  <div className="text-dark-tertiary text-xs">{h.sentAt ? new Date(h.sentAt).toLocaleString("en-IN") : ""}</div>
                  {h.error && <div className="text-red-400/80 text-[11px] mt-0.5">{h.error}</div>}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
