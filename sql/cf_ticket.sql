-- coverfo 🎟️ 티켓팅 비서 · 후기 댓글 — v631
-- Supabase → SQL Editor 에 통째로 붙여넣고 Run 1회. 다시 돌려도 안전합니다.
--   · 서버(service_role)만 읽고 씁니다 (RLS 켜고 정책 없음 = 브라우저에서 직접 못 건드림).
--   · 닉네임 · 만 14세 확인은 누리트립과 같은 cf_trip_profile 을 그대로 씁니다 (새로 만들지 않음).
--   · 나라는 저장하지 않고, 글을 쓴 언어(lang)만 저장합니다.
--   · 결제 · 크레딧 표는 건드리지 않습니다.

-- 댓글
create table if not exists public.cf_ticket_comments (
  id         bigserial primary key,
  user_id    uuid not null,
  nick       text not null,
  lang       text not null default 'xx',          -- ko · ja · zh · th · en … (글자로 판단)
  body       text not null,
  status     text not null default 'live' check (status in ('live', 'hidden', 'removed')),
  likes      int not null default 0,
  reports    int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists cf_ticket_comments_live_idx on public.cf_ticket_comments (status, lang, created_at desc);
create index if not exists cf_ticket_comments_user_idx on public.cf_ticket_comments (user_id, created_at desc);

-- 좋아요 (1명 1번)
create table if not exists public.cf_ticket_likes (
  comment_id bigint not null references public.cf_ticket_comments(id) on delete cascade,
  user_id    uuid not null,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

-- 신고 (1명 1번 · 3번이면 자동으로 숨김)
create table if not exists public.cf_ticket_reports (
  comment_id bigint not null references public.cf_ticket_comments(id) on delete cascade,
  user_id    uuid not null,
  reason     text not null default '',
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

alter table public.cf_ticket_comments enable row level security;
alter table public.cf_ticket_likes    enable row level security;
alter table public.cf_ticket_reports  enable row level security;
