-- coverfo 🩺 AI 건강비서 — 보호자 공유 (v553) · Supabase SQL Editor 에 전체를 붙여넣고 Run 1회
-- 이용자가 '보호자 공유'를 켜고 민감정보 별도 동의를 했을 때만, 이용자가 고른 건강 카드 항목을 저장한다.
-- 보호자는 가입 없이 링크(coverfo.com/health/v/?id=번호) + PIN 6자리로 열고 댓글을 단다.
-- 저장하는 것: 이용자가 고른 건강 카드 항목, PIN 해시(숫자 그대로는 저장 안 함), 동의한 때, 보호자가 적은 이름(관계)·댓글.
-- 저장하지 않는 것: 보호자의 전화번호·이메일·IP·위치. AI 조언의 질문과 답.
-- 이용자가 고른 7일 또는 30일이 지나면 열리지 않고 지워진다. 이용자는 언제든 지울 수 있고, 탈퇴하면 함께 지워진다(on delete cascade).
-- 기존 표·함수는 건드리지 않습니다.
create table if not exists public.cf_health_share (
  id            text primary key,                 -- 링크 번호 (영문·숫자 10자리)
  user_id       uuid not null unique references auth.users(id) on delete cascade,   -- 한 사람에 링크 하나
  data          jsonb not null,                   -- 이용자가 고른 항목만
  pin_hash      text not null,                    -- sha-256 (링크 번호 + PIN)
  fails         int not null default 0,           -- PIN 틀린 횟수 (10번이면 1시간 잠금)
  locked_until  timestamptz,
  consent_at    timestamptz not null,             -- 민감정보 공유에 동의한 때
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  expires_at    timestamptz not null
);
create index if not exists cf_health_share_expires on public.cf_health_share (expires_at);
alter table public.cf_health_share enable row level security;     -- 정책 없음 → 서버(service_role)만 읽고 씀

create table if not exists public.cf_health_comment (
  id          bigserial primary key,
  share_id    text not null references public.cf_health_share(id) on delete cascade,
  name        text not null,                      -- 보호자가 적은 이름·관계 (최대 12자)
  text        text not null,                      -- 댓글 (최대 300자)
  created_at  timestamptz not null default now()
);
create index if not exists cf_health_comment_share on public.cf_health_comment (share_id, created_at desc);
alter table public.cf_health_comment enable row level security;   -- 정책 없음 → 서버(service_role)만 읽고 씀
