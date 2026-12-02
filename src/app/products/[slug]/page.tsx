import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { ProductActions } from "@/components/ProductActions";
import { getCategoryMeta } from "@/lib/catalog-meta";
import { cloudinaryImageUrl } from "@/lib/cloudinary";
import { formatCurrency } from "@/lib/format";
import {
  getProductBySlug,
  getProducts,
  getStoreSettings,
} from "@/lib/supabase/queries";
import { resolveWhatsAppNumber } from "@/lib/whatsapp";

// Staleness ceiling for edits made directly in the Supabase dashboard, which
// bypass /manage and therefore never call /api/revalidate.
export const revalidate = 300;

/**
 * Prerender one page per known product at build time.
 *
 * Without this the route has no params to render at build and Next classifies
 * it as fully dynamic, which makes `revalidate` above do nothing. `dynamicParams`
 * stays at its default (true), so products added after a deploy still render on
 * demand and are cached for `revalidate` seconds.
 */
export async function generateStaticParams() {
  const products = await getProducts();
  return products.map((product) => ({ slug: product.slug }));
}

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    return { title: "Product not found | Shubh Maithil" };
  }

  const description =
    product.description ?? getCategoryMeta(product.category).description;

  return {
    title: `${product.name} | Shubh Maithil`,
    description,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      title: product.name,
      description,
      type: "website",
      locale: "en_IN",
      siteName: "Shubh Maithil",
      url: `/products/${product.slug}`,
      images: product.image_url ? [{ url: product.image_url }] : undefined,
    },
  };
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const [product, settings] = await Promise.all([
    getProductBySlug(slug),
    getStoreSettings(),
  ]);

  if (!product) {
    notFound();
  }

  const meta = getCategoryMeta(product.category);
  const imageUrl = cloudinaryImageUrl(product.image_url, 1200);
  const storeName = settings?.store_name ?? "Shubh Maithil";
  const phone = resolveWhatsAppNumber(settings?.whatsapp_number ?? "");
  const askUrl = phone
    ? `https://wa.me/${phone}?text=${encodeURIComponent(
        `Namaste ${storeName}! I have a question about ${product.name}.`
      )}`
    : null;

  return (
    <article className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-5 sm:py-14">
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 font-viga text-[11px] uppercase tracking-[0.18em] text-[#19221f]/60"
      >
        <Link
          href="/#catalog"
          className="inline-flex min-h-11 items-center gap-1.5 transition hover:text-[#b63725]"
        >
          <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
          Shop
        </Link>
        <span aria-hidden="true">/</span>
        <span className="truncate text-[#19221f]">{product.category}</span>
      </nav>

      <div className="mt-4 grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14">
        <div
          className={`relative aspect-[4/5] overflow-hidden border border-[#19221f]/10 sm:aspect-square lg:aspect-[4/5] ${meta.placeholderClassName}`}
        >
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={product.name}
              fill
              priority
              sizes="(min-width: 1024px) 55vw, 100vw"
              className="object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-center">
              <span className="font-viga text-[10px] uppercase tracking-[0.24em] opacity-70">
                Mithila
              </span>
              <span className="font-viga text-lg">{product.category}</span>
            </div>
          )}
          {product.is_featured ? (
            <span className="absolute left-4 top-4 bg-[#fffdf8]/95 px-3 py-1.5 font-viga text-[10px] uppercase tracking-[0.18em] text-[#b63725]">
              Featured
            </span>
          ) : null}
        </div>

        <div className="flex flex-col lg:py-3">
          <p className="font-viga text-[11px] uppercase tracking-[0.22em] text-[#b63725]">
            {product.category}
          </p>
          <h1 className="mt-3 font-viga text-[clamp(2.25rem,4.4vw,3.9rem)] leading-[0.98] tracking-[-0.045em] text-[#19221f]">
            {product.name}
          </h1>
          {product.unit_label ? (
            <p className="mt-2 font-viga text-sm text-[#19221f]/60">
              {product.unit_label}
            </p>
          ) : null}

          <div className="mt-6 flex flex-wrap items-end gap-x-6 gap-y-2 border-y border-[#19221f]/12 py-5">
            <p className="font-viga text-3xl tracking-[-0.03em] text-[#19221f]">
              {formatCurrency(Number(product.price))}
            </p>
            <p
              className={`inline-flex items-center gap-2 font-viga text-xs uppercase tracking-[0.16em] ${
                product.in_stock ? "text-[#2f6b4f]" : "text-[#b63725]"
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${
                  product.in_stock ? "bg-[#2f6b4f]" : "bg-[#b63725]"
                }`}
              />
              {product.in_stock ? "In stock" : "Out of stock"}
            </p>
          </div>

          {product.description ? (
            <p className="mt-6 whitespace-pre-line font-viga text-base leading-7 text-[#19221f]/75">
              {product.description}
            </p>
          ) : null}

          <ProductActions product={product} />

          {askUrl ? (
            <a
              href={askUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex min-h-12 items-center justify-center gap-2 border border-[#19221f]/20 px-5 font-viga text-sm text-[#19221f] transition hover:border-[#19221f]/50 sm:w-auto sm:self-start"
            >
              <MessageCircle aria-hidden="true" className="h-4 w-4" />
              Ask about this product
            </a>
          ) : null}

          <div className="mt-auto pt-8">
            <p className="font-viga text-xs leading-6 text-[#19221f]/55">
              Orders and payment are confirmed on WhatsApp with {storeName}.
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}
