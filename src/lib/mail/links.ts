/** URLs for the hosted public pages (join / confirm / unsubscribe / preferences). */

export function appBaseUrl(): string {
  return (process.env.APP_BASE_URL || "http://localhost:3001").replace(/\/+$/, "");
}

export const joinUrl = () => `${appBaseUrl()}/join`;
export const confirmUrl = (token: string) => `${appBaseUrl()}/subscribe/confirm?token=${encodeURIComponent(token)}`;
export const unsubscribeUrl = (token: string) => `${appBaseUrl()}/unsubscribe?token=${encodeURIComponent(token)}`;
export const preferencesUrl = (token: string) => `${appBaseUrl()}/preferences?token=${encodeURIComponent(token)}`;
/** One-click target for the RFC 8058 List-Unsubscribe-Post header (handles POST). */
export const unsubscribePostUrl = (token: string) =>
  `${appBaseUrl()}/api/v1/public/unsubscribe?token=${encodeURIComponent(token)}`;
