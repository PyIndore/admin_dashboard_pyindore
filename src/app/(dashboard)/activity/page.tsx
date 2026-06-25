import { EmptyState } from "@/components/ui";
import { listAudit } from "@/lib/admin/audit";
import { requireSession } from "@/lib/admin/current-user";

export const dynamic = "force-dynamic";

function actionColor(action: string): string {
  if (action.startsWith("auth")) return "bg-python-blue/15 text-python-blue-bright";
  if (action.startsWith("user")) return "bg-python-yellow/15 text-python-yellow";
  if (action.startsWith("email")) return "bg-green-500/15 text-green-400";
  if (action.includes("delete")) return "bg-red-500/15 text-red-400";
  return "bg-white/10 text-dark-muted";
}

export default async function ActivityPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireSession();
  const { q } = await searchParams;
  const data = await listAudit({ q, pageSize: 200 });

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight mb-1">Activity log</h1>
      <p className="text-dark-muted text-sm mb-5">Who did what across the dashboard — most recent first.</p>

      <form className="mb-4">
        <input
          name="q"
          defaultValue={q ?? ""}
          placeholder="Search by user, action or summary…  (Enter)"
          className="w-full max-w-sm bg-dark-bg/60 border border-dark-border rounded-xl px-3.5 py-2.5 text-sm text-dark-text placeholder-dark-tertiary focus:border-python-blue/60 focus:outline-none"
        />
      </form>

      {data.items.length === 0 ? (
        <EmptyState title="No activity yet" hint="Actions taken in the dashboard will appear here." />
      ) : (
        <div className="liquid-glass rounded-2xl overflow-x-auto">
          <table className="w-full text-sm min-w-[760px]">
            <thead>
              <tr className="text-left text-dark-tertiary text-[11px] uppercase tracking-wide border-b border-dark-border">
                <th className="px-4 py-3 font-semibold">When</th>
                <th className="px-4 py-3 font-semibold">User</th>
                <th className="px-4 py-3 font-semibold">Action</th>
                <th className="px-4 py-3 font-semibold">Details</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((e) => (
                <tr key={e.id} className="border-b border-dark-border/50 last:border-0">
                  <td className="px-4 py-3 text-dark-tertiary whitespace-nowrap">{new Date(e.createdAt).toLocaleString("en-IN")}</td>
                  <td className="px-4 py-3 text-dark-muted">{e.userEmail ?? "—"}</td>
                  <td className="px-4 py-3">
                    <span className={`text-[11px] px-2 py-0.5 rounded-full ${actionColor(e.action)}`}>{e.action}</span>
                  </td>
                  <td className="px-4 py-3 text-dark-muted">{e.summary ?? (e.targetType ? `${e.targetType} ${e.targetId ?? ""}` : "—")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
