-- chat reactions (quick reactions bar)
create table if not exists public.chat_reactions (
  message_id uuid not null references public.chat_messages(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  emoji text not null,
  created_at timestamptz not null default now(),
  primary key (message_id, user_id, emoji)
);
alter table public.chat_reactions enable row level security;
create policy rx_read on public.chat_reactions for select using (true);
create policy rx_ins on public.chat_reactions for insert with check (auth.uid() = user_id);
create policy rx_del on public.chat_reactions for delete using (auth.uid() = user_id);
do $$ begin alter publication supabase_realtime add table public.chat_reactions; exception when duplicate_object then null; end $$;
