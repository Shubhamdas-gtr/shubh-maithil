"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCartStore } from "@/store/cart";

export function Navbar() {
  const items = useCartStore((state) => state.items);
  const openCart = useCartStore((state) => state.openCart);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const itemCount = mounted
    ? items.reduce((total, item) => total + item.quantity, 0)
    : 0;

  return (
    <header className="sticky top-0 z-40 border-b border-[#19221f]/10 bg-[#fffaf2]/90 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-4 px-4 py-3 sm:px-5 sm:py-4">
        <Link
          href="/"
          lang="hi"
          className="inline-flex min-h-11 items-center font-rozha text-2xl leading-[1.3] tracking-[-0.04em] text-[#19221f] transition hover:text-[#b63725] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b63725]/40 sm:text-3xl"
        >
          शुभ मैथिल भंडार घर
        </Link>
        <div className="flex items-center gap-2 sm:gap-4">
          <Link
            href="/#catalog"
            className="hidden min-h-11 items-center px-2 font-viga text-sm text-[#19221f]/70 transition hover:text-[#b63725] sm:inline-flex"
          >
            Shop
          </Link>
          <button
            type="button"
            onClick={openCart}
            aria-label={`Open cart with ${itemCount} ${
              itemCount === 1 ? "item" : "items"
            }`}
            className="relative inline-flex min-h-11 items-center gap-2 border border-[#19221f]/15 px-3 font-viga text-sm text-[#19221f] transition hover:border-[#19221f]/40"
          >
            <ShoppingBag aria-hidden="true" className="h-4 w-4" />
            <span>Cart</span>
            {itemCount > 0 ? (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#b63725] px-1 font-viga text-xs text-[#fff7e8]">
                {itemCount}
              </span>
            ) : null}
          </button>
        </div>
      </div>
    </header>
  );
}
