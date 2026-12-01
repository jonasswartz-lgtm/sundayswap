-- Sunday Swap: shared data model (not applied yet).
-- Mirrors src/types.ts. Row-level security policies come with the auth step.

create type diet as enum ('omni', 'pesc', 'veg');

-- A group of families that swap meals (v1: one cul-de-sac).
create table circles (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table families (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references circles on delete cascade,
  name text not null
);

create table members (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families on delete cascade,
  name text not null,
  diet diet not null default 'omni',
  user_id uuid references auth.users -- set for members who log in
);

create table meals (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references circles on delete cascade,
  cook_family_id uuid not null references families on delete cascade,
  sunday date not null,
  title text not null,
  notes text not null default '',
  tags text[] not null default '{}',
  shares int not null check (shares between 1 and 12),
  pickup_time time not null,
  unique (cook_family_id, sunday)
);

create table claims (
  meal_id uuid not null references meals on delete cascade,
  family_id uuid not null references families on delete cascade,
  shares int not null default 1 check (shares > 0),
  primary key (meal_id, family_id)
);

-- Later, not built yet:
--   * Town-wide matching: circles become discoverable, matched by member diets.
--   * Credits ("cook for N, claim N"): a ledger table of earned/spent shares.
--   * Farmers: a providers table (kind = 'farm'), produce listings, and orders
--     with a commission_pct so the app can take a small fee as the connector.
