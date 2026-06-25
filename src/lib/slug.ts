/**
 * Turn a title into a URL-safe slug: lowercase, ASCII-ish, hyphen-separated.
 * Uniqueness is the caller's concern (see the events service).
 */
export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "") // strip accents
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-") // non-alphanumerics -> hyphen
    .replace(/^-+|-+$/g, ""); // trim leading/trailing hyphens
}

/**
 * Derive a unique slug from `source`, appending `-2`, `-3`, … until `isTaken`
 * returns false. Caller supplies the lookup so this stays storage-agnostic.
 */
export async function resolveUniqueSlug(
  source: string,
  isTaken: (slug: string) => Promise<boolean>,
): Promise<string> {
  const base = slugify(source) || "item";
  let candidate = base;
  let suffix = 2;
  while (await isTaken(candidate)) {
    candidate = `${base}-${suffix++}`;
  }
  return candidate;
}
