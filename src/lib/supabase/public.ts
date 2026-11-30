import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

/**
 * Cookie-free Supabase client for every storefront read.
 *
 * This module must never import `next/headers`. A `cookies()` call anywhere in
 * a render tree forces the whole route to render dynamically, which silently
 * disables `revalidate` and turns `/api/revalidate` into a no-op. The
 * storefront is anonymous by design — RLS grants SELECT on `products` and
 * `store_settings` to everyone — so no session is needed to read it.
 *
 * Use `./server.ts` (cookie-backed) only for auth checks: `/manage`, `/login`
 * and the admin API routes. Use `./client.ts` for browser writes.
 *
 * Read through `./queries.ts` rather than calling this directly, so repeated
 * reads inside one render are deduplicated by React `cache()`.
 */
let client: SupabaseClient<Database> | undefined;

export function createPublicClient(): SupabaseClient<Database> {
  if (client) return client;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Supabase is not configured: NEXT_PUBLIC_SUPABASE_URL and " +
        "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY must both be set."
    );
  }

  client = createClient<Database>(url, key, {
    auth: {
      // Nothing on the storefront is signed in, and this client is shared by
      // every request in the process. Persisting a session here would leak one
      // visitor's identity into another's render.
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  return client;
}
