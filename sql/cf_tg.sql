-- coverfo 📨 텔레그램 연결 · 알림 (v803)
-- Supabase → SQL Editor → New query 에 통째로 붙여 넣고 Run (1번만).
-- 계정 탈퇴(auth.users 삭제) 때 아래 세 표의 그 사람 줄이 자동으로 지워져요 (on delete cascade).

-- ① 내 coverfo 계정 ↔ 내 텔레그램 대화방
create table if not exists public.cf_tg (
  user_id uuid primary key references auth.users(id) on delete cascade,
  chat_id bigint not null unique,
  on_alarm boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.cf_tg enable row level security;        -- 정책 없음 → 서버(service_role)만

-- ② 1회용 연결 코드 (15분)
create table if not exists public.cf_tg_code (
  code text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  exp timestamptz not null
);
alter table public.cf_tg_code enable row level security;

-- ③ 보낼 일정 알림 (앞으로 2일치 · 보내면 바로 지움)
create table if not exists public.cf_tg_q (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  at timestamptz not null,
  txt text not null
);
create index if not exists cf_tg_q_at_idx on public.cf_tg_q (at);
create index if not exists cf_tg_q_user_idx on public.cf_tg_q (user_id);
alter table public.cf_tg_q enable row level security;

-- 확인: 오류 없이 0 이 세 번 나오면 성공
select count(*) from public.cf_tg;
select count(*) from public.cf_tg_code;
select count(*) from public.cf_tg_q;
