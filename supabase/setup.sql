-- ============================================================
-- High School 3 — تثبيت كامل (يعيد بناء جداول الموقع من الصفر)
-- شغّل الملف ده مرة واحدة في Supabase -> SQL Editor
-- تحذير: بيمسح جداول الموقع القديمة (subjects, questions, exams, profiles ...)
-- ويعيد بناءها بالشكل الجديد ثم يحمّل بيانات البداية.
-- كل الجداول القديمة كانت فاضية (0 صفوف) فمفيش أي فقدان.
-- ============================================================
begin;

-- 1) إزالة أي نسخة قديمة من الجداول
drop table if exists public.ai_usage cascade;
drop table if exists public.mistakes cascade;
drop table if exists public.results cascade;
drop table if exists public.study_plans cascade;
drop table if exists public.bookmarks cascade;
drop table if exists public.exams cascade;
drop table if exists public.questions cascade;
drop table if exists public.chapters cascade;
drop table if exists public.subjects cascade;
drop table if exists public.profiles cascade;

-- 2) إزالة أي نسخة قديمة من الدوال (عشان تغيّر نوع الإرجاع ما يوقفش السكربت)
do $$
declare r record;
begin
  for r in
    select p.oid::regprocedure as sig
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('leaderboard', 'is_admin', 'handle_new_user', 'guard_profile_role')
  loop
    execute 'drop function if exists ' || r.sig || ' cascade';
  end loop;
end $$;

-- 2ب) إزالة أي تريجر قديم على جدول المستخدمين بتاع الموقع (مش تريجرات Supabase الداخلية)
do $$
declare r record;
begin
  for r in
    select t.tgname
    from pg_trigger t
    join pg_proc p on p.oid = t.tgfoid
    join pg_namespace n on n.oid = p.pronamespace
    where t.tgrelid = 'auth.users'::regclass
      and not t.tgisinternal
      and n.nspname = 'public'
  loop
    execute format('drop trigger if exists %I on auth.users', r.tgname);
  end loop;
end $$;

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


-- ============================================================
-- 3) تعبئة بروفايلات الحسابات الموجودة بالفعل (لو فيه حسابات قديمة)
-- ============================================================
insert into public.profiles (id, email, full_name, role)
select u.id,
       u.email,
       coalesce(u.raw_user_meta_data->>'full_name', split_part(u.email, '@', 1)),
       case when lower(u.email) = lower('alsydymarbsam@gmail.com') then 'admin' else 'student' end
from auth.users u
on conflict (id) do nothing;


-- ============================================================
-- 4) بيانات البداية
-- ============================================================
-- ============================================================
-- High School 3 — بيانات البداية (المواد، الأبواب، 90 سؤال، النماذج)
-- شغّله بعد schema.sql في SQL Editor
-- ============================================================
insert into public.subjects (slug,name,short,color,icon,sort) values
 ('english','اللغة الإنجليزية','إنجليزي','#3b82f6','languages',1),
 ('arabic','اللغة العربية','عربي','#22c55e','book-open',2),
 ('chemistry','الكيمياء','كيمياء','#a855f7','flask-conical',3)
on conflict (slug) do nothing;

insert into public.chapters (id,subject,title,sort) values
 ('english-c1','english','Unit 1: Inside the World of Care (Present Perfect & Present Perfect Continuous)',1),
 ('english-c2','english','Unit 2: The Power of Machines (Reported statements, commands & requests)',2),
 ('english-c3','english','Unit 3: Protect Nature, Protect Future (must / might / can''t + have, should have, linking words)',3),
 ('arabic-c1','arabic','الوحدة الأولى: النطق والإملاء',1),
 ('arabic-c2','arabic','الوحدة الثانية: الأبنية (المشتقات والمصادر والأسماء)',2),
 ('arabic-c3','arabic','الوحدة الثالثة: النواسخ (كان وأخواتها، إنّ وأخواتها، كاد، لا النافية للجنس)',3),
 ('chemistry-c1','chemistry','الباب الأول: العناصر الانتقالية',1),
 ('chemistry-c2','chemistry','الباب الثاني: التحليل الكيميائي',2),
 ('chemistry-c3','chemistry','الباب الثالث: الاتزان الكيميائي',3)
on conflict (id) do nothing;

insert into public.questions (id,subject,chapter,exam_id,text,options,correct,explanation,ltr,active) values
 ('english-m1-q1','english','english-c1','english-m1','The doctor ___ in this hospital since 2018.','["has worked","worked","is working","had worked"]'::jsonb,0,'since 2018 مع المضارع التام: has worked (has + التصريف الثالث).',true,true),
 ('english-m1-q2','english','english-c1','english-m1','Look! The nurse ___ the report, so she can go home now.','["has finished","finishes","is finishing","finished yesterday"]'::jsonb,0,'Look! و now يدلان على حدث انتهى وأثره ظاهر الآن: has finished.',true,true),
 ('english-m1-q3','english','english-c1','english-m1','I''m tired because I ___ all night.','["have been studying","have studied","studied","am studying"]'::jsonb,0,'all night مع نتيجتها الآن: المضارع التام المستمر have been studying.',true,true),
 ('english-m1-q4','english','english-c1','english-m1','The patient ___ to the emergency room.','["has been taken","has taken","took","is taking"]'::jsonb,0,'مبني للمجهول: has been taken = has been + p.p.',true,true),
 ('english-m1-q5','english','english-c2','english-m1','The manager said, "Machines save time." → The manager said that machines ___ time.','["saved","save","had been saving","will save"]'::jsonb,0,'في الكلام المنقول يتحول المضارع البسيط إلى ماضٍ بسيط: saved.',true,true),
 ('english-m1-q6','english','english-c2','english-m1','"I am working now," he said. → He said that he ___ working then.','["was","is","has been","will be"]'::jsonb,0,'المضارع المستمر يتحول إلى ماضٍ مستمر: was working.',true,true),
 ('english-m1-q7','english','english-c2','english-m1','The teacher said to us, "Switch off the computers." → The teacher told us ___ the computers.','["to switch off","switch off","switching off","that switch off"]'::jsonb,0,'الأمر المباشر يتحول إلى told + to + مصدر: to switch off.',true,true),
 ('english-m1-q8','english','english-c3','english-m1','The streets are flooded. It ___ rained all night.','["must have","can''t have","should","might to"]'::jsonb,0,'دليل قوي على حدوث شيء في الماضي: must have + p.p.',true,true),
 ('english-m1-q9','english','english-c3','english-m1','He ___ be at home. His car isn''t outside, so I''m sure he is out.','["can''t","must","should","would"]'::jsonb,0,'استنتاج مستحيل (السيارة غير موجودة): can''t be.',true,true),
 ('english-m1-q10','english','english-c3','english-m1','I''m not sure, but the storm ___ arrive tonight.','["might","can''t","must have","did"]'::jsonb,0,'عدم التأكد: might + مصدر.',true,true),
 ('english-m2-q1','english','english-c1','english-m2','The medicine ___ yet.','["hasn''t been given","hasn''t given","didn''t give","isn''t giving"]'::jsonb,0,'yet مع النفي والمبني للمجهول: hasn''t been given.',true,true),
 ('english-m2-q2','english','english-c1','english-m2','If you feel ''under the weather'', you feel:','["slightly ill","very happy","angry","hungry"]'::jsonb,0,'under the weather = متوعك الصحة قليلًا.',true,true),
 ('english-m2-q3','english','english-c1','english-m2','A nurse who works ''round the clock'' works:','["day and night","only at night","very slowly","part-time"]'::jsonb,0,'round the clock = على مدار الساعة، ليلًا ونهارًا.',true,true),
 ('english-m2-q4','english','english-c1','english-m2','"Don''t touch the machine," she said to him. → She told him ___ the machine.','["not to touch","don''t touch","to not touching","not touching"]'::jsonb,0,'الأمر المنفي في الكلام المنقول: told him not to touch.',true,true),
 ('english-m2-q5','english','english-c2','english-m2','"Could you help me?" he asked her. → He asked her ___ him.','["to help","help","helping","that help"]'::jsonb,0,'الطلب المؤدب يتحول إلى asked + to + مصدر: to help.',true,true),
 ('english-m2-q6','english','english-c2','english-m2','"We will install the program tomorrow," they said. → They said that they ___ install the program the next day.','["would","will","can","shall"]'::jsonb,0,'will تتحول في الكلام المنقول إلى would.',true,true),
 ('english-m2-q7','english','english-c2','english-m2','In reported speech, ''yesterday'' usually changes to:','["the day before","the next day","today","tomorrow"]'::jsonb,0,'yesterday تتحول إلى the day before.',true,true),
 ('english-m2-q8','english','english-c3','english-m2','We ___ planted more trees years ago, but we didn''t.','["should have","must have","can''t have","would"]'::jsonb,0,'should have + p.p للتعبير عن الندم على شيء لم يحدث.',true,true),
 ('english-m2-q9','english','english-c3','english-m2','She ___ have forgotten the meeting. She never forgets anything.','["can''t","must","might to","should"]'::jsonb,0,'can''t have + p.p للاستنتاج المستحيل: من المستحيل أن تنسى.',true,true),
 ('english-m2-q10','english','english-c3','english-m2','Sea levels are rising ___ the ice is melting.','["because","so","although","but"]'::jsonb,0,'سبب ونتيجة: because.',true,true),
 ('english-m3-q1','english','english-c1','english-m3','A blog post usually has a title, an introduction, a body and a ___.','["conclusion","contract","caption","calendar"]'::jsonb,0,'بنية المقال: عنوان، مقدمة، موضوع، خاتمة.',true,true),
 ('english-m3-q2','english','english-c1','english-m3','The ___ arrived within five minutes and took him to hospital.','["ambulance","ambition","audience","apartment"]'::jsonb,0,'ambulance = سيارة الإسعاف.',true,true),
 ('english-m3-q3','english','english-c1','english-m3','She ___ for two hours when the doctor finally called her name.','["had been waiting","has been waiting","waits","will wait"]'::jsonb,0,'had been waiting: الماضي التام المستمر لحدث سبق حدثًا ماضيًا.',true,true),
 ('english-m3-q4','english','english-c1','english-m3','A machine that works by itself without a person controlling it is ___.','["automatic","manual","human","natural"]'::jsonb,0,'automatic = تعمل تلقائيًا دون تحكم بشري.',true,true),
 ('english-m3-q5','english','english-c2','english-m3','Machines make work faster. ___, they can cause job losses.','["However","Moreover","Because","Therefore"]'::jsonb,0,'ربط التناقض: However.',true,true),
 ('english-m3-q6','english','english-c2','english-m3','First, machines are fast. ___, they are accurate.','["In addition","However","Although","In contrast"]'::jsonb,0,'ربط الإضافة: In addition.',true,true),
 ('english-m3-q7','english','english-c2','english-m3','The ice is melting; ___, sea levels are rising.','["therefore","because","since","despite"]'::jsonb,0,'ربط النتيجة: therefore.',true,true),
 ('english-m3-q8','english','english-c3','english-m3','Which of these is a compound noun?','["greenhouse","quickly","beautiful","carefully"]'::jsonb,0,'greenhouse = green + house، اسم مركب (compound noun).',true,true),
 ('english-m3-q9','english','english-c3','english-m3','Global warming means a gradual ___ in the Earth''s temperature.','["increase","decrease","stop","repeat"]'::jsonb,0,'increase = ارتفاع تدريجي في درجة الحرارة.',true,true),
 ('english-m3-q10','english','english-c3','english-m3','Climate ___ means fairness between those who cause climate damage and those who suffer from it.','["justice","engine","cartoon","weather"]'::jsonb,0,'justice = العدالة بين من يسبب الضرر ومن يعاني منه.',true,true),
 ('arabic-m1-q1','arabic','arabic-c1','arabic-m1','الكلمة التي همزتها همزة وصل:','["اكتبْ","أكرمْ","أملٌ","إيمانٌ"]'::jsonb,0,'همزة الوصل تُنطق في البدء وتسقط في الوصل، مثل فعل الأمر من الخماسي: اكتبْ.',false,true),
 ('arabic-m1-q2','arabic','arabic-c1','arabic-m1','الكلمة التي همزتها همزة وصل من الأسماء الآتية:','["ابن","أب","أمّ","أخ"]'::jsonb,0,'«ابن» همزة وصل لأنها اسم مبدوء بهمزة وصل تُنطق في الابتداء فقط.',false,true),
 ('arabic-m1-q3','arabic','arabic-c1','arabic-m1','همزة «انطلقَ» همزة وصل لأنه:','["ماضٍ خماسي","ماضٍ ثلاثي","اسم","حرف"]'::jsonb,0,'انطلقَ فعل ماضٍ خماسي، وهمزته همزة وصل.',false,true),
 ('arabic-m1-q4','arabic','arabic-c1','arabic-m1','الكلمة التي فيها «ال» شمسية:','["الشمس","القمر","الكتاب","الباب"]'::jsonb,0,'«ال» شمسية إذا أُدغمت لامها في الحرف الذي بعدها: الشمس.',false,true),
 ('arabic-m1-q5','arabic','arabic-c2','arabic-m1','اسم الفاعل من الفعل «كتبَ»:','["كاتب","مكتوب","كتّاب","مكتب"]'::jsonb,0,'اسم الفاعل من الثلاثي على وزن «فاعل»: كاتب.',false,true),
 ('arabic-m1-q6','arabic','arabic-c2','arabic-m1','اسم المفعول من الفعل «نصرَ»:','["منصور","ناصر","نصّار","أنصر"]'::jsonb,0,'اسم المفعول من الثلاثي على وزن «مفعول»: منصور.',false,true),
 ('arabic-m1-q7','arabic','arabic-c2','arabic-m1','من صيغ المبالغة:','["غفّار","كاتب","مكتوب","أكبر"]'::jsonb,0,'صيغة المبالغة على وزن «فعّال»: غفّار.',false,true),
 ('arabic-m1-q8','arabic','arabic-c3','arabic-m1','خبر «كان» في «كان الجوُّ جميلًا»:','["جميلًا (منصوب)","جميلٌ (مرفوع)","الجوُّ","كان"]'::jsonb,0,'خبر «كان» منصوب دائمًا: جميلًا.',false,true),
 ('arabic-m1-q9','arabic','arabic-c3','arabic-m1','اسم «إنّ» في «إنّ العلمَ نورٌ»:','["العلمَ","نورٌ","إنّ","لا يوجد"]'::jsonb,0,'اسم «إنّ» منصوب: العلمَ.',false,true),
 ('arabic-m1-q10','arabic','arabic-c3','arabic-m1','من أخوات «كان»:','["أصبح","لعلّ","إنّ","كأنّ"]'::jsonb,0,'أصبح من أخوات كان (الأفعال الناقصة).',false,true),
 ('arabic-m2-q1','arabic','arabic-c1','arabic-m2','الكلمة التي فيها «ال» قمرية:','["القمر","الرجل","النور","الذهب"]'::jsonb,0,'«ال» قمرية إذا ظهرت لامها ساكنة: القمر.',false,true),
 ('arabic-m2-q2','arabic','arabic-c1','arabic-m2','الصواب في «أرجو ___ تتأخرَ»:','["ألّا","إلا","ألا","إلى"]'::jsonb,0,'ألّا = أن + لا، وتُكتب لامها مشددة.',false,true),
 ('arabic-m2-q3','arabic','arabic-c1','arabic-m2','الكلمة التي تُكتب بالتاء المفتوحة:','["بنت","مدرسة","فتاة","سيارة"]'::jsonb,0,'«بنت» تُكتب بتاء مفتوحة لأنها ليست جمعًا ولا مؤنثًا ثلاثيًا ساكن الوسط.',false,true),
 ('arabic-m2-q4','arabic','arabic-c1','arabic-m2','الصفة المشبهة من الآتي:','["كريم","كاتب","مضروب","مِفتاح"]'::jsonb,0,'الصفة المشبهة على وزن «فعيل»: كريم.',false,true),
 ('arabic-m2-q5','arabic','arabic-c2','arabic-m2','اسم التفضيل من الآتي:','["أكبر","كبير","كابر","مكبور"]'::jsonb,0,'اسم التفضيل على وزن «أفعل»: أكبر.',false,true),
 ('arabic-m2-q6','arabic','arabic-c2','arabic-m2','اسم الآلة من الآتي:','["مِفتاح","مفتوح","فاتح","فتح"]'::jsonb,0,'اسم الآلة على وزن «مِفعال»: مِفتاح.',false,true),
 ('arabic-m2-q7','arabic','arabic-c2','arabic-m2','اسم المكان من الفعل «لعبَ»:','["ملعب","لاعب","ملعوب","لعّاب"]'::jsonb,0,'اسم المكان على وزن «مَفعِل»: ملعب.',false,true),
 ('arabic-m2-q8','arabic','arabic-c3','arabic-m2','من أخوات «إنّ»:','["لعلّ","ليس","صار","أمسى"]'::jsonb,0,'لعلّ من أخوات «إنّ» وتفيد الترجي.',false,true),
 ('arabic-m2-q9','arabic','arabic-c3','arabic-m2','خبر «كاد» في «كاد المطرُ يتوقفُ»:','["جملة فعلية في محل نصب","مفرد منصوب","جملة اسمية","شبه جملة"]'::jsonb,0,'خبر «كاد» جملة فعلية في محل نصب.',false,true),
 ('arabic-m2-q10','arabic','arabic-c3','arabic-m2','الحرف الذي يفيد التمني:','["ليت","لعلّ","كأنّ","لكنّ"]'::jsonb,0,'ليت تفيد التمني.',false,true),
 ('arabic-m3-q1','arabic','arabic-c1','arabic-m3','الكلمة التي تُكتب بعد واوها ألف:','["كتبوا","يكتبون","هو","سموّ"]'::jsonb,0,'واو الجماعة تُكتب بعدها ألف فارقة: كتبوا.',false,true),
 ('arabic-m3-q2','arabic','arabic-c1','arabic-m3','الكتابة الصحيحة لـ«محمد ابن علي» بين علمين:','["محمدُ بنُ عليٍّ","محمدُ ابنُ عليٍّ","محمدُ إبنُ عليٍّ","محمدُ أبنُ عليٍّ"]'::jsonb,0,'بين علمين تُحذف ألف «ابن» وتُكتب «بن»: محمدُ بنُ عليٍّ.',false,true),
 ('arabic-m3-q3','arabic','arabic-c1','arabic-m3','همزة الأمر من الفعل «اذهبْ» همزة:','["وصل","قطع","منقلبة","متوسطة"]'::jsonb,0,'أمر الفعل الخماسي والسداسي همزته همزة وصل: اذهبْ.',false,true),
 ('arabic-m3-q4','arabic','arabic-c1','arabic-m3','المصدر من الفعل «انطلقَ»:','["انطلاق","طلق","مطلق","منطلق"]'::jsonb,0,'مصدر «انطلقَ»: انطلاق.',false,true),
 ('arabic-m3-q5','arabic','arabic-c2','arabic-m3','اسم الفاعل من الفعل «استخرجَ»:','["مستخرِج","مستخرَج","مخرِج","خارج"]'::jsonb,0,'اسم الفاعل من «استخرجَ»: مستخرِج.',false,true),
 ('arabic-m3-q6','arabic','arabic-c2','arabic-m3','المصدر الصناعي من الآتي:','["إنسانية","إنسان","ناس","أنسنة"]'::jsonb,0,'المصدر الصناعي ياء ونون زائدتان: إنسانية.',false,true),
 ('arabic-m3-q7','arabic','arabic-c2','arabic-m3','اسم «لا» النافية للجنس في «لا طالبَ مهملٌ»:','["طالبَ (مبني على الفتح)","مهملٌ","لا","طالبٌ (مرفوع)"]'::jsonb,0,'اسم «لا» النافية للجنس مبني على الفتح: طالبَ.',false,true),
 ('arabic-m3-q8','arabic','arabic-c3','arabic-m3','حكم خبر «إنّ» في الإعراب أنه:','["مرفوع","منصوب","مجرور","مجزوم"]'::jsonb,0,'خبر «إنّ» مرفوع.',false,true),
 ('arabic-m3-q9','arabic','arabic-c3','arabic-m3','الحرف الذي يفيد التشبيه في «كأنّ الجنديَّ أسدٌ»:','["كأنّ","الجندي","أسد","لا يوجد"]'::jsonb,0,'كأنّ تفيد التشبيه.',false,true),
 ('arabic-m3-q10','arabic','arabic-c3','arabic-m3','اسم «أمسى» في «أمسى الجوُّ باردًا»:','["الجوُّ (مرفوع)","باردًا","الجوَّ (منصوب)","أمسى"]'::jsonb,0,'اسم «أمسى» مرفوع: الجوُّ.',false,true),
 ('chemistry-m1-q1','chemistry','chemistry-c1','chemistry-m1','العدد الذري للحديد:','["26","24","25","27"]'::jsonb,0,'العدد الذري للحديد Fe = 26.',false,true),
 ('chemistry-m1-q2','chemistry','chemistry-c1','chemistry-m1','التوزيع الإلكتروني الصحيح لذرة الكروم (Cr):','["[Ar] 3d⁵ 4s¹","[Ar] 3d⁴ 4s²","[Ar] 3d⁶","[Ar] 3d¹⁰ 4s²"]'::jsonb,0,'الكروم Cr استثناء لقاعدة البناء: [Ar] 3d⁵ 4s¹.',false,true),
 ('chemistry-m1-q3','chemistry','chemistry-c1','chemistry-m1','تكون أيونات العناصر الانتقالية غالبًا ملونة بسبب:','["وجود مستوى d غير مكتمل","امتلاء مستوى s","عدم وجود إلكترونات","كبر الكتلة الذرية"]'::jsonb,0,'لون أيونات العناصر الانتقالية ناتج عن انتقالات إلكترونات المستوى d غير المكتمل.',false,true),
 ('chemistry-m1-q4','chemistry','chemistry-c1','chemistry-m1','عدد تأكسد المنجنيز في برمنجنات البوتاسيوم KMnO₄:','["+7","+2","+4","+6"]'::jsonb,0,'عدد تأكسد Mn في KMnO₄ = +7.',false,true),
 ('chemistry-m1-q5','chemistry','chemistry-c2','chemistry-m1','الغاز الذي يعكر ماء الجير عند إضافة HCl المخفف لملح:','["CO₂ (كربونات)","H₂S","SO₂","NO₂"]'::jsonb,0,'الكربونات + HCl مخفف ← CO₂، وهو يعكر ماء الجير.',false,true),
 ('chemistry-m1-q6','chemistry','chemistry-c2','chemistry-m1','الغاز ذو رائحة البيض الفاسد عند إضافة HCl المخفف لملح:','["H₂S (كبريتيد)","CO₂","Cl₂","NH₃"]'::jsonb,0,'الكبريتيد + HCl مخفف ← H₂S برائحة البيض الفاسد.',false,true),
 ('chemistry-m1-q7','chemistry','chemistry-c2','chemistry-m1','كشف أيون الكلوريد Cl⁻ بإضافة AgNO₃ يعطي راسبًا:','["أبيض يذوب في النشادر","أصفر لا يذوب","أسود","بنيًا"]'::jsonb,0,'AgCl راسب أبيض يذوب في النشادر.',false,true),
 ('chemistry-m1-q8','chemistry','chemistry-c3','chemistry-m1','عند الاتزان الكيميائي يكون معدل التفاعل الطردي:','["يساوي معدل التفاعل العكسي","أكبر من العكسي","أقل من العكسي","صفرًا"]'::jsonb,0,'عند الاتزان: معدل التفاعل الطردي = معدل التفاعل العكسي.',false,true),
 ('chemistry-m1-q9','chemistry','chemistry-c3','chemistry-m1','تعبير Kc للتفاعل N₂ + 3H₂ ⇌ 2NH₃:','["[NH₃]² / ([N₂][H₂]³)","[N₂][H₂]³ / [NH₃]²","[NH₃] / ([N₂][H₂])","[NH₃]² × [N₂][H₂]³"]'::jsonb,0,'Kc = [NH₃]² ÷ ([N₂][H₂]³).',false,true),
 ('chemistry-m1-q10','chemistry','chemistry-c3','chemistry-m1','زيادة الضغط على الاتزان N₂ + 3H₂ ⇌ 2NH₃ تؤدي إلى:','["زيادة إنتاج NH₃","زيادة تفكك NH₃","لا تأثير","توقف التفاعل"]'::jsonb,0,'زيادة الضغط تزيح الاتزان نحو الجانب الأقل عدد مولات (2 مقابل 4) أي NH₃.',false,true),
 ('chemistry-m2-q1','chemistry','chemistry-c1','chemistry-m2','عدد تأكسد الكروم في ثنائي كرومات البوتاسيوم K₂Cr₂O₇:','["+6","+3","+7","+2"]'::jsonb,0,'عدد تأكسد Cr في K₂Cr₂O₇ = +6.',false,true),
 ('chemistry-m2-q2','chemistry','chemistry-c1','chemistry-m2','العامل المختزل الأساسي في الفرن العالي:','["أول أكسيد الكربون CO","الأكسجين","الحجر الجيري","النيتروجين"]'::jsonb,0,'العامل المختزل في الفرن العالي هو CO لأنه يتأكسد إلى CO₂.',false,true),
 ('chemistry-m2-q3','chemistry','chemistry-c1','chemistry-m2','وظيفة الحجر الجيري في الفرن العالي:','["تكوين خبث بإزالة الشوائب","الاختزال","رفع الضغط","إنتاج الحديد مباشرة"]'::jsonb,0,'الحجر الجيري CaCO₃ يتحلل ويكوّن الخبث مع الشوائب.',false,true),
 ('chemistry-m2-q4','chemistry','chemistry-c1','chemistry-m2','كشف أيون الكبريتات SO₄²⁻ بإضافة BaCl₂ يعطي راسبًا:','["أبيض لا يذوب في HCl","أبيض يذوب في HCl","أصفر","أزرق"]'::jsonb,0,'BaSO₄ راسب أبيض لا يذوب في HCl.',false,true),
 ('chemistry-m2-q5','chemistry','chemistry-c2','chemistry-m2','الكشف عن النترات يتم بتجربة:','["الحلقة البنية","لهب البنسن","ماء الجير","المعايرة بالأحماض"]'::jsonb,0,'الكشف عن النترات بتجربة الحلقة البنية.',false,true),
 ('chemistry-m2-q6','chemistry','chemistry-c2','chemistry-m2','25 mL من NaOH لزمها 20 mL من HCl تركيزه 0.1 M للتعادل (1:1). تركيز NaOH:','["0.08 M","0.125 M","0.1 M","0.05 M"]'::jsonb,0,'n(HCl)=0.020×0.1=0.002 مول، إذن c(NaOH)=0.002÷0.025=0.08 M.',false,true),
 ('chemistry-m2-q7','chemistry','chemistry-c2','chemistry-m2','راسب أزرق عند إضافة NaOH لمحلول يدل على أيون:','["Cu²⁺","Fe³⁺","Fe²⁺","Al³⁺"]'::jsonb,0,'Cu²⁺ + NaOH ← Cu(OH)₂ راسب أزرق.',false,true),
 ('chemistry-m2-q8','chemistry','chemistry-c3','chemistry-m2','التفاعل الطارد للحرارة إذا ارتفعت درجة حرارته يتجه الاتزان نحو:','["المتفاعلات","النواتج","لا يتأثر","يتوقف"]'::jsonb,0,'في التفاعل الطارد ترفع الحرارة الاتزان نحو المتفاعلات.',false,true),
 ('chemistry-m2-q9','chemistry','chemistry-c3','chemistry-m2','تأثير العامل الحفاز على موضع الاتزان:','["لا يغيره","يزيح للنواتج","يزيح للمتفاعلات","يغير Kc"]'::jsonb,0,'العامل الحفاز يسرّع الوصول للاتزان ولا يغيّر موضعه.',false,true),
 ('chemistry-m2-q10','chemistry','chemistry-c3','chemistry-m2','تعبير Kc للتفاعل CaCO₃(s) ⇌ CaO(s) + CO₂(g):','["[CO₂]","[CaO][CO₂] / [CaCO₃]","[CaCO₃] / [CO₂]","[CaO] / [CaCO₃]"]'::jsonb,0,'CaCO₃ و CaO مواد صلبة، إذن Kc = [CO₂].',false,true),
 ('chemistry-m3-q1','chemistry','chemistry-c1','chemistry-m3','عدد الإلكترونات المنفردة في أيون Fe³⁺ (3d⁵):','["5","3","4","0"]'::jsonb,0,'Fe³⁺ = 3d⁵، وبه 5 إلكترونات منفردة.',false,true),
 ('chemistry-m3-q2','chemistry','chemistry-c1','chemistry-m3','تصلح العناصر الانتقالية كعوامل حفازة لأن لها:','["أعداد تأكسد متعددة","نقط غليان منخفضة","مستوى d ممتلئ دائمًا","كثافة منخفضة"]'::jsonb,0,'تعدد أعداد التأكسد يتيح لها العمل كعوامل حفازة.',false,true),
 ('chemistry-m3-q3','chemistry','chemistry-c1','chemistry-m3','عنصر لا يعد انتقاليًا أساسيًا لأن مستوى d ممتلئ في ذرته وأيوناته:','["Zn الخارصين","Fe الحديد","Mn المنجنيز","Cr الكروم"]'::jsonb,0,'الخارصين Zn مستوى d ممتلئ (3d¹⁰) فلا يعد انتقاليًا أساسيًا.',false,true),
 ('chemistry-m3-q4','chemistry','chemistry-c1','chemistry-m3','راسب بني محمر عند إضافة NaOH لمحلول يدل على أيون:','["Fe³⁺","Cu²⁺","Zn²⁺","Mg²⁺"]'::jsonb,0,'Fe³⁺ + NaOH ← Fe(OH)₃ راسب بني محمر.',false,true),
 ('chemistry-m3-q5','chemistry','chemistry-c2','chemistry-m3','المولارية هي عدد مولات المذاب في:','["لتر من المحلول","كيلوجرام من المذيب","لتر من المذيب","100 جرام من المحلول"]'::jsonb,0,'المولارية = عدد مولات المذاب ÷ لتر المحلول.',false,true),
 ('chemistry-m3-q6','chemistry','chemistry-c2','chemistry-m3','كتلة NaOH اللازمة لتحضير 0.5 لتر محلول 0.1 M (Na=23, O=16, H=1):','["2 جم","4 جم","0.2 جم","20 جم"]'::jsonb,0,'0.5×0.1=0.05 مول، والكتلة المولية 40، إذن 2 جم.',false,true),
 ('chemistry-m3-q7','chemistry','chemistry-c2','chemistry-m3','العامل الوحيد من التالي الذي يغير قيمة Kc:','["درجة الحرارة","التركيز","الضغط","العامل الحفاز"]'::jsonb,0,'درجة الحرارة وحدها تغيّر قيمة Kc.',false,true),
 ('chemistry-m3-q8','chemistry','chemistry-c3','chemistry-m3','إذا كانت Qc أقل من Kc فإن التفاعل يتجه نحو:','["النواتج","المتفاعلات","لا يتجه","يكون في اتزان"]'::jsonb,0,'عندما Qc < Kc يتجه التفاعل نحو النواتج.',false,true),
 ('chemistry-m3-q9','chemistry','chemistry-c3','chemistry-m3','ينص مبدأ لوشاتيليه على أن النظام المتزن عند التأثير عليه:','["يتجه في الاتجاه الذي يقلل أثر هذا التأثير","يتجه في الاتجاه الذي يزيد التأثير","لا يتغير أبدًا","يتوقف عن التفاعل"]'::jsonb,0,'مبدأ لوشاتيليه: النظام المتزن يقاوم التأثير ويتجه في الاتجاه الذي يقلل أثره.',false,true),
 ('chemistry-m3-q10','chemistry','chemistry-c3','chemistry-m3','الضغط لا يؤثر على اتزان H₂ + I₂ ⇌ 2HI لأن:','["عدد المولات متساوٍ في الطرفين","التفاعل ماص","التفاعل طارد","المواد صلبة"]'::jsonb,0,'عدد المولات الغازية متساوٍ (2=2) لذلك لا يؤثر الضغط.',false,true)
on conflict (id) do nothing;

insert into public.exams (id,subject,title,minutes,type,question_ids,published) values
 ('english-m1','english','نموذج 1',15,'model','["english-m1-q1","english-m1-q2","english-m1-q3","english-m1-q4","english-m1-q5","english-m1-q6","english-m1-q7","english-m1-q8","english-m1-q9","english-m1-q10"]'::jsonb,true),
 ('english-m2','english','نموذج 2',15,'model','["english-m2-q1","english-m2-q2","english-m2-q3","english-m2-q4","english-m2-q5","english-m2-q6","english-m2-q7","english-m2-q8","english-m2-q9","english-m2-q10"]'::jsonb,true),
 ('english-m3','english','نموذج 3',15,'model','["english-m3-q1","english-m3-q2","english-m3-q3","english-m3-q4","english-m3-q5","english-m3-q6","english-m3-q7","english-m3-q8","english-m3-q9","english-m3-q10"]'::jsonb,true),
 ('arabic-m1','arabic','نموذج 1',15,'model','["arabic-m1-q1","arabic-m1-q2","arabic-m1-q3","arabic-m1-q4","arabic-m1-q5","arabic-m1-q6","arabic-m1-q7","arabic-m1-q8","arabic-m1-q9","arabic-m1-q10"]'::jsonb,true),
 ('arabic-m2','arabic','نموذج 2',15,'model','["arabic-m2-q1","arabic-m2-q2","arabic-m2-q3","arabic-m2-q4","arabic-m2-q5","arabic-m2-q6","arabic-m2-q7","arabic-m2-q8","arabic-m2-q9","arabic-m2-q10"]'::jsonb,true),
 ('arabic-m3','arabic','نموذج 3',15,'model','["arabic-m3-q1","arabic-m3-q2","arabic-m3-q3","arabic-m3-q4","arabic-m3-q5","arabic-m3-q6","arabic-m3-q7","arabic-m3-q8","arabic-m3-q9","arabic-m3-q10"]'::jsonb,true),
 ('chemistry-m1','chemistry','نموذج 1',15,'model','["chemistry-m1-q1","chemistry-m1-q2","chemistry-m1-q3","chemistry-m1-q4","chemistry-m1-q5","chemistry-m1-q6","chemistry-m1-q7","chemistry-m1-q8","chemistry-m1-q9","chemistry-m1-q10"]'::jsonb,true),
 ('chemistry-m2','chemistry','نموذج 2',15,'model','["chemistry-m2-q1","chemistry-m2-q2","chemistry-m2-q3","chemistry-m2-q4","chemistry-m2-q5","chemistry-m2-q6","chemistry-m2-q7","chemistry-m2-q8","chemistry-m2-q9","chemistry-m2-q10"]'::jsonb,true),
 ('chemistry-m3','chemistry','نموذج 3',15,'model','["chemistry-m3-q1","chemistry-m3-q2","chemistry-m3-q3","chemistry-m3-q4","chemistry-m3-q5","chemistry-m3-q6","chemistry-m3-q7","chemistry-m3-q8","chemistry-m3-q9","chemistry-m3-q10"]'::jsonb,true)
on conflict (id) do nothing;


-- ============================================================
-- 5) تأكيد النتيجة (لازم تشوف 3 مواد و 9 أبواب و 90 سؤال و 9 نماذج)
-- ============================================================
select (select count(*) from public.subjects)  as subjects,
       (select count(*) from public.chapters)  as chapters,
       (select count(*) from public.questions) as questions,
       (select count(*) from public.exams)     as exams;

commit;
