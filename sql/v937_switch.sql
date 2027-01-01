-- v937 🛑 안전 스위치에 예약 연결 · 나이 다시 확인 더하기 (Supabase → SQL Editor 에 전체를 붙여넣고 Run 1번 · 여러 번 실행해도 안전)
-- © 2026 coverfo All Rights Reserved
--   · v936 에서 만든 표 cf_switch 에 적을 수 있는 이름만 늘림. 지금 꺼 둔 것은 그대로
--   · 결제 · 크레딧 · 로그인 표는 건드리지 않음
alter table public.cf_switch drop constraint if exists cf_switch_k_check;
alter table public.cf_switch add constraint cf_switch_k_check
  check (k ~ '^(cc:[A-Z]{2}|(loc|voice|age):(\*|[A-Z]{2})|link:(taxi|food|stay|train|shop):(\*|[A-Z]{2})|ven:[a-z]{2,20}|pay)$');
notify pgrst, 'reload schema';

-- 확인: '예약 연결 준비' 가 true 로 나오면 끝
select pg_get_constraintdef(oid) like '%link:%' as "예약 연결 준비", (select count(*) from public.cf_switch) as "꺼 둔 것"
  from pg_constraint where conrelid = 'public.cf_switch'::regclass and conname = 'cf_switch_k_check';
