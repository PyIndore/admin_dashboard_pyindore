/* eslint-disable @next/next/no-img-element */
import type { IconType } from "react-icons";
import { FaGithub, FaHeart, FaLink, FaLinkedin, FaMeetup, FaRegCalendarAlt, FaTelegram, FaTwitter, FaWhatsapp } from "react-icons/fa";
import type { SiteConfig, SocialLink } from "../types";

/* Faithful copies of community_website's Header / Hero / Footer, data-driven and
   static (entry animations dropped — the settled look is identical). The brand
   logo falls back to the bundled community logo. No imports from community_website. */

function Wordmark({ name, className = "" }: { name: string; className?: string }) {
  const lead = /^py/i.test(name) ? name.slice(0, 2) : "";
  const rest = lead ? name.slice(2) : name;
  return (
    <span className={`font-bold tracking-tight ${className}`}>
      <span className="text-gradient-blue">{lead}</span>
      <span className="text-dark-text">{rest}</span>
    </span>
  );
}

function logoSrc(site: SiteConfig) {
  return site.brand.logoUrl || "/logo.png";
}

export function PreviewHeader({ site }: { site: SiteConfig }) {
  const nav = site.nav.filter((n) => n.location === "header").sort((a, b) => a.order - b.order);
  return (
    <header className="liquid-glass-strong border-b border-dark-border sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <span className="flex items-center gap-2.5">
            <img src={logoSrc(site)} alt={site.brand.name} width={28} height={36} className="h-9 w-auto object-contain logo-glow" />
            <Wordmark name={site.brand.name} className="text-xl" />
          </span>
          <nav className="hidden md:flex items-center gap-8">
            {nav.map((l) => (
              <span key={l.label} className="text-dark-muted text-sm font-medium">
                {l.label}
              </span>
            ))}
          </nav>
          <span className="hidden md:inline-flex bg-python-blue text-white text-sm font-medium px-5 py-2 rounded-full btn-glow">
            {site.header.ctaLabel}
          </span>
        </div>
      </div>
    </header>
  );
}

export function PreviewHero({ site }: { site: SiteConfig }) {
  return (
    <section className="relative pt-40 pb-28 lg:pt-52 lg:pb-36 overflow-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[700px] h-[700px] rounded-full bg-python-blue/20 blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] rounded-full bg-python-yellow/8 blur-[100px]" />
      </div>
      <div className="relative z-10 max-w-4xl mx-auto px-6 lg:px-8 text-center">
        <div className="flex justify-center mb-8">
          <img src={logoSrc(site)} alt={site.brand.name} width={100} height={130} className="h-32 w-auto object-contain logo-glow" />
        </div>
        <div className="inline-flex mb-8">
          <span className="border border-python-blue/30 bg-python-blue/10 text-python-blue-bright text-xs rounded-full px-4 py-1.5 tracking-wide">
            Python Community · Indore, India
          </span>
        </div>
        <h1 className="text-6xl md:text-[5.5rem] lg:text-[7rem] font-bold tracking-tight leading-none mb-6">
          <span className="block text-gradient-hero">Build with Python.</span>
          <span className="block text-gradient-blue">In Indore.</span>
        </h1>
        <p className="text-dark-muted text-lg md:text-xl max-w-2xl mx-auto leading-relaxed mb-12">{site.brand.tagline}</p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-16">
          <span className="bg-python-blue text-white rounded-full px-8 py-3.5 font-semibold btn-glow w-full sm:w-auto text-center">
            {site.header.ctaLabel}
          </span>
          <span className="liquid-glass rounded-full px-8 py-3.5 font-semibold text-dark-muted w-full sm:w-auto text-center">View Events →</span>
        </div>
        <div className="flex items-center justify-center gap-3 flex-wrap">
          {["Free to Join", "Open to All", "Indore, MP"].map((i) => (
            <span key={i} className="liquid-glass rounded-full px-4 py-1.5 text-dark-muted text-xs font-medium">
              {i}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

const SOCIAL_ICONS: Record<string, IconType> = {
  telegram: FaTelegram,
  linkedin: FaLinkedin,
  github: FaGithub,
  meetup: FaMeetup,
  whatsapp: FaWhatsapp,
  twitter: FaTwitter,
  x: FaTwitter,
  luma: FaRegCalendarAlt,
};

export function PreviewFooter({ site, socials }: { site: SiteConfig; socials: SocialLink[] }) {
  const navLinks = site.nav.filter((n) => n.location === "footer").sort((a, b) => a.order - b.order);
  return (
    <>
      <div className="gradient-divider" />
      <footer className="relative py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-8">
            <div>
              <div className="flex items-center gap-2.5 mb-5">
                <img src={logoSrc(site)} alt={site.brand.name} width={22} height={28} className="h-7 w-auto object-contain logo-glow" />
                <Wordmark name={site.brand.name} className="text-xl" />
              </div>
              <p className="text-dark-tertiary text-sm leading-relaxed max-w-xs mb-6">{site.footer.blurb}</p>
              <div className="flex items-center gap-2">
                {socials.map((s) => {
                  const Icon = SOCIAL_ICONS[s.platform.toLowerCase()] ?? FaLink;
                  return (
                    <span key={s.platform} aria-label={s.label} className="w-9 h-9 rounded-xl liquid-glass flex items-center justify-center">
                      <Icon size={15} className="text-dark-muted" />
                    </span>
                  );
                })}
              </div>
            </div>
            <div>
              <h4 className="text-dark-text font-semibold text-xs uppercase tracking-widest mb-5">Navigation</h4>
              <ul className="space-y-3.5">
                {navLinks.map((l) => (
                  <li key={l.label} className="text-dark-tertiary text-sm">
                    {l.label}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-dark-text font-semibold text-xs uppercase tracking-widest mb-5">Resources</h4>
              <ul className="space-y-3.5">
                {site.footer.resourceLinks.map((l) => (
                  <li key={l.label} className="text-dark-tertiary text-sm">
                    {l.label}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-dark-text font-semibold text-xs uppercase tracking-widest mb-5">Newsletter</h4>
              <p className="text-dark-tertiary text-sm mb-5 leading-relaxed">{site.footer.newsletterCopy}</p>
              <div className="w-full liquid-glass rounded-xl px-4 py-2.5 text-sm text-dark-tertiary mb-2.5">Email address</div>
              <span className="block text-center w-full bg-python-blue text-white rounded-xl py-2.5 text-sm font-semibold btn-glow">Subscribe</span>
            </div>
          </div>
          <div className="gradient-divider my-8" />
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-dark-tertiary text-xs">{site.footer.copyright}</p>
            <div className="flex items-center gap-1 text-dark-tertiary text-xs">
              {site.footer.madeWithText} <FaHeart className="text-python-yellow mx-0.5" size={10} />
            </div>
            <div className="flex items-center gap-5">
              {site.footer.legalLinks.map((l) => (
                <span key={l.label} className="text-dark-tertiary text-xs">
                  {l.label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
