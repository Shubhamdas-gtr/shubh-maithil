import { NextResponse } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";

/**
 * Current product rows for the ids in a customer's cart.
 *
 * The cart lives in sessionStorage and stores a full snapshot of each product,
 * so its prices and stock go stale as soon as the owner edits something in
 * /manage. CartDrawer calls this on open and re-bases its items on the result,
 * before the WhatsApp message is built.
 *
 * Public by design — these are the same rows anyone can read on the
 * storefront. Going through a route handler rather than the browser Supabase
 * client keeps @supabase/supabase-js out of the storefront bundle and keeps
 * all storefront reads on the cookie-free server client.
 */
export const dynamic = "force-dynamic";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const MAX_IDS = 100;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const ids = [
    ...new Set(searchParams.getAll("id").filter((id) => UUID_PATTERN.test(id))),
  ].slice(0, MAX_IDS);

  if (ids.length === 0) {
    return NextResponse.json(
      { products: [] },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .in("id", ids);

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(
    { products: data },
    // Never let a browser or CDN replay a stale price.
    { headers: { "Cache-Control": "no-store" } }
  );
}
