-- Admins can see and fix every group from inside the app.
create table public.app_admins (
  user_id uuid primary key references auth.users on delete cascade
);
alter table public.app_admins enable row level security;
-- No policies: only security-definer functions read it.

-- Jonas (project owner).
insert into public.app_admins (user_id) values ('5f26c64e-a0df-4e25-967e-cef87a62a8bc');

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.app_admins where user_id = auth.uid())
$$;

create function public.assert_admin() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only' using errcode = '42501'; end if;
end $$;

-- Everything an admin needs on one screen.
create function public.admin_overview() returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.assert_admin();
  return json_build_object(
    'circles', (select coalesce(json_agg(json_build_object('id', c.id, 'name', c.name, 'invite_code', c.invite_code) order by c.created_at), '[]') from public.circles c),
    'families', (select coalesce(json_agg(json_build_object('id', f.id, 'circle_id', f.circle_id, 'name', f.name,
        'members', (select coalesce(json_agg(m.name order by m.created_at), '[]') from public.members m where m.family_id = f.id),
        'meals', (select count(*) from public.meals x where x.cook_family_id = f.id)) order by f.created_at), '[]') from public.families f),
    'users', (select coalesce(json_agg(json_build_object('id', u.id, 'email', u.email, 'created_at', u.created_at,
        'last_sign_in_at', u.last_sign_in_at, 'family_id', l.family_id, 'is_admin', a.user_id is not null) order by u.created_at), '[]')
      from auth.users u left join public.family_logins l on l.user_id = u.id left join public.app_admins a on a.user_id = u.id)
  );
end $$;

-- Take a login out of its family. The account stays; next visit they join again.
create function public.admin_unlink_user(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.assert_admin();
  delete from public.family_logins where user_id = target;
end $$;

-- Put a login into a family (moving it if needed).
create function public.admin_move_user(target uuid, to_family uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.assert_admin();
  if not exists (select 1 from public.families where id = to_family) then raise exception 'No such family'; end if;
  insert into public.family_logins (user_id, family_id) values (target, to_family)
  on conflict (user_id) do update set family_id = excluded.family_id;
end $$;

-- Delete an account entirely. Admins can't delete themselves here.
create function public.admin_delete_user(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.assert_admin();
  if target = auth.uid() then raise exception 'You can''t delete your own account here'; end if;
  delete from auth.users where id = target;
end $$;

-- Delete a family with its people, meals and claims. Logins in it become unlinked.
create function public.admin_delete_family(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.assert_admin();
  delete from public.families where id = target;
end $$;

-- Anyone can leave the family they joined by mistake.
create function public.leave_family() returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.family_logins where user_id = auth.uid();
end $$;

revoke execute on function public.is_admin, public.assert_admin, public.admin_overview, public.admin_unlink_user,
  public.admin_move_user, public.admin_delete_user, public.admin_delete_family, public.leave_family from anon, public;
grant execute on function public.is_admin, public.admin_overview, public.admin_unlink_user,
  public.admin_move_user, public.admin_delete_user, public.admin_delete_family, public.leave_family to authenticated;
