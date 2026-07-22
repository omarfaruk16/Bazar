import Link from "next/link";
import Image from "next/image";
import type { Category } from "@/lib/types";
import { ChevronRight } from "./icons";

function initials(name: string) {
  return name
    .split(/[\s&]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
}

export default function CategoryStrip({ categories }: { categories: Category[] }) {
  return (
    <section className="mt-6">
      <div className="mb-3 flex items-center justify-between px-4 md:px-0">
        <h2 className="text-lg font-bold text-ink">Categories</h2>
        <Link
          href="/categories"
          className="flex items-center gap-0.5 text-sm font-medium text-primary"
        >
          See all <ChevronRight width={16} height={16} />
        </Link>
      </div>

      <div className="no-scrollbar flex gap-4 overflow-x-auto px-4 pb-1 md:grid md:grid-cols-9 md:gap-3 md:px-0">
        {categories.map((c) => (
          <Link
            key={c.id}
            href={`/category/${c.slug}`}
            className="flex w-16 shrink-0 flex-col items-center gap-1.5 md:w-auto"
          >
            <div
              className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl"
              style={{ background: c.icon_bg ?? "#E9F0E1" }}
            >
              {c.image_url ? (
                <Image
                  src={c.image_url}
                  alt={c.name}
                  width={64}
                  height={64}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-lg font-bold text-ink/70">
                  {initials(c.name)}
                </span>
              )}
            </div>
            <span className="line-clamp-2 text-center text-[11px] font-medium leading-tight text-ink">
              {c.name}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
