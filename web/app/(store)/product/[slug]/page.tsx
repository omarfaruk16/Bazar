import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import PageHeader from "@/components/PageHeader";
import ProductSection from "@/components/ProductSection";
import AddToCartPanel from "@/components/AddToCartPanel";
import { getProductBySlug, queryProducts } from "@/lib/data";
import { discountPct, effectivePrice, taka } from "@/lib/format";
import { StarIcon } from "@/components/icons";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) return { title: "Product" };
  return {
    title: p.name,
    description: p.short_desc ?? p.description ?? `Buy ${p.name} on FreshCart.`,
    openGraph: { images: p.image_url ? [p.image_url] : [] },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const off = discountPct(product);
  const price = effectivePrice(product);
  const images = [product.image_url, ...(product.gallery ?? [])].filter(Boolean) as string[];

  const related = product.category_id
    ? (await queryProducts({ category_ids: [product.category_id] }, "best_selling", 12)).filter(
        (p) => p.id !== product.id
      )
    : [];

  // JSON-LD for SEO
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: images,
    description: product.short_desc ?? product.description ?? "",
    sku: product.sku ?? undefined,
    offers: {
      "@type": "Offer",
      priceCurrency: "BDT",
      price,
      availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };

  return (
    <main className="pb-28 md:pb-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <PageHeader title="" back="/" />

      <div className="md:grid md:grid-cols-2 md:gap-8">
        <div className="px-4 md:px-0">
          <div className="relative mt-2 aspect-square overflow-hidden rounded-3xl bg-white shadow-card">
            {images[0] && (
              <Image src={images[0]} alt={product.name} fill sizes="(max-width:768px) 100vw, 500px" className="object-cover" priority />
            )}
            {off != null && (
              <span className="absolute left-3 top-3 rounded-full bg-accent px-3 py-1 text-sm font-bold text-white">
                -{off}%
              </span>
            )}
          </div>
          {images.length > 1 && (
            <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
              {images.map((src, i) => (
                <div key={i} className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-white">
                  <Image src={src} alt="" fill sizes="64px" className="object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="px-4 md:px-0">
          <div className="mt-5">
            <h1 className="text-2xl font-extrabold text-ink">{product.name}</h1>
            {product.unit_label && <p className="mt-1 text-sm text-muted">{product.unit_label}</p>}

            <div className="mt-3 flex items-center gap-3">
              <span className="text-2xl font-extrabold text-ink">{taka(price)}</span>
              {off != null && (
                <span className="text-base text-faint line-through">{taka(product.price)}</span>
              )}
              {product.rating_count > 0 && (
                <span className="ml-auto flex items-center gap-1 text-sm font-medium text-ink">
                  <StarIcon width={16} height={16} className="text-accent" />
                  {product.rating} ({product.rating_count})
                </span>
              )}
            </div>

            <p className="mt-2 text-xs font-medium text-primary">
              {product.stock > 0 ? "In stock" : "Out of stock"}
            </p>

            {product.description && (
              <div className="mt-5">
                <h2 className="text-sm font-bold text-ink">Description</h2>
                <p className="mt-1 text-sm leading-relaxed text-muted">{product.description}</p>
              </div>
            )}

            <div className="mt-6 hidden md:block">
              <AddToCartPanel product={product} />
            </div>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <ProductSection
          section={{
            id: "related",
            scope: "related",
            title: "You may also like",
            subtitle: null,
            source_type: "dynamic",
            conditions: {},
            match_all: true,
            sort_by: "best_selling",
            limit_count: 12,
            layout: "carousel",
            position: 0,
            products: related,
          }}
        />
      )}

      <div className="md:hidden">
        <AddToCartPanel product={product} />
      </div>
    </main>
  );
}
