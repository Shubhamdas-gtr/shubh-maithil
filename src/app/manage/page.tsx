import { getProducts, getStoreSettings } from "@/lib/supabase/queries";
import { ManageClient } from "@/components/ManageClient";

export default async function ManagePage() {
  const [products, settings] = await Promise.all([getProducts(), getStoreSettings()]);
  return <ManageClient initialProducts={products} initialSettings={settings} />;
}
