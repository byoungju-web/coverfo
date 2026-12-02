-- coverfo 🚩 AI 답 신고 (v543) — 구글 플레이 'AI 생성 콘텐츠' 정책: 앱 안에서 불쾌하거나 틀린 AI 답을 바로 신고할 수 있어야 함
-- Supabase SQL Editor 에 붙여넣고 Run 1회. 다시 돌려도 안전합니다.
--   · 서버(/api/ai-report, service_role)만 읽고 씁니다 (RLS 켜고 정책 없음).
--   · 신고한 AI 답 글은 앞 1,000자만, 이유는 고른 것 하나. 로그인했으면 계정 번호(user_id)만 같이 (이메일은 저장하지 않음).
create table if not exists public.cf_ai_reports (
  id          bigint generated always as identity primary key,
  user_id     uuid,                                -- 로그인했을 때만
  place       text not null default 'sori',        -- 어디서 (sori = 소리 대화)
  reason      text not null default 'etc',         -- bad(불쾌함) · wrong(틀린 정보) · danger(위험한 내용) · etc
  text        text not null default '',            -- 신고한 AI 답 (앞 1,000자)
  note        text not null default '',            -- 이용자가 더 적은 말 (선택)
  status      text not null default 'new',         -- new · seen
  created_at  timestamptz not null default now()
);
create index if not exists cf_ai_reports_at_idx on public.cf_ai_reports(created_at desc);
alter table public.cf_ai_reports enable row level security;

-- 확인용:  select created_at, place, reason, left(text, 80) from public.cf_ai_reports order by created_at desc limit 50;
