import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import PageHeader from "@/components/PageHeader";
import SearchBar from "@/components/SearchBar";
import { getCategoryTree } from "@/lib/data";
import type { Category } from "@/lib/types";

export const metadata: Metadata = { title: "Categories" };
export const revalidate = 300;

function initials(name: string) {
  return name.split(/[\s&]+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("");
}

export default async function CategoriesPage() {
  const tree = await getCategoryTree();

  return (
    <main>
      <PageHeader title="Categories" subtitle="Browse everything" />
      <div className="mt-4">
        <SearchBar />
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 px-4 sm:grid-cols-3 md:grid-cols-4 md:px-0">
        {tree.map((c: Category) => (
          <Link
            key={c.id}
            href={`/category/${c.slug}`}
            className="flex flex-col items-center gap-3 rounded-2xl bg-white p-4 shadow-card transition active:scale-95"
          >
            <div
              className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl"
              style={{ background: c.icon_bg ?? "#E9F0E1" }}
            >
              {c.image_url ? (
                <Image src={c.image_url} alt={c.name} width={80} height={80} className="h-full w-full object-cover" />
              ) : (
                <span className="text-xl font-bold text-ink/70">{initials(c.name)}</span>
              )}
            </div>
            <span className="text-center text-sm font-semibold text-ink">{c.name}</span>
            {c.children && c.children.length > 0 && (
              <span className="text-[11px] text-muted">{c.children.length} sub-categories</span>
            )}
          </Link>
        ))}
      </div>
      <div className="h-6" />
    </main>
  );
}
