"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { SearchIcon } from "./icons";

export default function SearchBar({
  placeholder = "Search vegetables, fruits and more",
  categorySlug,
  defaultValue = "",
}: {
  placeholder?: string;
  categorySlug?: string;
  defaultValue?: string;
}) {
  const router = useRouter();
  const [q, setQ] = useState(defaultValue);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const base = categorySlug ? `/category/${categorySlug}` : "/search";
    router.push(`${base}?q=${encodeURIComponent(q.trim())}`);
  }

  return (
    <form onSubmit={submit} className="px-4 md:px-0">
      <div className="flex items-center gap-2 rounded-2xl bg-white px-4 py-3 shadow-card">
        <SearchIcon width={20} height={20} className="text-muted" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={placeholder}
          className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-faint"
        />
      </div>
    </form>
  );
}
