"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Star } from "lucide-react";
import { QuantityStepper } from "@/components/QuantityStepper";
import { getCategoryMeta } from "@/lib/catalog-meta";
import { cloudinaryImageUrl } from "@/lib/cloudinary";
import { formatCurrency } from "@/lib/format";
import { useCartStore } from "@/store/cart";
import type { Product } from "@/types/database";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const addItem = useCartStore((state) => state.addItem);
  const incrementItem = useCartStore((state) => state.incrementItem);
  const decrementItem = useCartStore((state) => state.decrementItem);
  const quantity = useCartStore(
    (state) =>
      state.items.find((item) => item.id === product.id)?.quantity ?? 0
  );
  const [mounted, setMounted] = useState(false);
  const meta = getCategoryMeta(product.category);
  const imageUrl = cloudinaryImageUrl(product.image_url, 800);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <article className="group flex h-full flex-col overflow-hidden border border-[#19221f]/12 bg-[#fffdf8] transition duration-300 hover:-translate-y-1 hover:shadow-[0_16px_32px_rgb(25_34_31/9%)]">
      <div
        className={`relative aspect-[5/4] w-full overflow-hidden sm:aspect-[4/3] ${meta.placeholderClassName}`}
      >
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={product.name}
            fill
            sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1 border-b border-stone-200/60 p-4 text-center">
            <span className="font-viga text-[10px] uppercase tracking-[0.2em] opacity-70">
              Mithila
            </span>
            <span className="font-viga text-sm">{product.category}</span>
          </div>
        )}
        {product.is_featured ? (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 bg-[#fffdf8]/95 px-2 py-1 font-viga text-[10px] uppercase tracking-[0.16em] text-[#b63725] shadow-sm">
            <Star
              aria-hidden="true"
              className="h-3 w-3 fill-[#e9b949] text-[#e9b949]"
            />
            Featured
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4 sm:p-5">
        <span
          className={`w-fit px-2 py-1 font-viga text-[10px] uppercase tracking-[0.14em] ${meta.badgeClassName}`}
        >
          {product.category}
        </span>
        <Link
          href={`/products/${product.slug}`}
          className="inline-flex min-h-11 items-center font-viga text-lg leading-tight tracking-[-0.03em] text-[#19221f] transition hover:text-[#b63725]"
        >
          {product.name}
        </Link>
        {product.unit_label ? (
          <p className="font-viga text-xs text-stone-500">{product.unit_label}</p>
        ) : null}
        <p className="mt-1 font-viga text-base text-[#b63725]">
          {formatCurrency(Number(product.price))}
        </p>
        <p
          className={`font-viga text-xs ${
            product.in_stock ? "text-[#2f6b4f]" : "text-[#b63725]"
          }`}
        >
          {product.in_stock ? "In Stock" : "Out of Stock"}
        </p>
        {mounted && quantity > 0 ? (
          <QuantityStepper
            quantity={quantity}
            onIncrement={() => incrementItem(product.id)}
            onDecrement={() => decrementItem(product.id)}
            incrementDisabled={!product.in_stock}
            decrementLabel={
              quantity === 1
                ? `Remove ${product.name} from cart`
                : `Decrease ${product.name} quantity`
            }
            incrementLabel={`Increase ${product.name} quantity`}
            className="mt-auto w-full"
          />
        ) : (
          <button
            type="button"
            disabled={!product.in_stock}
            onClick={() => addItem(product)}
            className="mt-auto min-h-11 bg-[#19221f] px-3 font-viga text-sm text-[#fff7e8] transition hover:bg-[#d85236] disabled:cursor-not-allowed disabled:bg-stone-300"
          >
            {product.in_stock ? "Add to Cart" : "Out of Stock"}
          </button>
        )}
      </div>
    </article>
  );
}
