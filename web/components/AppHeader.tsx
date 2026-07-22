import Link from "next/link";
import { greeting } from "@/lib/format";
import { BellIcon } from "./icons";

export default function AppHeader({ name = "there" }: { name?: string }) {
  return (
    <header className="flex items-center justify-between px-4 pt-4 md:px-0">
      <div>
        <p className="text-sm text-muted">{greeting()}, {name} 👋</p>
        <h1 className="text-xl font-extrabold text-ink">
          What would you buy today?
        </h1>
      </div>
      <div className="flex items-center gap-2">
        <Link
          href="/offers"
          className="relative flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-card"
          aria-label="Notifications"
        >
          <BellIcon width={20} height={20} className="text-ink" />
          <span className="absolute right-3 top-3 h-2 w-2 rounded-full bg-accent" />
        </Link>
        <Link
          href="/profile"
          className="h-11 w-11 overflow-hidden rounded-full bg-primary/15"
          aria-label="Profile"
        >
          <div className="flex h-full w-full items-center justify-center text-sm font-bold text-primary">
            {name.slice(0, 1).toUpperCase()}
          </div>
        </Link>
      </div>
    </header>
  );
}
