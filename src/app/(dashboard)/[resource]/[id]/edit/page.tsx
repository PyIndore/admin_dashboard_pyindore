import { notFound } from "next/navigation";
import { NotifyEventButton } from "@/components/admin/notify-event-button";
import { ResourceForm } from "@/components/admin/resource-form";
import { apiGet } from "@/lib/admin/api";
import { getResourceConfig } from "@/lib/admin/resources";

export default async function Page({ params }: { params: Promise<{ resource: string; id: string }> }) {
  const { resource, id } = await params;
  const config = getResourceConfig(resource);
  if (!config) notFound();
  const item = await apiGet<Record<string, unknown>>(`/admin/${resource}/${id}`).catch(() => null);
  if (!item) notFound();
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight mb-6">Edit {config.singular}</h1>
      <ResourceForm config={config} initial={item} />
      {resource === "events" && <NotifyEventButton eventId={id} />}
    </div>
  );
}
