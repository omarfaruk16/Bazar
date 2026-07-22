import type { Metadata } from "next";
import PageHeader from "@/components/PageHeader";
import SearchBar from "@/components/SearchBar";
import ProductGrid from "@/components/ProductGrid";
import { searchProducts } from "@/lib/data";

export const metadata: Metadata = { title: "Search" };

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const results = q.trim() ? await searchProducts(q.trim()) : [];

  return (
    <main>
      <PageHeader
        title="Search"
        subtitle={q ? `Results for “${q}”` : "Find anything in the store"}
      />
      <div className="mt-4">
        <SearchBar defaultValue={q} />
      </div>

      <div className="mt-5">
        {q.trim() ? (
          <>
            <p className="mb-3 px-4 text-sm text-muted md:px-0">
              {results.length} item{results.length === 1 ? "" : "s"} found
            </p>
            <ProductGrid products={results} empty={`No matches for “${q}”.`} />
          </>
        ) : (
          <p className="px-4 py-16 text-center text-sm text-muted md:px-0">
            Start typing to search products.
          </p>
        )}
      </div>
    </main>
  );
}
