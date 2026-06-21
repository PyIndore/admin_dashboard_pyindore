import { notFound } from "next/navigation";
import { ResourceForm } from "@/components/admin/resource-form";
import { getResourceConfig } from "@/lib/admin/resources";

export default async function Page({ params }: { params: Promise<{ resource: string }> }) {
  const { resource } = await params;
  const config = getResourceConfig(resource);
  if (!config) notFound();
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight mb-6">New {config.singular}</h1>
      <ResourceForm config={config} />
    </div>
  );
}
