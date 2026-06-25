/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from "next/link";
import { apiGet, type Paginated } from "@/lib/admin/api";
import { Button, EmptyState, StatusBadge } from "@/components/ui";
import type { ResourceConfig } from "@/lib/admin/resources";
import { RowActions } from "./row-actions";

export async function ResourceListPage({ config }: { config: ResourceConfig }) {
  const data = await apiGet<Paginated<any>>(`/admin/${config.resource}?pageSize=100`).catch(
    () => ({ items: [], total: 0, page: 1, pageSize: 100 }) as Paginated<any>,
  );
  const showOrder = config.hasOrder !== false;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{config.label}</h1>
          <p className="text-dark-muted text-sm">
            {data.total} item{data.total === 1 ? "" : "s"}
          </p>
        </div>
        <Link href={`/${config.resource}/new`}>
          <Button>+ New {config.singular}</Button>
        </Link>
      </div>

      {data.items.length === 0 ? (
        <EmptyState title={`No ${config.label.toLowerCase()} yet`} hint={`Create your first ${config.singular.toLowerCase()}.`} />
      ) : (
        <div className="liquid-glass rounded-2xl overflow-x-auto">
          <table className="w-full text-sm min-w-[640px]">
            <thead>
              <tr className="text-left text-dark-tertiary text-[11px] uppercase tracking-wide border-b border-dark-border">
                {config.columns.map((c) => (
                  <th key={c.name} className="px-4 py-3 font-semibold">
                    {c.label}
                  </th>
                ))}
                {showOrder && <th className="px-4 py-3 font-semibold">Order</th>}
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((item) => (
                <tr key={item.id} className="border-b border-dark-border/50 last:border-0 hover:bg-white/[0.02]">
                  {config.columns.map((c) => (
                    <td key={c.name} className="px-4 py-3 text-dark-text max-w-xs truncate">
                      {item[c.name] == null || item[c.name] === "" ? "—" : String(item[c.name])}
                    </td>
                  ))}
                  {showOrder && <td className="px-4 py-3 text-dark-muted">{item.order}</td>}
                  <td className="px-4 py-3">
                    <StatusBadge status={item.status} />
                  </td>
                  <td className="px-4 py-3">
                    <RowActions resource={config.resource} id={item.id} status={item.status} singular={config.singular} />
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
