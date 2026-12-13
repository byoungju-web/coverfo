-- coverfo 🔴 World Live — 라이브 방송 + 실시간 번역 채팅 · v705 (2026-12-13)
-- Supabase → SQL Editor 에 통째로 붙여넣고 Run 1회. 다시 돌려도 안전합니다.
--   · 표 4개: 방(cf_wlive_rooms) · 시청자 연결(cf_wlive_peers) · 채팅 · 자막(cf_wlive_msgs) · 신고(cf_wlive_reports)
--   · 영상 · 소리는 서버에 오지 않습니다 — 방송하는 폰과 보는 폰이 직접 주고받고(WebRTC), 이 표에는 연결 정보(SDP)만 잠깐 둡니다.
--   · 방송이 끝나면 방 줄을 지우고, 연결 정보 · 채팅 · 자막 · 신고는 표 규칙(on delete cascade)으로 함께 지워집니다.
--     끝내지 않고 나간 방도 24시간 뒤 서버가 지웁니다 (functions/api/world-live.js).
--   · 계정을 지우면(탈퇴) 그 사람의 방 · 연결 · 채팅도 auth.users 규칙(on delete cascade)으로 자동 삭제.
--   · 서버(service_role)만 읽고 씁니다 (RLS 켜고 정책 없음 = 브라우저에서 직접 못 건드림). 결제 · 크레딧 표는 건드리지 않습니다.

create table if not exists public.cf_wlive_rooms (
  id         bigserial primary key,
  code       text not null unique,
  host       uuid not null references auth.users(id) on delete cascade,
  nick       text not null,
  title      text not null,
  lang       text not null default 'KO',
  status     text not null default 'live',      -- live · blocked
  reason     text,
  checked_at timestamptz,                       -- 마지막 장면 자동 검사 시각
  created_at timestamptz not null default now(),
  seen_at    timestamptz not null default now()
);
create index if not exists cf_wlive_rooms_live_idx on public.cf_wlive_rooms (status, seen_at desc);

create table if not exists public.cf_wlive_peers (
  id         bigserial primary key,
  room_id    bigint not null references public.cf_wlive_rooms(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  nick       text not null,
  lang       text not null default 'EN',
  offer      text,
  answer     text,
  created_at timestamptz not null default now(),
  seen_at    timestamptz not null default now(),
  unique (room_id, user_id)
);

create table if not exists public.cf_wlive_msgs (
  id         bigserial primary key,
  room_id    bigint not null references public.cf_wlive_rooms(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  nick       text not null,
  lang       text not null,
  kind       text not null default 'chat' check (kind in ('chat', 'cap')),
  body       text not null,
  tr         jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists cf_wlive_msgs_room_idx on public.cf_wlive_msgs (room_id, id);

create table if not exists public.cf_wlive_reports (
  room_id    bigint not null references public.cf_wlive_rooms(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  reason     text not null default '',
  created_at timestamptz not null default now(),
  primary key (room_id, user_id)
);

alter table public.cf_wlive_rooms   enable row level security;
alter table public.cf_wlive_peers   enable row level security;
alter table public.cf_wlive_msgs    enable row level security;
alter table public.cf_wlive_reports enable row level security;
