import type {
  Banner,
  Category,
  Product,
  Section,
  SectionConditions,
  SectionWithProducts,
  SortBy,
} from "./types";
import { demoBanners, demoCategories, demoProducts } from "./demo";
import { getDemoSections, queryDemoProducts, searchDemo } from "./demoEngine";

const API = process.env.BACKEND_URL || "http://localhost:4000";

async function apiFetch<T>(path: string, fallback: T): Promise<T> {
  try {
    const res = await fetch(`${API}${path}`, { next: { revalidate: 60 } });
    if (!res.ok) return fallback;
    const data = await res.json();
    if (Array.isArray(data) && data.length === 0) return fallback;
    return data as T;
  } catch {
    return fallback;
  }
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------
export async function getTopCategories(): Promise<Category[]> {
  return apiFetch<Category[]>(
    "/api/categories?parent=null&active=true",
    demoCategories
  );
}

export async function getCategoryTree(): Promise<Category[]> {
  const all = await apiFetch<Category[]>("/api/categories?active=true", demoCategories);

  const byParent = new Map<string | null, Category[]>();
  for (const c of all) {
    const key = c.parent_id ?? null;
    if (!byParent.has(key)) byParent.set(key, []);
    byParent.get(key)!.push(c);
  }
  const attach = (c: Category): Category => ({
    ...c,
    children: (byParent.get(c.id) ?? []).map(attach),
  });
  return (byParent.get(null) ?? []).map(attach);
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  try {
    const res = await fetch(`${API}/api/categories/slug/${encodeURIComponent(slug)}`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return demoCategories.find((c) => c.slug === slug) ?? null;
    return (await res.json()) as Category;
  } catch {
    return demoCategories.find((c) => c.slug === slug) ?? null;
  }
}

// ---------------------------------------------------------------------------
// Banners
// ---------------------------------------------------------------------------
export async function getBanners(): Promise<Banner[]> {
  return apiFetch<Banner[]>("/api/banners?active=true", demoBanners);
}

// ---------------------------------------------------------------------------
// Products
// ---------------------------------------------------------------------------
export async function getProductBySlug(slug: string): Promise<Product | null> {
  try {
    const res = await fetch(`${API}/api/products/slug/${encodeURIComponent(slug)}`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return demoProducts.find((p) => p.slug === slug) ?? null;
    return (await res.json()) as Product;
  } catch {
    return demoProducts.find((p) => p.slug === slug) ?? null;
  }
}

// ---------------------------------------------------------------------------
// Sections engine — now fully server-side in Express
// ---------------------------------------------------------------------------
export async function getSections(scope: string): Promise<SectionWithProducts[]> {
  return apiFetch<SectionWithProducts[]>(
    `/api/sections/resolved?scope=${encodeURIComponent(scope)}`,
    getDemoSections(scope)
  );
}

// ---------------------------------------------------------------------------
// queryProducts — thin fetch wrapper used for category page filtering etc.
// Complex conditions (tags, rating, created_within_days) fall back to demo.
// ---------------------------------------------------------------------------
export async function queryProducts(
  conditions: SectionConditions,
  sortBy: SortBy,
  limit: number
): Promise<Product[]> {
  const params = new URLSearchParams();
  params.set("limit", String(limit));
  params.set("active", "true");

  if (conditions.category_ids?.length === 1) {
    params.set("category_id", conditions.category_ids[0]);
  }
  if (conditions.on_sale)  params.set("on_sale", "true");
  if (conditions.featured) params.set("featured", "true");
  if (conditions.in_stock) params.set("in_stock", "true");

  const SORT_MAP: Record<SortBy, [string, string]> = {
    newest:       ["created_at", "desc"],
    price_asc:    ["price", "asc"],
    price_desc:   ["price", "desc"],
    best_selling: ["sales_count", "desc"],
    most_viewed:  ["view_count", "desc"],
    top_rated:    ["rating", "desc"],
    discount:     ["sale_price", "asc"],
  };
  const [sort, order] = SORT_MAP[sortBy] ?? ["created_at", "desc"];
  params.set("sort", sort);
  params.set("order", order);

  try {
    const res = await fetch(`${API}/api/products?${params}`, { next: { revalidate: 60 } });
    if (!res.ok) return queryDemoProducts(conditions, sortBy, limit);
    const json = await res.json();
    const data: Product[] = json.data ?? json;
    return data.length ? data : queryDemoProducts(conditions, sortBy, limit);
  } catch {
    return queryDemoProducts(conditions, sortBy, limit);
  }
}

// ---------------------------------------------------------------------------
// Search
// ---------------------------------------------------------------------------
export async function searchProducts(
  q: string,
  categoryId?: string,
  limit = 24
): Promise<Product[]> {
  try {
    const params = new URLSearchParams({ q, limit: String(limit) });
    if (categoryId) params.set("cat", categoryId);
    const res = await fetch(`${API}/api/products/search?${params}`, { cache: "no-store" });
    if (!res.ok) return searchDemo(q, categoryId, limit);
    const data = (await res.json()) as Product[];
    return data.length ? data : searchDemo(q, categoryId, limit);
  } catch {
    return searchDemo(q, categoryId, limit);
  }
}
