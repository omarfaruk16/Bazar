// Shared coupon evaluation used by the cart. Tries the backend API first
// (authoritative), then falls back to a small local table so the cart works
// before the Express server / DB are wired up.
import type { CartLine } from "./types";

export type CouponResult = {
  ok: boolean;
  code?: string;
  discount: number;
  freeShipping?: boolean;
  message: string;
};

const demoCoupons = [
  { code: "WELCOME10", type: "percent", value: 10, min: 200, cap: 100 },
  { code: "FREESHIP", type: "free_shipping", value: 0, min: 300, cap: null },
  { code: "SAVE50", type: "fixed", value: 50, min: 400, cap: null },
];

export function applyDemoCoupon(code: string, subtotal: number): CouponResult {
  const c = demoCoupons.find((x) => x.code === code.trim().toUpperCase());
  if (!c) return { ok: false, discount: 0, message: "Invalid coupon code." };
  if (subtotal < c.min)
    return { ok: false, discount: 0, message: `Spend ৳${c.min} to use ${c.code}.` };

  if (c.type === "free_shipping")
    return { ok: true, code: c.code, discount: 0, freeShipping: true, message: "Free delivery applied!" };

  let discount = c.type === "percent" ? (subtotal * c.value) / 100 : c.value;
  if (c.cap) discount = Math.min(discount, c.cap);
  return { ok: true, code: c.code, discount: Math.round(discount), message: `${c.code} applied!` };
}

export async function validateCoupon(
  code: string,
  subtotal: number,
  lines: CartLine[]
): Promise<CouponResult> {
  try {
    const res = await fetch("/api/backend/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, subtotal, items: lines }),
    });
    if (res.ok) return (await res.json()) as CouponResult;
  } catch {
    /* backend not running — fall through to demo */
  }
  return applyDemoCoupon(code, subtotal);
}
