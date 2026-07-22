-- ============================================================================
-- FreshCart — PostgreSQL schema (Supabase-compatible)
-- Run this on your Supabase project (SQL Editor) or any Postgres 14+.
-- ============================================================================

create extension if not exists "pgcrypto";      -- gen_random_uuid()
create extension if not exists "pg_trgm";        -- fuzzy / trigram search
create extension if not exists "unaccent";       -- accent-insensitive search

-- ----------------------------------------------------------------------------
-- Helpers
-- ----------------------------------------------------------------------------
create or replace function set_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- ============================================================================
-- 1. USERS / ROLES  (Supabase auth.users holds credentials; this is profile)
-- ============================================================================
do $$ begin
  create type user_role as enum ('customer', 'staff', 'admin');
exception when duplicate_object then null; end $$;

create table if not exists profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  full_name    text,
  phone        text,
  avatar_url   text,
  role         user_role not null default 'customer',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
drop trigger if exists trg_profiles_updated on profiles;
create trigger trg_profiles_updated before update on profiles
  for each row execute function set_updated_at();

-- ============================================================================
-- 2. CATEGORIES (self-referential -> unlimited nesting of sub-categories)
-- ============================================================================
create table if not exists categories (
  id           uuid primary key default gen_random_uuid(),
  parent_id    uuid references categories(id) on delete cascade,
  name         text not null,
  slug         text not null unique,
  description  text,
  image_url    text,
  icon_bg      text,                      -- pastel tile colour e.g. #E3F1FB
  position     int not null default 0,    -- ordering within its parent
  is_active    boolean not null default true,
  meta_title   text,
  meta_description text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists idx_categories_parent on categories(parent_id);
create index if not exists idx_categories_active on categories(is_active);
drop trigger if exists trg_categories_updated on categories;
create trigger trg_categories_updated before update on categories
  for each row execute function set_updated_at();

-- ============================================================================
-- 3. PRODUCTS
-- ============================================================================
create table if not exists products (
  id             uuid primary key default gen_random_uuid(),
  category_id    uuid references categories(id) on delete set null,
  name           text not null,
  slug           text not null unique,
  sku            text unique,
  description    text,
  short_desc     text,
  image_url      text,                    -- primary image
  gallery        jsonb not null default '[]',   -- ["url1","url2", ...]
  -- pricing: base price + optional sale price
  price          numeric(12,2) not null default 0,
  sale_price     numeric(12,2),           -- null = not on sale
  cost_price     numeric(12,2),
  unit_label     text,                    -- e.g. "1 kg", "500 ml", "10 tabs"
  stock          int not null default 0,
  track_stock    boolean not null default true,
  is_active      boolean not null default true,
  is_featured    boolean not null default false,
  -- denormalised analytics used by the sections engine
  sales_count    int not null default 0,
  view_count     int not null default 0,
  rating         numeric(3,2) not null default 0,
  rating_count   int not null default 0,
  tags           text[] not null default '{}',
  attributes     jsonb not null default '{}',   -- freeform {brand, origin, ...}
  meta_title     text,
  meta_description text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  search_tsv     tsvector
);
create index if not exists idx_products_category on products(category_id);
create index if not exists idx_products_active   on products(is_active);
create index if not exists idx_products_price     on products(price);
create index if not exists idx_products_created   on products(created_at desc);
create index if not exists idx_products_sales      on products(sales_count desc);
create index if not exists idx_products_tsv        on products using gin(search_tsv);
create index if not exists idx_products_name_trgm  on products using gin(name gin_trgm_ops);

create or replace function products_tsv_update() returns trigger as $$
begin
  new.search_tsv := to_tsvector('simple',
    coalesce(new.name,'') || ' ' ||
    coalesce(new.short_desc,'') || ' ' ||
    coalesce(array_to_string(new.tags,' '),''));
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_products_tsv on products;
create trigger trg_products_tsv before insert or update on products
  for each row execute function products_tsv_update();

drop trigger if exists trg_products_updated on products;
create trigger trg_products_updated before update on products
  for each row execute function set_updated_at();

-- Effective price helper (sale price when valid, else price)
create or replace function effective_price(p products) returns numeric as $$
  select case when p.sale_price is not null and p.sale_price < p.price
              then p.sale_price else p.price end;
$$ language sql immutable;

-- ============================================================================
-- 4. PRODUCT VARIANTS  (variable prices / options: size, weight, flavour ...)
-- ============================================================================
create table if not exists product_variants (
  id           uuid primary key default gen_random_uuid(),
  product_id   uuid not null references products(id) on delete cascade,
  name         text not null,             -- "500 g", "1 kg", "Family pack"
  sku          text unique,
  options      jsonb not null default '{}', -- {"size":"L","color":"red"}
  price        numeric(12,2) not null,
  sale_price   numeric(12,2),
  stock        int not null default 0,
  image_url    text,
  position     int not null default 0,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now()
);
create index if not exists idx_variants_product on product_variants(product_id);

-- ============================================================================
-- 5. HERO BANNERS  (scrolling offer carousel)
-- ============================================================================
create table if not exists banners (
  id           uuid primary key default gen_random_uuid(),
  title        text,                      -- "Enjoy The Special"
  subtitle     text,                      -- "Offer Up To 30%"
  caption      text,                      -- "From 21st July, 2026"
  image_url    text,
  bg_color     text default '#2F9E5B',
  text_color   text default '#FFFFFF',
  link_type    text,                      -- 'category' | 'product' | 'url' | 'coupon'
  link_value   text,
  position     int not null default 0,
  is_active    boolean not null default true,
  starts_at    timestamptz,
  ends_at      timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
drop trigger if exists trg_banners_updated on banners;
create trigger trg_banners_updated before update on banners
  for each row execute function set_updated_at();

-- ============================================================================
-- 6. HOME / CATEGORY SECTIONS  (ordered, condition-driven product feeds)
-- ============================================================================
--  source_type:
--    'manual'    -> explicit product list (section_products)
--    'dynamic'   -> rules-based query built from `conditions`
--  scope: which page the section belongs to
--    'home' or 'category:<category_id>'
--  conditions (jsonb) — combinable filters, e.g.:
--    {
--      "category_ids": ["..."],           -- limit to categories/subcats
--      "on_sale": true,                    -- only discounted
--      "min_price": 0, "max_price": 100,
--      "tags": ["organic"],
--      "in_stock": true,
--      "featured": true,
--      "created_within_days": 30,          -- "newly added"
--      "min_rating": 4
--    }
--  sort_by: 'newest' | 'price_asc' | 'price_desc' | 'best_selling'
--         | 'most_viewed' | 'top_rated' | 'discount' | 'manual'
create table if not exists sections (
  id           uuid primary key default gen_random_uuid(),
  scope        text not null default 'home',
  title        text not null,
  subtitle     text,
  source_type  text not null default 'dynamic',
  conditions   jsonb not null default '{}',
  match_all    boolean not null default true,  -- AND (true) vs OR (false) of conditions
  sort_by      text not null default 'newest',
  limit_count  int not null default 12,
  layout       text not null default 'carousel', -- 'carousel' | 'grid'
  position     int not null default 0,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists idx_sections_scope on sections(scope, position);
drop trigger if exists trg_sections_updated on sections;
create trigger trg_sections_updated before update on sections
  for each row execute function set_updated_at();

create table if not exists section_products (
  section_id   uuid not null references sections(id) on delete cascade,
  product_id   uuid not null references products(id) on delete cascade,
  position     int not null default 0,
  primary key (section_id, product_id)
);

-- ============================================================================
-- 7. COUPONS & OFFERS
-- ============================================================================
--  discount_type: 'percent' | 'fixed' | 'free_shipping'
--  applies_to:    'all' | 'category' | 'product'
create table if not exists coupons (
  id                uuid primary key default gen_random_uuid(),
  code              text not null unique,
  title             text,
  description       text,
  discount_type     text not null default 'percent',
  discount_value    numeric(12,2) not null default 0,
  applies_to        text not null default 'all',
  category_ids      uuid[] not null default '{}',
  product_ids       uuid[] not null default '{}',
  min_order_amount  numeric(12,2) not null default 0,
  max_discount      numeric(12,2),          -- cap for percentage coupons
  usage_limit       int,                    -- total redemptions allowed
  per_user_limit    int,
  used_count        int not null default 0,
  is_active         boolean not null default true,
  starts_at         timestamptz,
  ends_at           timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
drop trigger if exists trg_coupons_updated on coupons;
create trigger trg_coupons_updated before update on coupons
  for each row execute function set_updated_at();

create table if not exists coupon_redemptions (
  id          uuid primary key default gen_random_uuid(),
  coupon_id   uuid not null references coupons(id) on delete cascade,
  user_id     uuid references auth.users(id) on delete set null,
  order_id    uuid,
  created_at  timestamptz not null default now()
);

-- ============================================================================
-- 8. CART / ORDERS
-- ============================================================================
create table if not exists carts (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid references auth.users(id) on delete cascade,
  session_id   text,                       -- for guests
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create table if not exists cart_items (
  id           uuid primary key default gen_random_uuid(),
  cart_id      uuid not null references carts(id) on delete cascade,
  product_id   uuid not null references products(id) on delete cascade,
  variant_id   uuid references product_variants(id) on delete set null,
  quantity     int not null default 1,
  unit_price   numeric(12,2) not null,
  created_at   timestamptz not null default now()
);

do $$ begin
  create type order_status as enum
    ('pending','confirmed','processing','out_for_delivery','delivered','cancelled','refunded');
exception when duplicate_object then null; end $$;

create table if not exists orders (
  id               uuid primary key default gen_random_uuid(),
  order_number     text not null unique default ('FC' || to_char(now(),'YYMMDD') || lpad((floor(random()*100000))::text,5,'0')),
  user_id          uuid references auth.users(id) on delete set null,
  status           order_status not null default 'pending',
  subtotal         numeric(12,2) not null default 0,
  discount         numeric(12,2) not null default 0,
  delivery_fee     numeric(12,2) not null default 0,
  total            numeric(12,2) not null default 0,
  coupon_code      text,
  address          jsonb,
  phone            text,
  note             text,
  placed_at        timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
drop trigger if exists trg_orders_updated on orders;
create trigger trg_orders_updated before update on orders
  for each row execute function set_updated_at();

create table if not exists order_items (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references orders(id) on delete cascade,
  product_id   uuid references products(id) on delete set null,
  variant_id   uuid references product_variants(id) on delete set null,
  name         text not null,             -- snapshot
  unit_price   numeric(12,2) not null,
  quantity     int not null,
  line_total   numeric(12,2) not null
);

-- ============================================================================
-- 9. SEARCH RPC — used by global + category search (ranked, fuzzy)
-- ============================================================================
create or replace function search_products(q text, cat uuid default null, lim int default 24)
returns setof products as $$
  select p.* from products p
  where p.is_active
    and (cat is null or p.category_id = cat)
    and (
      q is null or q = '' or
      p.search_tsv @@ plainto_tsquery('simple', q) or
      p.name ilike '%' || q || '%'
    )
  order by
    (case when q is null or q = '' then 0
          else ts_rank(p.search_tsv, plainto_tsquery('simple', q)) end) desc,
    similarity(p.name, coalesce(q,'')) desc,
    p.sales_count desc
  limit lim;
$$ language sql stable;

-- Increment a coupon's redemption counter atomically.
create or replace function increment_coupon_usage(p_code text) returns void as $$
  update coupons set used_count = used_count + 1 where code = upper(p_code);
$$ language sql;

-- ============================================================================
-- 10. ROW-LEVEL SECURITY (public read for catalogue; writes via service role)
-- ============================================================================
alter table categories       enable row level security;
alter table products         enable row level security;
alter table product_variants enable row level security;
alter table banners          enable row level security;
alter table sections         enable row level security;
alter table section_products enable row level security;
alter table coupons          enable row level security;

do $$ begin
  -- Public, read-only access to active catalogue content
  create policy pub_categories on categories for select using (is_active);
  create policy pub_products   on products   for select using (is_active);
  create policy pub_variants   on product_variants for select using (is_active);
  create policy pub_banners    on banners    for select using (is_active);
  create policy pub_sections   on sections   for select using (is_active);
  create policy pub_secprod    on section_products for select using (true);
  create policy pub_coupons    on coupons    for select using (is_active);
exception when duplicate_object then null; end $$;

-- NOTE: the Express backend uses the Supabase SERVICE ROLE key, which bypasses
-- RLS, for all admin create/update/delete operations.

-- ============================================================================
-- 11. GRANTS — required for PostgREST (local Supabase doesn't add these auto)
-- ============================================================================
grant usage on schema public to anon, authenticated, service_role;

grant all  on all tables    in schema public to service_role;
grant all  on all sequences in schema public to service_role;
grant all  on all functions in schema public to service_role;

grant select on all tables    in schema public to anon, authenticated;
grant select on all sequences in schema public to anon, authenticated;
grant execute on all functions in schema public to anon, authenticated;

alter default privileges in schema public grant all     on tables    to service_role;
alter default privileges in schema public grant all     on sequences to service_role;
alter default privileges in schema public grant select  on tables    to anon, authenticated;
alter default privileges in schema public grant select  on sequences to anon, authenticated;
