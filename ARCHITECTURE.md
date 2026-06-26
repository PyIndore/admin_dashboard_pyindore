# ARCHITECTURE — PyIndore Admin Dashboard ("Dashboard by Indore")

> **This file is the single source of truth for both sides of this fullstack app (admin UI + backend/API) and the contract the community website depends on. The AI keeps it current; humans edit only to correct errors.**
>
> **Scope:** A fullstack admin application. It owns the **database** and **backend** for the PyIndore ecosystem, presents an **admin UI** for organizers, and exposes a **public read API** consumed by the sibling repo `community_website`.
>
> Legend: ✅ = in place / decided · 🔶 = **proposed, pending owner approval** · ⛔ = explicitly out of scope.
>
> **Current state: backend + admin UI + auto-mailing built, on Supabase.** Next.js app with the full **public + admin REST API** (`/api/v1`) for every content type — events, posts, members, testimonials, community-features, faq, social-links, inquiry-types, sponsors, page sections, the SiteConfig singleton, and contact submissions — plus OpenAPI/Swagger docs (`/api-docs`). Persistence is **Supabase Postgres via Drizzle** (in-memory fallback when `DATABASE_URL` is unset). The **admin dashboard UI** is built (themed to match the community site): token-login → session cookie, Server-Component/Server-Action CRUD over every resource, per-item live preview, and drag-and-drop uploads. The **auto-mailing** system is built: a community **audience** (subscribers with interests/tags/consent), hosted **join/confirm/unsubscribe/preferences** pages, **broadcasts** (compose → segment → send, batched, with open/click/bounce stats via webhooks), and automated **welcome / event-notification / contact** emails — all via **Resend** (data owned in our DB; Resend is transport). **Admin auth is now multi-user:** email + password **plus a 6-digit code** (emailed, with env **backup codes**), real user accounts with an **owner** (admin@pyindore.com) who manages admins, and an **activity log** of who did what. The shared `ADMIN_API_TOKEN` is now only the internal REST-API credential. Tracked in the **Backlog** section.

---

## Project Description

**Dashboard by Indore** is the internal admin dashboard and backend for **PyIndore**, the Python community in Indore, India. Organizers use it to manage everything shown on the public PyIndore community website — events, blog posts, members/speakers, testimonials, gallery, sponsors, and contact submissions — without touching code. The same backend exposes a **public, read-only API** that the community website (`community_website`) consumes to render that content.

In short: **this app owns the data and the API; the community website renders it.**

---

## Project

_Derived from the description; confirm during Bootstrap before scaffolding._

- **Name:** Dashboard by Indore (`admin_dashboard_pyindore`)
- **Type:** Fullstack — admin web app (private UI) + backend with a public read API + database.
- **Purpose:** Let PyIndore organizers manage community content, and serve that content to the public website via a stable API.
- **Target Users:** PyIndore organizers/admins (private admin UI). Indirectly, the public website's visitors (via the public API).
- **Stage:** Greenfield / pre-scaffold.
- **Repo Layout:** 🔶 TBD — recommend a single Next.js app (admin UI + route handlers/API + DB access) in this repo; the community website lives in its own repo. (Alternative: split `apps/web` admin UI + `apps/api` backend if the backend outgrows Next.js.)
- **Companion app:** `community_website` — the public consumer of this app's API.

---

## Applications

### Admin UI (frontend) ✅ built
- **Location:** `src/app/(dashboard)/*` (gated screens), `src/app/login/`, `src/app/preview/`; components in `src/components/*`, server logic in `src/lib/admin/*`.
- **Kind:** Authenticated **Server-Component** dashboard. Reads via async Server Components, writes via **Server Actions**; no client data-fetching library and no bearer token in the browser. Forms are client components (`react-hook-form`): grouped fields with per-field help, **Markdown** editors (events/posts long-form) and **drag-and-drop image uploads**; the API stays the authoritative validator (its `fieldErrors` map back onto fields). Themed to match the community site ("liquid glass", Python brand, dark; PyIndore logo + favicon).
- **Purpose:** Organizer-facing screens to create/update/publish every content type, manage Site Config & page Sections, and review contact submissions.
- **Per-item live preview:** a "Preview" button on the **event**, **post** and **site-config** editors opens a new tab (`/preview/events/[id]`, `/preview/posts/[id]`, `/preview/site`) rendering that item in **community-faithful** detail pages; unsaved edits stream to the open tab live (cross-tab via `localStorage`).
- **Decoupling:** self-contained — preview components are **copies** of `community_website`'s markup (no imports either way); faithful at copy-time (drift caveat). Both apps deploy independently. Uploaded media lives in Supabase Storage; fields store the URL.

### Backend (API)
- **Location:** 🔶 `./` (Next.js route handlers under `app/api/…`, split into `public` and `admin` namespaces) — confirm; promote to a standalone service only if needed.
- **Kind:** 🔶 REST + JSON. Two surfaces: **public** (read-only, consumed by the website) and **admin** (read+write, authenticated).
- **Purpose:** Own domain logic + persistence; serve the public content API and back the admin UI.

### Shared Code
- **Location:** 🔶 `./src/lib`/`./src/types` (or a shared package if the repo becomes a monorepo).
- **Contents:** 🔶 Domain types, validation schemas (e.g. `zod`), the mapping between DB models and public API DTOs.

---

## Tech Stack

_All 🔶 until Bootstrap approval. The `.gitignore` signals an intended Next.js app — proposals reflect that._

### Admin UI
| Layer | Choice | Version | Notes |
| ----- | ------ | ------- | ----- |
| Language | TypeScript ✅ | 5.x | `strict` |
| Framework | Next.js (App Router) ✅ | 16.2.9 | React 19; admin UI built |
| Styling | Tailwind CSS ✅ | 4.x | CSS-first `@theme` in `globals.css`; theme ported from the community site |
| Data layer | **Server Components + Server Actions** ✅ | — | reads in async RSC, writes via actions; no client fetch lib |
| Forms | **react-hook-form** ✅ | 7.x | config-driven generic form (grouped fields, help text); API is the authoritative validator |
| Markdown | **react-markdown** + remark-gfm ✅ | 10.x · 4.x | event/post long-form field + preview render |
| Media uploads | **@supabase/supabase-js** ✅ | 2.x | drag-and-drop → Supabase Storage `media` bucket via a Server Action (service key) |
| Auth (UI) | **token → signed session cookie** ✅ | — | reuse `ADMIN_API_TOKEN`; HMAC cookie; `proxy.ts` gate (Supabase Auth later) |
| Icons / motion | react-icons · framer-motion ✅ | 5.x · 12.x | sidebar icons; preview |

### Backend
| Layer | Choice | Version | Notes |
| ----- | ------ | ------- | ----- |
| Runtime | Node.js (Next.js route handlers) ✅ | — | handlers under `src/app/api/v1/*` |
| API style | REST + JSON ✅ | — | versioned `/api/v1`; `public` (read) + `admin` (read/write) |
| Database | **Supabase** (managed Postgres) ✅ **wired** | — | connected via the Session pooler (IPv4); see Env Vars |
| Data access | **Drizzle ORM** + `postgres-js` ✅ | drizzle-orm 0.45 · postgres 3.4 | repository swap behind `Repository`/`makeRepository`; in-memory fallback when `DATABASE_URL` is unset |
| Auth | **Supabase Auth** (likely) 🔶 — **not finalised**; static bearer token in use now | — | admin-only; public API stays unauthenticated/read-key |
| Validation | zod ✅ | 3.25.76 | request body + query validation at the boundary |
| File/media storage | **Supabase Storage** ✅ **wired** | — | public `media` bucket; admin UI uploads via Server Action (service key); fields store the public URL |

### Shared / Tooling
| Layer | Choice | Version | Notes |
| ----- | ------ | ------- | ----- |
| Package manager | pnpm ✅ | 11.8 (via corepack) | `pnpm-lock.yaml`; `pnpm-workspace.yaml` acks unbuilt `sharp`/`unrs-resolver` |
| Lint / Format | ESLint ✅ · Prettier 🔶 | 9.x | `eslint-config-next` flat config |

---

## Dependencies

_Empty — nothing installed yet. Populate as packages are added; keep in sync with the lockfile._

### Admin UI
| Package | Purpose | Added |
| ------- | ------- | ----- |
| next, react, react-dom | App framework + UI runtime | scaffold |
| tailwindcss, @tailwindcss/postcss | Styling | scaffold |
| react-hook-form | Client form state for the generic resource/site-config forms | admin UI |
| @hookform/resolvers | (installed; validation is delegated to the API) | admin UI |
| react-icons | Sidebar / nav icons (Feather set) + preview footer brand icons | admin UI |
| framer-motion | Preview/motion (available to preview components) | admin UI |
| react-markdown + remark-gfm | Render Markdown in the event/post field preview + detail pages | admin v2 |
| @supabase/supabase-js | Server-side media uploads to Supabase Storage (`media` bucket) | admin v2 |

### Backend
| Package | Purpose | Added |
| ------- | ------- | ----- |
| zod | Request body + query validation at API boundaries | events API |
| @asteasolutions/zod-to-openapi (7.3.4, pinned for zod 3) | Generate the OpenAPI spec from zod schemas | API docs |
| drizzle-orm + postgres | Typed schema/queries + Postgres driver (Supabase) | DB |
| drizzle-kit (dev) | Generate migrations from the schema | DB |
| resend | Email transport (transactional + batch) | auto-mailing |
| marked | Markdown → HTML for email bodies | auto-mailing |
| svix | Verify Resend (Svix) webhook signatures | auto-mailing |

---

## File Structure

_Current shape (grows as features land)._

```
admin_dashboard_pyindore/
├── CLAUDE.md · ARCHITECTURE.md · AGENTS.md · README.md
├── .env.example                       # documents ADMIN_API_TOKEN (committed)
├── next.config.ts · tsconfig.json · eslint.config.mjs · postcss.config.mjs
├── pnpm-workspace.yaml · pnpm-lock.yaml
├── drizzle.config.ts                  # Drizzle Kit config
├── drizzle/                           # generated SQL migrations (+ RLS)
├── scripts/                           # db-check · migrate · db-tables · db-counts · storage-setup (.mjs)
├── public/logo.png                    # PyIndore logo (from community_website)
└── src/
    ├── proxy.ts                  # admin-UI gate (Next 16 'proxy', was 'middleware'); excludes /api,/login,…
    ├── app/
    │   ├── layout.tsx · globals.css · icon.png   # dark theme, fonts, @theme + glass + .md + .preview-bg; favicon
    │   ├── login/page.tsx                        # token login (useActionState → login action)
    │   ├── (dashboard)/                          # gated group (requireSession + sidebar/topbar + ToastProvider)
    │   │   ├── layout.tsx · page.tsx             # shell + Overview (counts + recent contact)
    │   │   ├── [resource]/                       # generic list/new/[id]/edit — 9 collections + sections
    │   │   ├── site/page.tsx                     # SiteConfig editor (form + new-tab preview)
    │   │   └── contact/page.tsx                  # contact submissions inbox
    │   ├── preview/                              # session-gated, full-bleed (.preview-bg); layout + back link
    │   │   ├── events/[id]/page.tsx · posts/[id]/page.tsx · site/page.tsx   # per-item community-faithful previews
    │   ├── api-docs/route.ts                     # Swagger UI (vanilla, via CDN)
    │   └── api/v1/
    │       ├── openapi.json/route.ts             # generated OpenAPI 3.0 spec
    │       ├── public/                           # ping · events · site · pages/home · posts ·
    │       │                                     #   testimonials · community-features · faq ·
    │       │                                     #   social-links · inquiry-types · sponsors ·
    │       │                                     #   members · contact   (thin re-export route files)
    │       └── admin/                            # same resources (CRUD) · sections · contact-submissions
    ├── components/
    │   ├── ui.tsx · toast.tsx                    # themed primitives + toast provider
    │   ├── admin/                                # sidebar · resource-list · resource-form · row-actions ·
    │   │                                         #   contact-row · site-config-form · markdown-editor · image-upload
    │   └── preview/                              # types.ts · live.tsx (cross-tab live wrappers) ·
    │   │                                         #   community/ (chrome · event-detail · post-detail — copied markup)
    ├── lib/
    │   ├── api/                  # errors, responses, route-handler, validate
    │   ├── crud/                 # foundation: repository (interface) · in-memory-repository ·
    │   │                         #   drizzle-repository · make-repository · crud-service ·
    │   │                         #   crud-routes · crud-openapi · singleton · schema (helpers)
    │   ├── openapi/              # registry · schemas · paths · document · resources · enabled
    │   ├── admin/                # UI server logic: api.ts (server→own API client) · session.ts ·
    │   │                         #   auth.ts · actions.ts · upload.ts (Storage) · constants.ts ·
    │   │                         #   resources.ts (config + transforms) · preview-channel.ts · nav.ts
    │   ├── auth.ts               # requireAdmin() — static bearer token (TEMP)
    │   └── slug.ts               # slugify() · resolveUniqueSlug()
    ├── db/                       # schema.ts (Drizzle, 12 tables) · client.ts (lazy connection)
    └── modules/
        ├── events/              # bespoke module (own repo/service/routes/openapi)
        ├── testimonials.ts · community-features.ts · faq.ts · social-links.ts ·
        │   inquiry-types.ts · sponsors.ts · members.ts · posts.ts   # one file each (generic CRUD)
        ├── site-config.ts       # singleton
        ├── sections.ts          # page sections (/pages/home)
        └── contact.ts           # public submit + admin review
```

_Pattern for a new collection resource: one `modules/<resource>.ts` (fields + seed + wiring via `lib/crud`) + three thin route files under `app/api/v1/{public,admin}/<resource>/`._

---

## Architecture Overview

```
  Organizer ──▶ Admin UI ──▶ admin API (authn'd) ──▶ Services ──▶ Database (source of truth)
  (browser)     (this app)        │                     │              │
                                   └── validation, auth ─┘              │
                                                                        │
  Community website ──▶ public API (read-only) ──▶ Services (read) ─────┘
  (separate repo)        │
                         └── CORS allow-list + rate limit; returns public DTOs (not raw DB rows)
```

- The **database** is the single source of truth for all community content.
- **Two API surfaces** over the same services: `admin` (authenticated, read+write) and `public` (read-only). They must not be conflated.
- DB models are mapped to **public DTOs** before leaving the public surface — the schema is never exposed directly.
- Auth and validation happen server-side at the boundary.

---

## Public API Contract

_**The most important section.** This is what the community website depends on. Keep it accurate; treat removals/renames as breaking. The website's ARCHITECTURE.md mirrors what it actually consumes._

> **The website is 100% content-managed.** Every word, image, logo/favicon, brand/theme colour, background, nav label, CTA, footer line, and SEO string on the community website is owned here and served through this API. There is no content on the website that can't be edited from this dashboard. The public API surface therefore covers **global config + theme + per-section copy + every content collection**, not just events/posts.

- **Protocol:** ✅ REST + JSON.
- **Base path:** `/api/v1/public` ✅ (versioned — see Versioning).
- **Base URL (dev):** `http://localhost:3001` ✅ (admin runs on 3001; website on 3000).
- **Base URL (prod):** 🔶 TBD.
- **Auth:** public endpoints are unauthenticated reads. 🔶 CORS allow-list + rate-limiting not yet implemented (Backlog).
- **Versioning strategy:** ✅ URL prefix `/api/v1`. Additive changes stay in `v1`; breaking changes go to a new `/api/v2`.
- **Response conventions:** ✅ success returns the payload directly; lists are `{ items, page, pageSize, total }`; every response carries an `x-request-id` header.
- **Errors:** ✅ see Error Contract — `{ error: { code, message, details? }, requestId }`.
- **Schema source of truth:** ✅ **OpenAPI 3.0 spec generated from the zod schemas** — served at `GET /api/v1/openapi.json` and browsable via **Swagger UI at `/api-docs`** (covers all public + admin endpoints; "Authorize" with the bearer token for admin try-it-out). Toggle with `API_DOCS_ENABLED`.

### Endpoints / Operations (public, read-only)

_All public endpoints below are **implemented (✅)**. Lists are paginated (`?page`, `?pageSize`); collections are published-only and ordered by `order`. Public DTOs drop `status` + `createdAt`/`updatedAt`. Media uploads are the only deferred piece (🔶, needs Supabase Storage)._

| Path | Method | Purpose | Response | Status |
| ---- | ------ | ------- | -------- | ------ |
| `/api/v1/public/ping` | GET | Liveness/echo for the public surface | `{ status, service, version, timestamp }` | ✅ |
| `/api/v1/public/events` | GET | List published events (`?when=upcoming\|past`) | `{ items: PublicEventDto[], … }` | ✅ |
| `/api/v1/public/events/:slug` | GET | Single published event | `PublicEventDto` | ✅ |
| `/api/v1/public/site` | GET | Global config (brand, theme, SEO, nav, footer, contact) | `SiteConfig` | ✅ |
| `/api/v1/public/pages/home` | GET | Ordered published content sections | `SectionPublic[]` (array) | ✅ |
| `/api/v1/public/posts` · `/posts/:slug` | GET | Published blog posts | `{ items: PostPublic[], … }` · `PostPublic` | ✅ |
| `/api/v1/public/members` | GET | Members / speakers | `{ items: MemberPublic[], … }` | ✅ |
| `/api/v1/public/testimonials` | GET | Published testimonials | `{ items: TestimonialPublic[], … }` | ✅ |
| `/api/v1/public/community-features` | GET | Feature cards | `{ items: CommunityFeaturePublic[], … }` | ✅ |
| `/api/v1/public/faq` | GET | FAQ entries | `{ items: FaqPublic[], … }` | ✅ |
| `/api/v1/public/social-links` | GET | Social platform links | `{ items: SocialLinkPublic[], … }` | ✅ |
| `/api/v1/public/sponsors` | GET | Sponsors / partners | `{ items: SponsorPublic[], … }` | ✅ |
| `/api/v1/public/inquiry-types` | GET | Contact-form options | `{ items: InquiryTypePublic[], … }` | ✅ |
| `/api/v1/public/contact` | POST | Receive a contact submission | `{ ok: true }` | ✅ |
| `/api/v1/public/subscribe` | POST | Join the mailing list (`{ email, name?, interests?, experienceLevel?, source? }`; honeypot + rate-limited) | `{ ok, status }` | ✅ |
| `/api/v1/public/unsubscribe?token` | GET · POST | One-click unsubscribe (RFC 8058 List-Unsubscribe target) | `{ ok }` / 302 | ✅ |

> Each `<Resource>Public` DTO = the resource model minus `status`, `createdAt`, `updatedAt`.
> Confirm/unsubscribe/preferences also have **hosted HTML pages** (`/subscribe/confirm`, `/unsubscribe`, `/preferences`, `/join`).

### Admin API (authenticated, read/write)

_Namespaced under `/api/v1/admin/*`, gated by `requireAdmin` (Bearer `ADMIN_API_TOKEN` — TEMPORARY, see Backlog). Returns the **full** model (incl. drafts/timestamps). **Never** exposed on the public surface._

**Collections** — each has the same 5 operations (✅ implemented):
`GET /admin/<resource>` (list incl. drafts, `?status=`) · `POST /admin/<resource>` (create → 201) · `GET|PATCH|DELETE /admin/<resource>/:id`.

| `<resource>` | Notes |
| ---- | ----- |
| `events` | slug-based; `409` on slug clash |
| `posts` | slug-based; `409` on slug clash |
| `testimonials`, `community-features`, `faq`, `social-links`, `inquiry-types`, `sponsors`, `members` | plain ordered collections |

**Singleton & bespoke** (✅ implemented):

| Path | Method | Purpose |
| ---- | ------ | ------- |
| `/api/v1/admin/ping` | GET | Protected liveness check |
| `/api/v1/admin/site` | GET · PATCH | Read / update the `SiteConfig` singleton (PATCH replaces top-level sections) |
| `/api/v1/admin/sections` | GET · POST | List / create page sections |
| `/api/v1/admin/sections/:id` | GET · PATCH · DELETE | Manage a section |
| `/api/v1/admin/contact-submissions` | GET | List submissions (`?handled=true\|false`) |
| `/api/v1/admin/contact-submissions/:id` | GET · PATCH · DELETE | View, mark `handled`, delete |

**Auto-mailing** (✅ implemented):

| Path | Method | Purpose |
| ---- | ------ | ------- |
| `/api/v1/admin/subscribers` | GET · POST | List (`?status,tag,interest,source,q`) / add manually |
| `/api/v1/admin/subscribers/:id` | GET · PATCH · DELETE | View (with email history), edit tags/interests/status, delete |
| `/api/v1/admin/subscribers/import` · `/export` | POST · GET | Bulk import (JSON) / CSV export |
| `/api/v1/admin/campaigns` | GET · POST | List / create a broadcast |
| `/api/v1/admin/campaigns/:id` | GET · PATCH · DELETE | Manage a draft (GET includes computed stats) |
| `/api/v1/admin/campaigns/:id/send` · `/send-test` | POST | Send to the audience / send a test to one address |
| `/api/v1/admin/mail-config` | GET · PATCH | Sender identity, opt-in mode, templates (singleton) |
| `/api/v1/webhooks/resend` | POST | Resend delivery/open/click/bounce events (Svix-verified; public) |
| `/api/v1/cron/dispatch` | GET · POST | Broadcast worker — drains queued sends (guarded by `CRON_SECRET`) |

---

## Data Models

_All implemented (✅) as zod schemas (the single source of truth for types + OpenAPI). Collections share `id`, `status (draft|published)`, `order`, `createdAt`, `updatedAt`; public DTOs drop `status` + timestamps. **Persisted in Supabase Postgres via Drizzle** (`src/db/schema.ts`); the zod model and the DB row share the same shape (camelCase keys, ISO-string timestamps, jsonb for nested fields), so no mapper is needed._

**Global / site config (the "everything editable" backbone):**
- **SiteConfig** ✅ — singleton (nested, not a collection): `{ brand{name,logoUrl,faviconUrl,tagline}, theme{colors(record),background,fonts{heading,body}}, seo{titleDefault,descriptionDefault,ogImage}, contact{email,location}, header{ctaLabel,ctaHref}, nav[{label,href,location,order}], footer{blurb,resourceLinks[],newsletterCopy,copyright,legalLinks[],madeWithText} }`. **ThemeConfig is `theme` nested here** (not a separate endpoint). PATCH replaces top-level sections.
- **Section** ✅ — editable copy per page block: `id, page (default "home"), key (hero|about|events-intro|community-intro|contact-intro), eyebrow?, heading?, subheading?, body?, ctas[{label,href}], items[] (flexible: pills/mission/tiles), data (json escape-hatch), status, order, …ts`. Public `/pages/home` returns published sections for page `home`, ordered.

**Content collections:**
- **Event** ✅ — `id, slug, title, description, type (Workshop|Seminar|Meetup|Talk|Hackathon), startsAt, endsAt|null, venue, speaker|null, coverImageUrl|null, registrationUrl|null, status, attendees|null, …ts`. _(Not on the generic CRUD base — its own module.)_
- **Post** ✅ — `id, slug, title, excerpt, body (markdown), coverImageUrl|null, author, publishedAt|null, status, order, …ts`. slug auto-derived from title.
- **Member** ✅ — `id, name, role, bio|null, avatarUrl|null, socials[{platform,url}], status, order, …ts`.
- **Testimonial** ✅ — `id, name, role, content, avatarUrl|null, status, order, …ts`.
- **CommunityFeature** ✅ — `id, icon, title, description, status, order, …ts`.
- **Faq** ✅ — `id, question, answer, status, order, …ts`.
- **Sponsor** ✅ — `id, name, logoUrl|null, url, tier|null, status, order, …ts`.
- **SocialLink** ✅ — `id, platform, label, description|null, url, status, order, …ts` (Telegram, WhatsApp, LinkedIn, GitHub, Meetup, Luma, Twitter/X).
- **InquiryType** ✅ — `id, value, label, status, order, …ts` (contact-form select options).
- **ContactSubmission** ✅ — `id, name, email, type, message, handled, createdAt` (write target of `POST /contact`; admin-reviewed). Not a publish/order collection.
- **MediaAsset** 🔶 — deferred (a media library). Uploads work via Supabase Storage; fields store the public URL.

**Auto-mailing (✅, owned in our DB; Resend is transport):**
- **Subscriber** ✅ — `id, email (unique), name, status (pending|subscribed|unsubscribed|bounced|complained), interests[], experienceLevel, tags[], source (join|newsletter|import|manual|contact), consentedAt, confirmToken, confirmedAt, unsubscribeToken (unique), lastEmailedAt, …ts`. The community **audience** — distinct from `members` (team/speakers).
- **Campaign** ✅ — `id, subject, preheader, body (markdown), audience {allSubscribed|tags|interests}, status (draft|scheduled|sending|sent|failed), scheduledAt, sentAt, stats, …ts`. Broadcasts; stats are computed from EmailSend on read.
- **EmailSend** ✅ — `id, campaignId, subscriberId, email, kind (welcome|confirm|broadcast|event|contact-*), status (queued|sent|delivered|opened|clicked|bounced|failed), providerId, error, sentAt`. Per-recipient log → idempotency (unique `campaignId+subscriberId`), per-subscriber history, and campaign stats (webhook-updated).
- **MailConfig** ✅ — singleton: sender `{fromName, fromEmail, replyTo}`, `doubleOptIn`, per-feature toggles, `contactAlertEmail`, `footerAddress`, editable email `templates`. Defaults from env (swappable), admin-editable.

**Auth (✅, dashboard-internal — not on the REST API):**
- **AdminUser** ✅ — `id, email (unique), name, role (owner|admin), passwordHash (scrypt), status (active|disabled), lastLoginAt, createdBy, …ts`. The seed **owner** is `admin@pyindore.com`. Hashes never leave the server.
- **LoginCode** ✅ — `id, userId, codeHash, expiresAt, consumedAt, attempts, createdAt` (emailed 6-digit OTP; single-use, 10-min).
- **AuditEntry** ✅ — `id, userId, userEmail, action, targetType, targetId, summary, meta, ip, createdAt` (append-only activity log).

> Keep DB models distinct from public DTOs — e.g. never expose `status: draft` rows or internal fields on the public surface; only `published` content goes out.

---

## State Ownership

- **Server state (source of truth = this app's DB):** all community content + submissions.
- **Admin client state (ephemeral UI):** form state, modals, table filters/pagination, optimistic updates.
- **URL state:** admin list filters, selected record, pagination.
- **Local persistence:** admin session/token per the chosen auth.

---

## Auth Flow

**Admin UI — multi-user, two-factor (✅ built).** Real user accounts (`admin_users`) with an **owner** (`admin@pyindore.com`, seeded from `ADMIN_SEED_PASSWORD`) and regular `admin`s. Auth lib lives in `src/lib/admin/{password,session,users,login-codes,current-user,audit,auth}.ts`.
- **Login (two stages):** `/login` → **(1)** email + password (`startLogin`; scrypt-hashed, constant-time) → a 6-digit code is **emailed** and a short-lived **pending** cookie is set → **(2)** code entry (`verifyLoginCode`). The code accepts the **emailed OTP _or_** a reusable env **backup code** (`LOGIN_BACKUP_CODES`, default ten `000000…999999`) — so an undeliverable email never locks anyone out. On success a signed httpOnly **session cookie** is set (`admin_session = <userId>.<exp>.<HMAC>`; HMAC namespaced `session:`; key = `ADMIN_SESSION_SECRET || ADMIN_API_TOKEN`; 7-day; `secure` in prod, `sameSite=lax`).
- **Gate:** `src/proxy.ts` redirects to `/login` when the cookie is absent; **`requireSession()`** (`current-user.ts`) is authoritative — verifies the HMAC+expiry **and loads the user** (must be `active`), returning it to the layout. **`requireOwner()`** guards user management.
- **Users:** the **owner** manages admins at `/users` (server-side owner guard on every action; can't disable/delete the owner or yourself; a second `owner` can't be created via the UI). Passwords are scrypt-hashed; hashes never reach the client.
- **Activity log:** every mutating Server Action calls `logAudit()` (`audit.ts`) → append-only `audit_log` (who · action · target · when · ip), viewable by all admins at `/activity`.
- **Data access:** Server Components/Actions still call this app's **own `/api/v1/admin/*`** with `ADMIN_API_TOKEN` server-side (`src/lib/admin/api.ts`); the token never reaches the client.

**Backend admin API:** `requireAdmin` (Bearer `ADMIN_API_TOKEN`) on `/api/v1/admin/*` — **unchanged**; `ADMIN_API_TOKEN` is now purely the internal/programmatic credential.

**Public API:** no end-user auth; CORS allow-list + rate limiting are Backlog.

🔶 **Backlog:** real OTP email delivery (needs the verified sending domain); single-use rotating backup codes (current ones are static); password-reset/change UI; eventually Supabase Auth + per-user API keys.

---

## Error Contract

✅ _Implemented in `src/lib/api` (`errors.ts`, `responses.ts`, `route-handler.ts`). Every route is wrapped by `handle()`, so the contract holds everywhere:_
- **Error response shape:** `{ error: { code, message, details? }, requestId }`.
- **Error codes → status:** `VALIDATION_ERROR` 400 · `UNAUTHORIZED` 401 · `FORBIDDEN` 403 · `NOT_FOUND` 404 · `CONFLICT` 409 · `INTERNAL_ERROR` 500. (`429` rate-limit reserved for later.)
- **Validation:** zod errors are flattened into `details.fieldErrors`.
- **Public surface:** never leaks stack traces; unexpected errors return a generic message and are logged server-side with the request id.
- **Admin UI handling:** ✅ **toasts** for transient success/failure (`components/toast.tsx`); **inline field errors** — the API's `details.fieldErrors` are mapped back onto the matching form fields; redirect-to-`/login` for auth failures.
- **Correlation:** `x-request-id` header on every response (success + error) and in the error body; reuses an inbound `x-request-id` if present.

---

## Key Design Decisions

_What was decided, alternatives, why. Tag: [FE] / [BE] / [CONTRACT] / [INFRA] / [BOTH]._

- **[BOTH] Single Next.js app owns admin UI + API + DB access ✅** — scaffolded (Next 16). Simplest to ship for an early-stage community tool; revisit a standalone backend only if the API outgrows it.
- **[BE] Supabase as the data platform ✅** — managed Postgres + Storage (and likely Auth) in one. Chosen over self-managed Postgres for speed of setup and batteries-included Auth/Storage. (Auth approach not yet finalised; not wired yet.)
- **[CONTRACT] Two separate API surfaces (`public` read-only vs `admin` read/write) ✅** — keeps the website's lifeline stable and small while admin features evolve freely.
- **[CONTRACT] Everything is editable — full CMS model ✅** — the website carries no hard-coded content; this app owns global config, theme/background, per-section copy, nav, SEO, and every collection. The data model and public API are designed around that (singletons for config/theme/copy + collections for the rest).
- **[CONTRACT] API versioning under `/api/v1` ✅** — community-standard prefix; additive changes stay in v1, breaking changes go to `/api/v2`.
- **[BE] Layered architecture: route handler → service → repository ✅** — thin routes (validate + delegate), domain logic in services, storage behind an `EventsRepository` interface. Makes the in-memory → Supabase swap a one-file change in the factory.
- **[BE] Admin auth via static bearer token ✅ (TEMPORARY)** — unblocks the admin API before real auth lands (Backlog). _(Storage is now Supabase — see below.)_
- **[BE] API docs: OpenAPI generated from zod, rendered by vanilla Swagger UI ✅** — `@asteasolutions/zod-to-openapi` (pinned 7.3.4 for zod 3) builds the spec from the same schemas used for validation (one source of truth). Swagger UI is loaded as the prebuilt `swagger-ui-dist` bundle from a CDN rather than `swagger-ui-react`, which has documented React 19 / Turbopack issues on this stack. Spec at `/api/v1/openapi.json`, UI at `/api-docs`.
- **[BE] Generic CRUD foundation for collection resources ✅** — `src/lib/crud/` (base repository, `CrudService`, route + OpenAPI factories, schema helpers). The ~8 near-identical collections (testimonials, posts, members, …) are each ~40 lines (their fields + seed + wiring); they all get publish-visibility, ordering, pagination, optional unique slug, full CRUD, and self-documenting OpenAPI for free. **Events was left on its own module** (untouched) — it can be retrofitted onto the base later (Backlog). Singletons (`SiteConfig`) and the contact write/review flow use sibling helpers.
- **[BE] Supabase wired via Drizzle, swapped behind the repository interface ✅** — every store (events, all collections, the `SiteConfig` singleton, contact) moved to Supabase Postgres by adding Drizzle implementations of the existing `Repository` / `EventsRepository` / `Singleton` interfaces and flipping the factories on `DATABASE_URL` (in-memory fallback otherwise). **Services, routes, validation, and docs were untouched.** Notable choices: connect via the IPv4 **Transaction pooler (6543)** at runtime (serverless/Vercel-safe, `prepare:false`) and the **Session pooler (5432)** for migrations, since new projects make the direct host IPv6-only; **app-generated text ids** (match the models); timestamps as ISO strings (`mode: "string"`) and jsonb for nested fields, so DB rows equal the models with no mapper; **RLS deny-by-default** on every table (our `postgres` connection bypasses RLS); empty tables **lazy-seed** on first read (seed content stays in one place).
- **[FE] Admin UI = Server Components + Server Actions, no client data lib ✅** — reads happen in async RSC; writes are Server Actions that call the API and `revalidatePath`. Keeps the bearer token server-side and avoids shipping a query/cache library. The actions/components consume this app's **own `/api/v1/admin/*` over HTTP** (`src/lib/admin/api.ts`) rather than reaching into `modules/*` internals — zero changes to the API modules, and the UI is just another (server-side) consumer of the validated API, with its `fieldErrors` mapped back onto form fields.
- **[FE] Multi-user admin auth: email + password + emailed code ✅** — real `admin_users` (scrypt-hashed, no dep) with an **owner** + `admin`s. Two-stage login (password → 6-digit code) where the code step also accepts reusable env **backup codes** so an undeliverable email never locks anyone out. Session cookie now carries the **userId** (HMAC-signed, namespaced); `requireSession()` loads + checks the user. Kept the **API's bearer auth (`ADMIN_API_TOKEN`) untouched** — only the human login changed, so the whole content/mail API and the internal server→API calls keep working. **Users + audit are dashboard-internal** (Server Actions/services, not REST) so the API surface and its auth are unchanged. The owner-only guard is server-side (`requireOwner()`), not just hidden UI. Every mutating action writes an append-only **audit_log** entry.
- **[FE] Config-driven generic resource admin ✅** — one `ResourceConfig` per collection (`src/lib/admin/resources.ts`: columns, fields, transforms) drives generic List/Form/RowActions, served by **dynamic routes** `(dashboard)/[resource]/{,new,[id]/edit}` — all 9 collections **+ page sections** share three page files. Mirrors the backend's generic-CRUD philosophy. Specials kept bespoke: Site Config (nested singleton form) and Contact (read-only inbox).
- **[FE] Theme ported, not shared ✅** — the community "liquid glass" theme is copied into the admin's `globals.css`/`@theme` (+ `.md` typography, `.preview-bg`). **No cross-imports** with `community_website`; both deploy independently.
- **[FE] Per-item live preview = copied community markup, opened in a new tab ✅** — replaced the original full-site `/preview` + side-by-side panes. A "Preview" button on the **event / post / site-config** editors opens `/preview/{events,posts,site}/…` rendering **community-faithful** detail pages (`src/components/preview/community/*` — the community Header/Hero/Footer/cards copied + adapted to props, static). Since community v1 has no detail page, the event/post views are a **new design in the community theme** that seeds community v2. Unsaved edits stream to the open tab **live across tabs** via `localStorage` + `useSyncExternalStore` (`lib/admin/preview-channel.ts`). Faithful at copy-time — drift caveat. _Backlog: per-**section** preview; once community **v2** ships the detail pages, switch this preview to an **iframe** of the real site._
- **[FE] Markdown for long-form content ✅** — `events.description` + `posts.body` are Markdown (`react-markdown` + `remark-gfm`); a Write/Preview textarea in the form, rendered (`.md` styles) in the detail previews. The DB still stores plain text — no schema change.
- **[FE][BE] Drag-and-drop media uploads via Supabase Storage ✅** — image fields (covers, avatars, sponsor/brand logos, favicon) use a drag-drop uploader; a **Server Action** (`lib/admin/upload.ts`) uploads to the public `media` bucket with the **service key** (server-only, never in the browser) and returns the public URL stored in the field. No API/DB change; bucket created by `scripts/storage-setup.mjs`. Raised `serverActions.bodySizeLimit` to 8 MB.
- **[FE] Admin branding = community PyIndore logo ✅** — `public/logo.png` + `src/app/icon.png` (favicon) copied from `community_website`; sidebar/login/preview use it.
- **[BOTH] Auto-mailing: own the data, Resend is transport ✅** — subscribers/campaigns/sends live in **our** Supabase DB (full CRM/segmentation in-admin, no vendor lock-in, cheap transactional pricing), and **Resend** only sends (transactional + 100-per-call batch). We implement unsubscribe (token + suppression) + `List-Unsubscribe` one-click ourselves. Chosen over Resend Audiences/Broadcasts (their hosted store) so the audience is ours. Provider + sender are isolated (`src/lib/mail/*`) and **swappable** (env-defaulted, admin-editable sender). Compliance built-in: **double opt-in** (default on), consent capture, suppression enforced pre-send, bounce/complaint auto-suppression via webhooks, honeypot + rate-limit on signup. Broadcasts queue per-recipient `email_sends` (idempotent) and drain via a `CRON_SECRET`-guarded worker; stats come from Svix-verified Resend webhooks. (See Backlog for go-live: verify a sending subdomain.)
- **[FE] Next 16 `proxy` over deprecated `middleware` ✅** — the gate lives in `src/proxy.ts` (Next 16 renamed the convention; `middleware.ts` warns as deprecated).
- _More added as the stack is approved._

---

## Environment Variables

_Never commit real values. Mark which surface consumes each._

### Backend / server
| Variable | Purpose | Required | Default |
| -------- | ------- | -------- | ------- |
| `ADMIN_API_TOKEN` ✅ | Bearer token guarding `/api/v1/admin/*` + the admin UI's internal server→API calls. **Not** the human login anymore. | yes (for admin) | — |
| `ADMIN_SESSION_SECRET` ✅ | HMAC key for the admin login + session cookies. Falls back to `ADMIN_API_TOKEN` if unset; set a dedicated value in prod. | no | `ADMIN_API_TOKEN` |
| `ADMIN_SEED_PASSWORD` ✅ | Initial password for the seeded owner (`admin@pyindore.com`), applied on first boot. Change it after first login. | for first login | `ChangeMe!123` |
| `LOGIN_BACKUP_CODES` ✅ | Comma-separated reusable codes accepted at the login-code step (covers undeliverable email). | no | ten `000000…999999` |
| `API_DOCS_ENABLED` ✅ | Set `false` to hide Swagger UI (`/api-docs`) + the spec (`/api/v1/openapi.json`) | no | enabled |
| `DATABASE_URL` ✅ | Supabase Postgres used by Drizzle at runtime. **Transaction pooler (6543, IPv4)** — serverless/Vercel-safe (`prepare:false`). The direct `db.<ref>.supabase.co` host is IPv6-only and unreachable. URL-encode the password (`@` → `%40`). If unset, the API falls back to in-memory. | yes (else in-memory) | — |
| `DIRECT_URL` ✅ | **Session pooler (5432, IPv4)** — used to run migrations (DDL) | for migrations | — |
| `NEXT_PUBLIC_SUPABASE_URL` ✅ | Supabase project URL — used by the media-upload Server Action (and Auth later) | for uploads | — |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` 🔶 | Supabase publishable key (for Auth later) | when that lands | — |
| `SUPABASE_SECRET_KEY` ✅ | Server-only **service-role** key powering admin media uploads to the `media` bucket — **never** expose to a browser. Without it, uploads return a clear "not configured" error. | for uploads | — |
| `RESEND_API_KEY` ✅ | Server-only Resend key. Email sending no-ops (clear error) until set; subscribers are still captured. | for email | — |
| `RESEND_WEBHOOK_SECRET` ✅ | Svix signing secret (`whsec_…`) for the Resend webhook (delivery/open/bounce stats). | for stats | — |
| `MAIL_FROM_EMAIL` / `MAIL_FROM_NAME` / `MAIL_REPLY_TO` ✅ | Default sender identity (swappable; also editable in admin Mail settings). From must be on a Resend-verified (sub)domain. | for email | `no-reply@pyindore.com` / `PyIndore` / `contact@pyindore.org` |
| `APP_BASE_URL` ✅ | Public origin used to build confirm/unsubscribe/preferences links. | for email | `http://localhost:3001` |
| `CRON_SECRET` ✅ | Shared secret guarding the broadcast worker (`/api/v1/cron/dispatch`; Vercel Cron Bearer). | for broadcasts | — |
| `PUBLIC_CORS_ORIGIN` ✅ | `Access-Control-Allow-Origin` for `/api/v1/public/*` (the community website's browser forms). | no | `*` |
| `REVALIDATE_SECRET` ✅ | Shared secret the "Refresh site" button sends to the community's `POST /api/revalidate` to purge its cache. Must equal the community's `REVALIDATE_SECRET`. Unset → button reports "not configured". | for instant updates | — |
| `COMMUNITY_REVALIDATE_URL` ✅ | The community cache-purge endpoint to call. | no | `https://www.pyindore.com/api/revalidate` (prod) / `http://localhost:3000/api/revalidate` (dev) |

### Admin UI (browser-exposed)
| Variable | Purpose | Required | Default | Public? |
| -------- | ------- | -------- | ------- | ------- |
| `NEXT_PUBLIC_*` 🔶 | Only non-secret config the admin UI needs | as needed | — | Yes — never a secret |

---

## External Integrations

| Service | Consumed by | Purpose | Auth | Failure Mode |
| ------- | ----------- | ------- | ---- | ------------ |
| Supabase — Postgres ✅ | Backend | Primary datastore (all content) | anon key (RLS) + service-role key (server only) | 5xx; surface generic error + requestId |
| Supabase — Storage ✅ | Backend/Admin UI | Logos, backgrounds, event/gallery/member images | service-role key (server) | upload fails gracefully; content saved without media |
| Supabase — Auth 🔶 (likely) | Admin UI/Backend | Organizer login (approach not finalised) | Supabase session | block admin access; public API unaffected |
| **Resend** ✅ | Backend (mail) | Email transport — transactional + batch sends; delivery/open/bounce webhooks | `RESEND_API_KEY` (server) + Svix webhook secret | sends no-op with a clear error; capture unaffected |
| **community_website** | — (it consumes *this* app) | Renders content from the public API | CORS allow-list / read-key | this app's job: keep the public contract stable |
| **community_website — cache purge** ✅ | Backend (`lib/admin/website-actions.ts`) | "Refresh site" button POSTs `COMMUNITY_REVALIDATE_URL` to clear the site's ISR cache | `x-revalidate-secret` = `REVALIDATE_SECRET` | toasts a clear message; no effect on content |

---

## Testing Strategy

🔶 _Set up alongside the first features:_
- **Backend unit:** services/domain logic + DTO mapping.
- **Backend integration:** routes + DB (test database, isolated).
- **Contract smoke tests:** assert each public endpoint returns the documented DTO shape — protects the website.
- **Admin UI:** component-test interactive screens; unit-test hooks/helpers.
- Record framework + how to run (local + CI) here once chosen.

---

## Local Development

✅ _Runnable now:_
```bash
corepack pnpm install
cp .env.example .env.local       # set ADMIN_API_TOKEN; add DATABASE_URL/DIRECT_URL for Supabase
node --env-file=.env.local scripts/migrate.mjs   # apply migrations to Supabase (first time)
corepack pnpm dev                # → http://localhost:3001  (admin on 3001; website on 3000)

# smoke test:
curl http://localhost:3001/api/v1/public/ping
curl http://localhost:3001/api/v1/public/testimonials
curl -H "Authorization: Bearer $ADMIN_API_TOKEN" http://localhost:3001/api/v1/admin/events
# browse all endpoints: http://localhost:3001/api-docs
```
- **Admin dashboard UI:** open `http://localhost:3001` → redirected to `/login` → enter the `ADMIN_API_TOKEN` value → manage all content; per-item preview opens from the event/post/site-config editors. (Optionally set `ADMIN_SESSION_SECRET` for a dedicated cookie key.)
- **Media uploads:** set `SUPABASE_SECRET_KEY` (+ `NEXT_PUBLIC_SUPABASE_URL`), then `node --env-file=.env.local scripts/storage-setup.mjs` to create the public `media` bucket. Drag-and-drop image fields then upload there.
- **Without `DATABASE_URL`** the API runs entirely on the in-memory store (no DB needed). With it set, it uses Supabase; **tables lazy-seed on first read**.
- **Schema changes:** edit `src/db/schema.ts` → `corepack pnpm exec drizzle-kit generate` → append `ENABLE ROW LEVEL SECURITY` for any new table → `node --env-file=.env.local scripts/migrate.mjs`.
- Helper scripts: `scripts/db-check.mjs` (connectivity), `db-tables.mjs` / `db-counts.mjs` (inspect).
- pnpm runs via **corepack** (no global pnpm needed). `pnpm-workspace.yaml` acknowledges unbuilt native deps (`sharp`, `unrs-resolver`, `esbuild`) so pnpm commands exit cleanly.
- The community website points `NEXT_PUBLIC_API_BASE_URL` at `http://localhost:3001/api/v1/public`.

---

## Deployment & Infrastructure

🔶 _TBD. Considerations:_
- **Hosting:** Vercel (Next.js-native; `.vercel` git-ignored) or a Node host; **Supabase** for DB/Auth/Storage.
- **Migrations:** run on deploy; forward-only.
- **Release coupling:** a backend deploy that changes the **public contract** can break the live community website — prefer additive changes, version breaking ones, and coordinate.
- **Backward-compat policy:** old website clients must keep working across a public-API deploy.
- **Secrets:** host env/secret manager; never in the repo.
- **Rollback:** redeploy previous build; migrations designed to be safe to roll back or forward-fix.

---

## Pre-Production Checklist

Check/replace these **before a production deploy** — most are dev placeholders that are unsafe or non-functional in prod. All secrets go through the host's secret manager, never the repo.

### Secrets & credentials
- [ ] **`ADMIN_API_TOKEN`** — generate a strong random value (`openssl rand -hex 32`); the dev token must not ship.
- [ ] **`ADMIN_SESSION_SECRET`** — set a dedicated HMAC secret (don't let it fall back to `ADMIN_API_TOKEN`).
- [ ] **Owner password** — change `ADMIN_SEED_PASSWORD` from `ChangeMe!123` (or change the owner's password after first login). The seed only runs on first boot.
- [ ] ⚠️ **`LOGIN_BACKUP_CODES`** — the defaults (`000000,111111,…`) are trivially guessable; replace with strong random codes or disable them once OTP email is live. Anyone with the password + a default code can sign in.
- [ ] **`DATABASE_URL` / `DIRECT_URL`** — set via secret manager; runtime uses the transaction pooler (6543), migrations the session pooler (5432).
- [ ] **`SUPABASE_SECRET_KEY`, `RESEND_API_KEY`, `RESEND_WEBHOOK_SECRET`, `CRON_SECRET`** — set real values; server-only, never in a client bundle.

### Email / Resend go-live
- [ ] Verify the **sending domain/subdomain** in Resend (SPF/DKIM/DMARC) so login codes + transactional/broadcast mail actually deliver (until then, login relies on backup codes).
- [ ] Point `MAIL_FROM_EMAIL` at an address on the verified domain (also editable in Mail settings).
- [ ] Register the Resend **webhook** → `/api/v1/webhooks/resend` (with `RESEND_WEBHOOK_SECRET`) to get open/click/bounce stats + auto-suppression.
- [ ] Add a **Cron** (e.g. Vercel Cron) hitting `/api/v1/cron/dispatch` with `CRON_SECRET` to drain broadcast queues (and to send `scheduledAt` campaigns once that's wired).

### Public API / CORS
- [ ] Pin **`PUBLIC_CORS_ORIGIN`** to the community site's real origin (the `*` default is for dev convenience).
- [ ] Add **rate limiting** on the public POSTs (`/contact`, `/subscribe`) — not implemented yet.
- [ ] Set **`APP_BASE_URL`** to the deployed admin origin (builds confirm/unsubscribe/preferences links).
- [ ] Decide on **`API_DOCS_ENABLED=false`** (or protect `/api-docs`, `/api/v1/openapi.json`, `/api-tester.html`) in prod.

### Database / Supabase
- [ ] Confirm **migrations are applied** (forward-only) and **RLS** is on for every table.
- [x] ~~Lazy-seed refilled a table the admin emptied.~~ **Fixed** — seeding now runs **at most once ever** per resource via a persistent `seed_state` marker (`claimSeed`), so deleted content stays deleted across cold starts. Note (still open): the home-section `data` (About cards/tiles, intro subheadings, speaker/join CTAs) was populated **at runtime** and isn't in `modules/sections.ts` yet — a fresh DB won't have it, so the community site would fall back for those bits.

### Known issues to clear
- [ ] The intermittent **`/admin/events` 500** under concurrent first-load (see Known Bugs) — harden the lazy-seed race / timestamp mapping before relying on it under traffic.

---

## Backlog (Temporary Decisions to Revisit)

_Choices we made deliberately to move fast, that **must** be revisited. Each is a temporary stand-in, not the final design. Remove an item (move it to the Changelog) once it's properly resolved._

- [ ] **[AUTH] Auth hardening** — the human login is now multi-user (email + password + emailed code). Remaining: **real OTP delivery** once the Resend sending domain is verified (until then env **backup codes** are used — make them **single-use/rotating**); a **password-reset / change-password** UI; "remember this device" + session revocation. The backend REST API still uses the shared **`ADMIN_API_TOKEN`** (bearer) — later move to **per-user API keys** / Supabase Auth.
- [ ] **[FE][CONTRACT] Community website v2 + iframe preview** — build community `v2` to consume this public API and implement the **event/post detail pages** the admin preview prototypes, then switch the admin preview (`src/components/preview/community/*`) to an **iframe** of the real site. The copied components are the seed for v2 (and carry a drift risk until then).
- [ ] **[FE] Per-section live preview** — events/posts/site-config have new-tab previews; add the same, one section at a time, for page **Sections**.
- [ ] **[FE] Reordering & list ergonomics** — `order` is edited as a numeric field; add drag-and-drop reordering. Admin list pages fetch `pageSize=100` (no UI pagination yet); add pagination/search when lists grow.
- [x] ~~**[BE] Lazy-seed → explicit seed for production**~~ — **resolved**: seeding is now **idempotent / once-ever** per resource (a `seed_state` marker via `claimSeed`), so empties aren't refilled and concurrent cold starts can't double-seed. Seeding is still lazy (on first read) but safe; a fully explicit seed script remains optional.
- [ ] **[INFRA] Auto-mailing go-live** — verify a sending **subdomain** (SPF/DKIM/DMARC) in Resend, set `RESEND_API_KEY` + `RESEND_WEBHOOK_SECRET`, register the webhook, and add a Vercel **Cron** hitting `/api/v1/cron/dispatch` (with `CRON_SECRET`) each minute. Until then, sending no-ops (capture still works) and dev mode delivers only to your own verified address.
- [ ] **[BE] Auto-mailing — scale + polish** — `subscribers`/`email_sends` are fetched-all then JS-filtered (fine while small) → push to SQL as the list grows; batch **event notifications** (currently per-recipient); add **scheduling** (`scheduledAt` is stored but the cron doesn't trigger scheduled sends yet); consider React-Email templates + A/B subjects. Optional: sync to **Resend Audiences/Broadcasts** for a hosted preference center.
- [ ] **[BE] Media uploads — hardening** — uploads work (public `media` bucket via service key). Later: image optimisation/resizing, a `MediaAsset` model + library view, and per-object cleanup on delete.
- [ ] **[BE] Retrofit Events onto the generic CRUD foundation** (`lib/crud`) for uniformity, and dedupe the slug logic (events has its own copy of the resolve/ensure helpers vs `lib/slug.resolveUniqueSlug`).
- [ ] **[BE] Sections page-filtering** — `/pages/home` is hard-coded to page `home` (fine while there's one page); generalise when more pages exist.
- [ ] **[BE][SECURITY] Public API hardening** — **CORS is now enabled** on `/api/v1/public/*` (`next.config.ts` `headers()`; `Access-Control-Allow-Origin: *`, override via `PUBLIC_CORS_ORIGIN`) so the community website's browser forms work. Still to do: a real **allow-list** (pin origins) and **rate limiting** on the public surface (esp. `POST /contact`, `/subscribe`).
- [ ] **[INFRA] Test framework** — no automated tests yet. Add Vitest + service/route/contract tests (the events service and slug logic are the first candidates).
- [ ] **[BE][SECURITY] API docs hardening** — `/api-docs` + `/api/v1/openapi.json` are public (no secrets exposed, only endpoint shapes); decide whether to disable (`API_DOCS_ENABLED=false`) or protect them in production. Swagger UI assets load from the jsDelivr CDN; vendor `swagger-ui-dist` into `public/` if offline/self-hosted docs are required.

---

## Technical Debt

- [ ] **[BE]** Events list filtering/sorting/pagination is done in memory (`events.repository.memory.ts`); push it into SQL when the Supabase repo lands.
- [ ] **[DOCS]** `AGENTS.md` (from `create-next-app`) overlaps with `CLAUDE.md` — consolidate to one source of truth.

---

## Known Bugs

- [x] ~~**[FE] New-content create failed unless a Status was picked.**~~ **Fixed** — `toFormValues` now defaults a `select` to its first option (status → `"draft"`) so a save without touching the dropdown is valid (`src/lib/admin/resources.ts`).
- [ ] **[BE] Intermittent 500 on `/api/v1/admin/events` (and `/public/events`).** `DrizzleEventsRepository.list` (`src/modules/events/events.repository.drizzle.ts:28`) occasionally throws `Cannot read properties of undefined (reading 'toISOString')` while mapping rows under **concurrent first-access** load; re-tested 5/5 OK afterwards, so it's transient. Likely the lazy-seed race in `ensureSeeded` (sets `seeded = true` before the insert finishes) and/or the `mode:"string"` timestamp mapping via the transaction pooler. The Events admin list **silently swallows** the error (`.catch()` → empty list) instead of showing an error state.

---

## Out of Scope

- ⛔ Public/end-user accounts (the public surface is read-only; only organizers authenticate).
- ⛔ Payments/ticketing (events link out to Meetup/Luma on the website).
- ⛔ Editing the community website's UI from here (this app serves data, not UI).

---

## Changelog

_One row per session. Scope tags: `[FE]` admin UI · `[BE]` backend · `[CONTRACT]` public API/shared types · `[BOTH]` · `[INFRA]` · `[DOCS]`._

| Date | Scope | Change |
| ---- | ----- | ------ |
| 2026-06-21 | [DOCS] | Authored initial CLAUDE.md + ARCHITECTURE.md for the greenfield admin dashboard; documented purpose, proposed Next.js+Postgres fullstack stack, dual public/admin API surfaces, data models, and the public API contract consumed by the community website. All stack choices marked proposed pending Bootstrap approval. |
| 2026-06-21 | [DOCS] | Locked decisions: **Supabase** (Postgres + Storage, likely Auth) as the data platform; REST+JSON with public/admin split; full **CMS model** (everything on the website editable here). Expanded data models (SiteConfig/ThemeConfig/SectionBlock/nav/media + all collections), public API endpoints, env vars (Supabase keys), and local-dev/deploy notes. Auth approach still open. |
| 2026-06-21 | [BE][CONTRACT] | Scaffolded Next.js app and built the API foundation: versioned `/api/v1`, error/response envelope with `x-request-id`, zod validation, `requireAdmin` static-token auth. Added dummy `public/ping` + `admin/ping`, and the full **Events** resource (public read `GET /events`, `/events/:slug`; admin `GET`/`POST`/`GET :id`/`PATCH`/`DELETE`) on a layered route→service→repository stack with an in-memory store. Added `zod`, `ADMIN_API_TOKEN`, and a **Backlog** section. Verified all endpoints end-to-end. |
| 2026-06-21 | [BE][DOCS] | Added **OpenAPI/Swagger docs**: refactored the `Event` model to a zod schema (single source of truth → type + docs), generated an OpenAPI 3.0 spec from the zod schemas via `@asteasolutions/zod-to-openapi` (`src/lib/openapi/*`), served at `/api/v1/openapi.json` and rendered with vanilla Swagger UI at `/api-docs`. Added `API_DOCS_ENABLED`. Resolved the OpenAPI Backlog item; verified the spec (9 ops, secured admin, all schemas) and the docs page. |
| 2026-06-21 | [BE] | Fixed Swagger UI "Try it out" `ERR_CONNECTION_REFUSED`: the spec's `servers` URL is now set to the request's own origin (any port / behind a proxy) instead of a hardcoded `localhost:3001`. Pinned the `dev`/`start` scripts to `--port 3001` to match the documented admin port. |
| 2026-06-21 | [BE][CONTRACT] | Built the **rest of the content surface** on a new generic CRUD foundation (`src/lib/crud/*`): collections **testimonials, community-features, faq, social-links, inquiry-types, sponsors, members, posts** (slug-based), the **SiteConfig** singleton (theme nested), page **sections** (`/pages/home`), and **contact** (public POST + admin review). Each public + admin surface, seeded from the live site content, auto-documented in `/api-docs` (now 39 paths). Events untouched. Verified all endpoints + Events regression (0 failures). Media uploads remain the only deferred piece. |
| 2026-06-21 | [BE][DATA] | **Wired Supabase Postgres via Drizzle.** Added `drizzle-orm`/`postgres`/`drizzle-kit`, the schema for all 12 tables (`src/db/schema.ts`), and a migration with **per-table RLS** (deny-by-default). Implemented Drizzle versions of the `Repository`/`EventsRepository`/`Singleton` interfaces + factory switch on `DATABASE_URL` (in-memory fallback retained); services/routes/validation/docs unchanged. Connected via IPv4 poolers — **Transaction pooler (6543)** at runtime (Vercel-ready), **Session pooler (5432)** for migrations (direct host is IPv6-only). Applied the migration, verified reads/writes/CRUD persist in Supabase + Events regression (0 failures). Resolved the in-memory Backlog item. |
| 2026-06-22 | [FE] | **Built the admin dashboard UI** (additive; API untouched). Ported the community "liquid glass" theme into `globals.css`/`@theme` + Outfit/Inter fonts. Auth: `ADMIN_API_TOKEN` → HMAC-signed httpOnly **session cookie**, `/login` + `login`/`logout`/`requireSession` Server Actions, gated by `src/proxy.ts` (Next 16's renamed `middleware`, excludes `/api`). Data via **Server Components + Server Actions** that call this app's own `/api/v1/admin/*` (`src/lib/admin/api.ts`) — token stays server-side, API stays the validator. **Config-driven generic resource admin** (`resources.ts` → list/form/row-actions on dynamic `[resource]` routes) covering all 9 collections + page sections; bespoke **Site Config** editor (nested form + live preview pane) and **Contact** inbox; **Overview** (counts + recent messages); full-site **`/preview`** built from decoupled replica components (no `community_website` imports). Verified: `tsc`+`eslint` clean, 15/15 route/gate checks, a create→edit→delete round-trip (DB back to clean seed), and API/docs/tester regression (still reachable, ungated). Added deps `react-hook-form`, `@hookform/resolvers`, `react-icons`, `framer-motion` and optional `ADMIN_SESSION_SECRET`. |
| 2026-06-22 | [FE] | **Admin v2: preview rework, Markdown, uploads, branding** (additive; API/DB untouched). Replaced the full-site `/preview` + side-by-side panes with **per-item, new-tab, live previews** for events/posts/site-config (`/preview/{events,posts,site}/…`), rendered by **community-faithful** detail pages copied from `community_website` (`components/preview/community/*`) and **live-synced across tabs** via `localStorage` + `useSyncExternalStore` (`lib/admin/preview-channel.ts`). **Markdown** for `events.description` + `posts.body` (`react-markdown`+`remark-gfm`, Write/Preview toggle, `.md` typography). **Drag-and-drop image uploads** (`components/admin/image-upload.tsx`) → Supabase Storage `media` bucket via a Server Action (`lib/admin/upload.ts`, `@supabase/supabase-js`, service key; `scripts/storage-setup.mjs`; 8 MB `bodySizeLimit`); image fields store the URL (no schema change). Grouped event/post forms with per-field help. Set the admin **logo + favicon** to the community PyIndore logo. Verified `tsc`+`eslint` clean and 10/10 route/preview/gate checks; uploads pending `SUPABASE_SECRET_KEY`. |
| 2026-06-22 | [BOTH] | **Auto-mailing** (additive; existing API/UI untouched except a contact-trigger hook). New Supabase tables (`subscribers`, `campaigns`, `email_sends`, `mail_config`) + migration with RLS. **Audience:** public `POST /public/subscribe` (honeypot + rate-limit) + hosted `/join`, `/subscribe/confirm`, `/unsubscribe`, `/preferences` pages (gate-excluded); admin **Subscribers** (search/filter/tag, detail+history, manual add, CSV import/export). **Broadcasts:** admin **Campaigns** composer (Markdown + audience picker w/ live count + send-test) → batched send engine (`lib/mail/broadcast.ts`) drained by a `CRON_SECRET` worker; **stats** from Svix-verified Resend webhooks (delivery/open/click/bounce → auto-suppress). **Automated emails:** welcome (+ double opt-in confirm), event-published notify (button on the event editor), contact auto-reply + admin alert (via `after()`). **Mail settings** singleton (sender/opt-in/templates, env-defaulted + swappable). Data owned in our DB; **Resend** is transport (`lib/mail/*`, behind a swappable interface; no-ops without `RESEND_API_KEY`). Added deps `resend`, `marked`, `svix`. Verified `tsc`+`eslint` clean and **17/17** integration checks (subscribe→DB→confirm→unsubscribe, admin pages, campaign pipeline, webhook/cron guards, regression, gate); real delivery pending `RESEND_API_KEY` + a verified subdomain. |
| 2026-06-22 | [BOTH] | **Multi-user admin auth + activity log** (additive; REST API untouched). New tables `admin_users`, `login_codes`, `audit_log` (+ migration + RLS). Replaced the shared-token UI login with **email + password + a 6-digit emailed code** (`lib/admin/{password(scrypt),session,users,login-codes,current-user,auth}.ts`): two-stage `/login`, pending cookie, code = emailed OTP **or** reusable env **backup codes** (`LOGIN_BACKUP_CODES`). Seeded **owner** `admin@pyindore.com` (`ADMIN_SEED_PASSWORD`); session cookie now carries the userId and `requireSession()` loads the active user. **Owner-only `/users`** management (`user-actions.ts`, server-side `requireOwner`) and an append-only **`/activity`** log (`audit.ts`) instrumented across every mutating Server Action. `ADMIN_API_TOKEN` is now internal-API-only. Verified `tsc`+`eslint` clean and **12/12** auth checks (seed/creds/OTP/backup-code, gate, owner-only redirect, regression: admin API still token-gated); real OTP email pending the verified domain (backup codes cover it). |
| 2026-06-22 | [FE][BE] | **Fixed two browser-found bugs.** (1) **Empty-status create** — `toFormValues` now defaults a `select` to its first option (status → `draft`) so create works without touching the dropdown. (2) **CORS** — added `headers()` for `/api/v1/public/*` (`Access-Control-Allow-Origin`, override via `PUBLIC_CORS_ORIGIN`) so the community website's browser **contact + newsletter forms** can submit cross-origin (admin endpoints stay browser-inaccessible). Verified with a **15/15 headed Chromium E2E** across both apps (login, content CRUD, all sections, community forms → data lands in the admin inbox/subscribers). `tsc`+`eslint` clean. Also added a **Pre-Production Checklist** (secrets, Resend go-live, CORS pinning, RLS/seed, known issues). |
| 2026-06-25 | [BE] | **Fixed localhost in email links.** `appBaseUrl()` (`lib/mail/links.ts`) built confirm/unsubscribe/preferences links from `APP_BASE_URL` defaulting to `http://localhost:3001`, so the double-opt-in **confirm link pointed at localhost** in prod. Now defaults to `https://admin.pyindore.com` in production (localhost in dev), still overridable via `APP_BASE_URL`. |
| 2026-06-25 | [BE] | **Fixed deleted content resurrecting.** Lazy seed-on-empty refilled any table the admin emptied on the next cold serverless start (events, testimonials, community-features, faq, social-links, inquiry-types, sections, posts). Added a persistent **`seed_state`** marker table (migration `0003`) + `claimSeed` (`lib/crud/seed-once.ts`): each resource seeds **at most once, ever** — the marker insert also locks out concurrent double-seeding. The first read records the marker without touching existing rows, so the transition is non-destructive. Verified against the live DB (once-only lock; markers set for all 8 seeded resources with counts unchanged). `tsc`+`eslint` clean. |
| 2026-06-25 | [BE] | **Fixed subscribe enrichment + Join CTA.** (1) `subscribe()` returned early for an already-`subscribed` email, so a newsletter subscriber who later **joins** (name/interests/level) was shown success but **never updated**. Now it merges the new profile fields (without re-sending confirm/welcome); the admin manual-add did the same silent no-op and now enriches too. (2) The header **"Join Community"** CTA pointed at `#community`; set the Site Config `header.ctaHref` default to `https://admin.pyindore.com/join` and updated the live value. `tsc`+`eslint` clean. |
| 2026-06-26 | [FE] | **"Refresh site" button** in the dashboard header (`components/admin/refresh-site-button.tsx` → `lib/admin/website-actions.ts`): POSTs the community's `POST /api/revalidate` (`COMMUNITY_REVALIDATE_URL`, shared `REVALIDATE_SECRET`) to purge its ISR cache so content edits show immediately instead of waiting out the revalidate windows. Server-to-server; audited; no-ops with a clear toast when unset. |
