"use client";

import { useEffect, useState } from "react";
import { QuantityStepper } from "@/components/QuantityStepper";
import { useCartStore } from "@/store/cart";
import type { Product } from "@/types/database";

interface ProductActionsProps {
  product: Product;
}

/**
 * Add-to-cart control for the product detail page.
 *
 * Mirrors ProductCard: a plain button until the product is in the cart, then a
 * quantity stepper. The `mounted` guard keeps the server HTML (empty cart) and
 * the first client render in sync, because the persisted sessionStorage cart is
 * rehydrated before React paints.
 */
export function ProductActions({ product }: ProductActionsProps) {
  const addItem = useCartStore((state) => state.addItem);
  const incrementItem = useCartStore((state) => state.incrementItem);
  const decrementItem = useCartStore((state) => state.decrementItem);
  const quantity = useCartStore(
    (state) =>
      state.items.find((item) => item.id === product.id)?.quantity ?? 0
  );
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || quantity === 0) {
    return (
      <button
        type="button"
        disabled={!product.in_stock}
        onClick={() => addItem(product)}
        className="mt-6 w-full bg-[#19221f] px-6 py-3 font-viga text-sm text-[#fff7e8] transition hover:bg-[#b63725] disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-600 sm:w-auto"
      >
        {product.in_stock ? "Add to Cart" : "Out of Stock"}
      </button>
    );
  }

  return (
    <div className="mt-6">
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
        className="w-full sm:w-44"
      />
    </div>
  );
}
