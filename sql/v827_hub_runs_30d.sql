-- coverfo v827 🔒 커넥션 허브 예약 실행 기록 30일 뒤 자동 삭제 — Supabase → SQL Editor 에서 1번만 실행
--
-- hub_runs 에는 예약 실행 결과 요약(메일·일정·파일을 읽고 만든 글)이 남는다.
-- 개인정보가 오래 쌓이지 않게 30일이 지난 기록은 매일 자동으로 지운다.
-- pg_cron 은 cf_cron_tick.sql 에서 이미 켰다 (없으면 아래 줄이 켬). 여러 번 실행해도 괜찮다.

create extension if not exists pg_cron;

-- 1) 지금 한 번: 30일 지난 기록 지우기
delete from public.hub_runs where created_at < now() - interval '30 days';

-- 2) 앞으로 매일 (한국시간 낮 12시 23분 = UTC 03:23)
select cron.unschedule(jobid) from cron.job where jobname = 'coverfo-hub-runs-30d';
select cron.schedule(
  'coverfo-hub-runs-30d',
  '23 3 * * *',
  $$delete from public.hub_runs where created_at < now() - interval '30 days'$$
);

-- 확인: 아래 줄이 1개 나오고 active 가 true 면 끝
select jobid, jobname, schedule, active from cron.job where jobname = 'coverfo-hub-runs-30d';
