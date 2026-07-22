import type { MetadataRoute } from "next";
import { getCategoryTree } from "@/lib/data";
import { demoProducts } from "@/lib/demo";

const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes = ["", "/categories", "/offers", "/search"].map((p) => ({
    url: `${site}${p}`,
    changeFrequency: "daily" as const,
    priority: p === "" ? 1 : 0.7,
  }));

  const cats = await getCategoryTree().catch(() => []);
  const flat: any[] = [];
  const walk = (ns: any[]) => ns.forEach((n) => { flat.push(n); if (n.children) walk(n.children); });
  walk(cats);

  const catRoutes = flat.map((c) => ({
    url: `${site}/category/${c.slug}`,
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));

  // Product URLs (demo list as a baseline; real products resolve at runtime too)
  const productRoutes = demoProducts.map((p) => ({
    url: `${site}/product/${p.slug}`,
    changeFrequency: "weekly" as const,
    priority: 0.5,
  }));

  return [...staticRoutes, ...catRoutes, ...productRoutes];
}
