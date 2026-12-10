-- coverfo ⏰ 알림 v2 (v662) — 알림을 누르면 열 화면 주소(url) 칸 추가
-- Supabase SQL Editor 에 전체를 붙여넣고 Run 1회. 기존 알림·표는 그대로 둡니다 (칸 하나만 더함).
-- · 포도야 비서 마무리의 "🔔 다시 챙겨줘" 알림 → 누르면 그 비서 화면(예: /gift/?chk=1)이 열림
-- · 게시판에 댓글·답글·응원이 오면 가는 알림 → 누르면 그 게시판이 열림
-- · 이 SQL 을 아직 안 돌렸어도 알림은 그대로 오고, 누르면 홈(/)이 열립니다.
alter table public.cf_remind add column if not exists url text;
