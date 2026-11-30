import { CatalogClient } from "@/components/CatalogClient";
import { Hero } from "@/components/Hero";
import { getProducts, getStoreSettings } from "@/lib/supabase/queries";

export const revalidate = 60;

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
      <CatalogClient products={products} />
    </>
  );
}
