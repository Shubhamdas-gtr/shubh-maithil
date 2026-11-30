import { NextResponse } from "next/server";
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
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: isAdmin, error } = await supabase.rpc("is_admin");
  if (error || !isAdmin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !secret) {
    return NextResponse.json({ error: "Cloudinary is not configured" }, { status: 500 });
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = "shubh-maithil/products";
  const value = `folder=${folder}&timestamp=${timestamp}${secret}`;
  const hash = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(value));
  const signature = Array.from(new Uint8Array(hash), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");

  return NextResponse.json({ signature, timestamp, cloudName, apiKey, folder });
}
