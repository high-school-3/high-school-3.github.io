-- ============================================================
-- High School 3 — المحادثة العامة + بلاغات الرسائل
-- 1) chat_messages: غرفة عامة واحدة، نص و/أو صورة، تعديل/حذف ذاتي، حذف إداري
-- 2) chat_reports: بلاغ واحد لكل مستخدم لكل رسالة + حدود ضد السبام
-- 3) rate limit + منع التكرار على مستوى قاعدة البيانات (trigger)
-- 4) bucket صور المحادثة بحد 2MB
-- ============================================================

/* ---------- chat_messages ---------- */
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  body text,
  image_url text,
  edited_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists chat_messages_created on public.chat_messages (created_at desc);
create index if not exists chat_messages_user on public.chat_messages (user_id, created_at desc);

alter table public.chat_messages enable row level security;

-- قراءة الغرفة لكل المسجلين
drop policy if exists chat_read on public.chat_messages;
create policy chat_read on public.chat_messages
  for select using (auth.role() = 'authenticated');

-- إرسال: رسالتك أنت فقط، غير محظور، نص حتى 1000 حرف أو صورة
drop policy if exists chat_insert on public.chat_messages;
create policy chat_insert on public.chat_messages
  for insert with check (
    auth.uid() = user_id
    and not public.is_blocked()
    and char_length(coalesce(body, '')) <= 1000
    and (nullif(btrim(coalesce(body, '')), '') is not null or image_url is not null)
  );

-- تعديل: صاحب الرسالة فقط
drop policy if exists chat_update_own on public.chat_messages;
create policy chat_update_own on public.chat_messages
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- حذف: صاحب الرسالة أو الإدارة (students permission = فريق الدعم/الإدارة)
drop policy if exists chat_delete on public.chat_messages;
create policy chat_delete on public.chat_messages
  for delete using (auth.uid() = user_id or public.has_perm('students'));

-- حارس الإرسال: rate limit + منع التكرار
create or replace function public.chat_message_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  recent_count int;
  dup_count int;
begin
  -- 8 رسائل كحد أقصى في الدقيقة
  select count(*) into recent_count from public.chat_messages
   where user_id = new.user_id and created_at > now() - interval '60 seconds';
  if recent_count >= 8 then
    raise exception 'rate_limited: رسائل كتير بسرعة، استنى دقيقة وجرب تاني';
  end if;
  -- نفس النص بالظبط خلال 5 دقائق = مكرر
  if nullif(btrim(coalesce(new.body, '')), '') is not null then
    select count(*) into dup_count from public.chat_messages
     where user_id = new.user_id
       and body is not null
       and lower(btrim(body)) = lower(btrim(new.body))
       and created_at > now() - interval '5 minutes';
    if dup_count > 0 then
      raise exception 'duplicate_message: نفس الرسالة اتبعتت قبل كده';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists chat_messages_guard on public.chat_messages;
create trigger chat_messages_guard
  before insert on public.chat_messages
  for each row execute function public.chat_message_guard();

/* ---------- chat_reports ---------- */
create table if not exists public.chat_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  message_id uuid references public.chat_messages(id) on delete set null,
  message_user_id uuid,
  message_body text,
  message_image_url text,
  reason text,
  status text not null default 'open',
  created_at timestamptz not null default now(),
  unique (reporter_id, message_id)
);
create index if not exists chat_reports_status on public.chat_reports (status, created_at desc);

alter table public.chat_reports enable row level security;

drop policy if exists chat_reports_insert on public.chat_reports;
create policy chat_reports_insert on public.chat_reports
  for insert with check (auth.uid() = reporter_id and not public.is_blocked());

drop policy if exists chat_reports_read on public.chat_reports;
create policy chat_reports_read on public.chat_reports
  for select using (auth.uid() = reporter_id or public.has_perm('students'));

drop policy if exists chat_reports_update on public.chat_reports;
create policy chat_reports_update on public.chat_reports
  for update using (public.has_perm('students')) with check (public.has_perm('students'));

-- حارس البلاغات: 5 بلاغات في الساعة كحد أقصى + 20 بلاغ مفتوح
create or replace function public.chat_report_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  hourly int;
  open_count int;
begin
  select count(*) into hourly from public.chat_reports
   where reporter_id = new.reporter_id and created_at > now() - interval '1 hour';
  if hourly >= 5 then
    raise exception 'report_rate_limited: وصلت للحد الأقصى من البلاغات، جرب بعد ساعة';
  end if;
  select count(*) into open_count from public.chat_reports
   where reporter_id = new.reporter_id and status = 'open';
  if open_count >= 20 then
    raise exception 'too_many_open_reports: عندك بلاغات كتير مفتوحة بالفعل';
  end if;
  return new;
end;
$$;

drop trigger if exists chat_reports_guard on public.chat_reports;
create trigger chat_reports_guard
  before insert on public.chat_reports
  for each row execute function public.chat_report_guard();

/* ---------- صور المحادثة (bucket بحد 2MB) ---------- */
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('chat-images', 'chat-images', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update set file_size_limit = 2097152, allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp'];

drop policy if exists chat_images_read on storage.objects;
create policy chat_images_read on storage.objects
  for select using (bucket_id = 'chat-images');

drop policy if exists chat_images_insert on storage.objects;
create policy chat_images_insert on storage.objects
  for insert with check (
    bucket_id = 'chat-images'
    and auth.role() = 'authenticated'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists chat_images_delete on storage.objects;
create policy chat_images_delete on storage.objects
  for delete using (
    bucket_id = 'chat-images'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.has_perm('students'))
  );

-- دور العضو (طالب/إدارة) ليس بيانات خاصة — مطلوب لشارة الإدارة في المحادثة
create or replace view public.public_profiles as
  select id, full_name, avatar_url, bio, level, xp, role from public.profiles;
