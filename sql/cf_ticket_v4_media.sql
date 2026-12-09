-- coverfo 📷 사진 · 💬 댓글 — v657 (포도야 비서 게시판 표에 칸 3개 더하기)
-- Supabase → SQL Editor 에 통째로 붙여넣고 Run 1회. 다시 돌려도 안전합니다.
--   · 먼저 sql/cf_ticket.sql · cf_ticket_v2.sql · cf_ticket_v3_world.sql 을 실행했어야 합니다.
--   · media    : 글에 붙인 사진 주소 (최대 5장 · /media/tk/… · 사진 게시판 7곳만)
--   · parent_id: 비어 있으면 '글', 숫자면 그 글에 단 '댓글'
--   · reply_to : 댓글에 단 '답글'이면 그 댓글 번호
--   · 지금까지 올라온 글은 모두 그대로 '글'로 남습니다.
--   · 결제 · 크레딧 표는 건드리지 않습니다.

alter table public.cf_ticket_comments add column if not exists media jsonb;
alter table public.cf_ticket_comments add column if not exists parent_id bigint;
alter table public.cf_ticket_comments add column if not exists reply_to bigint;
create index if not exists cf_ticket_comments_parent_idx on public.cf_ticket_comments (parent_id, status, id);
