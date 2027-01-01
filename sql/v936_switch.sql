-- v936 🛑 안전 스위치 (Supabase → SQL Editor 에 전체를 붙여넣고 Run 1번 · 여러 번 실행해도 안전)
-- © 2026 coverfo All Rights Reserved
--   · 꺼 둔 것만 적는 표: 무엇을 · 왜 · 언제까지. 이용자 정보는 없음 · 서버만 읽고 씀
--   · 결제 · 크레딧 · 로그인 표는 건드리지 않음
create table if not exists public.cf_switch (
  k text primary key check (k ~ '^(cc:[A-Z]{2}|loc:(\*|[A-Z]{2})|voice:(\*|[A-Z]{2})|ven:[a-z]{2,20}|pay)$'),
  reason text not null default '' check (length(reason) <= 200),
  until timestamptz,                       -- 비어 있으면 직접 켤 때까지
  at timestamptz not null default now());
alter table public.cf_switch enable row level security;
revoke all on public.cf_switch from anon, authenticated;
grant all on public.cf_switch to service_role;
notify pgrst, 'reload schema';

-- 확인: '스위치 준비' 가 true, '꺼 둔 것' 이 0 으로 나오면 끝
select to_regclass('public.cf_switch') is not null as "스위치 준비", (select count(*) from public.cf_switch) as "꺼 둔 것";
