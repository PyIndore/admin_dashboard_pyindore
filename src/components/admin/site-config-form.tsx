"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { FiExternalLink } from "react-icons/fi";
import { ImageUpload } from "@/components/admin/image-upload";
import { useToast } from "@/components/toast";
import type { SiteConfig } from "@/components/preview/types";
import { Button, Field, Input, Textarea } from "@/components/ui";
import { saveSiteConfig } from "@/lib/admin/actions";
import { publishDraft } from "@/lib/admin/preview-channel";

function safeParse<T>(value: string, fallback: T): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function SiteConfigForm({ site }: { site: SiteConfig }) {
  const toast = useToast();
  const { register, control, handleSubmit, watch, formState: { isSubmitting } } = useForm<any>({
    defaultValues: {
      brand: site.brand,
      seo: site.seo,
      contact: site.contact,
      header: site.header,
      footer: {
        blurb: site.footer.blurb,
        newsletterCopy: site.footer.newsletterCopy,
        copyright: site.footer.copyright,
        madeWithText: site.footer.madeWithText,
      },
      themeJson: JSON.stringify(site.theme, null, 2),
      navJson: JSON.stringify(site.nav, null, 2),
      resourceLinksJson: JSON.stringify(site.footer.resourceLinks, null, 2),
      legalLinksJson: JSON.stringify(site.footer.legalLinks, null, 2),
    },
  });

  // eslint-disable-next-line react-hooks/incompatible-library -- watch() drives the live preview
  const v = watch();
  const live: SiteConfig = {
    brand: v.brand,
    seo: v.seo,
    contact: v.contact,
    header: v.header,
    theme: safeParse(v.themeJson, site.theme),
    nav: safeParse(v.navJson, site.nav),
    footer: {
      ...v.footer,
      resourceLinks: safeParse(v.resourceLinksJson, site.footer.resourceLinks),
      legalLinks: safeParse(v.legalLinksJson, site.footer.legalLinks),
    },
  };

  // Publish the live config so an open /preview/site tab updates as you edit.
  useEffect(() => {
    publishDraft("site", "current", live as unknown as Record<string, unknown>);
  });

  function openPreview() {
    publishDraft("site", "current", live as unknown as Record<string, unknown>);
    window.open("/preview/site", "_blank", "noopener");
  }

  async function onSubmit(values: any) {
    let patch: Record<string, unknown>;
    try {
      patch = {
        brand: values.brand,
        seo: values.seo,
        contact: values.contact,
        header: values.header,
        theme: JSON.parse(values.themeJson),
        nav: JSON.parse(values.navJson),
        footer: {
          ...values.footer,
          resourceLinks: JSON.parse(values.resourceLinksJson),
          legalLinks: JSON.parse(values.legalLinksJson),
        },
      };
    } catch {
      toast("A JSON field contains invalid JSON.", "error");
      return;
    }
    const res = await saveSiteConfig(patch);
    toast(res.ok ? "Site config saved." : res.message || "Save failed.", res.ok ? "success" : "error");
  }

  const group = "text-[11px] font-semibold text-python-yellow uppercase tracking-widest mt-2 mb-1";

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="liquid-glass rounded-2xl p-6 max-w-2xl space-y-4">
      <div className={group}>Brand</div>
      <Field label="Name"><Input {...register("brand.name")} /></Field>
      <Field label="Tagline" description="Short line shown under the hero heading."><Input {...register("brand.tagline")} /></Field>
      <Field label="Logo" description="Shown in the site header, hero and footer.">
        <Controller name="brand.logoUrl" control={control} render={({ field }) => <ImageUpload value={field.value} onChange={field.onChange} prefix="brand" />} />
      </Field>
      <Field label="Favicon" description="Browser-tab icon for the public site.">
        <Controller name="brand.faviconUrl" control={control} render={({ field }) => <ImageUpload value={field.value} onChange={field.onChange} prefix="brand" />} />
      </Field>

      <div className={group}>SEO</div>
      <Field label="Default title"><Input {...register("seo.titleDefault")} /></Field>
      <Field label="Default description"><Textarea rows={2} {...register("seo.descriptionDefault")} /></Field>

      <div className={group}>Contact</div>
      <Field label="Public email" description="Shown on the site's contact section and used as the reply-to address.">
        <Input type="email" {...register("contact.email")} />
      </Field>
      <Field label="Location"><Input {...register("contact.location")} /></Field>

      <div className={group}>Header CTA</div>
      <Field label="Label"><Input {...register("header.ctaLabel")} /></Field>
      <Field label="Href"><Input {...register("header.ctaHref")} /></Field>

      <div className={group}>Footer</div>
      <Field label="Blurb"><Textarea rows={2} {...register("footer.blurb")} /></Field>
      <Field label="Newsletter copy"><Input {...register("footer.newsletterCopy")} /></Field>
      <Field label="Copyright"><Input {...register("footer.copyright")} /></Field>
      <Field label="Made-with text"><Input {...register("footer.madeWithText")} /></Field>

      <div className={group}>Advanced (JSON)</div>
      <Field label="Theme" hint="colors, background, fonts"><Textarea rows={6} {...register("themeJson")} /></Field>
      <Field label="Navigation"><Textarea rows={5} {...register("navJson")} /></Field>
      <Field label="Footer resource links"><Textarea rows={4} {...register("resourceLinksJson")} /></Field>
      <Field label="Footer legal links"><Textarea rows={3} {...register("legalLinksJson")} /></Field>

      <div className="flex items-center gap-3 pt-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving…" : "Save site config"}
        </Button>
        <button
          type="button"
          onClick={openPreview}
          className="ml-auto inline-flex items-center gap-1.5 text-sm text-python-blue-bright hover:underline cursor-pointer"
        >
          <FiExternalLink className="w-3.5 h-3.5" /> Preview
        </button>
      </div>
    </form>
  );
}
