-- v906 🚨 운영자 보안 알림 · 매일 아침 보고 · 긴급 멈춤 (Supabase SQL Editor 에 전체를 붙여넣고 Run 1회 · 여러 번 실행해도 안전)
-- © 2026 coverfo All Rights Reserved
--   · 먼저 v906 파일을 GitHub 에 올리고 Cloudflare Success 를 본 다음 실행
--   · 5분마다 이 데이터베이스가 스스로 살피고 coverfo 서버(/api/guard)가 텔레그램·이메일로 보냄 → 컴퓨터를 꺼도 돌아감
--   · 결제·충전 기록은 '읽기만' 함. 알림에는 회원의 이메일·이름을 넣지 않음. 알림 기록은 90일 뒤 자동 삭제
--   · 기준 바꾸기: update public.cf_guard_conf set max_signup_hour = 30, max_credit_hour = 500;

create extension if not exists pg_cron;
create extension if not exists pg_net;

create table if not exists public.cf_guard_conf (
  id int primary key default 1 check (id = 1),
  started_at timestamptz not null default now(),
  tg_on boolean not null default true, mail_on boolean not null default true,
  report_hour int not null default 8 check (report_hour between 0 and 23),
  max_signup_hour int not null default 10, max_block_hour int not null default 20, max_credit_hour int not null default 200,
  stop_signup boolean not null default false, stop_ai boolean not null default false, stop_at timestamptz,
  last_scan timestamptz, last_report date, last_users int, last_mfa int, last_block int);
insert into public.cf_guard_conf (id) values (1) on conflict (id) do nothing;
create table if not exists public.cf_guard_log (
  id bigserial primary key, k text not null unique, kind text not null, title text not null, body text not null default '',
  at timestamptz not null default now(), tg_ok boolean not null default false, mail_ok boolean not null default false, tries int not null default 0);
create index if not exists cf_guard_log_at on public.cf_guard_log (at desc);
alter table public.cf_guard_conf enable row level security; alter table public.cf_guard_log enable row level security;
revoke all on public.cf_guard_conf, public.cf_guard_log from anon, authenticated;

create or replace function public.cf_guard_add(p_k text, p_kind text, p_title text, p_body text) returns void
language sql security definer set search_path = public, pg_temp as $$
  insert into public.cf_guard_log (k, kind, title, body) values (p_k, p_kind, p_title, left(coalesce(p_body, ''), 900)) on conflict (k) do nothing;
$$;

-- 살피기: 새로 걸린 일을 적고, 아직 못 보낸 것을 돌려줌. 한 가지 검사가 실패해도 나머지는 계속함
create or replace function public.cf_guard_scan(p_admins text[]) returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp as $$
declare g public.cf_guard_conf; r record; n int; n2 int; t0 timestamptz; errs text := ''; ad uuid[];
  kst timestamp := now() at time zone 'Asia/Seoul'; hr text := to_char(now() at time zone 'Asia/Seoul', 'YYYYMMDDHH24'); d date := (now() at time zone 'Asia/Seoul')::date; y0 timestamptz; y1 timestamptz; txt text; v numeric; pend jsonb;
begin
  select * into g from public.cf_guard_conf where id = 1 for update;
  t0 := greatest(g.started_at, now() - interval '1 day');
  select coalesce(array_agg(id), '{}') into ad from auth.users where lower(email) = any(p_admins);

  begin  -- ① 운영자 계정에 새 로그인
    for r in select s.id, s.ip, s.user_agent, s.created_at from auth.sessions s where s.user_id = any(ad) and s.created_at > t0 loop
      perform cf_guard_add('login:' || r.id, 'login', '운영자 계정에 새 로그인이 있었어요', '시각: ' || to_char(r.created_at at time zone 'Asia/Seoul', 'MM-DD HH24:MI') || E'\nIP: ' || coalesce(host(r.ip), '모름') ||
        E'\n기기: ' || left(coalesce(r.user_agent, '모름'), 160) || E'\n본인이 아니면 구글 비밀번호를 바로 바꾸고 모든 기기에서 로그아웃하세요.');
    end loop;
  exception when others then errs := errs || 'login '; end;

  begin  -- ② 인증번호를 여러 번 틀림 · 인증 기기가 늘거나 줄어듦
    select count(*) into n from auth.mfa_challenges c join auth.mfa_factors f on f.id = c.factor_id where f.user_id = any(ad) and f.status = 'verified' and c.verified_at is null and c.created_at > now() - interval '10 minutes';
    if n >= 6 then perform cf_guard_add('otp:' || hr, 'otp', '관리자 인증번호를 여러 번 틀렸어요', '최근 10분에 ' || n || '번이에요. 본인이 아니면 누군가 운영자 G메일로 들어온 것이니 구글 비밀번호를 바로 바꾸세요.'); end if;
    select count(*) into n from auth.mfa_factors f where f.user_id = any(ad) and f.status = 'verified';
    if g.last_mfa is not null and n <> g.last_mfa then perform cf_guard_add('mfa:' || extract(epoch from now())::bigint, 'mfa', '관리자 인증 기기 수가 바뀌었어요', g.last_mfa || '대 → ' || n || '대. 본인이 한 일이 아니면 바로 확인하세요.'); end if;
    update public.cf_guard_conf set last_mfa = n where id = 1;
  exception when others then errs := errs || 'otp '; end;

  begin  -- ③ 가입 몰림 · 가입 막기가 많이 걸림 · 회원이 갑자기 줄어듦
    select count(*) into n from auth.users where created_at > greatest(g.started_at, now() - interval '1 hour');
    if n >= g.max_signup_hour then perform cf_guard_add('signup:' || hr, 'signup', '짧은 시간에 가입이 몰렸어요', '최근 1시간에 ' || n || '명이 가입했어요. 이상하면 🛑 긴급 멈춤에서 새 가입을 멈추세요.'); end if;
    select count(*) into n from auth.users;
    if g.last_users is not null and g.last_users - n >= 3 then perform cf_guard_add('users:' || extract(epoch from now())::bigint, 'users', '회원이 갑자기 줄었어요', g.last_users || '명 → ' || n || '명. 직접 정리한 것이 아니면 바로 확인하세요.'); end if;
    update public.cf_guard_conf set last_users = n where id = 1;
  exception when others then errs := errs || 'signup '; end;
  begin
    select coalesce(sum(b.n), 0) into n from public.cf_signup_blocked b;
    if g.last_block is not null and n - g.last_block >= g.max_block_hour then
      perform cf_guard_add('block:' || hr, 'block', '가입 막기가 많이 걸렸어요', '최근 1시간쯤에 ' || (n - g.last_block) || '번 막았어요. 이미 막힌 것이라 급한 조치는 필요 없어요.'); end if;
    if g.last_block is null or extract(minute from now()) < 5 then update public.cf_guard_conf set last_block = n where id = 1; end if;
  exception when others then errs := errs || 'block '; end;

  begin  -- ④ 크레딧이 평소보다 많이 쓰임
    select coalesce(sum(j.cost), 0) into v from public.cf_jobs j where j.created_at > greatest(g.started_at, now() - interval '1 hour');
    if v >= g.max_credit_hour then perform cf_guard_add('credit:' || hr, 'credit', '크레딧이 많이 쓰이고 있어요', '최근 1시간에 ' || round(v) || '크레딧이에요. 이상하면 🛑 긴급 멈춤에서 AI 기능을 멈추세요.'); end if;
  exception when others then errs := errs || 'credit '; end;

  begin  -- ⑤ 관리자 화면에서 수동 충전 (읽기만)
    for r in select o.order_id, o.credits, o.created_at from public.cf_orders o where o.status = 'manual' and o.created_at > t0 loop
      perform cf_guard_add('manual:' || r.order_id, 'manual', '수동 충전이 있었어요', r.credits || '크레딧 · ' || to_char(r.created_at at time zone 'Asia/Seoul', 'MM-DD HH24:MI') || E'\n본인이 한 일이 아니면 관리자 화면에서 확인하세요.');
    end loop;
  exception when others then errs := errs || 'manual '; end;

  -- ⑥ 매일 아침 보고
  if extract(hour from kst) >= g.report_hour and coalesce(g.last_report, d - 1) < d then
    y0 := (d - 1)::timestamp at time zone 'Asia/Seoul'; y1 := d::timestamp at time zone 'Asia/Seoul'; txt := '';
    begin select count(*) into n from auth.users where created_at >= y0 and created_at < y1; txt := txt || '새 가입 ' || n || '명'; exception when others then null; end;
    begin select coalesce(sum(b.n), 0) into n from public.cf_signup_blocked b where b.day = d - 1; txt := txt || ' · 가입 막음 ' || n || '번'; exception when others then null; end;
    begin select count(distinct user_id) into n from public.cf_access_log where seen_at >= y0 and seen_at < y1; txt := txt || ' · 들어온 회원 ' || n || '명'; exception when others then null; end;
    begin select coalesce(sum(cost), 0) into v from public.cf_jobs where created_at >= y0 and created_at < y1; txt := txt || ' · 쓴 크레딧 ' || round(v, 1); exception when others then null; end;
    select count(*) into n2 from public.cf_guard_log where at >= y0 and at < y1 and kind not in ('report', 'test');
    if g.stop_signup or g.stop_ai then txt := txt || E'\n🛑 긴급 멈춤이 켜져 있어요: ' || concat_ws(', ', case when g.stop_signup then '새 가입' end, case when g.stop_ai then 'AI 기능' end); end if;
    if errs <> '' then txt := txt || E'\n⚠️ 살피지 못한 것: ' || errs; end if;
    perform cf_guard_add('report:' || d, 'report', case when g.started_at > y0 then '아침 보고 · 보안 살피기를 시작했어요' when n2 = 0 then '아침 보고 · 어제 걸린 경고가 없어요' else '아침 보고 · 어제 경고가 ' || n2 || '건 있었어요' end, txt);
    update public.cf_guard_conf set last_report = d where id = 1;
  end if;

  delete from public.cf_guard_log where at < now() - interval '90 days';
  update public.cf_guard_conf set last_scan = now() where id = 1;
  with z as (update public.cf_guard_log l set tries = tries + 1 where l.at > now() - interval '3 hours' and l.tries < 6 and ((g.tg_on and not l.tg_ok) or (g.mail_on and not l.mail_ok)) returning l.*)
    select coalesce(jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'title', title, 'body', body, 'tg', tg_ok, 'mail', mail_ok) order by id), '[]') into pend from z;
  return jsonb_build_object('errs', errs, 'tg_on', g.tg_on, 'mail_on', g.mail_on, 'stop_signup', g.stop_signup, 'stop_ai', g.stop_ai,
    'chats', (select coalesce(jsonb_agg(chat_id), '[]') from public.cf_tg where user_id = any(ad)),
    'pending', pend);
end $$;
revoke execute on function public.cf_guard_add(text, text, text, text), public.cf_guard_scan(text[]) from public, anon, authenticated;
grant execute on function public.cf_guard_scan(text[]) to service_role;

-- 🛑 새 가입 멈춤: v904 가입 직전 검사 앞에 한 겹 (Auth Hooks 설정은 그대로 두면 됨)
do $$ begin
  if not exists (select 1 from pg_proc where proname = 'cf_signup_guard_v904') then alter function public.cf_signup_guard(jsonb) rename to cf_signup_guard_v904; end if;
end $$;
create or replace function public.cf_signup_guard(event jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  begin
    if (select stop_signup from public.cf_guard_conf where id = 1) then
      return jsonb_build_object('error', jsonb_build_object('http_code', 503, 'message', '지금은 새로 가입을 받지 않아요. 잠시 뒤 다시 와 주세요. (Sign-ups are paused for now. Please try again later.)'));
    end if;
  exception when others then null; end;
  return public.cf_signup_guard_v904(event);
end $$;
revoke execute on function public.cf_signup_guard(jsonb), public.cf_signup_guard_v904(jsonb) from public, anon, authenticated;
grant execute on function public.cf_signup_guard(jsonb) to supabase_auth_admin;

-- 5분마다 살피기 (coverfo 서버를 깨움 · 열쇠는 cf_cron_key 를 그대로 씀)
create table if not exists public.cf_cron_key (id integer primary key default 1, token text not null default (md5(random()::text || clock_timestamp()::text) || md5(random()::text || clock_timestamp()::text)));
alter table public.cf_cron_key enable row level security;
insert into public.cf_cron_key (id) values (1) on conflict (id) do nothing;
select cron.unschedule(jobid) from cron.job where jobname = 'coverfo-guard';
select cron.schedule('coverfo-guard', '*/5 * * * *', $job$
  select net.http_post(url := 'https://coverfo.com/api/guard', body := '{"op":"tick"}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'X-Cf-Tick', (select token from public.cf_cron_key where id = 1)), timeout_milliseconds := 30000);
$job$);

select (select active from cron.job where jobname = 'coverfo-guard') as "5분마다 살피기",
       exists (select 1 from pg_proc where proname = 'cf_signup_guard_v904') as "가입 멈춤 준비",
       public.cf_signup_guard('{"user":{"email":"a@mailinator.com"}}'::jsonb) ? 'error' as "임시 메일은 계속 막음";
