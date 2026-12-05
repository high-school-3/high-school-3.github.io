create table if not exists public.user_activity (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null default 'view',
  ref text not null,
  title text,
  created_at timestamptz not null default now()
);
create index if not exists user_activity_user_idx on public.user_activity(user_id, created_at desc);
alter table public.user_activity enable row level security;
drop policy if exists ua_all on public.user_activity;
create policy ua_all on public.user_activity for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create table if not exists public.user_favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  ref text not null,
  title text,
  created_at timestamptz not null default now(),
  primary key (user_id, ref)
);
alter table public.user_favorites enable row level security;
drop policy if exists uf_all on public.user_favorites;
create policy uf_all on public.user_favorites for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create table if not exists public.perf_samples (
  id bigserial primary key,
  user_id uuid references auth.users(id) on delete set null,
  route text,
  ttfb_ms int,
  load_ms int,
  render_ms int,
  js_errors int not null default 0,
  device text,
  created_at timestamptz not null default now()
);
create index if not exists perf_samples_created_idx on public.perf_samples(created_at desc);
alter table public.perf_samples enable row level security;
drop policy if exists ps_ins on public.perf_samples;
create policy ps_ins on public.perf_samples for insert to authenticated
  with check (user_id = auth.uid());
drop policy if exists ps_read on public.perf_samples;
create policy ps_read on public.perf_samples for select to authenticated
  using (public.is_admin());
