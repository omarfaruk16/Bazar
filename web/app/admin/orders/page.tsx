"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/adminApi";
import { ErrorNote, Select } from "@/components/admin/ui";

type Order = {
  id: string; order_number: string; status: string; total: number; subtotal: number;
  discount: number; delivery_fee: number; coupon_code: string | null; phone: string | null;
  placed_at: string; order_items: { name: string; quantity: number; unit_price: number }[];
};

const STATUSES = ["pending", "confirmed", "processing", "out_for_delivery", "delivered", "cancelled", "refunded"];

export default function OrdersAdmin() {
  const [rows, setRows] = useState<Order[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try { setRows(await api.get<Order[]>("orders")); setErr(null); }
    catch (e: any) { setErr(e.message); } finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  async function setStatus(id: string, status: string) {
    try { await api.put(`orders/${id}`, { status }); load(); } catch (e: any) { setErr(e.message); }
  }

  return (
    <div>
      <h1 className="text-2xl font-extrabold text-ink">Orders</h1>
      <p className="text-sm text-muted">{rows.length} orders</p>
      <ErrorNote error={err} />

      <div className="mt-5 space-y-3">
        {loading ? <div className="rounded-2xl bg-white p-8 text-center text-sm text-muted">Loading…</div> :
          rows.length === 0 ? <div className="rounded-2xl bg-white p-8 text-center text-sm text-muted">No orders yet.</div> :
          rows.map((o) => (
            <div key={o.id} className="rounded-2xl bg-white p-4 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-bold text-ink">{o.order_number}</p>
                  <p className="text-xs text-muted">{new Date(o.placed_at).toLocaleString()} · {o.phone ?? "no phone"}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-extrabold text-ink">৳{o.total}</span>
                  <Select value={o.status} onChange={(e) => setStatus(o.id, e.target.value)} className="w-auto">
                    {STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
                  </Select>
                </div>
              </div>
              <div className="mt-2 text-xs text-muted">
                {o.order_items?.map((it, i) => <span key={i}>{it.quantity}× {it.name}{i < o.order_items.length - 1 ? " · " : ""}</span>)}
              </div>
              {o.coupon_code && <p className="mt-1 text-xs text-primary">Coupon {o.coupon_code} · −৳{o.discount}</p>}
            </div>
          ))}
      </div>
    </div>
  );
}
