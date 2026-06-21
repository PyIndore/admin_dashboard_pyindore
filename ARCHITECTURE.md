# ARCHITECTURE — PyIndore Admin Dashboard ("Dashboard by Indore")

> **This file is the single source of truth for both sides of this fullstack app (admin UI + backend/API) and the contract the community website depends on. The AI keeps it current; humans edit only to correct errors.**
>
> **Scope:** A fullstack admin application. It owns the **database** and **backend** for the PyIndore ecosystem, presents an **admin UI** for organizers, and exposes a **public read API** consumed by the sibling repo `community_website`.
>
> Legend: ✅ = in place / decided · 🔶 = **proposed, pending owner approval** · ⛔ = explicitly out of scope.
>
> **Current state: greenfield.** The repo contains only a `.gitignore` (Next.js flavour). Nothing below marked 🔶 is committed yet — it is a starting proposal to confirm during Bootstrap.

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

### Admin UI (frontend)
- **Location:** 🔶 `./` (Next.js `app/` admin routes, e.g. `app/(admin)/…`) — confirm.
- **Kind:** 🔶 Authenticated SSR/SPA admin dashboard (CRUD over community content).
- **Purpose:** Organizer-facing screens to create/update/publish events, posts, members, testimonials, etc., and review contact submissions.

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
| Language | TypeScript 🔶 | — | match the community website for consistency |
| Framework | Next.js (App Router) 🔶 | — | implied by `.gitignore` |
| Styling | Tailwind CSS 🔶 | — | reuse the website's tokens/brand where sensible |
| Data layer | Server components + a typed fetch/query layer 🔶 | — | — |

### Backend
| Layer | Choice | Version | Notes |
| ----- | ------ | ------- | ----- |
| Runtime | Node.js (Next.js route handlers) 🔶 | — | or a standalone service if it outgrows Next |
| API style | REST + JSON ✅ | — | `public` (read) + `admin` (read/write) namespaces |
| Database | **Supabase** (managed Postgres) ✅ | — | relational fits the content model; gives DB + Auth + Storage in one |
| Data access | supabase-js client (PostgREST) ✅, optionally Drizzle for typed queries 🔶 | — | migrations via Supabase migrations / SQL |
| Auth | **Supabase Auth** (likely) 🔶 — **not finalised** | — | admin-only; public API stays unauthenticated/read-key. "We'll decide exactly how" |
| Validation | zod 🔶 | — | validate request bodies + shape public DTOs |
| File/media storage | **Supabase Storage** ✅ | — | logos, backgrounds, event/gallery/member images |

### Shared / Tooling
| Layer | Choice | Version | Notes |
| ----- | ------ | ------- | ----- |
| Package manager | pnpm 🔶 | — | match the community website |
| Lint / Format | ESLint + Prettier 🔶 | — | — |

---

## Dependencies

_Empty — nothing installed yet. Populate as packages are added; keep in sync with the lockfile._

### Admin UI
| Package | Purpose | Added |
| ------- | ------- | ----- |
| _none yet_ | — | — |

### Backend
| Package | Purpose | Added |
| ------- | ------- | ----- |
| _none yet_ | — | — |

---

## File Structure

_Current = essentially empty. 🔶 target shape below (confirm during Bootstrap)._

```
admin_dashboard_pyindore/
├── CLAUDE.md             # AI working agreement
├── ARCHITECTURE.md       # this file
└── .gitignore            # Next.js flavour (only committed file today)
```

🔶 **Proposed target (Next.js single-app):**
```
admin_dashboard_pyindore/
├── prisma/ (or drizzle/)        # schema + migrations
├── src/
│   ├── app/
│   │   ├── (admin)/             # authenticated admin UI routes
│   │   └── api/
│   │       ├── public/          # read-only API consumed by the website
│   │       └── admin/           # authenticated read/write API
│   ├── lib/                     # db client, auth, services
│   ├── server/ or services/     # domain logic (fat services)
│   └── types/                   # shared domain + DTO types, zod schemas
└── …config (next, tailwind, tsconfig, eslint)
```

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
- **Base path:** `/api/public` 🔶 (versioned once stable, e.g. `/api/public/v1`).
- **Base URL (dev):** 🔶 e.g. `http://localhost:3001` (port distinct from the website's `3000`).
- **Base URL (prod):** 🔶 TBD.
- **Auth:** 🔶 unauthenticated read, or a public read-key; **CORS allow-list** for the website's origins; **rate-limited**.
- **Versioning strategy:** 🔶 URL prefix once the shape stabilises; additive-only changes between versions.
- **Schema source of truth:** 🔶 generate/maintain an OpenAPI doc for the website team.

### Endpoints / Operations (public, read-only)

_Endpoint **set** is agreed and mirrors the website's Consumed API Contract; individual DTO shapes (🔶) are locked here before the website depends on them. Only `published` rows are ever returned; map DB models → public DTOs (drop drafts/internal fields)._

| Path | Method | Purpose | Response (public DTO) | Consumed by (website) | Status |
| ---- | ------ | ------- | --------------------- | --------------------- | ------ |
| `/api/public/site` | GET | Global config: brand (name, logo, favicon), theme (colours/background/fonts), SEO defaults, nav, header/footer CTAs, footer, contact info | `SiteConfig` | layout/header/footer/theme | 🔶 |
| `/api/public/pages/home` | GET | Ordered editable copy blocks (hero, about + stats, section intros, CTAs) | `SectionBlock[]` | all home sections | 🔶 |
| `/api/public/events` | GET | List events (`?status=upcoming\|past`, pagination) | `Event[]` | Events | 🔶 |
| `/api/public/events/:slug` | GET | Single event detail | `Event` | Event detail | 🔶 |
| `/api/public/posts` | GET | Published blog posts | `Post[]` | Blog | 🔶 |
| `/api/public/posts/:slug` | GET | Single post | `Post` | Blog detail | 🔶 |
| `/api/public/members` | GET | Members / speakers | `Member[]` | Members/speakers | 🔶 |
| `/api/public/testimonials` | GET | Published testimonials | `Testimonial[]` | Community | 🔶 |
| `/api/public/community-features` | GET | "What you get" feature cards | `CommunityFeature[]` | Community | 🔶 |
| `/api/public/faq` | GET | FAQ entries | `FAQ[]` | Contact | 🔶 |
| `/api/public/social-links` | GET | Social platform links | `SocialLink[]` | header/community/contact/footer | 🔶 |
| `/api/public/sponsors` | GET | Sponsors / partners | `Sponsor[]` | Sponsors | 🔶 |
| `/api/public/inquiry-types` | GET | Contact-form inquiry options | `InquiryType[]` | Contact form | 🔶 |
| `/api/public/contact` | POST | Receive a contact submission | `{ ok: true }` | Contact form | 🔶 |

### Admin API (authenticated, read/write)
_Full CRUD over **every** content type above — including `SiteConfig`/theme and the per-section copy blocks — plus publish/unpublish, reorder, media upload (Supabase Storage), and reviewing/handling contact submissions. Namespaced under `/api/admin/*`, gated by auth, **never** exposed on the public surface. Detailed once the admin UI is built._ 🔶

---

## Data Models

_Source-of-truth models live in the DB; map to public DTOs before serving. All 🔶 — to be finalised when the schema is designed. Fields mirror the community website's content sections (see that repo's view models)._

**Global / site config (the "everything editable" backbone):**
- **SiteConfig** 🔶 — singleton: `id, brandName, logoAssetId, faviconAssetId, seoTitleDefault, seoDescriptionDefault, openGraph, contactEmail, contactLocation, updatedAt`.
- **ThemeConfig** 🔶 — admin-editable design tokens: `id, colors (json: brandPrimary, brandSecondary, …), background, fonts`. Served so the website applies them via CSS variables — colour/background changes need no deploy.
- **NavLink** 🔶 — `id, label, href, order, location (header|footer)`.
- **SectionBlock** 🔶 — editable copy per home-page section: `id, key (hero|about|events|community|contact|…), heading, subheading, body?, cta (label/href)?, stats? (json), order, status`.
- **MediaAsset** 🔶 — `id, url, alt, kind (logo|background|cover|avatar|…), uploadedAt` (Supabase Storage object).

**Content collections:**
- **Event** 🔶 — `id, title, slug, description, type (Workshop|Seminar|Meetup|…), startsAt, endsAt, venue, speaker(s), coverImage?, registrationUrl?, status (draft|published), attendees? (past), createdAt, updatedAt`. Upcoming vs. past derived from `startsAt`.
- **Member / Speaker** 🔶 — `id, name, role, bio?, avatar?, socials[], status, order`.
- **Post (Blog)** 🔶 — `id, title, slug, excerpt, body, coverImage?, author, publishedAt, status`.
- **Testimonial** 🔶 — `id, name, role, content, avatar?, status, order`.
- **CommunityFeature** 🔶 — `id, icon, title, description, order, status`.
- **FAQ** 🔶 — `id, question, answer, order, status`.
- **Sponsor / Partner** 🔶 — `id, name, logo, url, tier?, order`.
- **SocialLink** 🔶 — `id, platform, label, url, order` (Telegram, WhatsApp, LinkedIn, GitHub, Meetup, Luma, Twitter/X).
- **InquiryType** 🔶 — `id, value, label, order` (contact-form select options).
- **ContactSubmission** 🔶 — `id, name, email, type, message, createdAt, handled` (write target of `POST /contact`).

**Auth:**
- **AdminUser** 🔶 — managed by Supabase Auth (likely); app-side `role` for authorization. Never exposed publicly.

> Keep DB models distinct from public DTOs — e.g. never expose `status: draft` rows or internal fields on the public surface; only `published` content goes out.

---

## State Ownership

- **Server state (source of truth = this app's DB):** all community content + submissions.
- **Admin client state (ephemeral UI):** form state, modals, table filters/pagination, optimistic updates.
- **URL state:** admin list filters, selected record, pagination.
- **Local persistence:** admin session/token per the chosen auth.

---

## Auth Flow

🔶 **Not finalised** ("we'll decide exactly how"). Likely direction given the stack:
- **Admin auth:** **Supabase Auth** (likely) — Supabase-managed sessions; admin routes + admin API gated; app-side `role` for authorization (RLS on Supabase tables where it fits).
- **Public API:** no end-user auth; optional read-key; protected by CORS allow-list + rate limiting rather than user identity.
- **Logout semantics / token lifetime / refresh:** TBD with the chosen approach.
- **Protected route convention:** middleware guards `(admin)` routes and `/api/admin/*`; public surface is open/read-keyed.

---

## Error Contract

🔶 _Proposed shape (lock it early so both the admin UI and the website handle errors consistently):_
- **Error response shape:** `{ error: { code, message, details? }, requestId }`.
- **HTTP status convention:** `400` validation, `401/403` auth, `404` not-found, `409` conflict, `429` rate-limited, `500` unexpected.
- **Public surface:** never leak stack traces or internal details; generic messages + `requestId`.
- **Admin UI handling:** toast for transient errors, inline for validation, boundary for unexpected.
- **Correlation:** include `requestId` in every response and log line.

---

## Key Design Decisions

_What was decided, alternatives, why. Tag: [FE] / [BE] / [CONTRACT] / [INFRA] / [BOTH]._

- **[BOTH] Single Next.js app owns admin UI + API + DB access** 🔶 — simplest to ship for an early-stage community tool; revisit a standalone backend only if the API outgrows it. (Signal: the committed `.gitignore` is Next.js-shaped.)
- **[BE] Supabase as the data platform ✅** — managed Postgres + Storage (and likely Auth) in one. Chosen over self-managed Postgres for speed of setup and batteries-included Auth/Storage. (Auth approach not yet finalised.)
- **[CONTRACT] Two separate API surfaces (`public` read-only vs `admin` read/write) ✅** — keeps the website's lifeline stable and small while admin features evolve freely.
- **[CONTRACT] Everything is editable — full CMS model ✅** — the website carries no hard-coded content; this app owns global config, theme/background, per-section copy, nav, SEO, and every collection. The data model and public API are designed around that (singletons for config/theme/copy + collections for the rest).
- _More added as the stack is approved._

---

## Environment Variables

_Never commit real values. Mark which surface consumes each._

### Backend / server
| Variable | Purpose | Required | Default |
| -------- | ------- | -------- | ------- |
| `NEXT_PUBLIC_SUPABASE_URL` 🔶 | Supabase project URL | yes | — |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` 🔶 | Supabase anon/public key (RLS-gated client access) | yes | — |
| `SUPABASE_SERVICE_ROLE_KEY` 🔶 | Server-only privileged key for admin writes — **never** expose to a browser | yes | — |
| `DATABASE_URL` 🔶 | Direct Postgres connection (only if using Drizzle/migrations outside Supabase tooling) | if used | — |
| `PUBLIC_CORS_ORIGINS` 🔶 | Allow-listed origins for the public API (the website) | yes | — |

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
| **community_website** | — (it consumes *this* app) | Renders content from the public API | CORS allow-list / read-key | this app's job: keep the public contract stable |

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

🔶 _To be written once scaffolded. Expected shape:_
```bash
pnpm install
# set up .env (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY,
#              SUPABASE_SERVICE_ROLE_KEY, PUBLIC_CORS_ORIGINS, …)
supabase start         # local Supabase (DB/Auth/Storage) — or use a hosted project
supabase db push       # apply migrations / schema
pnpm dev               # admin UI + API (port 3001, distinct from the website's 3000)
```
- The community website points `NEXT_PUBLIC_API_BASE_URL` at this app's public API base. Agree and document the dev port/URL so both repos line up.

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

## Technical Debt

- [ ] **[INFRA]** Repo is unscaffolded — stack/DB/auth all pending Bootstrap approval.

---

## Known Bugs

- [ ] _None yet (no code)._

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
