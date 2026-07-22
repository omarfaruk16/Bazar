"use client";

import Link from "next/link";
import { useCart } from "./cart/CartProvider";
import { taka } from "@/lib/format";
import { BagIcon } from "./icons";

/** Floating "view cart" bar — mobile only, sits above the bottom nav. */
export default function CartBar() {
  const { count, subtotal } = useCart();
  if (count === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-16 z-40 mx-auto max-w-app px-4 md:hidden">
      <Link
        href="/cart"
        className="pointer-events-auto flex items-center justify-between rounded-2xl bg-primary px-5 py-3.5 text-white shadow-float"
      >
        <span className="flex items-center gap-2 text-sm font-semibold">
          <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-white/25 px-1.5 text-xs">
            {count}
          </span>
          View cart
        </span>
        <span className="text-sm font-bold">{taka(subtotal)}</span>
      </Link>
    </div>
  );
}
