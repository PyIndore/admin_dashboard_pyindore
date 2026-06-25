/**
 * Config-driven admin for the collection resources (mirrors the backend's
 * generic CRUD). Each resource declares its fields/columns once; generic List
 * and Form components render them. Form values are transformed to the API
 * payload here; the API stays the authoritative validator.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */

export type FieldType =
  | "text"
  | "textarea"
  | "markdown"
  | "url"
  | "image"
  | "number"
  | "select"
  | "boolean"
  | "datetime"
  | "json";

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  nullable?: boolean;
  placeholder?: string;
  hint?: string; // short format example (monospace)
  description?: string; // one-line explanation of what the field controls
  group?: string; // section heading to group fields under
  options?: { value: string; label: string }[];
}

export interface ResourceConfig {
  resource: string; // path segment + API segment
  label: string; // plural
  singular: string;
  columns: { name: string; label: string }[];
  fields: FieldDef[];
  hasOrder?: boolean; // default true
  slug?: boolean; // events/posts
}

const STATUS_FIELD: FieldDef = {
  name: "status",
  label: "Status",
  type: "select",
  options: [
    { value: "draft", label: "Draft" },
    { value: "published", label: "Published" },
  ],
};
const ORDER_FIELD: FieldDef = { name: "order", label: "Order", type: "number", hint: "Lower numbers show first." };

export function formFields(c: ResourceConfig): FieldDef[] {
  // Only label the publishing fields with a group heading when the resource
  // already groups its own fields (events/posts) — keeps simple forms clean.
  const pub = c.fields.some((f) => f.group) ? "Publishing" : undefined;
  const fields = [...c.fields, { ...STATUS_FIELD, group: pub }];
  if (c.hasOrder !== false) fields.push({ ...ORDER_FIELD, group: pub });
  return fields;
}

const pad = (n: number) => String(n).padStart(2, "0");
function isoToLocal(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** API record → form input values (all strings/booleans). */
export function toFormValues(c: ResourceConfig, initial?: Record<string, any>): Record<string, any> {
  const v: Record<string, any> = {};
  for (const f of formFields(c)) {
    const raw = initial?.[f.name];
    switch (f.type) {
      case "boolean":
        v[f.name] = Boolean(raw);
        break;
      case "number":
        v[f.name] = raw == null ? (f.name === "order" ? "0" : "") : String(raw);
        break;
      case "datetime":
        v[f.name] = raw ? isoToLocal(String(raw)) : "";
        break;
      case "json":
        v[f.name] = raw != null ? JSON.stringify(raw, null, 2) : (f.placeholder ?? "[]");
        break;
      case "select":
        // New items default to the first option (e.g. status → "draft") so a save
        // without touching the dropdown doesn't submit an invalid empty value.
        v[f.name] = raw != null ? String(raw) : (f.options?.[0]?.value ?? "");
        break;
      default:
        v[f.name] = raw == null ? "" : String(raw);
    }
  }
  if (c.slug) v.slug = initial?.slug ? String(initial.slug) : "";
  return v;
}

/** Form input values → API payload (typed). Throws on invalid JSON fields. */
export function toPayload(c: ResourceConfig, values: Record<string, any>): Record<string, unknown> {
  const p: Record<string, unknown> = {};
  for (const f of formFields(c)) {
    const val = values[f.name];
    switch (f.type) {
      case "boolean":
        p[f.name] = Boolean(val);
        break;
      case "number":
        if (val === "" || val == null) {
          if (f.nullable) p[f.name] = null;
        } else p[f.name] = Number(val);
        break;
      case "datetime":
        if (val) p[f.name] = new Date(val).toISOString();
        else if (f.nullable) p[f.name] = null;
        break;
      case "json":
        if (val && String(val).trim()) p[f.name] = JSON.parse(val);
        break;
      case "select":
        p[f.name] = val;
        break;
      default: // text, textarea, url
        if (val === "" || val == null) {
          if (f.nullable) p[f.name] = null;
        } else p[f.name] = val;
    }
  }
  if (c.slug && values.slug) p.slug = values.slug;
  return p;
}

// ---------------- resource configs ----------------

const collections: ResourceConfig[] = [
  {
    resource: "testimonials",
    label: "Testimonials",
    singular: "Testimonial",
    columns: [{ name: "name", label: "Name" }, { name: "role", label: "Role" }],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "role", label: "Role", type: "text", required: true },
      { name: "content", label: "Content", type: "textarea", required: true, description: "The quote, in the person's words." },
      { name: "avatarUrl", label: "Avatar", type: "image", nullable: true, description: "Optional profile photo." },
    ],
  },
  {
    resource: "community-features",
    label: "Community Features",
    singular: "Feature",
    columns: [{ name: "icon", label: "Icon" }, { name: "title", label: "Title" }],
    fields: [
      { name: "icon", label: "Icon (emoji)", type: "text", required: true, placeholder: "💬" },
      { name: "title", label: "Title", type: "text", required: true },
      { name: "description", label: "Description", type: "textarea", required: true },
    ],
  },
  {
    resource: "faq",
    label: "FAQ",
    singular: "FAQ",
    columns: [{ name: "question", label: "Question" }],
    fields: [
      { name: "question", label: "Question", type: "text", required: true },
      { name: "answer", label: "Answer", type: "textarea", required: true },
    ],
  },
  {
    resource: "social-links",
    label: "Social Links",
    singular: "Social Link",
    columns: [{ name: "platform", label: "Platform" }, { name: "label", label: "Label" }],
    fields: [
      { name: "platform", label: "Platform key", type: "text", required: true, hint: "e.g. telegram, github" },
      { name: "label", label: "Label", type: "text", required: true },
      { name: "description", label: "Description", type: "text", nullable: true },
      { name: "url", label: "URL", type: "url", required: true },
    ],
  },
  {
    resource: "inquiry-types",
    label: "Inquiry Types",
    singular: "Inquiry Type",
    columns: [{ name: "value", label: "Value" }, { name: "label", label: "Label" }],
    fields: [
      { name: "value", label: "Value (form key)", type: "text", required: true },
      { name: "label", label: "Label", type: "text", required: true },
    ],
  },
  {
    resource: "sponsors",
    label: "Sponsors",
    singular: "Sponsor",
    columns: [{ name: "name", label: "Name" }, { name: "tier", label: "Tier" }],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "logoUrl", label: "Logo", type: "image", nullable: true, description: "Sponsor logo (transparent PNG looks best)." },
      { name: "url", label: "Website URL", type: "url", required: true, description: "Where the logo links to." },
      { name: "tier", label: "Tier", type: "text", nullable: true, placeholder: "gold / silver / …" },
    ],
  },
  {
    resource: "members",
    label: "Members",
    singular: "Member",
    columns: [{ name: "name", label: "Name" }, { name: "role", label: "Role" }],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "role", label: "Role", type: "text", required: true, description: "Title or role in the community." },
      { name: "bio", label: "Bio", type: "textarea", nullable: true },
      { name: "avatarUrl", label: "Avatar", type: "image", nullable: true, description: "Profile photo." },
      {
        name: "socials",
        label: "Socials (JSON)",
        type: "json",
        placeholder: "[]",
        hint: '[{ "platform": "github", "url": "https://…" }]',
      },
    ],
  },
  {
    resource: "posts",
    label: "Posts",
    singular: "Post",
    slug: true,
    columns: [{ name: "title", label: "Title" }, { name: "author", label: "Author" }],
    fields: [
      { name: "title", label: "Title", type: "text", required: true, group: "Basics", description: "The post headline." },
      { name: "author", label: "Author", type: "text", required: true, group: "Basics", description: "Display name of the writer." },
      {
        name: "excerpt",
        label: "Excerpt",
        type: "textarea",
        required: true,
        group: "Basics",
        description: "Short summary shown in listings (plain text, ~1–2 sentences).",
      },
      {
        name: "body",
        label: "Body",
        type: "markdown",
        required: true,
        group: "Content",
        description: "The full article. Markdown supported — headings, lists, links, bold, code.",
      },
      {
        name: "coverImageUrl",
        label: "Cover image",
        type: "image",
        nullable: true,
        group: "Media",
        description: "Header image shown at the top of the post.",
      },
      {
        name: "publishedAt",
        label: "Published at",
        type: "datetime",
        nullable: true,
        group: "Publishing",
        description: "Publication date. Leave blank to fall back to the creation date.",
      },
    ],
  },
  {
    resource: "sections",
    label: "Page Sections",
    singular: "Section",
    columns: [{ name: "key", label: "Key" }, { name: "heading", label: "Heading" }],
    fields: [
      { name: "page", label: "Page", type: "text", placeholder: "home", hint: "Defaults to 'home'." },
      { name: "key", label: "Key", type: "text", required: true, hint: "hero | about | events-intro | community-intro | contact-intro" },
      { name: "eyebrow", label: "Eyebrow", type: "text", nullable: true },
      { name: "heading", label: "Heading", type: "text", nullable: true },
      { name: "subheading", label: "Subheading", type: "textarea", nullable: true },
      { name: "body", label: "Body", type: "textarea", nullable: true },
      { name: "ctas", label: "CTAs (JSON)", type: "json", placeholder: "[]", hint: '[{ "label": "Join", "href": "#community" }]' },
      { name: "items", label: "Items (JSON)", type: "json", placeholder: "[]", hint: '[{ "label": "Free to Join" }]' },
      { name: "data", label: "Data (JSON)", type: "json", placeholder: "{}", hint: "Free-form section data." },
    ],
  },
  {
    resource: "events",
    label: "Events",
    singular: "Event",
    slug: true,
    hasOrder: false,
    columns: [{ name: "title", label: "Title" }, { name: "type", label: "Type" }],
    fields: [
      { name: "title", label: "Title", type: "text", required: true, group: "Basics", description: "Event name, shown as the heading." },
      {
        name: "type",
        label: "Type",
        type: "select",
        required: true,
        group: "Basics",
        description: "Category badge shown on the card.",
        options: ["Workshop", "Seminar", "Meetup", "Talk", "Hackathon"].map((v) => ({ value: v, label: v })),
      },
      {
        name: "description",
        label: "Description",
        type: "markdown",
        required: true,
        group: "Basics",
        description: "Full event details. Markdown supported — headings, lists, links, bold.",
      },
      { name: "startsAt", label: "Starts at", type: "datetime", required: true, group: "When & Where", description: "Date and time the event begins." },
      {
        name: "endsAt",
        label: "Ends at",
        type: "datetime",
        nullable: true,
        group: "When & Where",
        description: "Optional — leave blank for open-ended.",
      },
      { name: "venue", label: "Venue", type: "text", required: true, group: "When & Where", description: "Where it happens, e.g. 'IET DAVV' or 'Online'." },
      { name: "speaker", label: "Speaker", type: "text", nullable: true, group: "When & Where", description: "Optional speaker or host name." },
      {
        name: "coverImageUrl",
        label: "Cover image",
        type: "image",
        nullable: true,
        group: "Links & Media",
        description: "Banner shown on the event card and detail page.",
      },
      {
        name: "registrationUrl",
        label: "Registration link",
        type: "url",
        nullable: true,
        group: "Links & Media",
        description: "Where 'Register Now' points (Meetup, Luma, a form…).",
      },
      {
        name: "attendees",
        label: "Attendees (past events)",
        type: "number",
        nullable: true,
        group: "Links & Media",
        description: "Headcount shown for past events. Leave blank for upcoming ones.",
      },
    ],
  },
];

const byResource = new Map(collections.map((c) => [c.resource, c]));

export function getResourceConfig(resource: string): ResourceConfig | undefined {
  return byResource.get(resource);
}
export const RESOURCES = collections;
