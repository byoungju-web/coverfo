-- coverfo 👪 가족 챙김 (v557) · Supabase SQL Editor 에 전체를 붙여넣고 Run 1회
-- 자녀(보호자)가 초대 링크를 보내고, 부모님(가족)이 자기 폰에서 로그인 + 동의하면 연결된다.
-- 자녀가 정한 약 시간에 부모님 폰에 알림 → 부모님이 [✔ 먹었어요](화면·소리) → 자녀에게 확인 알림 · 30분 지나도 없으면 "아직 확인 안 됨" 알림.
-- 저장하는 것: 연결(두 계정 · 서로 부르는 이름 · 부모님 동의 시각 · 부모님 폰 시간대), 챙길 항목(이름·시각), 날짜별 확인 기록(먹었음/미확인).
-- 저장하지 않는 것: 위치, 연락처, 병명. 연결을 끊으면 항목·기록이 함께 지워지고, 확인 기록은 90일 뒤 지워진다. 탈퇴하면 함께 지워진다.
-- 기존 표·함수는 건드리지 않습니다.
create table if not exists public.cf_family_link (
  id           text primary key,                                   -- 연결 번호 (영문·숫자 10자리)
  owner        uuid not null references auth.users(id) on delete cascade,   -- 챙기는 사람 (자녀·보호자)
  member       uuid references auth.users(id) on delete cascade,            -- 챙김 받는 사람 (부모님) · 초대 수락 전에는 비어 있음
  owner_name   text not null default '',                           -- 부모님 화면에 보이는 자녀 이름 (예: 딸)
  member_name  text not null default '',                           -- 자녀 화면에 보이는 부모님 이름 (예: 엄마)
  invite       text unique,                                        -- 초대 링크 열쇠 (수락하면 지움)
  invite_exp   timestamptz,
  consent_at   timestamptz,                                        -- 부모님이 건강 정보(약 복용 기록) 공유에 동의한 때
  tz           int not null default 540,                           -- 부모님 폰 시간대 (분, 한국 540)
  created_at   timestamptz not null default now()
);
create index if not exists cf_family_link_owner on public.cf_family_link (owner);
create index if not exists cf_family_link_member on public.cf_family_link (member);
alter table public.cf_family_link enable row level security;      -- 정책 없음 → 서버(service_role)만 읽고 씀

create table if not exists public.cf_family_item (
  id           bigserial primary key,
  link_id      text not null references public.cf_family_link(id) on delete cascade,
  title        text not null,                                      -- 예: 혈압약 (최대 20자)
  times        text[] not null default '{}',                       -- 'HH:MM' 최대 4개 (부모님 폰 시각)
  is_on        boolean not null default true,
  last_remind  text not null default '',                           -- 마지막으로 부모님께 알린 'YYYY-MM-DD HH:MM' (두 번 안 보내게)
  created_at   timestamptz not null default now()
);
create index if not exists cf_family_item_link on public.cf_family_item (link_id);
alter table public.cf_family_item enable row level security;

create table if not exists public.cf_family_check (
  id           bigserial primary key,
  item_id      bigint not null references public.cf_family_item(id) on delete cascade,
  link_id      text not null references public.cf_family_link(id) on delete cascade,
  day          date not null,                                      -- 부모님 폰 날짜
  tm           text not null,                                      -- 'HH:MM'
  status       text not null,                                      -- done · missed
  at           timestamptz not null default now(),
  sent         boolean not null default false,                     -- 자녀에게 알렸는지
  unique (item_id, day, tm)
);
create index if not exists cf_family_check_link on public.cf_family_check (link_id, day desc);
create index if not exists cf_family_check_unsent on public.cf_family_check (sent) where sent = false;
alter table public.cf_family_check enable row level security;
