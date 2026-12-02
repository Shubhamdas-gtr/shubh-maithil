"use client";

import { useMemo, useState } from "react";
import { MessageCircle, Search, X } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { CATEGORY_ORDER, getCategoryMeta } from "@/lib/catalog-meta";
import { resolveWhatsAppNumber } from "@/lib/whatsapp";
import type { Product } from "@/types/database";

interface CatalogClientProps {
  products: Product[];
  whatsappNumber?: string;
  storeName?: string;
}

const ALL_CATEGORY = "All";

export function CatalogClient({
  products,
  whatsappNumber = "",
  storeName = "Shubh Maithil",
}: CatalogClientProps) {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>(ALL_CATEGORY);
  const whatsapp = resolveWhatsAppNumber(whatsappNumber);
  const isEmpty = products.length === 0;

  const categories = useMemo(() => {
    const available = new Set(products.map((product) => product.category));
    const ordered = CATEGORY_ORDER.filter((category) =>
      available.has(category)
    );
    const extras = [...available]
      .filter(
        (category) =>
          !(CATEGORY_ORDER as readonly string[]).includes(category)
      )
      .sort((a, b) => a.localeCompare(b));

    return [...ordered, ...extras];
  }, [products]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();

    for (const product of products) {
      counts.set(product.category, (counts.get(product.category) ?? 0) + 1);
    }

    return counts;
  }, [products]);

  const filteredProducts = useMemo(() => {
    // Unicode-aware tokenising: a query in Devanagari must not collapse to an
    // empty term list, because an empty list means "show everything".
    const terms = query.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

    return products.filter((product) => {
      if (
        activeCategory !== ALL_CATEGORY &&
        product.category !== activeCategory
      ) {
        return false;
      }

      if (terms.length === 0) {
        return true;
      }

      const meta = getCategoryMeta(product.category);
      const productHaystack = [
        product.name,
        product.category,
        product.description ?? "",
        product.unit_label ?? "",
      ]
        .join(" ")
        .toLowerCase();
      const categoryHaystack = meta.searchTerms.join(" ").toLowerCase();

      const matchesProduct = terms.every((term) =>
        productHaystack.includes(term)
      );
      const matchesCategory = terms.every((term) =>
        categoryHaystack.includes(term)
      );

      return matchesProduct || matchesCategory;
    });
  }, [activeCategory, products, query]);

  const groupedProducts = useMemo(() => {
    return categories
      .map((category) => ({
        category,
        meta: getCategoryMeta(category),
        products: filteredProducts
          .filter((product) => product.category === category)
          .sort(
            (a, b) =>
              Number(b.is_featured) - Number(a.is_featured) ||
              a.name.localeCompare(b.name)
          ),
      }))
      .filter((section) => section.products.length > 0);
  }, [categories, filteredProducts]);

  const hasFilters =
    query.trim().length > 0 || activeCategory !== ALL_CATEGORY;

  function resetFilters() {
    setQuery("");
    setActiveCategory(ALL_CATEGORY);
  }

  return (
    <section
      id="catalog"
      className="mx-auto w-full max-w-[1440px] scroll-mt-20 px-4 py-14 sm:px-5 sm:py-24"
    >
      <div className="flex flex-col gap-4">
        <div>
          <h2 className="font-viga text-[clamp(2.2rem,4vw,4.25rem)] leading-[0.96] tracking-[-0.055em] text-[#19221f]">
            Things worth keeping close.
          </h2>
          <p className="mt-2 max-w-xl font-viga text-sm leading-6 text-[#19221f]/65">
            {isEmpty ? (
              "The collection is being prepared. Check back soon, or ask us on WhatsApp."
            ) : (
              <>
                {products.length}{" "}
                {products.length === 1 ? "product" : "products"} across{" "}
                {categories.length}{" "}
                {categories.length === 1 ? "category" : "categories"}. Browse
                by category or search the full catalog.
              </>
            )}
          </p>
        </div>
        {!isEmpty ? (
          <>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search the collection..."
                aria-label="Search products"
                className="min-h-12 w-full appearance-none border-b border-[#19221f]/30 bg-transparent py-3 pl-10 pr-12 font-viga text-sm text-[#19221f] outline-none transition focus:border-[#b63725]"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute right-0 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center text-[#19221f]/50 transition hover:text-[#19221f]"
                >
                  <X aria-hidden="true" className="h-4 w-4" />
                </button>
              ) : null}
            </div>
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
              <button
                type="button"
                onClick={() => setActiveCategory(ALL_CATEGORY)}
                aria-pressed={activeCategory === ALL_CATEGORY}
                className={pillClassName(activeCategory === ALL_CATEGORY)}
              >
                All products
                <span className="text-xs opacity-70">{products.length}</span>
              </button>
              {categories.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setActiveCategory(category)}
                  aria-pressed={activeCategory === category}
                  className={pillClassName(activeCategory === category)}
                >
                  {category}
                  <span className="text-xs opacity-70">
                    {categoryCounts.get(category) ?? 0}
                  </span>
                </button>
              ))}
            </div>
          </>
        ) : null}
      </div>

      {!isEmpty ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
          <p
            className="font-viga text-sm text-[#19221f]/60"
            aria-live="polite"
          >
            Showing{" "}
            <span className="text-[#19221f]">
              {filteredProducts.length}
            </span>{" "}
            of {products.length}{" "}
            {products.length === 1 ? "product" : "products"}
          </p>
          {hasFilters ? (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex min-h-11 items-center font-viga text-sm text-[#b63725] underline-offset-2 hover:underline"
            >
              Clear filters
            </button>
          ) : null}
        </div>
      ) : null}

      {isEmpty ? (
        <div className="mt-10 border border-[#19221f]/15 bg-[#fffdf8] px-6 py-14 text-center sm:py-16">
          <p className="font-viga text-[11px] uppercase tracking-[0.22em] text-[#b63725]">
            Opening soon
          </p>
          <p className="mx-auto mt-4 max-w-md font-viga text-[clamp(1.6rem,3vw,2.4rem)] leading-[1.1] tracking-[-0.03em] text-[#19221f]">
            The first pieces are on their way.
          </p>
          <p className="mx-auto mt-3 max-w-md font-viga text-sm leading-6 text-[#19221f]/65">
            The catalog will appear here as the shop opens. Until then, message
            us and we will tell you what is available.
          </p>
          {whatsapp ? (
            <a
              href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(
                `Namaste ${storeName}! I would like to know what is available.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex min-h-12 items-center gap-2 bg-[#19221f] px-6 font-viga text-sm text-[#fff7e8] transition hover:bg-[#b63725]"
            >
              <MessageCircle aria-hidden="true" className="h-4 w-4" />
              Ask on WhatsApp
            </a>
          ) : null}
        </div>
      ) : groupedProducts.length === 0 ? (
        <div className="mt-10 border border-dashed border-[#19221f]/25 bg-[#fffdf8] p-8 text-center">
          <p className="font-viga text-lg text-[#19221f]">No products found</p>
          <p className="mt-1 font-viga text-sm text-[#19221f]/60">
            Try a different search or browse all categories.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 inline-flex min-h-11 items-center bg-[#19221f] px-5 font-viga text-sm text-[#fff7e8] transition hover:bg-[#b63725]"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="mt-8 space-y-10">
          {groupedProducts.map((section, index) => {
            const headingId = `category-heading-${index}`;

            return (
              <section key={section.category} aria-labelledby={headingId}>
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <h3
                      id={headingId}
                      className="font-viga text-2xl tracking-[-0.035em] text-[#19221f]"
                    >
                      {section.category}
                    </h3>
                    <p className="mt-1 max-w-xl font-viga text-sm leading-6 text-[#19221f]/60">
                      {section.meta.description}
                    </p>
                  </div>
                  <span className="border border-[#19221f]/15 px-3 py-1 font-viga text-[11px] uppercase tracking-[0.14em] text-[#19221f]/70">
                    {section.products.length}{" "}
                    {section.products.length === 1 ? "item" : "items"}
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {section.products.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </section>
  );
}

function pillClassName(isActive: boolean): string {
  return [
    "inline-flex min-h-11 shrink-0 items-center gap-2 border px-3 font-viga text-sm transition",
    isActive
      ? "border-[#19221f] bg-[#19221f] text-[#fff7e8]"
      : "border-[#19221f]/15 bg-transparent text-[#19221f] hover:border-[#19221f]/50",
  ].join(" ");
}
