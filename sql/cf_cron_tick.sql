-- coverfo v532 ⏰ Supabase 가 5분마다 coverfo 서버를 깨우기 (알림 · 아침 브리핑 · 카톡)
-- Supabase → SQL Editor → New query 에 통째로 붙여 넣고 Run (1번만). 다시 실행해도 괜찮아요(겹치지 않아요).
-- 열쇠는 아래 표에서 저절로 만들어져요. 옮겨 적을 필요가 없어요. 이 표는 서버(service_role)만 읽어요.

-- ① 5분마다 깨우는 기능 켜기
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- ② 서버끼리 쓰는 열쇠 (저절로 만들어짐)
create table if not exists public.cf_cron_key (
  id integer primary key default 1,
  token text not null default (md5(random()::text || clock_timestamp()::text) || md5(random()::text || clock_timestamp()::text))
);
alter table public.cf_cron_key enable row level security;   -- 정책 없음 → 화면에서는 못 읽음, 서버만 읽음
insert into public.cf_cron_key (id) values (1) on conflict (id) do nothing;

-- ③ 5분마다 coverfo.com/api/hub 깨우기 (같은 이름이 있으면 지우고 새로)
select cron.unschedule(jobid) from cron.job where jobname = 'coverfo-tick';
select cron.schedule(
  'coverfo-tick',
  '*/5 * * * *',
  $job$
  select net.http_post(
    url := 'https://coverfo.com/api/hub',
    body := '{"op":"cron_tick"}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json',
                                  'X-Cf-Tick', (select token from public.cf_cron_key where id = 1)),
    timeout_milliseconds := 150000
  );
  $job$
);

-- 확인: 아래에 coverfo-tick 한 줄, */5 * * * * 가 나오면 성공
select jobid, jobname, schedule, active from cron.job where jobname = 'coverfo-tick';

-- (나중에 확인용) 최근 깨운 결과 — 200 이 보이면 정상
-- select status_code, left(content::text, 200) as result, created from net._http_response order by id desc limit 5;
