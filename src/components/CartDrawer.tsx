"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ClipboardCheck, ClipboardList, MessageCircle, Trash2, X } from "lucide-react";
import { QuantityStepper } from "@/components/QuantityStepper";
import { getCategoryMeta } from "@/lib/catalog-meta";
import { cloudinaryImageUrl } from "@/lib/cloudinary";
import { formatCurrency } from "@/lib/format";
import { buildCartWhatsAppMessage, buildCartWhatsAppUrl } from "@/lib/whatsapp";
import { useCartStore } from "@/store/cart";
import type { Product } from "@/types/database";

interface CartDrawerProps {
  whatsappNumber: string;
  storeName?: string;
}

export function CartDrawer({
  whatsappNumber,
  storeName = "Shubh Maithil",
}: CartDrawerProps) {
  const items = useCartStore((state) => state.items);
  const isOpen = useCartStore((state) => state.isOpen);
  const closeCart = useCartStore((state) => state.closeCart);
  const incrementItem = useCartStore((state) => state.incrementItem);
  const decrementItem = useCartStore((state) => state.decrementItem);
  const removeItem = useCartStore((state) => state.removeItem);
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState(false);
  // Shown only when the browser refuses clipboard access (older Safari, a
  // hardened browser, a non-secure origin). The order list becomes a real
  // textarea the customer can select and copy by hand.
  const [manualCopy, setManualCopy] = useState<string | null>(null);
  // True while the cart is being re-based on current prices. The checkout
  // link stays inert until this settles, so nobody can quote a stale total.
  const [refreshing, setRefreshing] = useState(false);
  const drawerRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keyboard and focus behaviour for a modal drawer: Escape closes it, focus
  // is trapped inside it, the page behind cannot scroll, and focus returns to
  // the button that opened it.
  useEffect(() => {
    if (!isOpen) return;

    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeCart();
        return;
      }

      if (event.key !== "Tab" || !drawerRef.current) return;

      const focusable = Array.from(
        drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );

      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);
    closeButtonRef.current?.focus();

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocusedRef.current?.focus();
    };
  }, [closeCart, isOpen]);

  // Cart items are snapshots taken when the customer pressed "Add to Cart".
  // Prices and stock can change in /manage afterwards, and the WhatsApp
  // message is built from whatever is in the cart — so refresh from the
  // catalog every time the drawer opens, before anything is ordered.
  useEffect(() => {
    if (!isOpen) {
      setNotice("");
      setRefreshing(false);
      return;
    }

    const ids = useCartStore.getState().items.map((item) => item.id);
    if (ids.length === 0) {
      setRefreshing(false);
      return;
    }

    let cancelled = false;
    const controller = new AbortController();
    // Never let a hanging request trap the customer: after five seconds we
    // give up and let them order with the values already on screen.
    const timeout = setTimeout(() => controller.abort(), 5000);

    setRefreshing(true);

    void (async () => {
      try {
        const query = ids
          .map((id) => `id=${encodeURIComponent(id)}`)
          .join("&");
        const response = await fetch(`/api/cart?${query}`, {
          cache: "no-store",
          signal: controller.signal,
        });

        if (cancelled || !response.ok) {
          return;
        }

        const payload = (await response.json()) as { products?: Product[] };

        if (cancelled || !payload.products) {
          return;
        }

        const beforeCount = useCartStore.getState().items.length;
        const changed = useCartStore.getState().syncItems(payload.products);

        if (!changed) {
          return;
        }

        const afterCount = useCartStore.getState().items.length;
        const removed = beforeCount - afterCount;

        setNotice(
          removed === 1
            ? "An item in your cart is no longer available and was removed."
            : removed > 1
              ? `${removed} items in your cart are no longer available and were removed.`
              : "Your cart was updated with the latest prices and availability."
        );
      } catch {
        // A failed refresh must never block checkout. The cart keeps its last
        // known values and the owner confirms the total on WhatsApp.
      } finally {
        clearTimeout(timeout);
        if (!cancelled) {
          setRefreshing(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [isOpen]);

  // Clear a pending "Copied" reset when the drawer goes away.
  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  if (!isOpen) {
    return null;
  }

  const total = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  // resolveWhatsAppNumber prefers the number saved in /manage and falls back
  // to the shop's own number, so checkout survives an empty settings row.
  const checkoutUrl =
    items.length > 0
      ? buildCartWhatsAppUrl(whatsappNumber, items, storeName)
      : null;

  const hasUnavailableItem = items.some((item) => !item.in_stock);

  async function copyOrderList() {
    const text = buildCartWhatsAppMessage(items, storeName);

    const markCopied = () => {
      setCopied(true);
      setManualCopy(null);
      setNotice("Order list copied. You can paste it in any chat.");
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 2500);
    };

    try {
      await navigator.clipboard.writeText(text);
      markCopied();
      return;
    } catch {
      // Older browsers or a denied clipboard permission. Fall back to the
      // hidden textarea trick so the button is never a dead end.
    }

    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "0";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();

    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    document.body.removeChild(textarea);

    if (ok) {
      markCopied();
    } else {
      setManualCopy(text);
      setNotice(
        "Clipboard access is blocked. Your order list is shown below — select it and copy."
      );
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#19221f]/45 backdrop-blur-[2px]">
      <button
        type="button"
        aria-label="Close cart"
        onClick={closeCart}
        className="flex-1 cursor-default"
      />
      <aside
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
        className="flex h-full w-full max-w-md flex-col border-l border-[#19221f]/15 bg-[#fffaf2] shadow-[-24px_0_60px_rgb(25_34_31/18%)]"
      >
        <header className="flex items-center justify-between gap-4 border-b border-[#19221f]/12 px-5 py-4">
          <div>
            <p className="font-viga text-[10px] uppercase tracking-[0.22em] text-[#b63725]">
              {storeName}
            </p>
            <h2
              id="cart-title"
              className="mt-1 font-viga text-2xl tracking-[-0.04em] text-[#19221f]"
            >
              Your cart
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={closeCart}
            aria-label="Close cart"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center border border-[#19221f]/15 text-[#19221f] transition hover:bg-[#f3e6d4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b63725]/40"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </header>

        {notice ? (
          <p
            role="status"
            className="mx-5 mt-4 border border-[#19221f]/12 bg-[#f3e6d4]/70 px-3 py-2 font-viga text-xs leading-5 text-[#19221f]"
          >
            {notice}
          </p>
        ) : null}

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
            <p className="font-viga text-lg text-[#19221f]">
              Your cart is empty.
            </p>
            <p className="font-viga text-sm leading-6 text-[#19221f]/60">
              Add something from the collection and it will appear here.
            </p>
            <Link
              href="/#catalog"
              onClick={closeCart}
              className="mt-2 inline-flex min-h-11 items-center bg-[#19221f] px-5 font-viga text-sm text-[#fff7e8] transition hover:bg-[#b63725]"
            >
              Browse the collection
            </Link>
          </div>
        ) : (
          <ul className="flex-1 divide-y divide-[#19221f]/10 overflow-y-auto overscroll-contain px-5">
            {items.map((item) => {
              const meta = getCategoryMeta(item.category);
              const thumbnail = cloudinaryImageUrl(item.image_url, 160);

              return (
                <li key={item.id} className="py-4">
                  <div className="flex items-start gap-3">
                    <div
                      className={`relative h-16 w-16 shrink-0 overflow-hidden ${meta.placeholderClassName}`}
                    >
                      {thumbnail ? (
                        <Image
                          src={thumbnail}
                          alt=""
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <Link
                            href={`/products/${item.slug}`}
                            onClick={closeCart}
                            className="inline-flex min-h-11 items-center font-viga text-base leading-snug text-[#19221f] underline-offset-2 transition hover:text-[#b63725] hover:underline"
                          >
                            {item.name}
                          </Link>
                          <p className="-mt-1 font-viga text-xs text-[#19221f]/55">
                            {item.unit_label ? `${item.unit_label} · ` : ""}
                            {formatCurrency(Number(item.price))} each
                          </p>
                          {!item.in_stock ? (
                            <p className="mt-1 font-viga text-xs text-[#b63725]">
                              Out of stock — remove to continue
                            </p>
                          ) : null}
                        </div>
                        <p className="shrink-0 font-viga text-sm text-[#19221f]">
                          {formatCurrency(item.price * item.quantity)}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <QuantityStepper
                      quantity={item.quantity}
                      onIncrement={() => incrementItem(item.id)}
                      onDecrement={() => decrementItem(item.id)}
                      incrementDisabled={!item.in_stock}
                      decrementLabel={
                        item.quantity === 1
                          ? `Remove ${item.name} from cart`
                          : `Decrease ${item.name} quantity`
                      }
                      incrementLabel={`Increase ${item.name} quantity`}
                    />
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label={`Remove ${item.name} from cart`}
                      className="inline-flex min-h-11 items-center gap-1.5 px-1 font-viga text-xs text-[#b63725] transition hover:text-[#19221f]"
                    >
                      <Trash2 aria-hidden="true" className="h-4 w-4" />
                      Remove
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <div className="border-t border-[#19221f]/12 bg-[#fffaf2] px-5 pb-5 pt-4">
          <p className="flex items-baseline justify-between font-viga text-lg text-[#19221f]">
            <span>Total</span>
            <span className="text-2xl tracking-[-0.03em]">
              {formatCurrency(total)}
            </span>
          </p>

          {items.length === 0 ? (
            <button
              type="button"
              disabled
              className="mt-3 block min-h-12 w-full bg-stone-300 px-4 font-viga text-sm text-stone-600"
            >
              Order on WhatsApp
            </button>
          ) : hasUnavailableItem ? (
            <p
              role="status"
              className="mt-3 border border-[#b63725]/25 bg-[#b63725]/5 px-3 py-3 text-center font-viga text-sm leading-5 text-[#8f2b1e]"
            >
              Remove the out-of-stock item above to continue. WhatsApp checkout
              is paused so you are not charged for something unavailable.
            </p>
          ) : checkoutUrl ? (
            <a
              href={checkoutUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-disabled={refreshing}
              tabIndex={refreshing ? -1 : undefined}
              onClick={(event) => {
                if (refreshing) {
                  event.preventDefault();
                }
              }}
              className={`mt-3 flex min-h-12 w-full items-center justify-center gap-2 px-4 font-viga text-sm transition ${
                refreshing
                  ? "cursor-wait bg-stone-300 text-stone-600"
                  : "bg-[#19221f] text-[#fff7e8] hover:bg-[#b63725]"
              }`}
            >
              <MessageCircle aria-hidden="true" className="h-4 w-4" />
              {refreshing ? "Checking latest prices…" : "Order on WhatsApp"}
            </a>
          ) : (
            <p
              role="status"
              className="mt-3 border border-[#19221f]/20 bg-[#f3e6d4] px-3 py-3 text-center font-viga text-sm leading-5 text-[#19221f]"
            >
              Checkout is temporarily unavailable while our WhatsApp number is
              updated. Please check back shortly.
            </p>
          )}

          {items.length > 0 ? (
            <button
              type="button"
              onClick={() => void copyOrderList()}
              className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 border border-[#19221f]/20 px-4 font-viga text-xs text-[#19221f] transition hover:border-[#19221f]/50"
            >
              {copied ? (
                <ClipboardCheck aria-hidden="true" className="h-4 w-4" />
              ) : (
                <ClipboardList aria-hidden="true" className="h-4 w-4" />
              )}
              {copied ? "Copied" : "Copy order list"}
            </button>
          ) : null}

          {manualCopy ? (
            <div className="mt-2">
              <label
                htmlFor="manual-order-list"
                className="font-viga text-[11px] uppercase tracking-[0.14em] text-[#19221f]/55"
              >
                Your order list
              </label>
              <textarea
                id="manual-order-list"
                readOnly
                autoFocus
                value={manualCopy}
                rows={6}
                onFocus={(event) => event.currentTarget.select()}
                className="mt-1 max-h-32 w-full resize-none overflow-y-auto border border-[#19221f]/20 bg-[#fffdf8] p-2 font-viga text-xs leading-5 text-[#19221f]"
              />
              <button
                type="button"
                onClick={() => setManualCopy(null)}
                className="inline-flex min-h-11 items-center font-viga text-[11px] text-[#b63725]"
              >
                Hide list
              </button>
            </div>
          ) : null}

          <p className="mt-3 text-center font-viga text-[11px] leading-4 text-[#19221f]/55">
            Payment details are shared on WhatsApp after your order is
            confirmed.
          </p>
        </div>
      </aside>
    </div>
  );
}
