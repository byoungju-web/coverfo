-- coverfo 💌 World Friend — 친구 데려오기(초대 링크 친구방) + 번역 대화 + AI 도우미 · v708 (2026-12-13)
-- Supabase → SQL Editor 에 통째로 붙여넣고 Run 1회. 다시 돌려도 안전합니다.
--   · 표 4개: 친구방(cf_wf_rooms) · 방 사람(cf_wf_members) · 대화(cf_wf_msgs) · 신고(cf_wf_reports)
--   · 초대 링크를 받은 사람만 들어옵니다 (방 목록을 공개하지 않음 · 한 방 최대 6명).
--   · 사진 파일은 R2 tk/<보낸 사람 id>/wf-….jpg 에 두고, 대화 줄이 지워지면(방 지움 · 나가서 빈 방 · 탈퇴 · 90일 안 쓴 방)
--     아래 규칙이 cf_media_trash 에 적어 두어 서버(sweepMediaTrash)가 R2 에서 자동으로 지웁니다 — 이메일로 요청받아 손으로 지울 일 없음.
--   · 계정을 지우면(탈퇴) 그 사람이 만든 방 · 방 자리 · 대화가 auth.users 규칙(on delete cascade)으로 자동 삭제.
--   · 서버(service_role)만 읽고 씁니다 (RLS 켜고 정책 없음 = 브라우저에서 직접 못 건드림). 결제 · 크레딧 표는 건드리지 않습니다.
--   · cf_media_trash 표는 v699 sql/cf_privacy_purge_v1.sql 에서 이미 만들었습니다 (없으면 여기서 만듦).

create table if not exists public.cf_media_trash (
  item       text primary key,
  created_at timestamptz not null default now()
);
alter table public.cf_media_trash enable row level security;

create table if not exists public.cf_wf_rooms (
  id         bigserial primary key,
  code       text not null unique,
  owner      uuid not null references auth.users(id) on delete cascade,
  title      text not null,
  status     text not null default 'open',      -- open · blocked
  reason     text,
  created_at timestamptz not null default now(),
  seen_at    timestamptz not null default now()
);
create index if not exists cf_wf_rooms_seen_idx on public.cf_wf_rooms (seen_at);

create table if not exists public.cf_wf_members (
  room_id    bigint not null references public.cf_wf_rooms(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  nick       text not null,
  lang       text not null default 'KO',
  joined_at  timestamptz not null default now(),
  seen_at    timestamptz not null default now(),
  primary key (room_id, user_id)
);
create index if not exists cf_wf_members_user_idx on public.cf_wf_members (user_id);

create table if not exists public.cf_wf_msgs (
  id         bigserial primary key,
  room_id    bigint not null references public.cf_wf_rooms(id) on delete cascade,
  user_id    uuid references auth.users(id) on delete cascade,
  nick       text not null,
  lang       text not null,
  kind       text not null default 'chat' check (kind in ('chat', 'photo', 'ai', 'sys')),
  body       text not null default '',
  tr         jsonb not null default '{}'::jsonb,
  img        text,                                 -- R2 키 tk/<id>/wf-….jpg (사진일 때)
  ai         text,                                 -- AI 도우미 키 (jp_chef 등)
  created_at timestamptz not null default now()
);
create index if not exists cf_wf_msgs_room_idx on public.cf_wf_msgs (room_id, id);

create table if not exists public.cf_wf_reports (
  room_id    bigint not null references public.cf_wf_rooms(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  reason     text not null default '',
  created_at timestamptz not null default now(),
  primary key (room_id, user_id)
);

alter table public.cf_wf_rooms   enable row level security;
alter table public.cf_wf_members enable row level security;
alter table public.cf_wf_msgs    enable row level security;
alter table public.cf_wf_reports enable row level security;

-- 대화 줄이 지워지면 그 사진 파일도 지울 목록에 적기
create or replace function public.cf_wf_msg_trash()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.img is not null and old.img ~ '^tk/[0-9a-f-]{36}/wf-[A-Za-z0-9.-]+$' then
    insert into public.cf_media_trash(item) values ('key:' || old.img) on conflict (item) do nothing;
  end if;
  return old;
end;
$$;
drop trigger if exists cf_wf_msg_trash on public.cf_wf_msgs;
create trigger cf_wf_msg_trash after delete on public.cf_wf_msgs
  for each row execute function public.cf_wf_msg_trash();
