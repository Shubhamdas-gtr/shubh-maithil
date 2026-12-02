import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";
import doQueue from "@opennextjs/cloudflare/overrides/queue/do-queue";
import d1NextTagCache from "@opennextjs/cloudflare/overrides/tag-cache/d1-next-tag-cache";

/**
 * Cloudflare Workers Free configuration.
 *
 * R2 would be the stronger incremental cache, but creating an R2 bucket
 * requires enabling the R2 subscription with a payment method even for free
 * usage. KV and D1 both have a no-card free tier, so this deployment uses:
 *
 * - KV (`NEXT_INC_CACHE_KV`) for ISR pages and fetch cache entries.
 * - D1 (`NEXT_TAG_CACHE_D1`) for `revalidatePath` / `revalidateTag` state.
 * - A Durable Object (`NEXT_CACHE_DO_QUEUE`) to run and deduplicate
 *   time-based revalidations. Without it OpenNext uses a dummy queue and
 *   every stale page fails with "Dummy queue is not implemented", leaving
 *   the storefront permanently stale.
 *
 * KV's free tier allows 1,000 writes/day. The storefront revalidates every
 * 5 minutes, so a low-traffic shop stays well inside that. If traffic or the
 * catalog grows, move the incremental cache to R2.
 */
export default defineCloudflareConfig({
  incrementalCache: kvIncrementalCache,
  queue: doQueue,
  tagCache: d1NextTagCache,
});
