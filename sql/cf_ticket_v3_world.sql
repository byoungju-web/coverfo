-- coverfo 🌍 세계 배틀 — v656 (자랑 게시판 표에 '올린 나라' · '배틀 주제' 칸 2개 더하기)
-- Supabase → SQL Editor 에 통째로 붙여넣고 Run 1회. 다시 돌려도 안전합니다.
--   · 먼저 sql/cf_ticket.sql(v631) · sql/cf_ticket_v2.sql(v632)을 실행했어야 합니다.
--   · 두 칸은 세계 배틀(board='world') 글에만 채워집니다. 다른 게시판 글은 비어 있는 그대로예요.
--   · 결제 · 크레딧 표는 건드리지 않습니다.

alter table public.cf_ticket_comments add column if not exists country text;
alter table public.cf_ticket_comments add column if not exists topic text;
create index if not exists cf_ticket_comments_world_idx on public.cf_ticket_comments (board, status, topic, created_at desc);
