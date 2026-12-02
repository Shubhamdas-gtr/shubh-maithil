import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isSameOriginRequest } from "@/lib/same-origin";
import { createServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Cross-origin requests are not allowed." },
      { status: 403 }
    );
  }

  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const { data: isAdmin, error } = await supabase.rpc("is_admin");

  if (error || !isAdmin) {
    return NextResponse.json(
      { error: "This account is not an approved admin." },
      { status: 403 }
    );
  }

  revalidatePath("/", "layout");
  // The layout purge above refreshes the navbar, footer and cart on every
  // route. Keep the explicit product-route call as well so FR-8's contract is
  // visible here even if the caching strategy changes later.
  revalidatePath("/products/[slug]", "page");
  // A new or removed product changes the sitemap immediately instead of
  // waiting for its hourly revalidation window.
  revalidatePath("/sitemap.xml");

  return NextResponse.json({ ok: true });
}
