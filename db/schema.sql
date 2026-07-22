-- ============================================================================
-- FreshCart — Standalone PostgreSQL schema
-- No Supabase dependencies. Connect via pg (pg Pool) from Express.
-- Authentication is handled separately by Supabase Auth (cloud).
-- Run: psql $DATABASE_URL -f db/schema.sql
-- ============================================================================

create extension if not exists "pgcrypto";   -- gen_random_uuid()
create extension if not exists "pg_trgm";    -- trigram similarity search
create extension if not exists "unaccent";   -- accent-insensitive search

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function set_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- ============================================================================
-- 1. CATEGORIES  (self-referential → unlimited nesting)
-- ============================================================================
create table if not exists categories (
  id           uuid primary key default gen_random_uuid(),
  parent_id    uuid references categories(id) on delete cascade,
  name         text not null,
  slug         text not null unique,
  description  text,
  image_url    text,
  icon_bg      text,               -- pastel tile colour e.g. #E3F1FB
  position     int not null default 0,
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
-- 2. PRODUCTS
-- ============================================================================
create table if not exists products (
  id             uuid primary key default gen_random_uuid(),
  category_id    uuid references categories(id) on delete set null,
  name           text not null,
  slug           text not null unique,
  sku            text unique,
  description    text,
  short_desc     text,
  image_url      text,
  gallery        jsonb not null default '[]',
  price          numeric(12,2) not null default 0,
  sale_price     numeric(12,2),
  cost_price     numeric(12,2),
  unit_label     text,
  stock          int not null default 0,
  track_stock    boolean not null default true,
  is_active      boolean not null default true,
  is_featured    boolean not null default false,
  sales_count    int not null default 0,
  view_count     int not null default 0,
  rating         numeric(3,2) not null default 0,
  rating_count   int not null default 0,
  tags           text[] not null default '{}',
  attributes     jsonb not null default '{}',
  meta_title     text,
  meta_description text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  search_tsv     tsvector
);
create index if not exists idx_products_category  on products(category_id);
create index if not exists idx_products_active    on products(is_active);
create index if not exists idx_products_price     on products(price);
create index if not exists idx_products_created   on products(created_at desc);
create index if not exists idx_products_sales     on products(sales_count desc);
create index if not exists idx_products_tsv       on products using gin(search_tsv);
create index if not exists idx_products_name_trgm on products using gin(name gin_trgm_ops);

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

-- ============================================================================
-- 3. PRODUCT VARIANTS
-- ============================================================================
create table if not exists product_variants (
  id           uuid primary key default gen_random_uuid(),
  product_id   uuid not null references products(id) on delete cascade,
  name         text not null,
  sku          text unique,
  options      jsonb not null default '{}',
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
-- 4. HERO BANNERS
-- ============================================================================
create table if not exists banners (
  id           uuid primary key default gen_random_uuid(),
  title        text,
  subtitle     text,
  caption      text,
  image_url    text,
  bg_color     text default '#2F9E5B',
  text_color   text default '#FFFFFF',
  link_type    text,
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
-- 5. HOME / CATEGORY SECTIONS
-- ============================================================================
create table if not exists sections (
  id           uuid primary key default gen_random_uuid(),
  scope        text not null default 'home',
  title        text not null,
  subtitle     text,
  source_type  text not null default 'dynamic',
  conditions   jsonb not null default '{}',
  match_all    boolean not null default true,
  sort_by      text not null default 'newest',
  limit_count  int not null default 12,
  layout       text not null default 'carousel',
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
-- 6. COUPONS & OFFERS
-- ============================================================================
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
  max_discount      numeric(12,2),
  usage_limit       int,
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

-- ============================================================================
-- 7. ORDERS
-- ============================================================================
do $$ begin
  create type order_status as enum
    ('pending','confirmed','processing','out_for_delivery','delivered','cancelled','refunded');
exception when duplicate_object then null; end $$;

create table if not exists orders (
  id               uuid primary key default gen_random_uuid(),
  order_number     text not null unique default ('FC' || to_char(now(),'YYMMDD') || lpad((floor(random()*100000))::text,5,'0')),
  user_id          uuid,            -- nullable; links to Supabase auth user when logged in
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
  name         text not null,
  unit_price   numeric(12,2) not null,
  quantity     int not null,
  line_total   numeric(12,2) not null
);

-- ============================================================================
-- 8. STORED PROCEDURES
-- ============================================================================

-- Full-text + trigram product search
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

-- Increment coupon usage atomically
create or replace function increment_coupon_usage(p_code text) returns void as $$
  update coupons set used_count = used_count + 1 where code = upper(p_code);
$$ language sql;

-- ============================================================================
-- 9. PROFILES, WALLET & REFERRAL PROGRAM
-- ============================================================================

-- User profile — one row per Supabase auth user (id = auth uid).
create table if not exists profiles (
  id            uuid primary key default gen_random_uuid(),
  full_name     text,
  email         text,
  phone         text,
  avatar_url    text,
  referral_code text not null unique,
  referred_by   uuid references profiles(id) on delete set null,
  role          text not null default 'customer',
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists idx_profiles_referral_code on profiles(referral_code);
create index if not exists idx_profiles_referred_by    on profiles(referred_by);

drop trigger if exists trg_profiles_updated on profiles;
create trigger trg_profiles_updated before update on profiles
  for each row execute function set_updated_at();

-- Wallet — pending = held "stock money", available = withdrawable income.
create table if not exists wallets (
  user_id           uuid primary key references profiles(id) on delete cascade,
  available_balance numeric(12,2) not null default 0,
  pending_balance   numeric(12,2) not null default 0,
  total_earned      numeric(12,2) not null default 0,
  total_withdrawn   numeric(12,2) not null default 0,
  updated_at        timestamptz not null default now()
);

create or replace function profile_after_insert() returns trigger as $$
begin
  insert into wallets (user_id) values (new.id) on conflict (user_id) do nothing;
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_profile_wallet on profiles;
create trigger trg_profile_wallet after insert on profiles
  for each row execute function profile_after_insert();

-- Wallet ledger. type: referral_commission | withdrawal | adjustment.
-- status: pending | available | withdrawn | cancelled.
create table if not exists wallet_transactions (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references profiles(id) on delete cascade,
  type             text not null,
  amount           numeric(12,2) not null,
  status           text not null default 'pending',
  order_id         uuid references orders(id) on delete set null,
  referred_user_id uuid references profiles(id) on delete set null,
  note             text,
  available_at     timestamptz,
  created_at       timestamptz not null default now()
);
create index if not exists idx_wallet_tx_user   on wallet_transactions(user_id, created_at desc);
create index if not exists idx_wallet_tx_status on wallet_transactions(status, available_at);
create index if not exists idx_wallet_tx_order  on wallet_transactions(order_id);

-- Withdrawal requests. status: requested | approved | paid | rejected.
create table if not exists withdrawals (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references profiles(id) on delete cascade,
  amount       numeric(12,2) not null,
  method       text,
  details      jsonb,
  status       text not null default 'requested',
  admin_note   text,
  created_at   timestamptz not null default now(),
  processed_at timestamptz
);
create index if not exists idx_withdrawals_user   on withdrawals(user_id, created_at desc);
create index if not exists idx_withdrawals_status on withdrawals(status);

-- Referral program settings — single config row (id = true).
create table if not exists referral_settings (
  id                       boolean primary key default true,
  is_active                boolean not null default true,
  commission_percent       numeric(6,2) not null default 5,
  min_order_amount         numeric(12,2) not null default 0,
  max_commission_per_order numeric(12,2),
  hold_days                int not null default 7,
  commission_scope         text not null default 'every_order',
  eligible_days            int,
  min_withdrawal           numeric(12,2) not null default 100,
  terms                    text,
  updated_at               timestamptz not null default now(),
  constraint referral_settings_singleton check (id)
);
insert into referral_settings (id) values (true) on conflict (id) do nothing;

drop trigger if exists trg_referral_settings_updated on referral_settings;
create trigger trg_referral_settings_updated before update on referral_settings
  for each row execute function set_updated_at();

-- Release matured commissions: pending → available once hold time passed.
create or replace function release_matured_commissions() returns int as $$
declare
  rec record;
  n int := 0;
begin
  for rec in
    select id, user_id, amount from wallet_transactions
    where type = 'referral_commission' and status = 'pending'
      and available_at is not null and available_at <= now()
    for update skip locked
  loop
    update wallet_transactions set status = 'available' where id = rec.id;
    update wallets
      set pending_balance   = greatest(pending_balance - rec.amount, 0),
          available_balance = available_balance + rec.amount,
          updated_at = now()
      where user_id = rec.user_id;
    n := n + 1;
  end loop;
  return n;
end;
$$ language plpgsql;
