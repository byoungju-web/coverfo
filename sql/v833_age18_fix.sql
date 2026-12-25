-- coverfo v833 🎂 게시판 나이 확인을 만 18세 기준으로 다시 받기 (v831_age18.sql 고친 판)
-- Supabase → SQL Editor → New query 에 통째로 붙여 넣고 Run (1번만).
-- ⚠️ v833 파일을 GitHub에 올리고 Cloudflare 배포가 Success 된 "뒤에" 실행하세요.
--
-- v831 SQL 이 실패한 까닭: age_ok 칸이 "비워 둘 수 없음(not null)"으로 만들어져 있었어요.
-- 1) 이 칸을 비워 둘 수 있게 바꾸고 (새로 만드는 줄의 기본값 false 는 그대로)
-- 2) 예전에 "만 14세 이상"을 누른 사람(true)을 '아직 확인 안 함'(비움)으로 되돌려요.
--    → 다음에 게시판에서 글을 쓰려고 하면 닉네임 칸과 "만 18세 이상이에요" 칸이 다시 나와요.
-- · 닉네임·쓴 글·댓글은 건드리지 않아요.
-- · '14세 미만'(false)으로 고른 사람은 18세 미만이기도 해서 그대로 둬요.
-- · 여러 번 실행해도 결과는 같아요.

alter table public.cf_trip_profile alter column age_ok drop not null;

update public.cf_trip_profile set age_ok = null where age_ok = true;

-- 확인: 아래 줄의 still_true 가 0 이면 성공
select count(*) filter (where age_ok is true)  as still_true,
       count(*) filter (where age_ok is null)  as need_recheck,
       count(*) filter (where age_ok is false) as under_age
from public.cf_trip_profile;
