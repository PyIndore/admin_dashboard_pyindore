import { notFound } from "next/navigation";
import { ResourceListPage } from "@/components/admin/resource-list";
import { getResourceConfig } from "@/lib/admin/resources";

export default async function Page({ params }: { params: Promise<{ resource: string }> }) {
  const { resource } = await params;
  const config = getResourceConfig(resource);
  if (!config) notFound();
  return <ResourceListPage config={config} />;
}
