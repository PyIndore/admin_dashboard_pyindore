import { LiveSitePreview } from "@/components/preview/live";
import type { SiteConfig, SocialLink } from "@/components/preview/types";
import { apiGet, type Paginated } from "@/lib/admin/api";

export const dynamic = "force-dynamic";

export default async function Page() {
  const [site, socials] = await Promise.all([
    apiGet<SiteConfig>("/public/site"),
    apiGet<Paginated<SocialLink>>("/public/social-links")
      .then((r) => r.items)
      .catch(() => []),
  ]);
  return <LiveSitePreview initial={site} socials={socials} />;
}
