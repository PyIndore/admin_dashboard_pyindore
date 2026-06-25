import { LiveEventPreview } from "@/components/preview/live";
import type { PreviewEvent, SiteConfig, SocialLink } from "@/components/preview/types";
import { apiGet, type Paginated } from "@/lib/admin/api";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [event, site, socials] = await Promise.all([
    id === "new"
      ? Promise.resolve({} as PreviewEvent)
      : apiGet<PreviewEvent>(`/admin/events/${id}`).catch(() => ({}) as PreviewEvent),
    apiGet<SiteConfig>("/public/site"),
    apiGet<Paginated<SocialLink>>("/public/social-links")
      .then((r) => r.items)
      .catch(() => []),
  ]);
  return <LiveEventPreview id={id} initial={event} site={site} socials={socials} />;
}
