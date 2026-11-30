import { cache } from "react";
import { createPublicClient } from "@/lib/supabase/public";
import type { Product, StoreSettings } from "@/types/database";

/**
 * Cached storefront reads over the cookie-free client.
 *
 * `cache()` deduplicates within a single render pass, so the root layout and
 * `/` can both ask for store settings, and `generateMetadata` and the product
 * page can both ask for the same slug, without a second round trip.
 *
 * The cache is per request — it does not survive between requests, so
 * `revalidate` still governs how long a rendered page lives.
 */

export const getProducts = cache(async (): Promise<Product[]> => {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("is_featured", { ascending: false })
    .order("name");

  if (error) throw error;
  return data;
});

export const getProductBySlug = cache(
  async (slug: string): Promise<Product | null> => {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();

    if (error) throw error;
    return data;
  }
);

export const getStoreSettings = cache(
  async (): Promise<StoreSettings | null> => {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("store_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();

    if (error) throw error;
    return data;
  }
);
