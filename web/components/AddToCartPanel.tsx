"use client";

import { useState } from "react";
import type { Product } from "@/lib/types";
import { effectivePrice, taka } from "@/lib/format";
import { useCart } from "./cart/CartProvider";
import { MinusIcon, PlusIcon } from "./icons";

export default function AddToCartPanel({ product }: { product: Product }) {
  const { add, qtyOf } = useCart();
  const inCart = qtyOf(product.id);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const price = effectivePrice(product);

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-app border-t border-black/5 bg-white p-4 md:static md:max-w-none md:border-0 md:bg-transparent md:p-0">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 rounded-full bg-cream p-1">
          <button
            aria-label="Decrease"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-ink shadow-sm"
          >
            <MinusIcon width={16} height={16} />
          </button>
          <span className="min-w-6 text-center font-bold text-ink">{qty}</span>
          <button
            aria-label="Increase"
            onClick={() => setQty((q) => q + 1)}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-white"
          >
            <PlusIcon width={16} height={16} />
          </button>
        </div>

        <button
          onClick={() => {
            add(product, qty);
            setAdded(true);
            setTimeout(() => setAdded(false), 1500);
          }}
          className="btn-primary flex-1"
        >
          {added ? "Added ✓" : `Add ${qty} · ${taka(price * qty)}`}
        </button>
      </div>
      {inCart > 0 && (
        <p className="mt-2 text-center text-xs text-muted">
          {inCart} already in your cart
        </p>
      )}
    </div>
  );
}
