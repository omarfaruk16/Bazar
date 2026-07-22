-- ============================================================================
-- FreshCart — Profiles, Wallet & Referral program
-- Apply to an existing database:
--   docker exec -i bazar-postgres-1 psql -U postgres -d freshcart < db/referrals.sql
-- (Also appended to schema.sql so fresh installs get it automatically.)
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 9. USER PROFILES  (one row per Supabase auth user; id = auth uid)
-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
-- 10. WALLET  (pending = held "stock money", available = withdrawable income)
-- ---------------------------------------------------------------------------
create table if not exists wallets (
  user_id           uuid primary key references profiles(id) on delete cascade,
  available_balance numeric(12,2) not null default 0,
  pending_balance   numeric(12,2) not null default 0,
  total_earned      numeric(12,2) not null default 0,
  total_withdrawn   numeric(12,2) not null default 0,
  updated_at        timestamptz not null default now()
);

-- Auto-create a wallet row whenever a profile is created.
create or replace function profile_after_insert() returns trigger as $$
begin
  insert into wallets (user_id) values (new.id) on conflict (user_id) do nothing;
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_profile_wallet on profiles;
create trigger trg_profile_wallet after insert on profiles
  for each row execute function profile_after_insert();

-- ---------------------------------------------------------------------------
-- 11. WALLET LEDGER  (every credit/debit)
--   type:   referral_commission | withdrawal | adjustment
--   status: pending | available | withdrawn | cancelled
-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
-- 12. WITHDRAWAL REQUESTS
--   status: requested | approved | paid | rejected
-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
-- 13. REFERRAL PROGRAM SETTINGS  (single config row, id = true)
-- ---------------------------------------------------------------------------
create table if not exists referral_settings (
  id                       boolean primary key default true,
  is_active                boolean not null default true,
  commission_percent       numeric(6,2) not null default 5,
  min_order_amount         numeric(12,2) not null default 0,
  max_commission_per_order numeric(12,2),
  hold_days                int not null default 7,
  commission_scope         text not null default 'every_order',  -- first_order | every_order
  eligible_days            int,                                  -- referral valid N days after signup (null = forever)
  min_withdrawal           numeric(12,2) not null default 100,
  terms                    text,
  updated_at               timestamptz not null default now(),
  constraint referral_settings_singleton check (id)
);
insert into referral_settings (id) values (true) on conflict (id) do nothing;

drop trigger if exists trg_referral_settings_updated on referral_settings;
create trigger trg_referral_settings_updated before update on referral_settings
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- 14. RELEASE MATURED COMMISSIONS  (pending → available once hold time passed)
-- Call lazily before reading a wallet, or from an admin/cron trigger.
-- ---------------------------------------------------------------------------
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
