-- ============================================================
-- High School 3 — مخطط قاعدة البيانات على Supabase
-- شغّل الملف ده في: Supabase Dashboard > SQL Editor > New query
-- ============================================================

-- 1) جدول الملفات الشخصية
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text,
  full_name text,
  role text not null default 'student' check (role in ('student','admin')),
  level int not null default 1,
  xp int not null default 0,
  created_at timestamptz not null default now()
);

-- 2) المواد والأبواب
create table if not exists public.subjects (
  id text primary key default gen_random_uuid()::text,
  slug text unique not null,
  name text not null,
  short text,
  color text default '#ff7a18',
  icon text default 'book-open',
  sort int default 1,
  created_at timestamptz not null default now()
);

create table if not exists public.chapters (
  id text primary key default gen_random_uuid()::text,
  subject text not null references public.subjects(slug) on delete cascade,
  title text not null,
  sort int default 1,
  created_at timestamptz not null default now()
);

-- 3) بنك الأسئلة
create table if not exists public.questions (
  id text primary key default gen_random_uuid()::text,
  subject text not null,
  chapter text,
  exam_id text,
  text text not null,
  options jsonb not null,
  correct int not null default 0,
  explanation text,
  ltr boolean default false,
  difficulty text default 'medium',
  active boolean default true,
  created_at timestamptz not null default now()
);
create index if not exists questions_subject_idx on public.questions(subject);
create index if not exists questions_chapter_idx on public.questions(chapter);

-- 4) الامتحانات
create table if not exists public.exams (
  id text primary key default gen_random_uuid()::text,
  subject text,
  title text not null,
  minutes int not null default 15,
  type text default 'model',
  question_ids jsonb not null default '[]'::jsonb,
  published boolean default true,
  created_at timestamptz not null default now()
);

-- 5) النتائج
create table if not exists public.results (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references auth.users on delete cascade,
  exam_id text,
  subject text,
  title text,
  score int not null default 0,
  total int not null default 0,
  percent int not null default 0,
  seconds int default 0,
  answers jsonb default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists results_user_idx on public.results(user_id, created_at desc);

-- 6) الأخطاء
create table if not exists public.mistakes (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references auth.users on delete cascade,
  question_id text not null,
  subject text,
  wrong_count int not null default 1,
  last_wrong_at timestamptz default now(),
  resolved boolean default false,
  created_at timestamptz not null default now()
);
create index if not exists mistakes_user_idx on public.mistakes(user_id);

-- 7) الأسئلة المحفوظة
create table if not exists public.bookmarks (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references auth.users on delete cascade,
  question_id text not null,
  created_at timestamptz not null default now()
);

-- 8) جداول المذاكرة
create table if not exists public.study_plans (
  id text primary key default gen_random_uuid()::text,
  user_id uuid not null references auth.users on delete cascade,
  day date not null,
  items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  unique(user_id, day)
);

-- 9) استخدام المدرس الذكي (لحد الاستخدام اليومي)
create table if not exists public.ai_usage (
  user_id uuid not null references auth.users on delete cascade,
  day date not null default current_date,
  count int not null default 0,
  primary key (user_id, day)
);

-- ============================================================
-- دالة الأدمن + إنشاء البروفايل تلقائيًا
-- ============================================================
create or replace function public.is_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin');
$$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)),
          case when lower(new.email) = lower('alsydymarbsam@gmail.com') then 'admin' else 'student' end)
  on conflict (id) do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- RLS
-- ============================================================
alter table public.profiles    enable row level security;
alter table public.subjects    enable row level security;
alter table public.chapters    enable row level security;
alter table public.questions   enable row level security;
alter table public.exams       enable row level security;
alter table public.results     enable row level security;
alter table public.mistakes    enable row level security;
alter table public.bookmarks   enable row level security;
alter table public.study_plans enable row level security;
alter table public.ai_usage    enable row level security;

-- profiles: الجميع يقرأ الاسم/المستوى (للترتيب)، وتعديل بياناتك فقط
drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select using (true);
drop policy if exists profiles_insert on public.profiles;
create policy profiles_insert on public.profiles for insert with check (auth.uid() = id);
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update using (auth.uid() = id or public.is_admin());

-- حماية: ممنوع أي مستخدم يرفع نفسه أدمن (تغيير role محجوز للأدمن فقط)
create or replace function public.guard_profile_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role and not public.is_admin() then
    new.role := old.role;
  end if;
  return new;
end; $$;

drop trigger if exists profiles_guard_role on public.profiles;
create trigger profiles_guard_role before update on public.profiles
  for each row execute function public.guard_profile_role();

-- المحتوى: قراءة للجميع، كتابة للأدمن فقط
do $$
declare t text;
begin
  foreach t in array array['subjects','chapters','questions','exams'] loop
    execute format('drop policy if exists %I_read on public.%I', t, t);
    execute format('create policy %I_read on public.%I for select using (true)', t, t);
    execute format('drop policy if exists %I_write on public.%I', t, t);
    execute format('create policy %I_write on public.%I for all using (public.is_admin()) with check (public.is_admin())', t, t);
  end loop;
end $$;

-- نتائج: صاحبها يقرأ ويكتب، والأدمن يقرأ الكل
drop policy if exists results_own on public.results;
create policy results_own on public.results for select using (auth.uid() = user_id or public.is_admin());
drop policy if exists results_insert on public.results;
create policy results_insert on public.results for insert with check (auth.uid() = user_id);
drop policy if exists results_delete on public.results;
create policy results_delete on public.results for delete using (auth.uid() = user_id or public.is_admin());

-- جداول المستخدم
do $$
declare t text;
begin
  foreach t in array array['mistakes','bookmarks','study_plans','ai_usage'] loop
    execute format('drop policy if exists %I_own on public.%I', t, t);
    execute format('create policy %I_own on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)', t, t);
  end loop;
end $$;

-- ============================================================
-- لوحة الترتيب (بدون كشف إجابات الآخرين)
-- ============================================================
create or replace function public.leaderboard(period_days int default 3650)
returns table (user_id uuid, name text, percent int, exams int)
language sql security definer stable set search_path = public as $$
  select r.user_id,
         coalesce(p.full_name, 'طالب') as name,
         round(avg(r.percent))::int as percent,
         count(*)::int as exams
  from public.results r
  left join public.profiles p on p.id = r.user_id
  where r.created_at >= now() - (period_days || ' days')::interval
  group by r.user_id, p.full_name
  order by percent desc, exams desc
  limit 100;
$$;
grant execute on function public.leaderboard(int) to authenticated;

-- ============================================================
-- ملاحظات
-- ============================================================
-- • بعد تنفيذ الملف: Authentication > Providers > Email = مفعّل.
-- • لو مش عايز تأكيد الإيميل: Authentication > Sign In / Providers > Email > Confirm email = off.
-- • ملف supabase/seed.sql بيضيف المواد والأبواب و90 سؤال.
-- • مفتاح anon فقط هو اللي بيتحط في الموقع. مفتاح service_role لا يوضع في الكود أبدًا.
