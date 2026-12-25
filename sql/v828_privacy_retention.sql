-- coverfo v828 🔒 개인정보 보관 기간 정리 — Supabase → SQL Editor 에서 통째로 붙여넣고 Run 1번
-- 여러 번 실행해도 괜찮다. 결제 · 크레딧 표는 건드리지 않는다.
--
-- 1) 🔗 커넥션 허브 '확인 대기' 예약 실행의 진행 상태(hub_runs.state — 읽은 메일·파일 내용 일부가 들어 있음)
--    → 확인 기한(24시간)이 지나면 비운다 (매시간). 대답하면 그 자리에서 비우는 것은 원래대로.
-- 2) ☀️ 아침 브리핑 기록(hub_brief_items — 대본에 오늘 일정 · 어제 발자취가 들어 있음) → 30일 지나면 지운다 (매일)
--    · 기록이 지워지거나(30일 · 탈퇴) 같은 날 다시 만들어 음성이 바뀌면, 음성 파일(R2 relay/brief-…mp3)을 지울 목록(cf_media_trash)에 적는다
-- 3) 지울 목록을 서버가 매시간 처리하도록 깨운다 (functions/api/ticket.js 의 sweepMediaTrash — 게시판 화면을 아무도 안 열어도 돌게)

create extension if not exists pg_cron;
create extension if not exists pg_net;

create table if not exists public.cf_media_trash (
  item       text primary key,
  created_at timestamptz not null default now()
);
alter table public.cf_media_trash enable row level security;

-- ① 확인 대기 상태 24시간 뒤 비우기
update public.hub_runs set state = null where state is not null and created_at < now() - interval '24 hours';
select cron.unschedule(jobid) from cron.job where jobname = 'coverfo-hub-state-24h';
select cron.schedule(
  'coverfo-hub-state-24h',
  '17 * * * *',
  $$update public.hub_runs set state = null where state is not null and created_at < now() - interval '24 hours'$$
);

-- ② 브리핑 음성 파일을 지울 목록에 적는 규칙
create or replace function public.cf_brief_audio_trash()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.audio_url is not null
     and (tg_op = 'DELETE' or new.audio_url is distinct from old.audio_url)
     and old.audio_url ~ '^/media/relay/brief-[0-9a-f]{8}-[0-9]{4}-[0-9]{2}-[0-9]{2}-[a-z0-9]{1,8}\.mp3$' then
    insert into public.cf_media_trash(item) values ('key:' || substr(old.audio_url, 8)) on conflict (item) do nothing;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
exception when others then
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;

drop trigger if exists cf_brief_audio_trash on public.hub_brief_items;
create trigger cf_brief_audio_trash
  after delete or update of audio_url on public.hub_brief_items
  for each row execute function public.cf_brief_audio_trash();

-- ②-1 30일 지난 브리핑 기록 지우기 (지금 한 번 + 매일 한국시간 낮 12시 41분 = UTC 03:41)
delete from public.hub_brief_items where day < (now() at time zone 'Asia/Seoul')::date - 30;
select cron.unschedule(jobid) from cron.job where jobname = 'coverfo-brief-30d';
select cron.schedule(
  'coverfo-brief-30d',
  '41 3 * * *',
  $$delete from public.hub_brief_items where day < (now() at time zone 'Asia/Seoul')::date - 30$$
);

-- ③ 지울 파일 목록 처리 깨우기 (매시간 · 한 번에 20개씩)
select cron.unschedule(jobid) from cron.job where jobname = 'coverfo-media-trash';
select cron.schedule(
  'coverfo-media-trash',
  '29 * * * *',
  $$select net.http_get('https://coverfo.com/api/ticket')$$
);

-- 확인: 아래에 3줄(coverfo-hub-state-24h · coverfo-brief-30d · coverfo-media-trash)이 나오고 active 가 모두 true 면 끝
select jobid, jobname, schedule, active from cron.job
 where jobname in ('coverfo-hub-state-24h', 'coverfo-brief-30d', 'coverfo-media-trash') order by jobname;
