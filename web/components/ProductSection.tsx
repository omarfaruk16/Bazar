import Link from "next/link";
import type { SectionWithProducts } from "@/lib/types";
import ProductCard from "./ProductCard";
import { ChevronRight } from "./icons";

export default function ProductSection({
  section,
  seeAllHref,
}: {
  section: SectionWithProducts;
  seeAllHref?: string;
}) {
  return (
    <section className="mt-6">
      <div className="mb-3 flex items-center justify-between px-4 md:px-0">
        <div>
          <h2 className="text-lg font-bold text-ink">{section.title}</h2>
          {section.subtitle && (
            <p className="text-xs text-muted">{section.subtitle}</p>
          )}
        </div>
        <Link
          href={seeAllHref ?? "#"}
          className="flex items-center gap-0.5 text-sm font-medium text-primary"
        >
          See all <ChevronRight width={16} height={16} />
        </Link>
      </div>

      {section.layout === "grid" ? (
        <div className="grid grid-cols-2 gap-3 px-4 sm:grid-cols-3 md:grid-cols-4 md:px-0 lg:grid-cols-5">
          {section.products.map((p) => (
            <ProductCard key={p.id} product={p} width="w-full" />
          ))}
        </div>
      ) : (
        <div className="no-scrollbar snap-x-carousel flex gap-3 overflow-x-auto px-4 pb-1 md:px-0">
          {section.products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </section>
  );
}
