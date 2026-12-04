-- coverfo v560 · 🩺 보호자 공유 · 💬 댓글 · 👪 가족 챙김 종료 → 서버에 저장돼 있던 건강 정보를 모두 지운다
-- Supabase SQL Editor 에 전체를 붙여넣고 Run 1회 (GitHub 에 v560 을 올린 다음에 실행)
-- 지우는 것: 보호자 공유(건강 카드 항목·PIN 해시·댓글), 가족 챙김(연결·약 이름·시각·복용 기록) — 다른 표는 건드리지 않는다
drop table if exists public.cf_health_comment;
drop table if exists public.cf_health_share;
drop table if exists public.cf_family_check;
drop table if exists public.cf_family_item;
drop table if exists public.cf_family_link;
