/**
 * Lightweight auth-flag cookie used only by the Next.js middleware to route
 * users between /admin and /admin/login. Real API security is enforced by
 * Medusa via the JWT stored by the admin SDK.
 *
 * Kept in its own module (no js-sdk import) so the edge middleware bundle
 * stays minimal.
 */
export const ADMIN_AUTH_COOKIE = "ube_admin_auth";
