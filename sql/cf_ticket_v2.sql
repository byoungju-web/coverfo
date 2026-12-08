-- coverfo 💜 덕질 후기 — v632 (🎟️ 티켓팅 후기 댓글 표에 '게시판' 칸 하나 더하기)
-- Supabase → SQL Editor 에 통째로 붙여넣고 Run 1회. 다시 돌려도 안전합니다.
--   · 먼저 sql/cf_ticket.sql(v631)을 실행했어야 합니다.
--   · 지금까지 쓴 댓글은 모두 'ticket'(티켓팅 후기)으로 남습니다.
--   · 결제 · 크레딧 표는 건드리지 않습니다.

alter table public.cf_ticket_comments add column if not exists board text not null default 'ticket';
create index if not exists cf_ticket_comments_board_idx on public.cf_ticket_comments (board, status, lang, created_at desc);
