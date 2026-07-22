"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useCart } from "./cart/CartProvider";
import { BagIcon, SearchIcon } from "./icons";
import { taka } from "@/lib/format";

const links = [
  { href: "/", label: "Home" },
  { href: "/categories", label: "Categories" },
  { href: "/offers", label: "Offers" },
  { href: "/orders", label: "Orders" },
];

export default function DesktopNav() {
  const path = usePathname();
  const router = useRouter();
  const { count, subtotal } = useCart();
  const [q, setQ] = useState("");

  return (
    <div className="sticky top-0 z-40 hidden border-b border-black/5 bg-cream/90 backdrop-blur md:block">
      <div className="mx-auto flex max-w-6xl items-center gap-6 px-6 py-3">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white">
            <BagIcon width={18} height={18} />
          </span>
          <span className="text-lg font-extrabold text-ink">FreshCart</span>
        </Link>

        <nav className="flex items-center gap-1">
          {links.map((l) => {
            const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${
                  active ? "bg-primary/10 text-primary" : "text-ink/70 hover:text-ink"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            router.push(`/search?q=${encodeURIComponent(q.trim())}`);
          }}
          className="ml-auto flex flex-1 max-w-md items-center gap-2 rounded-full bg-white px-4 py-2 shadow-card"
        >
          <SearchIcon width={18} height={18} className="text-muted" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search products…"
            className="w-full bg-transparent text-sm outline-none placeholder:text-faint"
          />
        </form>

        <Link
          href="/cart"
          className="flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white"
        >
          <BagIcon width={18} height={18} />
          {count > 0 ? `${count} · ${taka(subtotal)}` : "Cart"}
        </Link>
      </div>
    </div>
  );
}
