-- Item 2: public ranking without exposing other students' scores.
-- Adds a privacy opt-out for appearing by name, replaces the old leaderboard RPC
-- (which returned every student's percent) with one that returns ranks only.

alter table public.profiles add column if not exists show_in_ranking boolean not null default true;

create or replace function public.ranking(p_period_days integer default 30, p_limit integer default 100)
returns jsonb language plpgsql volatile security definer set search_path to 'public' as $fn$
declare
  me uuid := auth.uid();
  total int;
  my_rank int;
  my_percent int;
  my_exams int;
  rows jsonb;
begin
  if me is null then raise exception 'not_authenticated'; end if;

  create temp table _r on commit drop as
    select r.user_id,
           round(avg(r.percent))::int as percent,
           count(*)::int as exams
    from public.results r
    where r.created_at >= now() - (greatest(p_period_days, 1) || ' days')::interval
    group by r.user_id;

  select count(*) into total from _r;
  select percent, exams into my_percent, my_exams from _r where user_id = me;
  select count(*) + 1 into my_rank from _r where (percent, exams) > (coalesce(my_percent, -1), coalesce(my_exams, 0));

  select coalesce(jsonb_agg(jsonb_build_object(
           'rank', t.rk,
           'name', case when t.user_id = me then coalesce(p.full_name, 'أنا')
                        when p.show_in_ranking then coalesce(p.full_name, 'طالب')
                        else 'طالب' end,
           'is_me', t.user_id = me,
           'top_pct', greatest(1, ceil(100.0 * t.rk / nullif(total, 0))::int),
           'percent', case when t.user_id = me then t.percent else null end,
           'exams', case when t.user_id = me then t.exams else null end
         ) order by t.rk), '[]'::jsonb)
    into rows
  from (select x.*, row_number() over (order by x.percent desc, x.exams desc) as rk
        from _r x) t
  join public.profiles p on p.id = t.user_id
  where t.rk <= greatest(p_limit, 1);

  return jsonb_build_object(
    'total', total,
    'my_rank', my_rank,
    'my_percent', my_percent,
    'my_exams', my_exams,
    'my_top_pct', case when total > 0 and my_rank is not null then greatest(1, ceil(100.0 * my_rank / total)::int) else null end,
    'rows', rows);
end; $fn$;




