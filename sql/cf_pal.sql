-- coverfo 🤝 포도야 친구 (v595) — Supabase SQL Editor 에 전체를 붙여넣고 Run 1회
-- 내 포도야(캐릭터·이름·말투)와 친구의 포도야가 직접 이야기해서 약속을 맞추거나 수다를 떨고, 양쪽 주인에게 결과를 보여 준다.
-- 저장하는 것: 내가 고른 캐릭터·이름·말투, 내가 "친구 포도야에게 알려 줘도 된다"고 적은 것(가능한 시간·자주 가는 동네·취향·요즘 관심사),
--              친구 관계, 포도야끼리 나눈 대화와 결과(30일 뒤 지움).
-- 저장하지 않는 것: 전화번호·주소·이메일. 친구는 초대 링크로만 맺는다. 탈퇴하면 함께 지워진다(on delete cascade).
-- 기존 표·함수는 건드리지 않습니다.
create table if not exists public.cf_pal_profile (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  pid         text not null unique,               -- 화면에 쓰는 무작위 표시 (사용자 번호를 밖에 보이지 않기 위해)
  chr         int  not null default 5,            -- 소리 큐브 캐릭터 1~8
  name        text not null default '포도야',     -- 내 포도야 이름 (최대 10자)
  owner       text not null default '',           -- 친구에게 보일 내 별명 (최대 12자)
  tone        text not null default 'warm',       -- warm · bright · calm · fun
  share       jsonb not null default '{}'::jsonb, -- { times, area, likes, about } 각 80자 — 친구 포도야에게 알려 줘도 되는 것
  updated_at  timestamptz not null default now()
);
alter table public.cf_pal_profile enable row level security;   -- 정책 없음 → 서버(service_role)만 읽고 씀

create table if not exists public.cf_pal_invite (
  code        text primary key,                    -- 초대 코드 (영문·숫자 10자리)
  user_id     uuid not null references auth.users(id) on delete cascade,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null,                -- 7일
  used_by     uuid references auth.users(id) on delete set null
);
alter table public.cf_pal_invite enable row level security;

create table if not exists public.cf_pal_friend (
  user_id     uuid not null references auth.users(id) on delete cascade,
  friend_id   uuid not null references auth.users(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, friend_id)
);
alter table public.cf_pal_friend enable row level security;

create table if not exists public.cf_pal_talk (
  id          text primary key,                    -- 영문·숫자 10자리
  a           uuid not null references auth.users(id) on delete cascade,   -- 시작한 사람
  b           uuid not null references auth.users(id) on delete cascade,   -- 친구
  mode        text not null,                       -- plan(약속) · chat(수다)
  ask         text not null default '',            -- 시작한 사람이 포도야에게 한 부탁
  msgs        jsonb not null default '[]'::jsonb,  -- [{w:'a'|'b', t}]
  result      jsonb not null default '{}'::jsonb,  -- { title, sum_a, sum_b, options:[{when,where,what}] }
  picks       jsonb not null default '{}'::jsonb,  -- { a: 번호, b: 번호 } — 둘이 같으면 확정
  status      text not null default 'open',        -- open · agreed
  seen_b      boolean not null default false,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null
);
create index if not exists cf_pal_talk_a on public.cf_pal_talk (a, created_at desc);
create index if not exists cf_pal_talk_b on public.cf_pal_talk (b, created_at desc);
create index if not exists cf_pal_talk_exp on public.cf_pal_talk (expires_at);
alter table public.cf_pal_talk enable row level security;
