-- ============================================================
-- High School 3 — محاولات الامتحان المؤقتة (إيقاف/استكمال)
-- 1) exam_attempts: حالة المحاولة محفوظة (أسئلة، إجابات، وقت متبقٍ)
-- 2) RLS: صاحب المحاولة فقط
-- 3) auto_submit_exam_attempts(): تسليم تلقائي بعد 8 ساعات من الإيقاف
-- 4) pg_cron كل 15 دقيقة
-- ============================================================

create table if not exists public.exam_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  exam_id text not null,
  title text,
  subject text,
  minutes integer,
  questions jsonb not null default '[]'::jsonb,
  answers jsonb not null default '{}'::jsonb,
  idx integer not null default 0,
  left_seconds integer not null default 0,
  practice boolean not null default false,
  status text not null default 'paused',
  started_at timestamptz not null default now(),
  paused_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists exam_attempts_user on public.exam_attempts (user_id, status, updated_at desc);

alter table public.exam_attempts enable row level security;

drop policy if exists exam_attempts_own on public.exam_attempts;
create policy exam_attempts_own on public.exam_attempts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- التسليم التلقائي: تقييم الإجابات، تسجيل النتيجة، منح XP، تسجيل الأخطاء
create or replace function public.auto_submit_exam_attempts() returns integer
language plpgsql security definer set search_path = public as $$
declare
  a record;
  q record;
  items jsonb;
  score int;
  total int;
  pct int;
  secs int;
  picked int;
  ok boolean;
  cnt int := 0;
begin
  for a in
    select * from public.exam_attempts
    where status = 'paused' and paused_at < now() - interval '8 hours'
  loop
    items := '[]'::jsonb;
    score := 0;
    total := 0;
    for q in
      select (e.value ->> 'id') as qid,
             (e.value ->> 'subject') as subj,
             (e.value ->> 'correct')::int as correct
      from jsonb_array_elements(a.questions) e
    loop
      total := total + 1;
      picked := coalesce((a.answers ->> q.qid)::int, -1);
      ok := picked = q.correct;
      if ok then score := score + 1; end if;
      items := items || jsonb_build_object('qid', q.qid, 'pick', picked, 'ok', ok, 'subject', q.subj);
      if not ok and q.qid is not null then
        update public.mistakes
           set wrong_count = wrong_count + 1, last_wrong_at = now(), resolved = false
         where user_id = a.user_id and question_id = q.qid;
        if not found then
          insert into public.mistakes (user_id, question_id, subject)
          values (a.user_id, q.qid, q.subj);
        end if;
      end if;
    end loop;
    pct := case when total > 0 then round(score::numeric * 100 / total)::int else 0 end;
    secs := greatest(1, coalesce(a.minutes, 0) * 60 - coalesce(a.left_seconds, 0));
    insert into public.results (user_id, exam_id, subject, title, score, total, percent, seconds, answers, created_at)
    values (a.user_id, a.exam_id, a.subject, a.title, score, total, pct, secs, items, now());
    update public.profiles
       set xp = coalesce(xp, 0) + score * 10 + 20,
           level = floor((coalesce(xp, 0) + score * 10 + 20) / 500) + 1
     where id = a.user_id;
    update public.exam_attempts set status = 'auto_submitted', updated_at = now() where id = a.id;
    cnt := cnt + 1;
  end loop;
  return cnt;
end;
$$;

-- جدولة كل 15 دقيقة (pg_cron متاح على الخطة الحالية)
create extension if not exists pg_cron;

do $$
begin
  perform cron.unschedule('auto-submit-exam-attempts');
exception when others then null;
end $$;

select cron.schedule('auto-submit-exam-attempts', '*/15 * * * *', 'select public.auto_submit_exam_attempts();');
