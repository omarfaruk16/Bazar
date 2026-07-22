export type Category = {
  id: string;
  parent_id: string | null;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  icon_bg: string | null;
  position: number;
  is_active: boolean;
  children?: Category[];
};

export type Product = {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  sku: string | null;
  description: string | null;
  short_desc: string | null;
  image_url: string | null;
  gallery: string[];
  price: number;
  sale_price: number | null;
  unit_label: string | null;
  stock: number;
  is_active: boolean;
  is_featured: boolean;
  sales_count: number;
  view_count: number;
  rating: number;
  rating_count: number;
  tags: string[];
  attributes: Record<string, unknown>;
  created_at: string;
};

export type Variant = {
  id: string;
  product_id: string;
  name: string;
  options: Record<string, string>;
  price: number;
  sale_price: number | null;
  stock: number;
  image_url: string | null;
};

export type Banner = {
  id: string;
  title: string | null;
  subtitle: string | null;
  caption: string | null;
  image_url: string | null;
  bg_color: string | null;
  text_color: string | null;
  link_type: string | null;
  link_value: string | null;
  position: number;
};

export type SectionConditions = {
  category_ids?: string[];
  on_sale?: boolean;
  min_price?: number;
  max_price?: number;
  tags?: string[];
  in_stock?: boolean;
  featured?: boolean;
  created_within_days?: number;
  min_rating?: number;
};

export type SortBy =
  | "newest"
  | "price_asc"
  | "price_desc"
  | "best_selling"
  | "most_viewed"
  | "top_rated"
  | "discount"
  | "manual";

export type Section = {
  id: string;
  scope: string;
  title: string;
  subtitle: string | null;
  source_type: "manual" | "dynamic";
  conditions: SectionConditions;
  match_all: boolean;
  sort_by: SortBy;
  limit_count: number;
  layout: "carousel" | "grid";
  position: number;
};

export type SectionWithProducts = Section & { products: Product[] };

export type CartLine = {
  productId: string;
  variantId?: string;
  name: string;
  price: number;
  unitLabel?: string | null;
  image?: string | null;
  qty: number;
};
