-- coverfo v933 ☀️ 아침 브리핑 음성 자동 삭제 규칙 — Supabase → SQL Editor 에서 통째로 붙여넣고 Run 1번
-- 여러 번 실행해도 괜찮다. 결제 · 크레딧 · 로그인 표는 건드리지 않는다. 지금 있는 기록도 지우지 않는다.
-- 왜: v933 부터 브리핑 음성 파일 이름이 .mp3 → .wav 로 바뀐다. v828 규칙은 .mp3 만 찾아서,
--     이것을 실행하지 않으면 30일 지난 기록·탈퇴한 사람의 .wav 음성 파일이 지워지지 않고 남는다.

create or replace function public.cf_brief_audio_trash()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.audio_url is not null
     and (tg_op = 'DELETE' or new.audio_url is distinct from old.audio_url)
     and old.audio_url ~ '^/media/relay/brief-[0-9a-f]{8}-[0-9]{4}-[0-9]{2}-[0-9]{2}-[a-z0-9]{1,8}\.(mp3|wav)$' then
    insert into public.cf_media_trash(item) values ('key:' || substr(old.audio_url, 8)) on conflict (item) do nothing;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
exception when others then
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;

-- 확인: '새 규칙' 이 true 로 나오면 끝
select pg_get_functiondef('public.cf_brief_audio_trash()'::regprocedure) like '%mp3|wav%' as "새 규칙";
