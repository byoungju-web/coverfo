-- coverfo 🌍 동의 기록 (v807 · 글로벌 1차)
-- Supabase → SQL Editor → New query 에 통째로 붙여 넣고 Run (1번만).
-- 누가 · 언제 · 어느 나라에서 · 어느 규칙 묶음(kr = 한국, base = 공통 기본)의 몇 번째 문구(ver)에 동의했는지 남깁니다.
-- 계정 탈퇴(auth.users 삭제) 때 그 사람 줄이 자동으로 지워져요 (on delete cascade).

create table if not exists public.cf_consent (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null,                 -- 'memory' (🧠 기억하기 켜기)
  pack text not null default 'base',  -- 'kr' · 'base'
  country text not null default '',   -- 접속 나라 코드 (예: KR)
  ver text not null default '',       -- 동의 문구 판 (예: 2026-12-23)
  created_at timestamptz not null default now()
);
create index if not exists cf_consent_user_idx on public.cf_consent (user_id);
alter table public.cf_consent enable row level security;   -- 정책 없음 → 서버(service_role)만

-- 확인: 오류 없이 0 이 나오면 성공
select count(*) from public.cf_consent;
