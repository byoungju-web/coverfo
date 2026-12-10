-- coverfo 🔔 알림 관리 (v663) — 게시판 반응 알림(내 글에 댓글·답글·응원) 켜기·끄기 칸 추가
-- Supabase SQL Editor 에 전체를 붙여넣고 Run 1회. 기존 표·글·닉네임은 그대로 둡니다 (칸 하나만 더함).
-- · 기본값은 켜짐(true) — 지금처럼 알림이 와요. 🔔 알림 관리 화면(/alarms/)에서 끄면 false 가 됩니다.
-- · 이 SQL 을 아직 안 돌렸으면 알림 관리 화면에 "SQL 실행 필요" 안내가 나오고, 알림은 지금처럼 켜진 채로 옵니다.
alter table public.cf_trip_profile add column if not exists board_notify boolean not null default true;
