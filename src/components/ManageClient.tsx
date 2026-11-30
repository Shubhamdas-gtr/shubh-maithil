"use client";

import { ChangeEvent, FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@/lib/supabase/client";
import { CATEGORY_ORDER } from "@/lib/catalog-meta";
import { formatCurrency } from "@/lib/format";
import { slugify } from "@/lib/slug";
import { formatIndianPhone } from "@/lib/whatsapp";
import type { Product, ProductInsert, StoreSettings } from "@/types/database";

type ProductForm = Omit<ProductInsert, "price"> & { price: string };
const emptyProduct = (): ProductForm => ({
  name: "", slug: "", category: "", unit_label: "", description: "", price: "",
  image_url: null, in_stock: true, is_featured: false,
});

export function ManageClient({ initialProducts, initialSettings }: {
  initialProducts: Product[];
  initialSettings: StoreSettings | null;
}) {
  const router = useRouter();
  const supabase = createBrowserClient();
  const [products, setProducts] = useState(initialProducts);
  const [settings, setSettings] = useState(initialSettings);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Product | null | "new">(null);
  const [form, setForm] = useState<ProductForm>(emptyProduct);
  const [slugEdited, setSlugEdited] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState("");
  const [settingsPhone, setSettingsPhone] = useState(initialSettings?.whatsapp_number ?? "");

  const categories = useMemo(() => [...new Set(products.map((product) => product.category))].sort(), [products]);
  // Canonical categories first, then any legacy value already stored on a
  // product. Without the second part, editing an old product whose category
  // predates the canonical list would silently rewrite it on save.
  const categoryOptions = useMemo(() => {
    const known = CATEGORY_ORDER as readonly string[];
    return [...known, ...categories.filter((category) => !known.includes(category))];
  }, [categories]);
  const filtered = products.filter((product) =>
    `${product.name} ${product.category} ${product.slug}`.toLowerCase().includes(query.toLowerCase())
  );

  async function revalidate() {
    try {
      const response = await fetch("/api/revalidate", { method: "POST" });

      if (!response.ok) {
        setStatus(
          response.status === 401
            ? "Saved, but your session expired. Sign in again so the storefront refreshes."
            : "Saved, but the storefront cache did not refresh. Reload the shop in a moment to confirm."
        );
      }
    } catch {
      setStatus(
        "Saved, but the storefront cache could not be refreshed. Reload the shop in a moment to confirm."
      );
    }

    router.refresh();
  }

  function openNew() { setEditing("new"); setForm(emptyProduct()); setSlugEdited(false); setStatus(""); }
  function openEdit(product: Product) {
    setEditing(product);
    setForm({ ...product, price: String(product.price) });
    setSlugEdited(true); setStatus("");
  }
  function updateForm<K extends keyof ProductForm>(key: K, value: ProductForm[K]) {
    setForm((current) => {
      const next = { ...current, [key]: value };
      if (key === "name" && !slugEdited) next.slug = slugify(String(value));
      return next;
    });
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setStatus("");
    const name = form.name.trim();
    // A slug that transliterates to nothing (emoji-only name) must still be
    // unique and non-empty. Existing products keep their old slug rather than
    // silently changing URL.
    const existingSlug = editing && editing !== "new" ? editing.slug : null;
    const slug =
      slugify(form.slug) ||
      existingSlug ||
      `product-${Date.now().toString(36)}`;
    const payload = {
      ...form,
      name, slug, category: form.category.trim(),
      unit_label: form.unit_label?.trim() || null, description: form.description?.trim() || null,
      price: Number(form.price),
    };
    const result = editing === "new"
      ? await supabase.from("products").insert(payload).select().single()
      : await supabase.from("products").update(payload).eq("id", editing?.id ?? "").select().single();
    setSaving(false);
    if (result.error) { setStatus(result.error.message); return; }
    setProducts((current) => editing === "new" ? [result.data, ...current] : current.map((product) => product.id === result.data.id ? result.data : product));
    setEditing(null); await revalidate();
  }

  async function toggleStock(product: Product) {
    const { data, error } = await supabase.from("products").update({ in_stock: !product.in_stock }).eq("id", product.id).select().single();
    if (error) return setStatus(error.message);
    setProducts((current) => current.map((item) => item.id === data.id ? data : item)); await revalidate();
  }
  async function deleteProduct(product: Product) {
    if (!window.confirm(`Delete “${product.name}”? This cannot be undone.`)) return;
    const { error } = await supabase.from("products").delete().eq("id", product.id);
    if (error) return setStatus(error.message);
    setProducts((current) => current.filter((item) => item.id !== product.id)); await revalidate();
  }
  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Save the canonical international form, and refuse a value that would
    // silently fall back to the shop number on the storefront.
    const formatted = formatIndianPhone(settingsPhone);
    if (!formatted) {
      setStatus(
        "Enter a valid Indian mobile number, e.g. 98210 35490 or +91 98210 35490."
      );
      return;
    }
    setSaving(true); setStatus("");
    const { data, error } = await supabase.from("store_settings").update({ whatsapp_number: formatted }).eq("id", 1).select().single();
    setSaving(false); if (error) return setStatus(error.message);
    setSettings(data); setSettingsPhone(formatted); setStatus("WhatsApp number saved."); await revalidate();
  }
  async function uploadPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Clear the input straight away so re-selecting the same file still
    // fires a change event. Without this, a failed upload cannot be retried
    // with the same photo.
    event.target.value = "";
    if (!file) return;

    const MAX_BYTES = 10 * 1024 * 1024;
    if (file.size > MAX_BYTES) {
      const mb = (file.size / 1048576).toFixed(1);
      setStatus(`"${file.name}" is ${mb} MB. Cloudinary accepts up to 10 MB per image — please pick a smaller photo.`);
      return;
    }

    setUploading(true);
    setStatus("Preparing upload…");

    try {
      const response = await fetch("/api/cloudinary-sign", { method: "POST" });
      const signed = (await response.json().catch(() => null)) as {
        cloudName: string;
        apiKey: string;
        timestamp: number;
        folder: string;
        signature: string;
        error?: string;
      } | null;

      if (!response.ok) {
        throw new Error(signed?.error ?? `Could not sign the upload (HTTP ${response.status}).`);
      }
      if (!signed) {
        throw new Error("The upload signer returned an unexpected response.");
      }

      const body = new FormData();
      body.append("file", file);
      body.append("api_key", signed.apiKey);
      body.append("timestamp", String(signed.timestamp));
      body.append("folder", signed.folder);
      body.append("signature", signed.signature);

      const upload = await new Promise<{ secure_url: string }>((resolve, reject) => {
        const request = new XMLHttpRequest();
        request.open("POST", `https://api.cloudinary.com/v1_1/${signed.cloudName}/image/upload`);

        request.upload.onprogress = (progress) => {
          if (progress.lengthComputable) {
            setStatus(`Uploading ${Math.round((progress.loaded / progress.total) * 100)}%…`);
          }
        };

        request.onload = () => {
          let payload: unknown = null;
          try {
            payload = JSON.parse(request.responseText);
          } catch {
            payload = null;
          }

          if (request.status >= 200 && request.status < 300) {
            resolve(payload as { secure_url: string });
            return;
          }

          // Cloudinary's own message is the useful part here — "cloud_name
          // mismatch", "Invalid Signature", "File size too large", etc.
          // Showing it beats a generic failure that hides the cause.
          const message =
            (payload as { error?: { message?: string } } | null)?.error?.message ??
            `Cloudinary rejected the upload (HTTP ${request.status}).`;
          reject(new Error(message));
        };

        request.onerror = () =>
          reject(new Error("Could not reach Cloudinary. Check your connection and try again."));

        request.send(body);
      });

      updateForm("image_url", upload.secure_url);
      setStatus("Photo uploaded. Save product to publish it.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Photo upload failed.");
    } finally {
      setUploading(false);
    }
  }
  async function signOut() { await supabase.auth.signOut(); router.replace("/login"); router.refresh(); }

  return <section className="mx-auto w-full max-w-5xl px-4 py-6">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-semibold text-red-800">Private admin area</p><h1 className="text-2xl font-bold text-stone-900">Catalog manager</h1></div><button onClick={signOut} className="min-h-[44px] rounded-lg border border-stone-300 px-4 text-sm font-semibold">Sign out</button></div>
    {status ? <p className="mt-4 rounded-lg bg-amber-100 px-3 py-2 text-sm text-stone-800">{status}</p> : null}
    <div className="mt-6 rounded-2xl border border-amber-200 bg-white p-4"><div className="flex flex-wrap gap-3"><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products" className="min-h-[44px] min-w-0 flex-1 rounded-lg border border-amber-200 px-3"/><button onClick={openNew} className="min-h-[44px] rounded-lg bg-red-900 px-4 font-semibold text-amber-50">Add product</button></div>
      <div className="mt-4 space-y-3">{filtered.map((product) => <article key={product.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 p-3"><div><p className="font-semibold text-stone-900">{product.name}</p><p className="text-sm text-stone-600">{product.category} · {formatCurrency(Number(product.price))}</p></div><div className="flex items-center gap-2"><button onClick={() => toggleStock(product)} className={`min-h-[44px] rounded-lg px-3 text-sm font-semibold ${product.in_stock ? "bg-green-100 text-green-800" : "bg-stone-200 text-stone-700"}`}>{product.in_stock ? "In stock" : "Out of stock"}</button><button onClick={() => openEdit(product)} className="min-h-[44px] rounded-lg border border-amber-300 px-3 text-sm font-semibold">Edit</button><button onClick={() => deleteProduct(product)} className="min-h-[44px] rounded-lg border border-red-200 px-3 text-sm font-semibold text-red-700">Delete</button></div></article>)}</div>
    </div>
    <form onSubmit={saveSettings} className="mt-6 rounded-2xl border border-amber-200 bg-white p-4">
      <h2 className="font-bold text-stone-900">Store settings</h2>
      <label className="mt-3 block text-sm font-medium">
        WhatsApp number
        <input
          required
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={settingsPhone}
          onChange={(event) => setSettingsPhone(event.target.value)}
          placeholder="918210359490"
          className="mt-1 min-h-[44px] w-full rounded-lg border border-amber-200 px-3"
        />
      </label>
      <p className="mt-1 text-xs text-stone-500">
        Indian mobile number. Saved in international form; the storefront uses
        it for every WhatsApp order.
      </p>
      <button disabled={saving} className="mt-3 min-h-[44px] rounded-lg bg-red-900 px-4 font-semibold text-amber-50">Save WhatsApp number</button>
    </form>
    {editing ? <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/40 p-4"><form onSubmit={saveProduct} className="mx-auto my-4 w-full max-w-xl rounded-2xl bg-white p-5 shadow-xl"><div className="flex justify-between gap-3"><h2 className="text-xl font-bold">{editing === "new" ? "Add product" : "Edit product"}</h2><button type="button" onClick={() => setEditing(null)} className="min-h-[44px] px-2">Close</button></div><div className="mt-4 grid gap-3 sm:grid-cols-2"><Field label="Name" value={form.name} onChange={(value) => updateForm("name", value)} required/><Field label="Slug" value={form.slug} onChange={(value) => { setSlugEdited(true); updateForm("slug", value); }} required/><Select label="Category" value={form.category} onChange={(value) => updateForm("category", value)} options={categoryOptions} required/><Field label="Unit label" value={form.unit_label ?? ""} onChange={(value) => updateForm("unit_label", value)} placeholder="500g Pack"/><Field label="Price (INR)" value={form.price} onChange={(value) => updateForm("price", value)} type="number" required/></div><label className="mt-3 block text-sm font-medium">Description<textarea value={form.description ?? ""} onChange={(event) => updateForm("description", event.target.value)} className="mt-1 min-h-24 w-full rounded-lg border border-amber-200 p-3"/></label><div className="mt-3 flex gap-5"><label><input type="checkbox" checked={form.in_stock} onChange={(event) => updateForm("in_stock", event.target.checked)}/> In stock</label><label><input type="checkbox" checked={form.is_featured} onChange={(event) => updateForm("is_featured", event.target.checked)}/> Featured</label></div><label className="mt-4 block text-sm font-medium">Product photo<input type="file" accept="image/*" onChange={uploadPhoto} disabled={uploading} className="mt-1 block w-full text-sm"/></label>{form.image_url ? <div className="mt-3 flex items-center gap-3"><img src={form.image_url} alt="Product preview" className="aspect-square w-32 rounded-lg object-cover"/><button type="button" onClick={() => updateForm("image_url", null)} className="min-h-[44px] rounded-lg border border-red-200 px-3 text-sm font-semibold text-red-700">Remove photo</button></div> : null}<button disabled={saving || uploading} className="mt-5 min-h-[44px] w-full rounded-lg bg-red-900 px-4 font-semibold text-amber-50">{saving ? "Saving…" : "Save product"}</button></form></div> : null}
  </section>;
}

function Field({ label, value, onChange, type = "text", required, placeholder }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean; placeholder?: string }) {
  return <label className="block text-sm font-medium">{label}<input type={type} required={required} min={type === "number" ? "0" : undefined} step={type === "number" ? "0.01" : undefined} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className="mt-1 min-h-[44px] w-full rounded-lg border border-amber-200 px-3"/></label>;
}

function Select({ label, value, onChange, options, required }: { label: string; value: string; onChange: (value: string) => void; options: readonly string[]; required?: boolean }) {
  return <label className="block text-sm font-medium">{label}<select required={required} value={value} onChange={(event) => onChange(event.target.value)} className="mt-1 min-h-[44px] w-full rounded-lg border border-amber-200 bg-white px-3"><option value="" disabled>Select a category</option>{options.map((option) => <option key={option} value={option}>{option}</option>)}</select></label>;
}
