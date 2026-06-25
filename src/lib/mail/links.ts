/** URLs for the hosted public pages (join / confirm / unsubscribe / preferences). */

export function appBaseUrl(): string {
  // Email links (confirm/unsubscribe/preferences) must be absolute + reachable. Override
  // with APP_BASE_URL; if unset, default to the deployed admin in prod, localhost in dev.
  const fallback = process.env.NODE_ENV === "production" ? "https://admin.pyindore.com" : "http://localhost:3001";
  return (process.env.APP_BASE_URL || fallback).replace(/\/+$/, "");
}

export const joinUrl = () => `${appBaseUrl()}/join`;
export const confirmUrl = (token: string) => `${appBaseUrl()}/subscribe/confirm?token=${encodeURIComponent(token)}`;
export const unsubscribeUrl = (token: string) => `${appBaseUrl()}/unsubscribe?token=${encodeURIComponent(token)}`;
export const preferencesUrl = (token: string) => `${appBaseUrl()}/preferences?token=${encodeURIComponent(token)}`;
/** One-click target for the RFC 8058 List-Unsubscribe-Post header (handles POST). */
export const unsubscribePostUrl = (token: string) =>
  `${appBaseUrl()}/api/v1/public/unsubscribe?token=${encodeURIComponent(token)}`;
