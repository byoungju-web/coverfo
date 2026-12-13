-- coverfo 🏆 World Battle 2.0 — v692 (나라 대 나라 투표 배틀 · coverfo.com/world/battle)
-- Supabase → SQL Editor 에 통째로 붙여넣고 Run 1회. 다시 돌려도 안전합니다.
--   · 표 3개: 배틀(cf_wbattle) · 투표(cf_wbattle_votes, 한 사람 한 배틀 1표) · 신고(cf_wbattle_reports)
--   · 서버(functions/api/world-battle.js)만 서비스 키로 읽고 씁니다 (RLS 켜고 공개 정책 없음 → 브라우저에서 직접 못 건드림)
--   · 닉네임 · 만 14세 확인은 다른 게시판과 같은 cf_trip_profile 을 씁니다
--   · 결제 · 크레딧 표는 건드리지 않습니다.

create table if not exists public.cf_wbattle (
  id bigserial primary key,
  user_id uuid not null,
  nick text,
  title text not null,
  ca text not null,            -- 나라 A (KR, JP …)
  cb text not null,            -- 나라 B
  cat text not null,           -- food · music · fashion · view · sport · lang
  va integer not null default 0,
  vb integer not null default 0,
  reports integer not null default 0,
  status text not null default 'live',   -- live · removed
  created_at timestamptz not null default now()
);
create index if not exists cf_wbattle_list_idx on public.cf_wbattle (status, created_at desc);

create table if not exists public.cf_wbattle_votes (
  battle_id bigint not null references public.cf_wbattle(id) on delete cascade,
  user_id uuid not null,
  side text not null check (side in ('a','b')),
  created_at timestamptz not null default now(),
  primary key (battle_id, user_id)
);

create table if not exists public.cf_wbattle_reports (
  battle_id bigint not null references public.cf_wbattle(id) on delete cascade,
  user_id uuid not null,
  reason text,
  created_at timestamptz not null default now(),
  primary key (battle_id, user_id)
);

alter table public.cf_wbattle enable row level security;
alter table public.cf_wbattle_votes enable row level security;
alter table public.cf_wbattle_reports enable row level security;
