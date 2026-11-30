import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/types/database";

/**
 * Keep the owner session fresh.
 *
 * Supabase rotates refresh tokens. A Server Component cannot write cookies, so
 * without proxy an expired access token turns into a redirect to /login even
 * though the refresh token is still valid. This runs only on the owner
 * surfaces — never on the storefront — so it cannot affect the static
 * rendering or caching of `/` and `/products/[slug]`.
 *
 * Next.js 16 renamed the `middleware` convention to `proxy`; the file and the
 * exported function both use the new name.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Refreshes the session and writes rotated cookies onto the response.
  await supabase.auth.getUser();

  return response;
}

export const config = {
  matcher: ["/manage/:path*", "/api/cloudinary-sign", "/api/revalidate"],
};
