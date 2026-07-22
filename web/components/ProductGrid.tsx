import type { Product } from "@/lib/types";
import ProductCard from "./ProductCard";

export default function ProductGrid({
  products,
  empty = "No products found.",
}: {
  products: Product[];
  empty?: string;
}) {
  if (!products.length) {
    return (
      <div className="px-4 py-16 text-center text-sm text-muted md:px-0">
        {empty}
      </div>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-3 px-4 sm:grid-cols-3 md:grid-cols-4 md:px-0 lg:grid-cols-5">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} width="w-full" />
      ))}
    </div>
  );
}
