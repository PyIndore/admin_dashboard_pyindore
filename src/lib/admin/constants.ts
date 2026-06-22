/** Auth constants — no Node APIs, safe to import from Edge (proxy). */
export const SESSION_COOKIE = "admin_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

/** Short-lived cookie set after the password step, consumed by the code step. */
export const PENDING_COOKIE = "admin_login_pending";
export const PENDING_MAX_AGE = 60 * 10; // 10 minutes

/** Emailed login code. */
export const CODE_TTL_MS = 10 * 60 * 1000; // 10 minutes
export const CODE_MAX_ATTEMPTS = 6;
