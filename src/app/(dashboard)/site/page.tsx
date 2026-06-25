import { SiteConfigForm } from "@/components/admin/site-config-form";
import type { SiteConfig } from "@/components/preview/types";
import { apiGet } from "@/lib/admin/api";

export const dynamic = "force-dynamic";

export default async function SitePage() {
  const site = await apiGet<SiteConfig>("/admin/site");
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight mb-1">Site Config</h1>
      <p className="text-dark-muted text-sm mb-6">Brand, theme, SEO, navigation and footer for the community site.</p>
      <SiteConfigForm site={site} />
    </div>
  );
}
