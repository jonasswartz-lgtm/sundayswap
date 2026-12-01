-- Sunday Swap: shared data model with row-level security.
-- A "circle" is a group of families that swap meals (v1: one cul-de-sac).
-- Each login belongs to exactly one family. Families see only their own circle.

create type public.diet as enum ('omni', 'pesc', 'veg');

create table public.circles (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 80),
  invite_code text not null unique default upper(substr(md5(gen_random_uuid()::text), 1, 6)),
  created_at timestamptz not null default now()
);

create table public.families (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles on delete cascade,
  name text not null check (length(name) between 1 and 80),
  created_at timestamptz not null default now()
);
create index on public.families (circle_id);

create table public.members (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families on delete cascade,
  name text not null check (length(name) between 1 and 60),
  diet public.diet not null default 'omni',
  created_at timestamptz not null default now()
);
create index on public.members (family_id);

-- Which family a login belongs to.
create table public.family_logins (
  user_id uuid primary key references auth.users on delete cascade default auth.uid(),
  family_id uuid not null references public.families on delete cascade
);
create index on public.family_logins (family_id);

create table public.meals (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles on delete cascade,
  cook_family_id uuid not null references public.families on delete cascade,
  sunday date not null check (extract(isodow from sunday) = 7),
  title text not null check (length(title) between 1 and 80),
  notes text not null default '' check (length(notes) <= 240),
  tags text[] not null default '{}',
  shares int not null check (shares between 1 and 12),
  pickup_time time not null,
  created_at timestamptz not null default now(),
  unique (cook_family_id, sunday)
);
create index on public.meals (circle_id, sunday);

create table public.claims (
  meal_id uuid not null references public.meals on delete cascade,
  family_id uuid not null references public.families on delete cascade,
  shares int not null default 1 check (shares > 0),
  created_at timestamptz not null default now(),
  primary key (meal_id, family_id)
);
create index on public.claims (family_id);

-- Helpers (security definer so policies don't recurse).
create function public.my_family_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select family_id from public.family_logins where user_id = auth.uid()
$$;

create function public.my_circle_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select f.circle_id from public.family_logins l join public.families f on f.id = l.family_id
  where l.user_id = auth.uid()
$$;

alter table public.circles enable row level security;
alter table public.families enable row level security;
alter table public.members enable row level security;
alter table public.family_logins enable row level security;
alter table public.meals enable row level security;
alter table public.claims enable row level security;

create policy "see my circle" on public.circles for select to authenticated
  using (id = (select public.my_circle_id()));

create policy "see families in my circle" on public.families for select to authenticated
  using (circle_id = (select public.my_circle_id()));
create policy "rename my family" on public.families for update to authenticated
  using (id = (select public.my_family_id())) with check (id = (select public.my_family_id()));

create policy "see members in my circle" on public.members for select to authenticated
  using (family_id in (select id from public.families where circle_id = (select public.my_circle_id())));
create policy "add my members" on public.members for insert to authenticated
  with check (family_id = (select public.my_family_id()));
create policy "edit my members" on public.members for update to authenticated
  using (family_id = (select public.my_family_id())) with check (family_id = (select public.my_family_id()));
create policy "remove my members" on public.members for delete to authenticated
  using (family_id = (select public.my_family_id()));

create policy "see my login" on public.family_logins for select to authenticated
  using (user_id = (select auth.uid()));

create policy "see meals in my circle" on public.meals for select to authenticated
  using (circle_id = (select public.my_circle_id()));
create policy "post my meal" on public.meals for insert to authenticated
  with check (cook_family_id = (select public.my_family_id()) and circle_id = (select public.my_circle_id()));
create policy "edit my meal" on public.meals for update to authenticated
  using (cook_family_id = (select public.my_family_id()))
  with check (cook_family_id = (select public.my_family_id()) and circle_id = (select public.my_circle_id()));
create policy "remove my meal" on public.meals for delete to authenticated
  using (cook_family_id = (select public.my_family_id()));

create policy "see claims in my circle" on public.claims for select to authenticated
  using (meal_id in (select id from public.meals where circle_id = (select public.my_circle_id())));
create policy "claim for my family" on public.claims for insert to authenticated
  with check (family_id = (select public.my_family_id())
    and meal_id in (select id from public.meals where circle_id = (select public.my_circle_id())));
create policy "release my claim" on public.claims for delete to authenticated
  using (family_id = (select public.my_family_id()));

-- The cook keeps one share of their own meal.
create function public.meal_cook_claim() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.claims (meal_id, family_id) values (new.id, new.cook_family_id)
  on conflict do nothing;
  return new;
end $$;
create trigger meal_cook_claim after insert on public.meals
  for each row execute function public.meal_cook_claim();

-- No more claims than shares. Lock the meal row so two families can't take the last share.
create function public.claims_capacity() returns trigger
language plpgsql security definer set search_path = '' as $$
declare cap int; used int;
begin
  select shares into cap from public.meals where id = new.meal_id for update;
  select coalesce(sum(shares), 0) into used from public.claims where meal_id = new.meal_id;
  if used + new.shares > cap then
    raise exception 'All shares of this meal are claimed' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger claims_capacity before insert on public.claims
  for each row execute function public.claims_capacity();

-- Start a new circle with your family in it. Returns the invite code.
create function public.create_circle(circle_name text, family_name text) returns text
language plpgsql security definer set search_path = '' as $$
declare c public.circles; fam_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if public.my_family_id() is not null then raise exception 'You already belong to a family'; end if;
  insert into public.circles (name) values (circle_name) returning * into c;
  insert into public.families (circle_id, name) values (c.id, family_name) returning id into fam_id;
  insert into public.family_logins (user_id, family_id) values (auth.uid(), fam_id);
  return c.invite_code;
end $$;

-- Families already in the circle with this code, so a second parent can join theirs.
create function public.circle_families(code text) returns table (id uuid, name text, circle_name text)
language sql stable security definer set search_path = '' as $$
  select f.id, f.name, c.name from public.circles c join public.families f on f.circle_id = c.id
  where c.invite_code = upper(trim(code)) and auth.uid() is not null
  order by f.created_at
$$;

-- Join a circle by code: either an existing family (existing_family) or a new one (family_name).
create function public.join_circle(code text, family_name text default null, existing_family uuid default null)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare cid uuid; fam_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if public.my_family_id() is not null then raise exception 'You already belong to a family'; end if;
  select id into cid from public.circles where invite_code = upper(trim(code));
  if cid is null then raise exception 'That invite code does not match a group'; end if;
  if existing_family is not null then
    select id into fam_id from public.families where id = existing_family and circle_id = cid;
    if fam_id is null then raise exception 'That family is not in this group'; end if;
  else
    if coalesce(trim(family_name), '') = '' then raise exception 'Enter your family name'; end if;
    insert into public.families (circle_id, name) values (cid, trim(family_name)) returning id into fam_id;
  end if;
  insert into public.family_logins (user_id, family_id) values (auth.uid(), fam_id);
  return fam_id;
end $$;

revoke execute on function public.create_circle, public.circle_families, public.join_circle,
  public.my_family_id, public.my_circle_id from anon, public;
grant execute on function public.create_circle, public.circle_families, public.join_circle,
  public.my_family_id, public.my_circle_id to authenticated;
revoke execute on function public.meal_cook_claim, public.claims_capacity from anon, authenticated, public;

-- Live updates for the board.
alter publication supabase_realtime add table public.meals, public.claims, public.members, public.families;

-- Later, not built yet:
--   * Town-wide matching: circles become discoverable, matched by member diets.
--   * Credits ("cook for N, claim N"): a ledger of earned and spent shares.
--   * Farmers: a providers table (kind = 'farm'), produce listings, and orders
--     with a commission_pct so the app can take a small fee as the connector.
