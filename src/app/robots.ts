import type { MetadataRoute } from "next";

/**
 * Keep the owner surfaces out of search results. The pages themselves also
 * carry `robots: { index: false }`, so a crawler that ignores this file still
 * sees the directive in the HTML.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/manage", "/login"],
      },
    ],
  };
}
