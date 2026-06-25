import { isDbEnabled } from "@/db/client";
import * as schema from "@/db/schema";
import { DrizzleRepository } from "./drizzle-repository";
import { InMemoryRepository } from "./in-memory-repository";
import type { Repository } from "./repository";
import type { Identifiable } from "./types";

/** Maps a resource key to its Drizzle table (keeps table imports in one place). */
const tables = {
  testimonials: schema.testimonials,
  "community-features": schema.communityFeatures,
  faq: schema.faq,
  "social-links": schema.socialLinks,
  "inquiry-types": schema.inquiryTypes,
  sponsors: schema.sponsors,
  members: schema.members,
  posts: schema.posts,
  sections: schema.sections,
  "contact-submissions": schema.contactSubmissions,
  subscribers: schema.subscribers,
  campaigns: schema.campaigns,
  "email-sends": schema.emailSends,
  "admin-users": schema.adminUsers,
  "login-codes": schema.loginCodes,
  "audit-log": schema.auditLog,
} as const;

export type ResourceKey = keyof typeof tables;

/** Drizzle-backed when DATABASE_URL is set; in-memory otherwise. */
export function makeRepository<T extends Identifiable>(opts: {
  resource: ResourceKey;
  seed: T[];
}): Repository<T> {
  return isDbEnabled()
    ? new DrizzleRepository<T>(opts.resource, tables[opts.resource], opts.seed)
    : new InMemoryRepository<T>(opts.seed);
}
