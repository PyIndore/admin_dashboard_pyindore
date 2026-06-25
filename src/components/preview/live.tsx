"use client";

import { useMemo, useSyncExternalStore } from "react";
import { draftSnapshot, parseDraftValues, subscribeDraft } from "@/lib/admin/preview-channel";
import { PreviewFooter, PreviewHeader, PreviewHero } from "./community/chrome";
import { EventDetailBody } from "./community/event-detail";
import { PostDetailBody } from "./community/post-detail";
import type { PreviewEvent, PreviewPost, SiteConfig, SocialLink } from "./types";

/** Saved record merged with the live draft (if any) published by the editor tab. */
function useLive<T extends object>(resource: string, id: string, initial: T): T {
  const raw = useSyncExternalStore(
    (cb) => subscribeDraft(resource, id, cb),
    () => draftSnapshot(resource, id),
    () => null,
  );
  return useMemo(() => {
    const values = parseDraftValues(raw);
    return values ? { ...initial, ...(values as Partial<T>) } : initial;
  }, [raw, initial]);
}

export function LiveEventPreview({
  id,
  initial,
  site,
  socials,
}: {
  id: string;
  initial: PreviewEvent;
  site: SiteConfig;
  socials: SocialLink[];
}) {
  const event = useLive("events", id, initial);
  return (
    <>
      <PreviewHeader site={site} />
      <EventDetailBody event={event} />
      <PreviewFooter site={site} socials={socials} />
    </>
  );
}

export function LivePostPreview({
  id,
  initial,
  site,
  socials,
}: {
  id: string;
  initial: PreviewPost;
  site: SiteConfig;
  socials: SocialLink[];
}) {
  const post = useLive("posts", id, initial);
  return (
    <>
      <PreviewHeader site={site} />
      <PostDetailBody post={post} />
      <PreviewFooter site={site} socials={socials} />
    </>
  );
}

export function LiveSitePreview({ initial, socials }: { initial: SiteConfig; socials: SocialLink[] }) {
  const site = useLive("site", "current", initial);
  return (
    <>
      <PreviewHeader site={site} />
      <PreviewHero site={site} />
      <PreviewFooter site={site} socials={socials} />
    </>
  );
}
