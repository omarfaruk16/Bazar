// Local fallback catalogue — mirrors db/seed.sql.
// Used automatically when Supabase is unreachable or not yet migrated, so the
// storefront is fully browsable on first run. Real data always takes priority.
import type { Banner, Category, Product } from "./types";

const img = (q: string) =>
  `https://images.unsplash.com/${q}?auto=format&fit=crop&w=400&q=70`;

export const demoCategories: Category[] = [
  { id: "c1", parent_id: null, name: "Fruits & Vegetables", slug: "fruits-vegetables", description: null, image_url: null, icon_bg: "#E9F0E1", position: 1, is_active: true },
  { id: "c2", parent_id: null, name: "Dairy & Eggs", slug: "dairy-eggs", description: null, image_url: null, icon_bg: "#FCF3D9", position: 2, is_active: true },
  { id: "c3", parent_id: null, name: "Snacks", slug: "snacks", description: null, image_url: null, icon_bg: "#FDEEDC", position: 3, is_active: true },
  { id: "c4", parent_id: null, name: "Beverages", slug: "beverages", description: null, image_url: null, icon_bg: "#E3F1FB", position: 4, is_active: true },
  { id: "c5", parent_id: null, name: "Bakery", slug: "bakery", description: null, image_url: null, icon_bg: "#F3E9D2", position: 5, is_active: true },
  { id: "c6", parent_id: null, name: "Meat & Seafood", slug: "meat-seafood", description: null, image_url: null, icon_bg: "#FBE7E7", position: 6, is_active: true },
  { id: "c7", parent_id: null, name: "Household", slug: "household", description: null, image_url: null, icon_bg: "#E3F3EA", position: 7, is_active: true },
  { id: "c8", parent_id: null, name: "Personal Care", slug: "personal-care", description: null, image_url: null, icon_bg: "#FBE9EE", position: 8, is_active: true },
  { id: "c9", parent_id: null, name: "Medicine", slug: "medicine", description: null, image_url: null, icon_bg: "#EDE7FB", position: 9, is_active: true },
];

const p = (
  id: string, name: string, slug: string, cat: string,
  price: number, sale: number | null, unit: string,
  sales: number, featured: boolean, tags: string[], photo: string
): Product => ({
  id, category_id: cat, name, slug, sku: null, description: null,
  short_desc: null, image_url: img(photo), gallery: [], price,
  sale_price: sale, unit_label: unit, stock: 100, is_active: true,
  is_featured: featured, sales_count: sales, view_count: sales * 2,
  rating: 4.5, rating_count: 20, tags, attributes: {},
  created_at: new Date(Date.now() - sales * 1000).toISOString(),
});

export const demoProducts: Product[] = [
  p("p1", "Vine-Ripened Tomatoes", "vine-ripened-tomatoes", "c1", 33, 30, "1 kg", 340, true, ["fresh","vegetable"], "photo-1546094096-0df4bcaaa337"),
  p("p2", "Farm Potatoes", "farm-potatoes", "c1", 31, 28, "1 kg", 520, true, ["fresh","vegetable"], "photo-1518977676601-b53f82aba655"),
  p("p3", "Royal Gala Apples", "royal-gala-apples", "c1", 120, null, "1 kg", 210, true, ["fruit","fresh"], "photo-1568702846914-96b305d2aaeb"),
  p("p4", "Farmhouse Whole Milk", "farmhouse-whole-milk", "c2", 65, 55, "1 L", 900, true, ["dairy"], "photo-1550583724-b2692b85b150"),
  p("p5", "Fresh Curd", "fresh-curd", "c2", 35, null, "400 g", 180, false, ["dairy"], "photo-1571212515416-fef01fc43637"),
  p("p6", "Farm Eggs", "farm-eggs", "c2", 80, 72, "12 pcs", 610, true, ["dairy","eggs"], "photo-1582722872445-44dc5f7e3c8f"),
  p("p7", "Aged Cheddar Cheese", "aged-cheddar-cheese", "c2", 110, null, "200 g", 95, false, ["dairy","cheese"], "photo-1486297678162-eb2a19b0a32d"),
  p("p8", "Salted Butter", "salted-butter", "c2", 58, null, "100 g", 140, false, ["dairy"], "photo-1589985270826-4b7bb135bc9d"),
  p("p9", "Classic Salted Potato Chips", "classic-salted-potato-chips", "c3", 33, 30, "150 g", 720, true, ["snack"], "photo-1566478989037-eec170784d0b"),
  p("p10", "Spicy Namkeen Mix", "spicy-namkeen-mix", "c3", 47, 40, "200 g", 480, false, ["snack"], "photo-1599490659213-e2b9527bd087"),
  p("p11", "Butter Popcorn", "butter-popcorn", "c3", 39, 35, "100 g", 300, false, ["snack"], "photo-1578849278619-e73505e9610f"),
  p("p12", "Mineral Water", "mineral-water", "c4", 22, 20, "1 L", 1200, false, ["beverage"], "photo-1616118132534-381148898bb4"),
  p("p13", "100% Orange Juice", "orange-juice", "c4", 90, null, "1 L", 260, true, ["beverage"], "photo-1600271886742-f049cd451bba"),
  p("p14", "Multigrain Bread Loaf", "multigrain-bread-loaf", "c5", 40, null, "400 g", 150, false, ["bakery"], "photo-1509440159596-0249088772ff"),
  p("p15", "Boneless Chicken Breast", "boneless-chicken-breast", "c6", 245, 220, "500 g", 320, true, ["meat"], "photo-1604503468506-a8da13d82791"),
  p("p16", "Lemon Dish Soap", "lemon-dish-soap", "c7", 65, null, "500 ml", 210, false, ["household","cleaning"], "photo-1585421514738-01798e348b17"),
  p("p17", "Laundry Detergent Powder", "laundry-detergent-powder", "c7", 180, null, "1 kg", 175, false, ["household"], "photo-1610557892470-55d9e80c0bce"),
  p("p18", "Floor Cleaner", "floor-cleaner", "c7", 95, null, "1 L", 130, false, ["household"], "photo-1563453392212-326f5e854473"),
  p("p19", "Anti-Dandruff Shampoo", "anti-dandruff-shampoo", "c8", 145, null, "340 ml", 160, false, ["personal-care"], "photo-1631729371254-42c2892f0e6e"),
  p("p20", "Paracetamol Tablets", "paracetamol-tablets", "c9", 15, null, "10 tabs", 850, true, ["medicine"], "photo-1584308666744-24d5c474f2ae"),
  p("p21", "Vitamin C Effervescent", "vitamin-c-effervescent", "c9", 95, null, "20 tabs", 240, false, ["medicine"], "photo-1607619056574-7b8d3ee536b2"),
  p("p22", "Antiseptic Cream", "antiseptic-cream", "c9", 45, null, "30 g", 190, false, ["medicine"], "photo-1603398938378-e54eab446dde"),
  p("p23", "Cough Syrup", "cough-syrup", "c9", 85, null, "100 ml", 210, false, ["medicine"], "photo-1550572017-edd951b55104"),
  p("p24", "Digital Thermometer", "digital-thermometer", "c9", 180, null, "1 pc", 90, false, ["medicine"], "photo-1584634731339-252c581abfc5"),
];

export const demoBanners: Banner[] = [
  { id: "b1", title: "Enjoy The Special", subtitle: "Offer Up To 30%", caption: "From 21st July, 2026", image_url: null, bg_color: "#2F9E5B", text_color: "#FFFFFF", link_type: null, link_value: null, position: 1 },
  { id: "b2", title: "Fresh & Fast", subtitle: "Free delivery over ৳500", caption: "Every day, all week", image_url: null, bg_color: "#FF7A45", text_color: "#FFFFFF", link_type: null, link_value: null, position: 2 },
  { id: "b3", title: "Weekend Bonanza", subtitle: "Flat 15% on Dairy", caption: "Sat & Sun only", image_url: null, bg_color: "#1E2A22", text_color: "#FFFFFF", link_type: null, link_value: null, position: 3 },
];

export const demoSections = [
  { id: "s1", scope: "home", title: "Offered", subtitle: null, source_type: "dynamic" as const, conditions: { on_sale: true }, match_all: true, sort_by: "discount" as const, limit_count: 10, layout: "carousel" as const, position: 1 },
  { id: "s2", scope: "home", title: "Daily Needs", subtitle: null, source_type: "dynamic" as const, conditions: { category_ids: ["c2", "c7"] }, match_all: true, sort_by: "best_selling" as const, limit_count: 10, layout: "carousel" as const, position: 2 },
  { id: "s3", scope: "home", title: "Medicine", subtitle: null, source_type: "dynamic" as const, conditions: { category_ids: ["c9"] }, match_all: true, sort_by: "newest" as const, limit_count: 10, layout: "carousel" as const, position: 3 },
  { id: "s4", scope: "home", title: "All Products", subtitle: null, source_type: "dynamic" as const, conditions: {}, match_all: true, sort_by: "newest" as const, limit_count: 12, layout: "grid" as const, position: 4 },
];
