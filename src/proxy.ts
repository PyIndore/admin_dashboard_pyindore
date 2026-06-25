import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/admin/constants";

/**
 * Gates the admin UI: redirect to /login when the session cookie is absent.
 * Authoritative verification happens server-side in `requireSession()`.
 *
 * (Next 16 renamed the `middleware` convention to `proxy`.)
 *
 * The matcher EXCLUDES `/api/*` (the public + admin API must stay reachable for
 * the website + Swagger), `/api-docs`, `/api-tester.html` (start with `api`),
 * `/login`, the public mailing pages (`/join`, `/subscribe`, `/unsubscribe`,
 * `/preferences`), `/_next`, and any file with an extension.
 */
export default function proxy(req: NextRequest) {
  if (req.cookies.has(SESSION_COOKIE)) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.searchParams.set("from", req.nextUrl.pathname);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!api|_next|login|join|subscribe|unsubscribe|preferences|.*\\..*).*)"],
};
