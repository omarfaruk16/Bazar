"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/adminApi";

type Health = { ok: boolean; db: boolean } | null;

export default function AdminDashboard() {
  const [health, setHealth] = useState<Health>(null);
  const [counts, setCounts] = useState<{ products?: number; categories?: number; coupons?: number }>({});
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setHealth(await api.get("health"));
        const [p, c, co] = await Promise.all([
          api.get<{ count: number }>("products?limit=1"),
          api.get<any[]>("categories"),
          api.get<any[]>("coupons"),
        ]);
        setCounts({ products: p.count, categories: c.length, coupons: co.length });
      } catch (e: any) {
        setErr(e.message);
      }
    })();
  }, []);

  const cards = [
    { label: "Products", value: counts.products, href: "/admin/products", icon: "📦" },
    { label: "Categories", value: counts.categories, href: "/admin/categories", icon: "🗂️" },
    { label: "Coupons", value: counts.coupons, href: "/admin/coupons", icon: "🏷️" },
  ];

  return (
    <div>
      <h1 className="text-2xl font-extrabold text-ink">Dashboard</h1>
      <p className="text-sm text-muted">Manage your FreshCart store</p>

      {health && !health.db && (
        <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800">
          <strong>Database not connected.</strong> Add your{" "}
          <code>SUPABASE_SERVICE_ROLE_KEY</code> to <code>server/.env</code> and run{" "}
          <code>db/schema.sql</code> + <code>db/seed.sql</code> on your Supabase project, then restart the API.
        </div>
      )}
      {err && (
        <div className="mt-4 rounded-xl bg-accent/10 p-4 text-sm text-accent">
          Couldn't reach the API ({err}). Is the Express server running on port 4000?
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {cards.map((c) => (
          <Link key={c.label} href={c.href} className="rounded-2xl bg-white p-5 shadow-card transition hover:shadow-float">
            <div className="text-2xl">{c.icon}</div>
            <div className="mt-2 text-3xl font-extrabold text-ink">{c.value ?? "—"}</div>
            <div className="text-sm text-muted">{c.label}</div>
          </Link>
        ))}
      </div>

      <div className="mt-6 rounded-2xl bg-white p-5 shadow-card">
        <h2 className="font-bold text-ink">Quick actions</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href="/admin/products" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white">+ Add product</Link>
          <Link href="/admin/categories" className="rounded-lg bg-black/5 px-4 py-2 text-sm font-semibold">+ Add category</Link>
          <Link href="/admin/banners" className="rounded-lg bg-black/5 px-4 py-2 text-sm font-semibold">+ Add banner</Link>
          <Link href="/admin/sections" className="rounded-lg bg-black/5 px-4 py-2 text-sm font-semibold">+ Add section</Link>
          <Link href="/admin/referrals" className="rounded-lg bg-black/5 px-4 py-2 text-sm font-semibold">🎁 Referral program</Link>
        </div>
      </div>
    </div>
  );
}
