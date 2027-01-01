-- v926 💰 비용 한도 · 알림 (Supabase SQL Editor 에 전체를 붙여넣고 Run 1회 · 여러 번 실행해도 안전)
-- © 2026 coverfo All Rights Reserved
--   · 먼저 v926 파일을 GitHub 에 올리고 Cloudflare Success 를 본 다음 실행
--   · 날짜 · 나라 · 기능 · 횟수 · 예상 원가만 적음. 누가 썼는지, 무엇을 물었는지는 적지 않음
--   · 결제 · 충전 · 크레딧 표는 '읽기만' 함 (쓴 크레딧 합계). 알림은 v906 의 cf_guard_log 에 적으면 5분 안에 텔레그램 · 이메일로 감
--   · 날짜는 한국 시간. 날짜별 자세한 줄은 400일 뒤 자동 삭제

create table if not exists public.cf_cost_conf (
  id int primary key default 1 check (id = 1), on_off boolean not null default true,
  day_all int not null default 30000, day_kr int not null default 20000, day_each int not null default 10000, month_all int not null default 300000,
  boost_day date, updated_at timestamptz not null default now());
insert into public.cf_cost_conf (id) values (1) on conflict (id) do nothing;
create table if not exists public.cf_cost_day (
  day date not null, cc text not null, feat text not null, n int not null default 0, won numeric not null default 0, primary key (day, cc, feat));
create table if not exists public.cf_cost_sum (k text primary key, won numeric not null default 0, n int not null default 0, at timestamptz not null default now());
alter table public.cf_cost_conf enable row level security; alter table public.cf_cost_day enable row level security; alter table public.cf_cost_sum enable row level security;
revoke all on public.cf_cost_conf, public.cf_cost_day, public.cf_cost_sum from anon, authenticated;

-- 지금 멈춰야 하는 것. 한도 숫자나 '오늘만 2배' 를 바꾸면 바로 달라짐
create or replace function public.cf_cost_state() returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare c public.cf_cost_conf; d date := (now() at time zone 'Asia/Seoul')::date; m text := to_char(now() at time zone 'Asia/Seoul', 'YYYY-MM'); x int;
begin
  select * into c from public.cf_cost_conf where id = 1; x := case when c.boost_day = d then 2 else 1 end;
  return jsonb_build_object('d', d::text, 'm', m,
    'day', c.on_off and coalesce((select won from cf_cost_sum where k = 'd:' || d), 0) >= c.day_all::numeric * x,
    'month', c.on_off and coalesce((select won from cf_cost_sum where k = 'm:' || m), 0) >= c.month_all,
    'cc', case when c.on_off then coalesce((select jsonb_agg(right(s.k, 2)) from cf_cost_sum s where s.k like 'd:' || d || ':__'
      and s.won >= (case when right(s.k, 2) = 'KR' then c.day_kr else c.day_each end)::numeric * x), '[]') else '[]'::jsonb end);
end $$;

-- 한 번 썼을 때: 더하고, 80% · 100% 알림을 적고, 지금 상태를 돌려줌
create or replace function public.cf_cost_add(p_cc text, p_name text, p_feat text, p_won numeric) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare c public.cf_cost_conf; d date := (now() at time zone 'Asia/Seoul')::date; m text := to_char(now() at time zone 'Asia/Seoul', 'YYYY-MM');
  vcc text := case when p_cc ~ '^[A-Z]{2}$' then p_cc else 'ZZ' end; w numeric := least(greatest(coalesce(p_won, 0), 0), 100000); x int; r record;
begin
  insert into cf_cost_day as t (day, cc, feat, n, won) values (d, vcc, left(coalesce(p_feat, '?'), 40), 1, w) on conflict (day, cc, feat) do update set n = t.n + 1, won = t.won + w;
  insert into cf_cost_sum as s (k, won, n) values ('d:' || d || ':' || vcc, w, 1) on conflict (k) do update set won = s.won + w, n = s.n + 1, at = now();
  insert into cf_cost_sum as s (k, won, n) values ('d:' || d, w, 1) on conflict (k) do update set won = s.won + w, n = s.n + 1, at = now();
  insert into cf_cost_sum as s (k, won, n) values ('m:' || m, w, 1) on conflict (k) do update set won = s.won + w, n = s.n + 1, at = now();
  select * into c from cf_cost_conf where id = 1; x := case when c.boost_day = d then 2 else 1 end;
  if c.on_off then
    begin
      for r in select * from (values
          ('all', '전체 하루', 'd:' || d, c.day_all * x, d::text, 'AI 기능이 모두 쉬고 있어요. 밤 12시(한국 시간)에 저절로 다시 열려요.'),
          ('mon', '전체 한 달', 'm:' || m, c.month_all, m, 'AI 기능이 모두 쉬고 있어요. 다음 달 1일에 저절로 다시 열려요.'),
          ('cc' || vcc, coalesce(nullif(left(p_name, 40), ''), vcc) || ' 하루', 'd:' || d || ':' || vcc, (case when vcc = 'KR' then c.day_kr else c.day_each end) * x, d::text, '그 나라에서 영상 · 3D · 앱 만들기 · 음악만 쉬고 있어요. 밤 12시(한국 시간)에 저절로 다시 열려요.')
        ) v(s, nm, k, lim, per, msg) loop
        select won into w from cf_cost_sum where k = r.k;
        if w >= r.lim then
          perform cf_guard_add('cost100:' || r.s || ':' || r.per || ':' || r.lim, 'cost', r.nm || ' 비용 한도에 닿았어요', '예상 원가 약 ' || to_char(round(w), 'FM999,999,999') || '원 / 한도 ' || to_char(r.lim, 'FM999,999,999') || E'원\n' || r.msg || E'\n더 쓰게 하려면 💰 비용 탭에서 늘려 주세요.');
        elsif w >= r.lim * 0.8 then
          perform cf_guard_add('cost80:' || r.s || ':' || r.per || ':' || r.lim, 'cost', r.nm || ' 비용 한도의 80%를 썼어요', '예상 원가 약 ' || to_char(round(w), 'FM999,999,999') || '원 / 한도 ' || to_char(r.lim, 'FM999,999,999') || E'원\n아직은 모두 그대로 쓸 수 있어요.');
        end if;
      end loop;
    exception when undefined_function then null; end;
  end if;
  return cf_cost_state();
end $$;

-- 💰 비용 탭에 보일 것
create or replace function public.cf_cost_view() returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare d date := (now() at time zone 'Asia/Seoul')::date; m0 date := date_trunc('month', now() at time zone 'Asia/Seoul')::date; cr jsonb := null;
begin
  delete from cf_cost_day where day < d - 400; delete from cf_cost_sum where k like 'd:%' and at < now() - interval '400 days';
  begin
    select jsonb_build_object('day', coalesce(sum(cost) filter (where created_at >= d::timestamp at time zone 'Asia/Seoul'), 0), 'month', coalesce(sum(cost), 0)) into cr
      from cf_jobs where created_at >= m0::timestamp at time zone 'Asia/Seoul' and coalesce(status, '') not in ('failed', 'refunded');
  exception when others then cr := null; end;
  return jsonb_build_object('conf', (select to_jsonb(c) from cf_cost_conf c where id = 1), 'state', cf_cost_state(), 'd', d::text, 'credits', cr,
    'day', (select jsonb_build_object('won', coalesce(sum(won), 0), 'n', coalesce(sum(n), 0)) from cf_cost_day where day = d),
    'month', (select jsonb_build_object('won', coalesce(sum(won), 0), 'n', coalesce(sum(n), 0)) from cf_cost_day where day >= m0),
    'cc_day', (select coalesce(jsonb_agg(z order by z.won desc), '[]') from (select cc as k, sum(n) n, sum(won) won from cf_cost_day where day = d group by cc order by 3 desc limit 60) z),
    'cc_month', (select coalesce(jsonb_agg(z order by z.won desc), '[]') from (select cc as k, sum(n) n, sum(won) won from cf_cost_day where day >= m0 group by cc order by 3 desc limit 60) z),
    'ft_day', (select coalesce(jsonb_agg(z order by z.won desc), '[]') from (select feat as k, sum(n) n, sum(won) won from cf_cost_day where day = d group by feat order by 3 desc limit 60) z),
    'ft_month', (select coalesce(jsonb_agg(z order by z.won desc), '[]') from (select feat as k, sum(n) n, sum(won) won from cf_cost_day where day >= m0 group by feat order by 3 desc limit 60) z),
    'days', (select coalesce(jsonb_agg(z order by z.day desc), '[]') from (select day, sum(n) n, sum(won) won from cf_cost_day where day > d - 14 group by day) z));
end $$;
revoke execute on function public.cf_cost_state(), public.cf_cost_add(text, text, text, numeric), public.cf_cost_view() from public, anon, authenticated;
grant execute on function public.cf_cost_state(), public.cf_cost_add(text, text, text, numeric), public.cf_cost_view() to service_role;

select (select day_all from public.cf_cost_conf) as "전체 하루", (select day_kr from public.cf_cost_conf) as "한국 하루", (select day_each from public.cf_cost_conf) as "다른 나라 하루", (select month_all from public.cf_cost_conf) as "전체 한 달",
  exists (select 1 from pg_proc where proname = 'cf_guard_add') as "알림 준비(v906)", public.cf_cost_state() ->> 'day' = 'false' as "지금 열림";
