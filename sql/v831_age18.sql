-- coverfo v831 🎂 게시판 나이 확인을 만 18세 기준으로 다시 받기
-- Supabase → SQL Editor → New query 에 통째로 붙여 넣고 Run (1번만).
--
-- 왜: 지금까지 게시판의 "만 14세 이상이에요"를 누른 사람은 age_ok = true 로 남아 있어요.
--     v831 부터 기준이 만 18세라서, 이 사람들은 '아직 확인 안 함'(null)으로 되돌립니다.
--     → 다음에 게시판에서 글을 쓰려고 하면 닉네임 칸과 "만 18세 이상이에요" 칸이 다시 나와요 (닉네임은 그대로 다시 저장 가능).
-- · 닉네임·쓴 글·댓글은 건드리지 않아요. age_ok 칸만 바꿔요.
-- · 이미 '14세 미만'(false)으로 고른 사람은 18세 미만이기도 해서 그대로 둬요.
-- · 여러 번 실행해도 결과는 같아요.

update public.cf_trip_profile set age_ok = null where age_ok = true;

-- 확인: 아래 줄의 still_true 가 0 이면 성공
select count(*) filter (where age_ok is true)  as still_true,
       count(*) filter (where age_ok is null)  as need_recheck,
       count(*) filter (where age_ok is false) as under_age
from public.cf_trip_profile;
