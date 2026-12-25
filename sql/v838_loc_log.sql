-- coverfo v838 📍 위치정보 이용·제공사실 확인자료 (위치정보법 제16조 제2항 · coverfo 위치기반서비스 이용약관 제5조 "자동으로 기록하며 1년간 보관")
-- Supabase → SQL Editor → New query 에 통째로 붙여 넣고 Run (1번만 · 여러 번 실행해도 결과는 같아요).
--
-- 무엇을 남기나: 누가(로그인했으면 계정 번호 · 로그인 안 했으면 비움) · 어디서(화면 이름, 예: near, call, home) · 어떻게(기기 위치) · 언제  ← 이것만
--   위도·경도(좌표)는 받지도 남기지도 않아요.
-- 언제 남기나: 이용자가 동의한 뒤 폰에서 위치를 받은 순간, 화면의 공통 스크립트(public/cf-loc.js)가 /api/geo-policy 로 알림 (같은 화면은 10분에 한 번)
-- 보관: 1년(365일)이 지나면 매일 자동 삭제
-- 바로 삭제: 🛡️ 보호 센터에서 위치 동의를 철회하면 그 사람 기록을 바로 지우고, 탈퇴하면 함께 지워져요(on delete cascade).
-- 보는 사람: 서버(service_role)만. 본인은 🛡️ 보호 센터 📍 칸과 📥 내 데이터 다운로드로 볼 수 있어요.

create table if not exists public.cf_loc_log (
  id         bigserial primary key,
  user_id    uuid null references auth.users(id) on delete cascade,
  service    text not null default '',
  source     text not null default 'device',
  created_at timestamptz not null default now()
);
create index if not exists cf_loc_log_user_idx on public.cf_loc_log (user_id, created_at desc);
create index if not exists cf_loc_log_time_idx on public.cf_loc_log (created_at);
alter table public.cf_loc_log enable row level security;   -- 정책 없음 → 서버(service_role)만
revoke all on table public.cf_loc_log from anon, authenticated;

-- 매일 1년 지난 기록 지우기
select cron.unschedule(jobid) from cron.job where jobname = 'coverfo-loc-log-1y';
select cron.schedule('coverfo-loc-log-1y', '47 4 * * *', $$delete from public.cf_loc_log where created_at < now() - interval '365 days';$$);

-- 확인: 한 줄이 active = true 로 나오면 성공
select jobname, schedule, active from cron.job where jobname = 'coverfo-loc-log-1y';
