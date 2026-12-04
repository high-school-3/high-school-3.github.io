-- ============================================================
-- High School 3 — privacy migration
-- email + phone move to a private table; profiles readable only
-- by the owner or staff; public profile view for name/avatar/bio/level.
-- Run once against the project (already applied to the live project).
-- ============================================================
begin;

alter table public.profiles add column if not exists bio text;

create table if not exists public.profile_private (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  phone text,
  updated_at timestamptz not null default now()
);
alter table public.profile_private enable row level security;

insert into public.profile_private (user_id, email, phone)
select id, email, phone from public.profiles
on conflict (user_id) do update
  set email = coalesce(excluded.email, public.profile_private.email),
      phone = coalesce(excluded.phone, public.profile_private.phone);

drop policy if exists pp_read on public.profile_private;
create policy pp_read on public.profile_private for select
  using (auth.uid() = user_id or public.has_perm('students') or public.is_admin());

drop policy if exists pp_ins on public.profile_private;
create policy pp_ins on public.profile_private for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists pp_upd on public.profile_private;
create policy pp_upd on public.profile_private for update
  using (auth.uid() = user_id or public.has_perm('students') or public.is_admin());

-- profiles: owner or staff only (was readable by everyone before)
drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select
  using (auth.uid() = id or public.has_perm('students') or public.is_admin());

-- public, non-sensitive fields for any signed-in user
drop view if exists public.public_profiles;
create view public.public_profiles with (security_invoker = false) as
  select id, full_name, avatar_url, bio, level, xp from public.profiles;
grant select on public.public_profiles to authenticated, anon;

-- signup trigger writes the email into the private table
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path to 'public' as $fn$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)),
          case when lower(new.email) = lower('alsydymarbsam@gmail.com') then 'admin' else 'student' end)
  on conflict (id) do nothing;
  insert into public.profile_private (user_id, email)
  values (new.id, new.email)
  on conflict (user_id) do update set email = excluded.email;
  return new;
end; $fn$;

alter table public.profiles drop column if exists email;
alter table public.profiles drop column if exists phone;

-- the owner keeps the admin role no matter what an update tries to set
create or replace function public.guard_profile_role()
returns trigger language plpgsql security definer set search_path to 'public' as $fn$
begin
  if new.role is distinct from old.role then
    if exists (select 1 from public.profile_private pp
               where pp.user_id = new.id and lower(pp.email) = lower('alsydymarbsam@gmail.com')) then
      new.role := 'admin';
    elsif not public.is_admin() then
      new.role := old.role;
    end if;
  end if;
  return new;
end; $fn$;

commit;
