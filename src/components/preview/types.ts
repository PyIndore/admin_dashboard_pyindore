/** Prop shapes for the in-admin preview (mirror the public API DTOs). Self-contained — no imports from community_website. */

export interface NavLink {
  label: string;
  href: string;
  location: "header" | "footer";
  order: number;
}
export interface SiteConfig {
  brand: { name: string; logoUrl: string | null; faviconUrl: string | null; tagline: string };
  theme: { colors: Record<string, string>; background: string; fonts: { heading: string; body: string } };
  seo: { titleDefault: string; descriptionDefault: string; ogImage: string | null };
  contact: { email: string; location: string };
  header: { ctaLabel: string; ctaHref: string };
  nav: NavLink[];
  footer: {
    blurb: string;
    resourceLinks: { label: string; url: string }[];
    newsletterCopy: string;
    copyright: string;
    legalLinks: { label: string; url: string }[];
    madeWithText: string;
  };
}
export interface SocialLink {
  platform: string;
  label: string;
  description: string | null;
  url: string;
}
export interface PreviewEvent {
  id?: string;
  slug?: string;
  title?: string;
  description?: string;
  type?: string;
  startsAt?: string | null;
  endsAt?: string | null;
  venue?: string;
  speaker?: string | null;
  coverImageUrl?: string | null;
  registrationUrl?: string | null;
  attendees?: number | null;
}
export interface PreviewPost {
  id?: string;
  slug?: string;
  title?: string;
  excerpt?: string;
  body?: string;
  coverImageUrl?: string | null;
  author?: string;
  publishedAt?: string | null;
}
