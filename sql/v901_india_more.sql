-- coverfo v901 🇮🇳 대신할 사람 정하기 · 유출 안내문 띄우기 · 🎙 음성 메모 1년 보관 (v900_india_hold.sql 을 실행한 뒤에)
-- Supabase → SQL Editor → New query 에 통째로 붙여 넣고 Run (1번만 · 여러 번 실행해도 괜찮아요). 결제·크레딧 표에는 손대지 않아요.

-- ① 대신할 사람: 이름·연락처는 받지 않고, 이용자가 건넨 코드를 알아볼 값(되돌릴 수 없는 해시)만 둠
create table if not exists public.cf_in_nominee (
  id         bigserial primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,   -- 탈퇴하면 함께 지워짐
  code_hash  text not null unique,
  created_at timestamptz not null default now(),
  reason     text,                    -- death · incapacity (대신할 사람이 고름)
  claimed_at timestamptz              -- 대신할 사람이 요청한 때 (이용자가 멈추거나 계정을 쓰면 비움)
);
create index if not exists cf_in_nominee_user_idx on public.cf_in_nominee (user_id);

-- ② 유출 안내문: 켠 것은 한 번에 하나 · 누가 읽었는지
create table if not exists public.cf_in_breach (
  id         bigserial primary key,
  body       jsonb not null,          -- { en, hi, ko }
  is_on      boolean not null default true,
  created_at timestamptz not null default now(),
  ended_at   timestamptz
);
create table if not exists public.cf_in_breach_seen (
  breach_id  bigint not null references public.cf_in_breach(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  seen_at    timestamptz not null default now(),
  primary key (breach_id, user_id)
);
alter table public.cf_in_nominee     enable row level security;   -- 정책 없음 → 서버만
alter table public.cf_in_breach      enable row level security;
alter table public.cf_in_breach_seen enable row level security;
revoke all on table public.cf_in_nominee, public.cf_in_breach, public.cf_in_breach_seen from anon, authenticated;
grant select, insert, update, delete on table public.cf_in_nominee, public.cf_in_breach, public.cf_in_breach_seen to service_role;
grant usage, select on sequence public.cf_in_nominee_id_seq, public.cf_in_breach_id_seq to service_role;

-- 이 계정이 마지막으로 쓰인 때 (로그인 · 로그인 유지) — 대신할 사람의 요청 뒤에 쓰였으면 요청을 멈춤
create or replace function public.cf_in_last_use(p_user uuid) returns timestamptz
language sql stable security definer set search_path = public, auth, pg_temp as $$
  select greatest((select last_sign_in_at from auth.users where id = p_user),
    (select max(greatest(s.refreshed_at at time zone 'UTC', s.updated_at, s.created_at)) from auth.sessions s where s.user_id = p_user))
$$;
-- 인도에서 가입한 사람인가
create or replace function public.cf_in_is(p_user uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$ select exists (select 1 from public.cf_in_user where user_id = p_user) $$;

-- ③ 🎙 음성 메모: 하나를 지울 때 서버가 부름 → 인도에서 가입한 사람이고 시행된 뒤면 잠긴 표로 옮김 (옮겼으면 true)
create or replace function public.cf_in_note(p_user uuid, p_data jsonb) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.cf_in_on() or not public.cf_in_is(p_user) or p_data is null then return false; end if;
  insert into public.cf_in_hold (user_id, src, data, h, erase_after) values (p_user, 'vnote', p_data, md5(p_data::text), now() + interval '1 year') on conflict (user_id, src, h) do nothing;
  return true;
end $$;
-- 탈퇴하면 음성 메모 글도 지울 목록에 (모든 나라 · 지금까지 빠져 있던 것). 인도에서 가입한 사람 것은 v900 규칙이 1년 미룸
create or replace function public.cf_vnote_trash() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  insert into public.cf_media_trash (item) values ('prefix:vnote/' || old.id::text || '/') on conflict (item) do nothing;
  return old;
exception when others then
  raise warning 'cf_vnote_trash: %', sqlerrm; return old;
end $$;
drop trigger if exists cf_vnote_trash on auth.users;
create trigger cf_vnote_trash after delete on auth.users for each row execute function public.cf_vnote_trash();
-- 이미 탈퇴한 사람인가 (운영자가 남은 음성 메모를 찾을 때 · 계정이 없고 보관 중도 아닌 번호만 돌려줌)
create or replace function public.cf_gone_users(p_ids uuid[]) returns setof uuid
language sql stable security definer set search_path = public, auth, pg_temp as $$
  select x from unnest(p_ids) x where not exists (select 1 from auth.users u where u.id = x)
    and not exists (select 1 from public.cf_in_media m where m.user_id = x)
$$;

-- 새 표도 지울 때 1년 보관
do $$ declare t text; begin
  foreach t in array array['cf_in_nominee', 'cf_in_breach_seen'] loop
    execute format('drop trigger if exists cf_in_keep on public.%I', t);
    execute format('create trigger cf_in_keep before delete on public.%I for each row execute function public.cf_in_keep(%L, %L)', t, 'user_id', '');
  end loop;
end $$;

-- 운영자 화면 숫자 (v900 것에 더함)
create or replace function public.cf_in_status() returns jsonb
language sql stable security definer set search_path = public, auth, pg_temp as $$
  select jsonb_build_object('v', 901, 'on', public.cf_in_on(), 'users', (select count(*) from public.cf_in_user), 'rows', (select count(*) from public.cf_in_hold),
    'files', (select count(*) from public.cf_in_media), 'next', (select min(erase_after) from public.cf_in_hold),
    'nominees', (select count(*) from public.cf_in_nominee), 'claims', (select count(*) from public.cf_in_nominee where claimed_at is not null),
    'breach', (select jsonb_build_object('id', b.id, 'at', b.created_at,
        'target', (select count(*) from public.cf_in_user i join auth.users u on u.id = i.user_id),
        'seen', (select count(*) from public.cf_in_breach_seen s where s.breach_id = b.id))
      from public.cf_in_breach b where b.is_on order by b.id desc limit 1))
$$;
revoke all on function public.cf_in_last_use(uuid), public.cf_in_is(uuid), public.cf_in_note(uuid, jsonb), public.cf_vnote_trash(), public.cf_gone_users(uuid[]), public.cf_in_status() from public, anon, authenticated;
grant execute on function public.cf_in_last_use(uuid), public.cf_in_is(uuid), public.cf_in_note(uuid, jsonb), public.cf_gone_users(uuid[]), public.cf_in_status() to service_role;

-- 확인: tables 3 · voice_note_rule 1 · version 901 이면 성공
select (select count(*) from pg_class where relname in ('cf_in_nominee', 'cf_in_breach', 'cf_in_breach_seen') and relkind = 'r') as tables,
       (select count(*) from pg_trigger where tgname = 'cf_vnote_trash') as voice_note_rule, public.cf_in_status() ->> 'v' as version;
