-- ============================================================
-- High School 3 — ترقية لوحة الإدارة (نُفّذت على المشروع)
-- الصلاحيات، إدارة الطلاب، الإشعارات، سجل العمليات، مركز الامتحانات
-- ============================================================

-- 1) الملف الشخصي: أدوار وصلاحيات وحالة الحساب
alter table public.profiles add column if not exists role text not null default 'student';
alter table public.profiles add column if not exists permissions jsonb not null default '{}'::jsonb;
alter table public.profiles add column if not exists blocked boolean not null default false;
alter table public.profiles add column if not exists blocked_reason text;
alter table public.profiles add column if not exists suspended_until timestamptz;
alter table public.profiles add column if not exists admin_notes text;
alter table public.profiles add column if not exists last_seen timestamptz;
alter table public.profiles add column if not exists device_info text;

-- 2) الامتحانات: محاولات، نافذة زمنية، حالة، تمديد
alter table public.exams add column if not exists attempts int not null default 0;
alter table public.exams add column if not exists starts_at timestamptz;
alter table public.exams add column if not exists ends_at timestamptz;
alter table public.exams add column if not exists status text not null default 'published';
alter table public.exams add column if not exists extra_minutes int not null default 0;
alter table public.exams add column if not exists publish_at timestamptz;
alter table public.questions add column if not exists publish_at timestamptz;

-- 3) الإشعارات (نسخة قديمة كانت موجودة بنفس الاسم، بنعملها من جديد)
drop table if exists public.notifications cascade;
create table if not exists public.notifications (
  id text primary key default gen_random_uuid()::text,
  user_id uuid references auth.users on delete cascade,
  audience text not null default 'user',
  title text not null,
  body text,
  read boolean not null default false,
  created_by uuid,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications(user_id, created_at desc);

-- 4) سجل العمليات الإدارية
create table if not exists public.admin_audit (
  id bigserial primary key,
  actor uuid,
  actor_email text,
  actor_role text,
  action text not null,
  target text,
  details jsonb,
  created_at timestamptz not null default now()
);
create index if not exists admin_audit_created_idx on public.admin_audit(created_at desc);

-- 5) بلاغات الأسئلة
create table if not exists public.question_reports (
  id text primary key default gen_random_uuid()::text,
  question_id text not null,
  user_id uuid references auth.users on delete cascade,
  reason text,
  status text not null default 'open',
  created_at timestamptz not null default now()
);

-- 6) طلبات الموافقة للعمليات الحساسة
create table if not exists public.approvals (
  id text primary key default gen_random_uuid()::text,
  requested_by uuid,
  action text not null,
  payload jsonb,
  status text not null default 'pending',
  decided_by uuid,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);

-- 7) دوال الصلاحيات
create or replace function public.has_perm(p text) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from public.profiles pr
    where pr.id = auth.uid()
      and (pr.role = 'admin' or coalesce((pr.permissions ->> p)::boolean, false))
  );
$$;

create or replace function public.is_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.profiles pr where pr.id = auth.uid() and pr.role = 'admin');
$$;

create or replace function public.is_blocked() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from public.profiles pr
    where pr.id = auth.uid()
      and (pr.blocked = true or (pr.suspended_until is not null and pr.suspended_until > now()))
  );
$$;

-- 8) سياسات المحتوى: الكتابة لأصحاب صلاحية المحتوى/الامتحانات
do $$
declare t text;
begin
  foreach t in array array['subjects','chapters','questions'] loop
    execute format('drop policy if exists %I_write on public.%I', t, t);
    execute format('create policy %I_write on public.%I for all using (public.has_perm(''content'')) with check (public.has_perm(''content''))', t, t);
  end loop;
  foreach t in array array['exams'] loop
    execute format('drop policy if exists %I_write on public.%I', t, t);
    execute format('create policy %I_write on public.%I for all using (public.has_perm(''exams'')) with check (public.has_perm(''exams''))', t, t);
  end loop;
end $$;

-- 9) النتائج: الطالب يشوف نتايجه، وفريق الإدارة يشوف الكل
drop policy if exists results_own on public.results;
create policy results_own on public.results for select using (auth.uid() = user_id or public.has_perm('students'));

-- 10) الملفات الشخصية: القراءة عامة (للترتيب)، التعديل لصاحبه أو لفريق الإدارة
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update
  using (auth.uid() = id or public.has_perm('students'))
  with check (auth.uid() = id or public.has_perm('students'));

-- 11) الإشعارات
alter table public.notifications enable row level security;
drop policy if exists notifications_read on public.notifications;
create policy notifications_read on public.notifications for select
  using (user_id = auth.uid() or audience in ('all','staff') or public.has_perm('notify'));
drop policy if exists notifications_insert on public.notifications;
create policy notifications_insert on public.notifications for insert
  with check (public.has_perm('notify'));
drop policy if exists notifications_update on public.notifications;
create policy notifications_update on public.notifications for update
  using (user_id = auth.uid() or public.has_perm('notify'));

-- 12) سجل العمليات
alter table public.admin_audit enable row level security;
drop policy if exists audit_read on public.admin_audit;
create policy audit_read on public.admin_audit for select using (public.has_perm('students'));
drop policy if exists audit_insert on public.admin_audit;
create policy audit_insert on public.admin_audit for insert with check (auth.uid() is not null);

-- 13) بلاغات الأسئلة
alter table public.question_reports enable row level security;
drop policy if exists reports_insert on public.question_reports;
create policy reports_insert on public.question_reports for insert with check (auth.uid() = user_id);
drop policy if exists reports_read on public.question_reports;
create policy reports_read on public.question_reports for select using (auth.uid() = user_id or public.has_perm('content'));
drop policy if exists reports_update on public.question_reports;
create policy reports_update on public.question_reports for update using (public.has_perm('content'));

-- 14) طلبات الموافقة
alter table public.approvals enable row level security;
drop policy if exists approvals_read on public.approvals;
create policy approvals_read on public.approvals for select using (auth.uid() = requested_by or public.is_admin());
drop policy if exists approvals_insert on public.approvals;
create policy approvals_insert on public.approvals for insert with check (auth.uid() = requested_by);
drop policy if exists approvals_update on public.approvals;
create policy approvals_update on public.approvals for update using (public.is_admin());

-- 15) الحسابات الموقوفة: ما تقدرش تكتب في جداولها
do $$
declare t text;
begin
  foreach t in array array['results','mistakes','bookmarks','study_plans'] loop
    execute format('drop policy if exists %I_not_blocked on public.%I', t, t);
    execute format('create policy %I_not_blocked on public.%I as restrictive for all using (not public.is_blocked()) with check (not public.is_blocked())', t, t);
  end loop;
end $$;

-- 16) تأكيد
select
  (select count(*) from public.profiles) as profiles,
  (select count(*) from public.notifications) as notifications,
  (select count(*) from public.admin_audit) as audit;
