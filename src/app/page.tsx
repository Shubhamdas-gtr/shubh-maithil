import type { Metadata } from "next";
import { CatalogClient } from "@/components/CatalogClient";
import { Hero } from "@/components/Hero";
import { getProducts, getStoreSettings } from "@/lib/supabase/queries";

// KV's free tier allows 1,000 writes/day. A 5-minute ceiling keeps the home
// page (and its fetch-cache writes) comfortably inside that budget; admin
// writes still refresh it immediately through /api/revalidate.
export const revalidate = 300;

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const [products, settings] = await Promise.all([
    getProducts(),
    getStoreSettings(),
  ]);

  return (
    <>
      <Hero
        whatsappNumber={settings?.whatsapp_number ?? ""}
        storeName={settings?.store_name}
      />
      <CatalogClient
        products={products}
        whatsappNumber={settings?.whatsapp_number ?? ""}
        storeName={settings?.store_name ?? "Shubh Maithil"}
      />
    </>
  );
}
