import type { Product } from "./types";

/** Format a number as BDT (৳). */
export function taka(n: number): string {
  return `৳${Number(n).toLocaleString("en-BD", { maximumFractionDigits: 0 })}`;
}

/** The price a customer actually pays (sale price when discounted). */
export function effectivePrice(p: Pick<Product, "price" | "sale_price">): number {
  return p.sale_price != null && p.sale_price < p.price ? p.sale_price : p.price;
}

/** Discount percentage (rounded) or null when not on sale. */
export function discountPct(
  p: Pick<Product, "price" | "sale_price">
): number | null {
  if (p.sale_price == null || p.sale_price >= p.price || p.price === 0) return null;
  return Math.round(((p.price - p.sale_price) / p.price) * 100);
}

/** Time-of-day greeting. */
export function greeting(d = new Date()): string {
  const h = d.getHours();
  if (h < 12) return "Morning";
  if (h < 17) return "Afternoon";
  return "Evening";
}
