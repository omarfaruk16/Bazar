"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const nav = [
  { href: "/admin", label: "Dashboard", icon: "📊" },
  { href: "/admin/categories", label: "Categories", icon: "🗂️" },
  { href: "/admin/products", label: "Products", icon: "📦" },
  { href: "/admin/banners", label: "Banners", icon: "🖼️" },
  { href: "/admin/sections", label: "Home Sections", icon: "🧩" },
  { href: "/admin/coupons", label: "Coupons", icon: "🏷️" },
  { href: "/admin/orders", label: "Orders", icon: "🧾" },
  { href: "/admin/referrals", label: "Referrals", icon: "🎁" },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();

  async function logout() {
    await fetch("/api/admin/login", { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-cream text-ink">
      <div className="mx-auto flex max-w-7xl">
        {/* Sidebar */}
        <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-black/5 bg-white p-4 md:flex">
          <Link href="/admin" className="mb-6 flex items-center gap-2 px-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white">🛒</span>
            <span className="text-lg font-extrabold">FreshCart</span>
          </Link>
          <nav className="flex-1 space-y-1">
            {nav.map((n) => {
              const active = n.href === "/admin" ? path === "/admin" : path.startsWith(n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    active ? "bg-primary/10 text-primary" : "text-ink/70 hover:bg-black/5"
                  }`}
                >
                  <span>{n.icon}</span>
                  {n.label}
                </Link>
              );
            })}
          </nav>
          <div className="space-y-1 border-t border-black/5 pt-3">
            <Link href="/" className="block rounded-lg px-3 py-2 text-sm text-ink/70 hover:bg-black/5">
              ← View store
            </Link>
            <button onClick={logout} className="block w-full rounded-lg px-3 py-2 text-left text-sm text-accent hover:bg-accent/10">
              Sign out
            </button>
          </div>
        </aside>

        {/* Main */}
        <main className="min-w-0 flex-1 p-4 md:p-8">
          {/* Mobile nav */}
          <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto md:hidden">
            {nav.map((n) => {
              const active = n.href === "/admin" ? path === "/admin" : path.startsWith(n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${
                    active ? "bg-primary text-white" : "bg-white text-ink/70"
                  }`}
                >
                  {n.label}
                </Link>
              );
            })}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
