/**
 * Price formatting for the whole app.
 *
 * `Number.toLocaleString("en-IN")` drops a trailing zero, so ₹99.5 rendered as
 * "99.5" instead of "99.50". Keep whole prices clean (₹600, not ₹600.00) and
 * show exactly two decimals as soon as the value has a fraction.
 */
export function formatPrice(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  const hasFraction = Math.round(safe * 100) % 100 !== 0;

  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function formatCurrency(value: number): string {
  return `₹${formatPrice(value)}`;
}
