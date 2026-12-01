-- Invite someone into your household by email. When that email signs in
-- without a household, they're placed in yours automatically.
create table public.household_invites (
  email text primary key check (email = lower(trim(email)) and email like '%@%'),
  family_id uuid not null references public.families on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.household_invites enable row level security;
-- No policies: only the functions below touch it.

create function public.invite_to_household(invite_email text) returns void
language plpgsql security definer set search_path = '' as $$
declare fam uuid := public.my_family_id(); e text := lower(trim(invite_email));
begin
  if fam is null then raise exception 'Join a household first'; end if;
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'That email doesn''t look right'; end if;
  if exists (select 1 from auth.users u join public.family_logins l on l.user_id = u.id where lower(u.email) = e) then
    raise exception 'That email already belongs to a household. Ask them to tap "Not your household?" first.';
  end if;
  insert into public.household_invites (email, family_id) values (e, fam)
  on conflict (email) do update set family_id = excluded.family_id, created_at = now();
end $$;

create function public.my_household_invites() returns setof text
language sql stable security definer set search_path = '' as $$
  select email from public.household_invites where family_id = public.my_family_id() order by created_at
$$;

create function public.cancel_household_invite(invite_email text) returns void
language sql security definer set search_path = '' as $$
  delete from public.household_invites where email = lower(trim(invite_email)) and family_id = public.my_family_id()
$$;

-- Called after sign-in. Returns the family joined, or null if there was no invite.
create function public.accept_household_invite() returns uuid
language plpgsql security definer set search_path = '' as $$
declare e text; fam uuid;
begin
  if auth.uid() is null or public.my_family_id() is not null then return null; end if;
  select lower(email) into e from auth.users where id = auth.uid();
  delete from public.household_invites where email = e returning family_id into fam;
  if fam is null then return null; end if;
  insert into public.family_logins (user_id, family_id) values (auth.uid(), fam);
  return fam;
end $$;

revoke execute on function public.invite_to_household, public.my_household_invites,
  public.cancel_household_invite, public.accept_household_invite from anon, public;
grant execute on function public.invite_to_household, public.my_household_invites,
  public.cancel_household_invite, public.accept_household_invite to authenticated;
