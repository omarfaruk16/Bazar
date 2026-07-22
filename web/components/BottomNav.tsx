"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BagIcon,
  ChatIcon,
  GridIcon,
  HomeIcon,
  TagIcon,
  UserIcon,
} from "./icons";

const items = [
  { href: "/", label: "Home", Icon: HomeIcon },
  { href: "/categories", label: "Categories", Icon: GridIcon },
  { href: "/chat", label: "Chat", Icon: ChatIcon },
  { href: "/offers", label: "Offers", Icon: TagIcon },
  { href: "/orders", label: "Orders", Icon: BagIcon },
  { href: "/profile", label: "Profile", Icon: UserIcon },
];

export default function BottomNav() {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-app border-t border-black/5 bg-white/95 shadow-nav backdrop-blur md:hidden">
      <ul className="flex items-center justify-between px-2 py-2">
        {items.map(({ href, label, Icon }) => {
          const active = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                className={`flex w-14 flex-col items-center gap-0.5 rounded-xl py-1 text-[10px] font-medium transition ${
                  active ? "text-primary" : "text-faint"
                }`}
              >
                <Icon width={22} height={22} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
