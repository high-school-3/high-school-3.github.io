-- ============================================================
-- High School 3 — المحادثة Phase 1: قنوات + Realtime + مرفقات ملفات
-- 1) chat_channels: قنوات عامة/مواد + قناة إعلانات للإدارة فقط
-- 2) chat_messages: channel_id + مرفقات ملفات (file_url/file_name/file_size)
-- 3) chat_reads: آخر قراءة لكل مستخدم لكل قناة (مؤشر غير المقروء)
-- 4) bucket ملفات المحادثة chat-files بحد 10MB
-- 5) تفعيل Realtime على chat_messages
-- ============================================================

/* ---------- channels ---------- */
create table if not exists public.chat_channels (
  id text primary key,
  name text not null,
  kind text not null default 'text' check (kind in ('text', 'announcement')),
  position int not null default 0,
  created_at timestamptz not null default now()
);

insert into public.chat_channels (id, name, kind, position) values
  ('general', 'عام', 'text', 1),
  ('english', 'اللغة الإنجليزية', 'text', 2),
  ('arabic', 'اللغة العربية', 'text', 3),
  ('chemistry', 'الكيمياء', 'text', 4),
  ('announcements', 'الإعلانات', 'announcement', 0)
on conflict (id) do nothing;

alter table public.chat_channels enable row level security;

drop policy if exists chat_channels_read on public.chat_channels;
create policy chat_channels_read on public.chat_channels
  for select using (auth.role() = 'authenticated');

drop policy if exists chat_channels_admin_insert on public.chat_channels;
create policy chat_channels_admin_insert on public.chat_channels
  for insert with check (public.has_perm('students'));

drop policy if exists chat_channels_admin_update on public.chat_channels;
create policy chat_channels_admin_update on public.chat_channels
  for update using (public.has_perm('students')) with check (public.has_perm('students'));

drop policy if exists chat_channels_admin_delete on public.chat_channels;
create policy chat_channels_admin_delete on public.chat_channels
  for delete using (public.has_perm('students') and id not in ('general', 'announcements'));

/* ---------- messages: channel + file attachments ---------- */
alter table public.chat_messages add column if not exists channel_id text not null default 'general' references public.chat_channels(id) on delete restrict;
alter table public.chat_messages add column if not exists file_url text;
alter table public.chat_messages add column if not exists file_name text;
alter table public.chat_messages add column if not exists file_size int;
create index if not exists chat_messages_channel on public.chat_messages (channel_id, created_at desc);

-- إعادة بناء سياسة الإرسال: قناة موجودة، إعلانات للإدارة فقط، نص أو صورة أو ملف
drop policy if exists chat_insert on public.chat_messages;
create policy chat_insert on public.chat_messages
  for insert with check (
    auth.uid() = user_id
    and not public.is_blocked()
    and char_length(coalesce(body, '')) <= 1000
    and (nullif(btrim(coalesce(body, '')), '') is not null or image_url is not null or file_url is not null)
    and (
      exists (select 1 from public.chat_channels c where c.id = channel_id and c.kind = 'text')
      or (exists (select 1 from public.chat_channels c where c.id = channel_id and c.kind = 'announcement') and public.has_perm('students'))
    )
  );

/* ---------- per-channel read pointer ---------- */
create table if not exists public.chat_reads (
  user_id uuid not null references auth.users(id) on delete cascade,
  channel_id text not null references public.chat_channels(id) on delete cascade,
  last_read_at timestamptz not null default now(),
  primary key (user_id, channel_id)
);

alter table public.chat_reads enable row level security;

drop policy if exists chat_reads_own_read on public.chat_reads;
create policy chat_reads_own_read on public.chat_reads
  for select using (auth.uid() = user_id);

drop policy if exists chat_reads_own_upsert on public.chat_reads;
create policy chat_reads_own_upsert on public.chat_reads
  for insert with check (auth.uid() = user_id);

drop policy if exists chat_reads_own_update on public.chat_reads;
create policy chat_reads_own_update on public.chat_reads
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

/* ---------- chat-files bucket (10MB) ---------- */
insert into storage.buckets (id, name, public, file_size_limit)
values ('chat-files', 'chat-files', true, 10485760)
on conflict (id) do nothing;

drop policy if exists chat_files_read on storage.objects;
create policy chat_files_read on storage.objects
  for select using (bucket_id = 'chat-files');

drop policy if exists chat_files_insert on storage.objects;
create policy chat_files_insert on storage.objects
  for insert with check (
    bucket_id = 'chat-files'
    and auth.role() = 'authenticated'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists chat_files_delete on storage.objects;
create policy chat_files_delete on storage.objects
  for delete using (
    bucket_id = 'chat-files'
    and auth.role() = 'authenticated'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.has_perm('students'))
  );

/* ---------- Realtime ---------- */
do $$
begin
  alter publication supabase_realtime add table public.chat_messages;
exception when duplicate_object then null;
end $$;

-- report types (spam/harassment/inappropriate/other) for the chat report modal
alter table public.chat_reports add column if not exists type text not null default 'other';
