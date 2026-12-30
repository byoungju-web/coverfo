-- v905 🎨 탈퇴하면 AI로 만든 그림·영상 파일도 지우기 (Supabase SQL Editor 에 전체를 붙여넣고 Run 1회 · 여러 번 실행해도 안전)
-- © 2026 coverfo All Rights Reserved
--   · 먼저 v905 파일을 GitHub 에 올리고 Cloudflare Success 를 본 다음 실행 (functions/api/ticket.js 가 실제로 파일을 지움)
--   · 지금 회원의 파일·크레딧·결제는 건드리지 않음. 인도에서 가입한 사람 것은 v900 규칙(1년 보관)이 그대로 적용됨
create or replace function public.cf_gen_trash() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  insert into public.cf_media_trash (item) values ('prefix:' || old.id::text || '/') on conflict (item) do nothing;
  return old;
exception when others then
  raise warning 'cf_gen_trash: %', sqlerrm; return old;
end $$;
revoke execute on function public.cf_gen_trash() from public, anon, authenticated;
drop trigger if exists cf_gen_trash on auth.users;
create trigger cf_gen_trash after delete on auth.users for each row execute function public.cf_gen_trash();

-- 이미 탈퇴했는데 만든 기록이 남아 있는 사람의 파일도 지울 목록에
insert into public.cf_media_trash (item)
  select distinct 'prefix:' || j.user_id::text || '/' from public.cf_jobs j
  where j.user_id is not null and not exists (select 1 from auth.users u where u.id::text = j.user_id::text)
  on conflict (item) do nothing;

select exists (select 1 from pg_trigger where tgname = 'cf_gen_trash') as "탈퇴하면 파일 지우기",
       (select count(*) from public.cf_media_trash) as "지울 차례를 기다리는 목록";
