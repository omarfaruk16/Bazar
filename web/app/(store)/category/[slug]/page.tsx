import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import SearchBar from "@/components/SearchBar";
import ProductSection from "@/components/ProductSection";
import ProductGrid from "@/components/ProductGrid";
import {
  getCategoryBySlug,
  getCategoryTree,
  getSections,
  queryProducts,
  searchProducts,
} from "@/lib/data";
import type { Category } from "@/lib/types";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cat = await getCategoryBySlug(slug);
  return {
    title: cat ? cat.name : "Category",
    description: cat?.description ?? `Shop ${cat?.name ?? "products"} on FreshCart.`,
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { slug } = await params;
  const { q = "" } = await searchParams;
  const category = await getCategoryBySlug(slug);
  if (!category) notFound();

  const tree = await getCategoryTree();
  const node = findNode(tree, category.id);
  const subs: Category[] = node?.children ?? [];

  // In-category search takes over when a query is present.
  if (q.trim()) {
    const results = await searchProducts(q.trim(), category.id);
    return (
      <main>
        <PageHeader title={category.name} subtitle={`Results for “${q}”`} back="/categories" />
        <div className="mt-4">
          <SearchBar categorySlug={slug} defaultValue={q} placeholder={`Search in ${category.name}`} />
        </div>
        <div className="mt-5">
          <ProductGrid products={results} empty={`No matches in ${category.name}.`} />
        </div>
      </main>
    );
  }

  const [sections, all] = await Promise.all([
    getSections(`category:${category.id}`),
    queryProducts({ category_ids: [category.id] }, "best_selling", 30),
  ]);

  return (
    <main>
      <PageHeader title={category.name} subtitle={`${all.length} products`} back="/categories" />

      <div className="mt-4">
        <SearchBar categorySlug={slug} placeholder={`Search in ${category.name}`} />
      </div>

      {subs.length > 0 && (
        <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto px-4 md:px-0">
          {subs.map((s) => (
            <Link
              key={s.id}
              href={`/category/${s.slug}`}
              className="chip shrink-0 bg-white text-ink shadow-card"
            >
              {s.name}
            </Link>
          ))}
        </div>
      )}

      {sections.map((s) => (
        <ProductSection key={s.id} section={s} seeAllHref={`/category/${slug}`} />
      ))}

      <section className="mt-6">
        <h2 className="mb-3 px-4 text-lg font-bold text-ink md:px-0">
          All in {category.name}
        </h2>
        <ProductGrid products={all} empty="No products in this category yet." />
      </section>
      <div className="h-6" />
    </main>
  );
}

function findNode(nodes: Category[], id: string): Category | null {
  for (const n of nodes) {
    if (n.id === id) return n;
    const f = findNode(n.children ?? [], id);
    if (f) return f;
  }
  return null;
}
