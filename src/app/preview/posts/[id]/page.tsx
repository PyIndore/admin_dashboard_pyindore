import { LivePostPreview } from "@/components/preview/live";
import type { PreviewPost, SiteConfig, SocialLink } from "@/components/preview/types";
import { apiGet, type Paginated } from "@/lib/admin/api";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [post, site, socials] = await Promise.all([
    id === "new"
      ? Promise.resolve({} as PreviewPost)
      : apiGet<PreviewPost>(`/admin/posts/${id}`).catch(() => ({}) as PreviewPost),
    apiGet<SiteConfig>("/public/site"),
    apiGet<Paginated<SocialLink>>("/public/social-links")
      .then((r) => r.items)
      .catch(() => []),
  ]);
  return <LivePostPreview id={id} initial={post} site={site} socials={socials} />;
}
