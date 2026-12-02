import type { MetadataRoute } from "next";
import { getProducts } from "@/lib/supabase/queries";
import { SITE_URL } from "@/lib/site";

/**
 * The storefront sitemap. `/login` and `/manage` are deliberately absent:
 * they are owner-only surfaces and both carry a noindex directive.
 *
 * Product rows are read at build time and refreshed hourly. An admin write
 * also purges this path through /api/revalidate, so a new product does not
 * have to wait for the hourly window.
 */
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await getProducts();

  return [
    {
      url: `${SITE_URL}/`,
      changeFrequency: "weekly",
      priority: 1,
    },
    ...products.map((product) => ({
      url: `${SITE_URL}/products/${encodeURIComponent(product.slug)}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
