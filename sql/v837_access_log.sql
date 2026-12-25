-- coverfo v837 🧾 접속 기록 3개월 보관 (통신비밀보호법 시행령 제41조 제2항 — 인터넷 로그기록자료·접속지 추적자료 3개월)
-- Supabase → SQL Editor → New query 에 통째로 붙여 넣고 Run (1번만 · 여러 번 실행해도 결과는 같아요).
--
-- 무엇을 남기나: 로그인한 사람의 계정 번호(user_id) · IP · 브라우저 종류(user_agent, 300자까지) · 접속 시각  ← 이것만
--   대화 내용 · 검색어 · 본 화면 같은 "무엇을 했는지"는 남기지 않아요.
-- 어디서 가져오나: Supabase 로그인 표(auth.sessions)의 ip · user_agent · refreshed_at
--   (Supabase 로그인 서버가 로그인할 때와 로그인 유지(토큰 갱신) 때 이 칸을 고쳐 둠)
--   → 15분마다 최근 20분 안에 접속한 것만 옮겨 담아요. 로그인 과정에는 끼어들지 않아서 로그인을 느리게 하거나 막지 않아요.
-- 같은 사람·같은 IP·같은 브라우저는 1시간에 한 줄만 남겨요.
-- 보관: 93일(3개월 + 여유)이 지나면 매일 자동 삭제. 탈퇴해도 법에서 정한 3개월은 보관한 뒤 지워요(계정 번호만 남고 이메일 등은 없음).
-- 보는 사람: 서버(service_role)만. 화면·로그인 이용자는 읽을 수 없어요(RLS). 본인은 🛡️ 보호 센터 📥 내 데이터 다운로드로 볼 수 있어요.

create table if not exists public.cf_access_log (
  id         bigserial primary key,
  user_id    uuid not null,
  ip         inet,
  user_agent text,
  seen_at    timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists cf_access_log_user_idx on public.cf_access_log (user_id, seen_at desc);
create index if not exists cf_access_log_seen_idx on public.cf_access_log (seen_at);
alter table public.cf_access_log enable row level security;   -- 정책 없음 → 서버(service_role)만
revoke all on table public.cf_access_log from anon, authenticated;

-- 최근 접속을 옮겨 담는 함수 (돌려준 숫자 = 새로 담은 줄 수)
create or replace function public.cf_access_log_collect()
returns integer
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare n integer;
begin
  insert into public.cf_access_log (user_id, ip, user_agent, seen_at)
  select s.user_id, s.ip, left(s.user_agent, 300), t.seen
  from auth.sessions s
  cross join lateral (
    select greatest(
      coalesce(s.refreshed_at at time zone 'UTC', s.updated_at, s.created_at),
      coalesce(s.updated_at, s.created_at),
      s.created_at
    ) as seen
  ) t
  where t.seen is not null
    and t.seen > now() - interval '20 minutes'
    and not exists (
      select 1 from public.cf_access_log l
      where l.user_id = s.user_id
        and l.ip is not distinct from s.ip
        and l.user_agent is not distinct from left(s.user_agent, 300)
        and l.seen_at > t.seen - interval '1 hour'
    );
  get diagnostics n = row_count;
  return n;
end;
$$;
revoke all on function public.cf_access_log_collect() from public, anon, authenticated;

-- 15분마다 옮겨 담기
select cron.unschedule(jobid) from cron.job where jobname = 'coverfo-access-log-collect';
select cron.schedule('coverfo-access-log-collect', '*/15 * * * *', $$select public.cf_access_log_collect();$$);

-- 매일 93일 지난 기록 지우기
select cron.unschedule(jobid) from cron.job where jobname = 'coverfo-access-log-93d';
select cron.schedule('coverfo-access-log-93d', '37 4 * * *', $$delete from public.cf_access_log where seen_at < now() - interval '93 days';$$);

-- 지금 한 번 바로 담아 보기 (숫자가 나오면 성공 · 0 이어도 정상 = 최근 20분 접속이 없었다는 뜻)
select public.cf_access_log_collect() as collected_now;

-- 확인: 두 줄이 active = true 로 나오면 성공
select jobname, schedule, active from cron.job where jobname like 'coverfo-access-log%' order by jobname;
