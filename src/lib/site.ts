/**
 * Canonical origin for metadata, robots and the sitemap.
 *
 * Set SITE_URL in the Worker vars (and in .env.local for local builds) when a
 * custom domain replaces the workers.dev hostname. The fallback keeps builds
 * working without any environment configuration.
 */
export const SITE_URL = (
  process.env.SITE_URL ??
  "https://shubh-maithil.shubh-maithil-shop.workers.dev"
).replace(/\/+$/, "");
