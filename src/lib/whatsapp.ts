import type { CartItem } from "@/types/database";
import { formatPrice } from "@/lib/format";

/**
 * The shop's own WhatsApp number. Used only when `store_settings` is empty or
 * holds something that cannot be parsed, so a misconfigured row can never
 * leave a customer with no way to order. A valid database value always wins.
 */
const FALLBACK_WHATSAPP_NUMBER = "918210359490";

export function formatIndianPhone(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");

  let national: string;

  if (digits.length === 10) {
    national = digits;
  } else if (digits.length === 11 && digits.startsWith("0")) {
    national = digits.slice(1);
  } else if (digits.length === 12 && digits.startsWith("91")) {
    national = digits.slice(2);
  } else {
    return null;
  }

  // Indian mobile numbers start with 6, 7, 8 or 9. Rejecting anything else
  // matters: without this, "12345" would become https://wa.me/12345, a link
  // that silently goes nowhere instead of failing visibly.
  if (!/^[6-9]\d{9}$/.test(national)) {
    return null;
  }

  return `91${national}`;
}

/**
 * Prefer the number saved in /manage; fall back to the shop's own number when
 * that value is missing or unusable. Returns null only if both are invalid.
 */
export function resolveWhatsAppNumber(configured: string): string | null {
  return (
    formatIndianPhone(configured) ??
    formatIndianPhone(FALLBACK_WHATSAPP_NUMBER)
  );
}

export function buildCartWhatsAppMessage(
  items: CartItem[],
  storeName = "Shubh Maithil"
): string {
  const lines = items.map((item, index) => {
    const lineTotal = item.price * item.quantity;
    const unitLabel = item.unit_label ? ` (${item.unit_label})` : "";

    return `${index + 1}. ${item.name}${unitLabel} x ${item.quantity} = ₹${formatPrice(lineTotal)}`;
  });

  const total = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  return [
    `Namaste ${storeName}! I would like to place an order:`,
    ...lines,
    `*Total Amount: ₹${formatPrice(total)}*`,
    "Please share payment details and confirm delivery. Thank you!",
  ].join("\n");
}

export function buildCartWhatsAppUrl(
  whatsappNumber: string,
  items: CartItem[],
  storeName = "Shubh Maithil"
): string | null {
  const phone = resolveWhatsAppNumber(whatsappNumber);

  if (!phone) {
    return null;
  }

  const message = encodeURIComponent(
    buildCartWhatsAppMessage(items, storeName)
  );

  return `https://wa.me/${phone}?text=${message}`;
}
