"use client";

import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/types";
import { discountPct, effectivePrice, taka } from "@/lib/format";
import { useCart } from "./cart/CartProvider";
import { MinusIcon, PlusIcon } from "./icons";

export default function ProductCard({
  product,
  width = "w-36",
}: {
  product: Product;
  width?: string;
}) {
  const { qtyOf, add, setQty } = useCart();
  const qty = qtyOf(product.id);
  const off = discountPct(product);
  const price = effectivePrice(product);

  return (
    <div
      className={`${width} shrink-0 snap-start rounded-2xl bg-white p-2.5 shadow-card`}
    >
      <Link href={`/product/${product.slug}`} className="block">
        <div className="relative mb-2 aspect-square overflow-hidden rounded-xl bg-cream">
          {product.image_url && (
            <Image
              src={product.image_url}
              alt={product.name}
              fill
              sizes="160px"
              className="object-cover"
            />
          )}
          {off != null && (
            <span className="absolute left-1.5 top-1.5 rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-white">
              -{off}%
            </span>
          )}
        </div>
        <p className="line-clamp-2 min-h-[2.5rem] text-[13px] font-medium leading-snug text-ink">
          {product.name}
        </p>
      </Link>

      <div className="mt-1 flex items-end justify-between">
        <div className="leading-tight">
          <span className="text-[15px] font-bold text-ink">{taka(price)}</span>
          {product.unit_label && (
            <span className="ml-0.5 text-[11px] text-muted">/{product.unit_label}</span>
          )}
        </div>

        {qty === 0 ? (
          <button
            aria-label={`Add ${product.name}`}
            onClick={() => add(product)}
            className="add-btn"
          >
            <PlusIcon width={18} height={18} />
          </button>
        ) : (
          <div className="flex items-center gap-1.5 rounded-full bg-primary/10 p-0.5">
            <button
              aria-label="Decrease"
              onClick={() => setQty(product.id, qty - 1)}
              className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-primary"
            >
              <MinusIcon width={14} height={14} />
            </button>
            <span className="min-w-4 text-center text-sm font-bold text-primary">
              {qty}
            </span>
            <button
              aria-label="Increase"
              onClick={() => setQty(product.id, qty + 1)}
              className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-white"
            >
              <PlusIcon width={14} height={14} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
