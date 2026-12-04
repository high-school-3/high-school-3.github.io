-- Phase 5a: identity/login overhaul (no external keys needed)

-- 1. profile fields
alter table public.profiles
  add column if not exists username text,
  add column if not exists display_name text,
  add column if not exists bio text,
  add column if not exists cover_url text,
  add column if not exists verified boolean not null default false,
  add column if not exists username_changed_at timestamptz,
  add column if not exists show_activity boolean not null default true,
  add column if not exists allow_messages boolean not null default true,
  add column if not exists discoverable boolean not null default true;

create unique index if not exists profiles_username_key on public.profiles (lower(username)) where username is not null;
alter table public.profiles add constraint username_format check (username is null or username ~ '^[a-zA-Z0-9_]{3,20}$');

-- 2. private fields (admin/owner only, same RLS pattern as email/phone)
alter table public.profile_private
  add column if not exists dob date,
  add column if not exists terms_accepted_at timestamptz,
  add column if not exists failed_attempts int not null default 0,
  add column if not exists locked_until timestamptz;

-- 3. reserved usernames (admin-managed blocklist)
create table if not exists public.reserved_usernames (
  username text primary key,
  created_at timestamptz not null default now()
);
alter table public.reserved_usernames enable row level security;
create policy reserved_read on public.reserved_usernames for select using (true);
create policy reserved_admin on public.reserved_usernames for all using (public.has_perm('students')) with check (public.has_perm('students'));
insert into public.reserved_usernames (username) values
  ('admin'), ('administrator'), ('support'), ('help'), ('system'), ('moderator'),
  ('mod'), ('official'), ('root'), ('owner'), ('teacher'), ('staff'), ('highschool3')
on conflict do nothing;

-- 4. device registry (sessions/devices page)
create table if not exists public.devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  device_key text not null,
  browser text, os text, label text,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  trusted boolean not null default false,
  revoked boolean not null default false,
  unique (user_id, device_key)
);
alter table public.devices enable row level security;
create policy devices_own on public.devices for select using (auth.uid() = user_id);
create policy devices_own_ins on public.devices for insert with check (auth.uid() = user_id);
create policy devices_own_upd on public.devices for update using (auth.uid() = user_id);
create policy devices_admin on public.devices for select using (public.has_perm('students'));

-- 5. security log (logins, changes, lockouts)
create table if not exists public.security_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  event text not null,
  meta jsonb not null default '{}',
  created_at timestamptz not null default now()
);
alter table public.security_log enable row level security;
create policy seclog_own on public.security_log for select using (auth.uid() = user_id);
create policy seclog_own_ins on public.security_log for insert with check (auth.uid() = user_id);
create policy seclog_admin on public.security_log for select using (public.has_perm('students'));

-- 6. user blocking (chat/social)
create table if not exists public.user_blocks (
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id)
);
alter table public.user_blocks enable row level security;
create policy blocks_own on public.user_blocks for select using (auth.uid() = blocker_id);
create policy blocks_own_ins on public.user_blocks for insert with check (auth.uid() = blocker_id);
create policy blocks_own_del on public.user_blocks for delete using (auth.uid() = blocker_id);

-- 7. recovery codes (hashed, single use)
create table if not exists public.recovery_codes (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  code_hash text not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.recovery_codes enable row level security;
create policy rcodes_own on public.recovery_codes for select using (auth.uid() = user_id);
create policy rcodes_own_ins on public.recovery_codes for insert with check (auth.uid() = user_id);
create policy rcodes_own_upd on public.recovery_codes for update using (auth.uid() = user_id);
create policy rcodes_own_del on public.recovery_codes for delete using (auth.uid() = user_id);
