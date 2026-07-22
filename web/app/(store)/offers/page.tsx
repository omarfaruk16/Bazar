import type { Metadata } from "next";
import PageHeader from "@/components/PageHeader";
import ProductGrid from "@/components/ProductGrid";
import { queryProducts } from "@/lib/data";
import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";

export const metadata: Metadata = { title: "Offers & Coupons" };
export const revalidate = 120;

const demoCoupons = [
  { code: "WELCOME10", title: "10% off your first order", subtitle: "Min. spend ৳200 · up to ৳100", color: "#2F9E5B" },
  { code: "FREESHIP", title: "Free delivery", subtitle: "On orders over ৳300", color: "#FF7A45" },
  { code: "SAVE50", title: "৳50 flat off", subtitle: "On orders over ৳400", color: "#1E2A22" },
];

async function getCoupons() {
  try {
    const supabase = createClient(await cookies());
    const { data, error } = await supabase
      .from("coupons")
      .select("code,title,description")
      .eq("is_active", true)
      .limit(12);
    if (error || !data || data.length === 0) return demoCoupons;
    return data.map((c: any, i: number) => ({
      code: c.code,
      title: c.title ?? c.code,
      subtitle: c.description ?? "",
      color: ["#2F9E5B", "#FF7A45", "#1E2A22"][i % 3],
    }));
  } catch {
    return demoCoupons;
  }
}

export default async function OffersPage() {
  const [coupons, deals] = await Promise.all([
    getCoupons(),
    queryProducts({ on_sale: true }, "discount", 30),
  ]);

  return (
    <main>
      <PageHeader title="Offers" subtitle="Coupons & today's best deals" />

      <div className="no-scrollbar mt-4 flex gap-3 overflow-x-auto px-4 md:grid md:grid-cols-3 md:px-0">
        {coupons.map((c) => (
          <div
            key={c.code}
            className="relative w-72 shrink-0 overflow-hidden rounded-2xl p-5 text-white md:w-auto"
            style={{ background: `linear-gradient(135deg, ${c.color}, ${c.color}dd)` }}
          >
            <p className="text-lg font-extrabold">{c.title}</p>
            <p className="mt-1 text-xs opacity-90">{c.subtitle}</p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-dashed border-white/50 bg-white/15 px-3 py-1.5">
              <span className="text-sm font-bold tracking-wider">{c.code}</span>
            </div>
            <div className="pointer-events-none absolute -right-4 -top-4 h-20 w-20 rounded-full bg-white/10" />
          </div>
        ))}
      </div>

      <section className="mt-6">
        <h2 className="mb-3 px-4 text-lg font-bold text-ink md:px-0">Today's deals</h2>
        <ProductGrid products={deals} empty="No deals right now — check back soon!" />
      </section>
      <div className="h-6" />
    </main>
  );
}
