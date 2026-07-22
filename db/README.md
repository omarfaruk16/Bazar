# Database (PostgreSQL / Supabase)

## Apply the schema

1. Open your Supabase project → **SQL Editor**.
2. Paste and run [`schema.sql`](schema.sql) — creates all tables, indexes,
   full-text search, the sections/search functions, and RLS policies.
3. (Optional) Run [`seed.sql`](seed.sql) to load the demo catalogue that
   matches the reference design (categories, products, banners, sections,
   coupons).

## What's inside

| Table               | Purpose                                                     |
| ------------------- | ---------------------------------------------------------- |
| `profiles`          | User profile + role (`customer` / `staff` / `admin`)        |
| `categories`        | Self-referential → unlimited sub-category nesting           |
| `products`          | Catalogue + gallery, pricing, stock, tags, FTS vector       |
| `product_variants`  | Variable prices / options (size, weight, flavour…)          |
| `banners`           | Hero carousel offers                                        |
| `sections`          | Ordered, condition-driven home/category product feeds       |
| `section_products`  | Manual product pinning for a section                        |
| `coupons`           | Global / per-category / per-product discounts               |
| `carts`, `orders`   | Cart + checkout + order items                               |

## Key functions

- `search_products(q, cat, lim)` — ranked, fuzzy, accent-insensitive search
  (used by the global search and per-category search).
- `increment_coupon_usage(code)` — atomic redemption counter.

## Row-Level Security

Public read is enabled for **active** catalogue rows only. All writes go
through the Express backend using the Supabase **service role** key, which
bypasses RLS. Never expose that key to the browser.
