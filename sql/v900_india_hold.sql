-- coverfo v900 🇮🇳 인도에서 가입한 사람만 1년 보관 (인도 DPDP Rules 2025 규칙 8(3) · 2027-05-13 시행)
-- Supabase → SQL Editor → New query 에 통째로 붙여 넣고 Run (1번만 · 여러 번 실행해도 괜찮아요).
--
-- 누구: 인도에서 접속해 가입한 사람만 (가입하고 7일 안에 남은 첫 동의 기록의 나라가 인도). 다른 나라에서 가입한 사람은 지금과 똑같이 바로 지워져요.
-- 언제: 2027년 5월 13일 0시(인도 시각)부터 저절로 켜져요. 그 전에는 아무것도 더 보관하지 않아요.
-- 무엇: 그 사람의 줄이 지워질 때(직접 지움 · 30일 자동 삭제 · 방송 끝 · 탈퇴) 잠긴 표(cf_in_hold)로 옮겨요. 로그인 열쇠·비밀번호·연결 정보는 옮기지 않아요.
--       방에 보낸 사진 파일은 지울 목록(cf_media_trash)에 바로 넣지 않고 1년 뒤에 넣어요.
-- 얼마나: 지워진 날부터 1년 (접속 기록·위치 이용 기록은 그 일이 있던 날부터 1년). 지나면 매일 자동 삭제.
-- 누가: 서버(service_role)만. 화면·로그인 이용자는 읽을 수 없어요(RLS). 본인 것은 📥 내 데이터 다운로드에 들어가요.
-- 옮기다 오류가 나도 지우기·탈퇴는 막지 않아요. 결제·크레딧 표에는 손대지 않아요.
-- 담지 못하는 것: 음성 메모 글(파일 저장소에 있음) · 고친 글의 예전 내용.

create table if not exists public.cf_in_user (
  user_id uuid primary key,                       -- 탈퇴한 뒤에도 보관이 끝날 때까지 필요해서 auth.users 와 잇지 않음
  since   timestamptz not null default now()
);
create table if not exists public.cf_in_hold (
  id          bigserial primary key,
  user_id     uuid not null,
  src         text not null,                      -- 원래 표 이름
  data        jsonb not null,
  h           text not null,                      -- 같은 줄을 두 번 담지 않기 위한 값 (텔레그램 알림 줄은 홈을 열 때마다 다시 만들어져서 내용으로 비교)
  held_at     timestamptz not null default now(),
  erase_after timestamptz not null,
  unique (user_id, src, h)
);
create index if not exists cf_in_hold_erase_idx on public.cf_in_hold (erase_after);
create table if not exists public.cf_in_media (
  item        text primary key,                   -- cf_media_trash 와 같은 모양 (key:… · prefix:…)
  user_id     uuid not null,
  erase_after timestamptz not null
);
alter table public.cf_in_user  enable row level security;   -- 정책 없음 → 서버만
alter table public.cf_in_hold  enable row level security;
alter table public.cf_in_media enable row level security;
revoke all on table public.cf_in_user, public.cf_in_hold, public.cf_in_media from anon, authenticated;

-- 보관이 켜지는 때: 2027-05-13 00:00 인도 시각
create or replace function public.cf_in_on() returns boolean language sql stable
as $$ select now() >= timestamptz '2027-05-13 00:00:00+05:30' $$;

-- ① 인도에서 가입한 사람 표시 (동의 기록이 남을 때)
create or replace function public.cf_in_mark() returns trigger
language plpgsql security definer set search_path = public, auth, pg_temp as $$
begin
  if new.country = 'IN'
     and exists (select 1 from auth.users u where u.id = new.user_id and u.created_at > now() - interval '7 days')
     and not exists (select 1 from public.cf_consent c where c.user_id = new.user_id and c.country <> '' and c.country <> 'IN') then
    insert into public.cf_in_user (user_id) values (new.user_id) on conflict do nothing;
  end if;
  return null;
exception when others then
  raise warning 'cf_in_mark: %', sqlerrm; return null;
end $$;
drop trigger if exists cf_in_mark on public.cf_consent;
create trigger cf_in_mark after insert on public.cf_consent for each row execute function public.cf_in_mark();

-- 이미 있는 이용자 가운데 인도에서 가입한 사람
insert into public.cf_in_user (user_id, since)
select f.user_id, f.created_at from (
  select distinct on (user_id) user_id, country, created_at from public.cf_consent where country <> '' order by user_id, created_at, id
) f join auth.users u on u.id = f.user_id
where f.country = 'IN' and f.created_at < u.created_at + interval '7 days'
on conflict do nothing;

-- ② 지워지는 줄 옮기기 (tg_argv[0] = 이용자 칸 이름 · [1] = 그 일이 있던 때 칸, 없으면 지워진 날부터)
create or replace function public.cf_in_keep() returns trigger
language plpgsql security definer set search_path = public, auth, pg_temp as $$
declare j jsonb; u uuid; d jsonb; e timestamptz;
begin
  if not public.cf_in_on() then return old; end if;
  j := to_jsonb(old);
  u := nullif(j ->> tg_argv[0], '')::uuid;
  if u is null or not exists (select 1 from public.cf_in_user where user_id = u) then return old; end if;
  if tg_table_schema = 'auth' then   -- 계정: 필요한 칸만
    d := jsonb_build_object('id', u, 'email', j ->> 'email', 'name', coalesce(j -> 'raw_user_meta_data' ->> 'full_name', j -> 'raw_user_meta_data' ->> 'name'),
      'login', j -> 'raw_app_meta_data' ->> 'provider', 'created_at', j ->> 'created_at', 'last_sign_in_at', j ->> 'last_sign_in_at');
  else
    select coalesce(jsonb_object_agg(k, v), '{}'::jsonb) into d from jsonb_each(j) x(k, v)
      where k !~* '(token|secret|passw|billing|payment_key|_key$|^key$|endpoint|p256dh|^auth$|^offer$|^answer$|^tg_chat$)';
  end if;
  e := coalesce((j ->> nullif(tg_argv[1], ''))::timestamptz, now()) + interval '1 year';
  if e > now() then
    insert into public.cf_in_hold (user_id, src, data, h, erase_after)
    values (u, tg_table_name, d, md5(case when tg_table_name = 'cf_tg_q' then (d - 'id' - 'created_at')::text else d::text end), e)
    on conflict (user_id, src, h) do update set erase_after = greatest(public.cf_in_hold.erase_after, excluded.erase_after);
  end if;
  return old;
exception when others then
  raise warning 'cf_in_keep %: %', tg_table_name, sqlerrm; return old;
end $$;

do $$
declare x text[];
begin
  foreach x slice 1 in array array[
    ['cf_consent','user_id',''], ['cf_access_log','user_id','seen_at'], ['cf_loc_log','user_id','created_at'], ['profiles','id',''],
    ['cf_me','user_id',''], ['cf_memory','user_id',''], ['cf_trail','user_id',''], ['cf_remind','user_id',''], ['cf_mroutine','user_id',''], ['cf_parcel','user_id',''],
    ['cf_deliver','user_id',''], ['cf_lens','user_id',''], ['cf_ai_reports','user_id',''], ['cf_engine_history','user_id',''], ['cf_relay_made','user_id',''],
    ['cf_recipes','owner',''], ['cf_recipe_reports','by_user',''], ['cf_pdy_day','user_id',''], ['cf_pdy_set','user_id',''], ['cf_tg','user_id',''], ['cf_tg_q','user_id',''],
    ['cf_share','user_id',''], ['cf_teams','owner',''], ['cf_team_members','user_id',''],
    ['cf_chat_rooms','owner',''], ['cf_chat_members','user_id',''], ['cf_chat_msgs','user_id',''], ['cf_chat_blocks','user_id',''], ['cf_chat_reports','reporter',''],
    ['cf_tr_rooms','owner',''], ['cf_tr_members','user_id',''], ['cf_tr_msgs','user_id',''],
    ['cf_wf_rooms','owner',''], ['cf_wf_members','user_id',''], ['cf_wf_msgs','user_id',''], ['cf_wf_reports','user_id',''],
    ['cf_wlive_rooms','host',''], ['cf_wlive_peers','user_id',''], ['cf_wlive_msgs','user_id',''], ['cf_wlive_reports','user_id',''],
    ['cf_wbattle','user_id',''], ['cf_wbattle_votes','user_id',''], ['cf_wbattle_reports','user_id',''], ['cf_pal_profile','user_id',''], ['cf_pal_friend','user_id',''],
    ['cf_ticket_comments','user_id',''], ['cf_ticket_likes','user_id',''], ['cf_ticket_reports','user_id',''],
    ['cf_trip_profile','user_id',''], ['cf_trip_posts','user_id',''], ['cf_trip_comments','user_id',''], ['cf_trip_likes','user_id',''], ['cf_trip_saves','user_id',''],
    ['cf_trip_reports','user_id',''], ['cf_trip_blocks','user_id',''], ['cf_trip_follows','user_id',''], ['cf_trip_maps','user_id',''], ['cf_trip_plans','user_id',''],
    ['hub_briefs','user_id',''], ['hub_brief_items','user_id',''], ['hub_recipes','user_id',''], ['hub_runs','user_id','']
  ] loop
    if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = x[1] and column_name = x[2])
       and exists (select 1 from pg_class where oid = to_regclass('public.' || quote_ident(x[1])) and relkind in ('r', 'p')) then
      execute format('drop trigger if exists cf_in_keep on public.%I', x[1]);
      execute format('create trigger cf_in_keep before delete on public.%I for each row execute function public.cf_in_keep(%L, %L)', x[1], x[2], x[3]);
    end if;
  end loop;
end $$;
drop trigger if exists cf_in_keep on auth.users;
create trigger cf_in_keep before delete on auth.users for each row execute function public.cf_in_keep('id', '');

-- ③ 사진 파일: 지울 목록에 넣는 것을 1년 미루기
create table if not exists public.cf_media_trash (item text primary key, created_at timestamptz not null default now());
alter table public.cf_media_trash enable row level security;
create or replace function public.cf_in_media_wait() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare u uuid; s text;
begin
  if not public.cf_in_on() then return new; end if;
  s := substring(new.item from '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}');
  if s is not null then select user_id into u from public.cf_in_user where user_id = s::uuid;
  elsif new.item ~ '^key:relay/brief-[0-9a-f]{8}-' then select user_id into u from public.cf_in_user where left(user_id::text, 8) = substr(new.item, 17, 8) limit 1;
  end if;
  if u is null or exists (select 1 from public.cf_in_media m where m.item = new.item and m.erase_after <= now()) then return new; end if;
  insert into public.cf_in_media (item, user_id, erase_after) values (new.item, u, now() + interval '1 year') on conflict (item) do nothing;
  return null;
exception when others then
  raise warning 'cf_in_media_wait: %', sqlerrm; return new;
end $$;
drop trigger if exists cf_in_media_wait on public.cf_media_trash;
create trigger cf_in_media_wait before insert on public.cf_media_trash for each row execute function public.cf_in_media_wait();

-- ④ 1년 지난 것 지우기 (매일)
create or replace function public.cf_in_sweep() returns integer
language plpgsql security definer set search_path = public, auth, pg_temp as $$
declare n integer; r record;
begin
  delete from public.cf_in_hold where erase_after <= now();
  get diagnostics n = row_count;
  for r in select item from public.cf_in_media where erase_after <= now() loop
    insert into public.cf_media_trash (item) values (r.item) on conflict (item) do nothing;
    delete from public.cf_in_media where item = r.item;
  end loop;
  delete from public.cf_in_user i where not exists (select 1 from auth.users u where u.id = i.user_id)
    and not exists (select 1 from public.cf_in_hold h where h.user_id = i.user_id)
    and not exists (select 1 from public.cf_in_media m where m.user_id = i.user_id)
    and i.since < now() - interval '1 year';
  return n;
end $$;

-- ⑤ 운영자 화면에 보일 숫자만 (내용은 돌려주지 않음)
create or replace function public.cf_in_status() returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object('on', public.cf_in_on(), 'users', (select count(*) from public.cf_in_user), 'rows', (select count(*) from public.cf_in_hold),
    'files', (select count(*) from public.cf_in_media), 'next', (select min(erase_after) from public.cf_in_hold))
$$;
revoke all on function public.cf_in_on(), public.cf_in_mark(), public.cf_in_keep(), public.cf_in_media_wait(), public.cf_in_sweep(), public.cf_in_status() from public, anon, authenticated;
grant select on table public.cf_in_user, public.cf_in_hold, public.cf_in_media to service_role;
grant execute on function public.cf_in_status(), public.cf_in_on() to service_role;

create extension if not exists pg_cron;
select cron.unschedule(jobid) from cron.job where jobname = 'coverfo-india-hold-1y';
select cron.schedule('coverfo-india-hold-1y', '57 4 * * *', $$select public.cf_in_sweep();$$);

-- 확인: watching 이 20 이상이고 daily_job 이 true 면 성공 (india_users 0 은 정상 = 아직 인도 가입자 없음)
select (select count(*) from pg_trigger where tgname = 'cf_in_keep') as watching,
       (select active from cron.job where jobname = 'coverfo-india-hold-1y') as daily_job,
       (select count(*) from public.cf_in_user) as india_users, public.cf_in_on() as started;
