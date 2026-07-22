"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/components/cart/CartProvider";
import { taka } from "@/lib/format";
import { validateCoupon, type CouponResult } from "@/lib/coupons";
import PageHeader from "@/components/PageHeader";
import { MinusIcon, PlusIcon, BagIcon } from "@/components/icons";

const DELIVERY_FEE = 40;
const FREE_DELIVERY_OVER = 500;

export default function CartPage() {
  const { lines, subtotal, setQty, remove, clear } = useCart();
  const [code, setCode] = useState("");
  const [coupon, setCoupon] = useState<CouponResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [placed, setPlaced] = useState(false);

  const discount = coupon?.ok ? coupon.discount : 0;
  const baseDelivery = subtotal >= FREE_DELIVERY_OVER ? 0 : DELIVERY_FEE;
  const delivery = coupon?.freeShipping ? 0 : baseDelivery;
  const total = Math.max(0, subtotal - discount) + delivery;

  async function apply() {
    if (!code.trim()) return;
    setBusy(true);
    setCoupon(await validateCoupon(code, subtotal, lines));
    setBusy(false);
  }

  async function placeOrder() {
    // Best-effort: persist the order via the backend, then confirm regardless
    // so the demo flow works even before the DB is connected.
    try {
      const uid = typeof window !== "undefined" ? localStorage.getItem("fc_user_id") : null;
      await fetch("/api/backend/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(uid ? { "x-user-id": uid } : {}),
        },
        body: JSON.stringify({
          items: lines.map((l) => ({
            product_id: l.productId,
            name: l.name,
            unit_price: l.price,
            quantity: l.qty,
          })),
          coupon_code: coupon?.ok ? coupon.code : null,
          discount,
          delivery_fee: delivery,
        }),
      });
    } catch {
      /* ignore — backend/DB may be offline in demo mode */
    }
    setPlaced(true);
    clear();
  }

  if (placed) {
    return (
      <main className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/15 text-3xl">✓</div>
        <h1 className="mt-4 text-xl font-extrabold text-ink">Order placed!</h1>
        <p className="mt-1 text-sm text-muted">Your groceries are on the way.</p>
        <Link href="/orders" className="btn-primary mt-6">View orders</Link>
      </main>
    );
  }

  if (lines.length === 0) {
    return (
      <main>
        <PageHeader title="Your cart" />
        <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white shadow-card">
            <BagIcon width={32} height={32} className="text-muted" />
          </div>
          <p className="mt-4 font-semibold text-ink">Your cart is empty</p>
          <p className="mt-1 text-sm text-muted">Add some fresh items to get started.</p>
          <Link href="/" className="btn-primary mt-6">Start shopping</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="pb-40 md:pb-8">
      <PageHeader title="Your cart" subtitle={`${lines.length} item${lines.length === 1 ? "" : "s"}`} />

      <div className="mt-4 space-y-3 px-4 md:px-0">
        {lines.map((l) => (
          <div key={l.productId} className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-card">
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-cream">
              {l.image && <Image src={l.image} alt={l.name} fill sizes="64px" className="object-cover" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">{l.name}</p>
              {l.unitLabel && <p className="text-xs text-muted">{l.unitLabel}</p>}
              <p className="mt-0.5 text-sm font-bold text-ink">{taka(l.price)}</p>
            </div>
            <div className="flex items-center gap-1.5 rounded-full bg-cream p-0.5">
              <button aria-label="Decrease" onClick={() => setQty(l.productId, l.qty - 1)} className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-ink">
                <MinusIcon width={14} height={14} />
              </button>
              <span className="min-w-5 text-center text-sm font-bold">{l.qty}</span>
              <button aria-label="Increase" onClick={() => setQty(l.productId, l.qty + 1)} className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-white">
                <PlusIcon width={14} height={14} />
              </button>
            </div>
          </div>
        ))}
        <button onClick={clear} className="text-xs font-medium text-accent">Clear cart</button>
      </div>

      {/* Coupon */}
      <div className="mt-5 px-4 md:px-0">
        <div className="flex gap-2">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="Coupon code (try WELCOME10)"
            className="flex-1 rounded-2xl bg-white px-4 py-3 text-sm shadow-card outline-none placeholder:text-faint"
          />
          <button onClick={apply} disabled={busy} className="rounded-2xl bg-ink px-5 text-sm font-semibold text-white disabled:opacity-50">
            {busy ? "…" : "Apply"}
          </button>
        </div>
        {coupon && (
          <p className={`mt-2 text-xs font-medium ${coupon.ok ? "text-primary" : "text-accent"}`}>
            {coupon.message}
          </p>
        )}
      </div>

      {/* Summary */}
      <div className="mt-5 space-y-2 px-4 md:px-0">
        <Row label="Subtotal" value={taka(subtotal)} />
        {discount > 0 && <Row label={`Discount (${coupon?.code})`} value={`- ${taka(discount)}`} accent />}
        <Row label="Delivery" value={delivery === 0 ? "Free" : taka(delivery)} />
        <div className="my-2 border-t border-black/5" />
        <Row label="Total" value={taka(total)} bold />
      </div>

      <div className="fixed inset-x-0 bottom-16 z-40 mx-auto max-w-app px-4 md:static md:mt-6 md:max-w-none md:px-0">
        <button onClick={placeOrder} className="btn-primary w-full shadow-float">
          Place order · {taka(total)}
        </button>
      </div>
    </main>
  );
}

function Row({ label, value, bold, accent }: { label: string; value: string; bold?: boolean; accent?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className={`text-sm ${bold ? "font-bold text-ink" : "text-muted"}`}>{label}</span>
      <span className={`${bold ? "text-lg font-extrabold text-ink" : accent ? "text-sm font-semibold text-primary" : "text-sm font-semibold text-ink"}`}>{value}</span>
    </div>
  );
}
