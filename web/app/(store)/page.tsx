import AppHeader from "@/components/AppHeader";
import HeroCarousel from "@/components/HeroCarousel";
import SearchBar from "@/components/SearchBar";
import CategoryStrip from "@/components/CategoryStrip";
import ProductSection from "@/components/ProductSection";
import { getBanners, getSections, getTopCategories } from "@/lib/data";

export const revalidate = 60; // ISR — fast + fresh

export default async function HomePage() {
  const [banners, categories, sections] = await Promise.all([
    getBanners(),
    getTopCategories(),
    getSections("home"),
  ]);

  return (
    <main className="pt-1">
      <AppHeader name="Alex" />

      <div className="mt-4 space-y-4">
        <HeroCarousel banners={banners} />
        <SearchBar />
      </div>

      <CategoryStrip categories={categories} />

      {sections.map((s) => (
        <ProductSection
          key={s.id}
          section={s}
          seeAllHref={`/search?section=${encodeURIComponent(s.title)}`}
        />
      ))}

      <div className="h-6" />
    </main>
  );
}
