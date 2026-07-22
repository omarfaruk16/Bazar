// Runs the same declarative conditions/sort as the DB sections engine, but
// over the local demo catalogue. Keeps first-run behaviour identical to prod.
import { demoProducts, demoSections } from "./demo";
import type {
  Product,
  SectionConditions,
  SectionWithProducts,
  SortBy,
} from "./types";
import { discountPct } from "./format";

export function queryDemoProducts(
  conditions: SectionConditions,
  sortBy: SortBy,
  limit: number
): Product[] {
  let items = demoProducts.filter((p) => p.is_active);

  if (conditions.category_ids?.length)
    items = items.filter((p) => conditions.category_ids!.includes(p.category_id ?? ""));
  if (conditions.on_sale)
    items = items.filter((p) => p.sale_price != null && p.sale_price < p.price);
  if (conditions.featured) items = items.filter((p) => p.is_featured);
  if (conditions.in_stock) items = items.filter((p) => p.stock > 0);
  if (typeof conditions.min_price === "number")
    items = items.filter((p) => p.price >= conditions.min_price!);
  if (typeof conditions.max_price === "number")
    items = items.filter((p) => p.price <= conditions.max_price!);
  if (typeof conditions.min_rating === "number")
    items = items.filter((p) => p.rating >= conditions.min_rating!);
  if (conditions.tags?.length)
    items = items.filter((p) => p.tags.some((t) => conditions.tags!.includes(t)));
  if (conditions.created_within_days) {
    const since = Date.now() - conditions.created_within_days * 86400000;
    items = items.filter((p) => new Date(p.created_at).getTime() >= since);
  }

  const cmp: Record<SortBy, (a: Product, b: Product) => number> = {
    newest: (a, b) => +new Date(b.created_at) - +new Date(a.created_at),
    price_asc: (a, b) => a.price - b.price,
    price_desc: (a, b) => b.price - a.price,
    best_selling: (a, b) => b.sales_count - a.sales_count,
    most_viewed: (a, b) => b.view_count - a.view_count,
    top_rated: (a, b) => b.rating - a.rating,
    discount: (a, b) => (discountPct(b) ?? 0) - (discountPct(a) ?? 0),
    manual: () => 0,
  };
  items = [...items].sort(cmp[sortBy]);
  return items.slice(0, limit);
}

export function getDemoSections(scope: string): SectionWithProducts[] {
  return demoSections
    .filter((s) => s.scope === scope)
    .map((s) => ({
      ...s,
      products: queryDemoProducts(s.conditions, s.sort_by, s.limit_count),
    }))
    .filter((s) => s.products.length > 0);
}

export function searchDemo(q: string, categoryId?: string, limit = 24): Product[] {
  const needle = q.trim().toLowerCase();
  return demoProducts
    .filter((p) => (categoryId ? p.category_id === categoryId : true))
    .filter(
      (p) =>
        !needle ||
        p.name.toLowerCase().includes(needle) ||
        p.tags.some((t) => t.includes(needle))
    )
    .slice(0, limit);
}
