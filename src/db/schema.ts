/**
 * Drizzle schema. JS keys match our camelCase models; DB columns are snake_case.
 * Timestamps use `mode: "string"` so rows match the ISO-string models with no
 * conversion. RLS is enabled per table in the generated migration (deny-by-
 * default; our backend connects as `postgres`, which bypasses RLS).
 */

import { boolean, integer, jsonb, pgTable, text, timestamp, unique } from "drizzle-orm/pg-core";

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: "string" });

/** Columns shared by every "ordered, publishable collection" table. */
const collection = {
  id: text("id").primaryKey(),
  status: text("status").notNull().default("draft"),
  order: integer("sort_order").notNull().default(0),
  createdAt: ts("created_at").notNull().defaultNow(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
};

export const testimonials = pgTable("testimonials", {
  ...collection,
  name: text("name").notNull(),
  role: text("role").notNull(),
  content: text("content").notNull(),
  avatarUrl: text("avatar_url"),
});

export const communityFeatures = pgTable("community_features", {
  ...collection,
  icon: text("icon").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
});

export const faq = pgTable("faq", {
  ...collection,
  question: text("question").notNull(),
  answer: text("answer").notNull(),
});

export const socialLinks = pgTable("social_links", {
  ...collection,
  platform: text("platform").notNull(),
  label: text("label").notNull(),
  description: text("description"),
  url: text("url").notNull(),
});

export const inquiryTypes = pgTable("inquiry_types", {
  ...collection,
  value: text("value").notNull(),
  label: text("label").notNull(),
});

export const sponsors = pgTable("sponsors", {
  ...collection,
  name: text("name").notNull(),
  logoUrl: text("logo_url"),
  url: text("url").notNull(),
  tier: text("tier"),
});

export const members = pgTable("members", {
  ...collection,
  name: text("name").notNull(),
  role: text("role").notNull(),
  bio: text("bio"),
  avatarUrl: text("avatar_url"),
  socials: jsonb("socials").notNull().default([]),
});

export const posts = pgTable("posts", {
  ...collection,
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  excerpt: text("excerpt").notNull(),
  body: text("body").notNull(),
  coverImageUrl: text("cover_image_url"),
  author: text("author").notNull(),
  publishedAt: ts("published_at"),
});

export const sections = pgTable("sections", {
  ...collection,
  page: text("page").notNull().default("home"),
  key: text("key").notNull(),
  eyebrow: text("eyebrow"),
  heading: text("heading"),
  subheading: text("subheading"),
  body: text("body"),
  ctas: jsonb("ctas").notNull().default([]),
  items: jsonb("items").notNull().default([]),
  data: jsonb("data").notNull().default({}),
});

export const events = pgTable("events", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  type: text("type").notNull(),
  startsAt: ts("starts_at").notNull(),
  endsAt: ts("ends_at"),
  venue: text("venue").notNull(),
  speaker: text("speaker"),
  coverImageUrl: text("cover_image_url"),
  registrationUrl: text("registration_url"),
  status: text("status").notNull().default("draft"),
  attendees: integer("attendees"),
  createdAt: ts("created_at").notNull().defaultNow(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});

export const contactSubmissions = pgTable("contact_submissions", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  type: text("type").notNull(),
  message: text("message").notNull(),
  handled: boolean("handled").notNull().default(false),
  createdAt: ts("created_at").notNull().defaultNow(),
});

/** Singleton config — a single row (id = 1) holding the whole SiteConfig object. */
export const siteConfig = pgTable("site_config", {
  id: integer("id").primaryKey().default(1),
  value: jsonb("value").notNull(),
});

// ── Auto-mailing: audience + email ──────────────────────────────────────────

/** Community audience / mailing-list members (distinct from `members` = team/speakers). */
export const subscribers = pgTable("subscribers", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name"),
  // pending | subscribed | unsubscribed | bounced | complained
  status: text("status").notNull().default("pending"),
  interests: jsonb("interests").notNull().default([]),
  experienceLevel: text("experience_level"),
  tags: jsonb("tags").notNull().default([]),
  // join | newsletter | import | manual | contact
  source: text("source").notNull().default("join"),
  consentedAt: ts("consented_at"),
  confirmToken: text("confirm_token"),
  confirmedAt: ts("confirmed_at"),
  unsubscribeToken: text("unsubscribe_token").notNull().unique(),
  lastEmailedAt: ts("last_emailed_at"),
  createdAt: ts("created_at").notNull().defaultNow(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});

/** Broadcasts / newsletters composed in the admin. */
export const campaigns = pgTable("campaigns", {
  id: text("id").primaryKey(),
  subject: text("subject").notNull(),
  preheader: text("preheader"),
  body: text("body").notNull().default(""), // Markdown
  audience: jsonb("audience").notNull().default({}), // { allSubscribed?, tags?, interests? }
  // draft | scheduled | sending | sent | failed
  status: text("status").notNull().default("draft"),
  scheduledAt: ts("scheduled_at"),
  sentAt: ts("sent_at"),
  stats: jsonb("stats").notNull().default({}), // { recipients, sent, delivered, opened, clicked, bounced, failed }
  createdAt: ts("created_at").notNull().defaultNow(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});

/** Per-recipient send log — idempotency, per-subscriber history, and stats source. */
export const emailSends = pgTable(
  "email_sends",
  {
    id: text("id").primaryKey(),
    campaignId: text("campaign_id"),
    subscriberId: text("subscriber_id"),
    email: text("email").notNull(),
    // welcome | confirm | broadcast | event | contact-autoreply | contact-alert
    kind: text("kind").notNull(),
    // queued | sent | delivered | opened | clicked | bounced | failed
    status: text("status").notNull().default("queued"),
    providerId: text("provider_id"),
    error: text("error"),
    sentAt: ts("sent_at"),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  // NULL campaignId rows (transactional) are exempt — Postgres treats NULLs as distinct,
  // so this only dedupes a given subscriber within one broadcast.
  (t) => [unique("email_sends_campaign_subscriber_uq").on(t.campaignId, t.subscriberId)],
);

/** Singleton mail settings — a single row (id = 1) holding the MailConfig object. */
export const mailConfig = pgTable("mail_config", {
  id: integer("id").primaryKey().default(1),
  value: jsonb("value").notNull(),
});

// ── Admin auth: users, login codes, audit log ──────────────────────────────

/** Dashboard login accounts. The seed `owner` (admin@pyindore.com) manages everyone. */
export const adminUsers = pgTable("admin_users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name"),
  role: text("role").notNull().default("admin"), // owner | admin
  passwordHash: text("password_hash").notNull(),
  status: text("status").notNull().default("active"), // active | disabled
  lastLoginAt: ts("last_login_at"),
  createdBy: text("created_by"),
  createdAt: ts("created_at").notNull().defaultNow(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});

/** Emailed one-time login codes (2nd factor). Single-use, short-lived. */
export const loginCodes = pgTable("login_codes", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  codeHash: text("code_hash").notNull(),
  expiresAt: ts("expires_at").notNull(),
  consumedAt: ts("consumed_at"),
  attempts: integer("attempts").notNull().default(0),
  createdAt: ts("created_at").notNull().defaultNow(),
});

/** Append-only activity log — who did what. */
export const auditLog = pgTable("audit_log", {
  id: text("id").primaryKey(),
  userId: text("user_id"),
  userEmail: text("user_email"),
  action: text("action").notNull(),
  targetType: text("target_type"),
  targetId: text("target_id"),
  summary: text("summary"),
  meta: jsonb("meta"),
  ip: text("ip"),
  createdAt: ts("created_at").notNull().defaultNow(),
});

/**
 * One-time seed marker. A resource is recorded here the first time the lazy seed
 * runs for it; after that the seed never runs again — so a table the admin
 * deliberately empties is NOT refilled on the next cold serverless start.
 */
export const seedState = pgTable("seed_state", {
  resource: text("resource").primaryKey(),
  seededAt: ts("seeded_at").notNull().defaultNow(),
});
