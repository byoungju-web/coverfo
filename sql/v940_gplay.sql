-- coverfo v940 🛒 구글 플레이 결제 (크레딧 충전 · 월 구독) — Supabase SQL Editor 에 통째로 붙여넣고 Run 1회. 여러 번 실행해도 안전합니다.
-- 토스 결제(cf_orders · cf_subs 를 쓰는 기존 함수와 트리거)는 바꾸지 않습니다. 여기서는 구글 결제용 표 1개와 함수만 더합니다.
--   · 구글 결제도 cf_orders 에 한 줄씩 들어갑니다 (주문번호 gp_GPA.… · 결제수단 Google Play) → 충전 내역 · 운영자 매출에 그대로 보임
--   · 구글 구독도 cf_subs 에 한 줄 (customer_key = gplay_…) → 멤버십 혜택(저장루틴 · 통역방) · 구독 크레딧 소멸 규칙이 토스 구독과 똑같이 적용
--     next_at 을 비워 두어 토스 자동결제(billing.js cron)는 이 줄을 건드리지 않습니다.

-- 먼저 있어야 하는 것 확인 (없으면 여기서 멈추고 아무것도 바꾸지 않음)
do $$
begin
  if to_regclass('public.cf_orders') is null or to_regclass('public.cf_subs') is null or to_regclass('public.cf_refunds') is null
     or to_regprocedure('public.cf_sub_expire_one(uuid,text,text,numeric)') is null or to_regclass('public.cf_cron_key') is null
     or not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'cf_refunds' and column_name = 'idem_key') then
    raise exception '먼저 실행할 SQL 이 빠져 있습니다 (cf_orders_topup · cf_refunds · cf_toss_security · cf_subs · cf_member · cf_cron_tick)';
  end if;
end $$;

-- 1) 구글 영수증 (구매 토큰 1개 = 1줄)
create table if not exists public.cf_gplay (
  token        text primary key,              -- 구글 구매 토큰 (서버만 읽음)
  user_id      uuid not null,
  email        text,
  kind         text not null,                 -- once | sub
  product      text not null,                 -- credit_100 … | sub_100 …
  state        text,                          -- 구글이 알려 준 상태
  auto_renew   boolean,
  expires_at   timestamptz,                   -- 구독 이용 기간 끝
  sub_id       uuid,                          -- cf_subs.id
  cancel_want  boolean not null default false, -- coverfo 화면 · 탈퇴에서 해지함 → 구글에도 해지를 보내야 함
  cancel_done  timestamptz,
  ended        boolean not null default false, -- 더 확인할 것이 없음
  test         boolean not null default false,
  checked_at   timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists cf_gplay_user_idx on public.cf_gplay(user_id, created_at desc);
create index if not exists cf_gplay_due_idx  on public.cf_gplay(kind, ended, expires_at);
alter table public.cf_gplay enable row level security;   -- 정책 없음 → 서버(service_role)만

-- 2) 확인된 결제 1건을 충전 (같은 주문은 한 번만). 영수증 확인은 서버(functions/api/gplay.js)가 구글에 물어본 뒤 부릅니다.
create or replace function public.cf_gplay_grant(
  p_user uuid, p_email text, p_token text, p_kind text, p_product text, p_order text, p_credits integer, p_amount integer,
  p_plan text default null, p_tier integer default 0, p_expires timestamptz default null, p_auto boolean default null,
  p_state text default null, p_test boolean default false)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare g public.cf_gplay; v_new boolean := false; v_oid text := 'gp_' || p_order; v_sub uuid; v_st text; v_n integer;
begin
  if coalesce(p_order, '') = '' or p_credits <= 0 or p_kind not in ('once', 'sub') then
    return json_build_object('ok', false, 'reason', 'bad');
  end if;
  perform pg_advisory_xact_lock(hashtext('cf_gplay:' || p_token));
  select * into g from public.cf_gplay where token = p_token;
  if found and g.user_id <> p_user then
    return json_build_object('ok', false, 'reason', 'other');
  end if;

  insert into public.cf_gplay (token, user_id, email, kind, product, state, auto_renew, expires_at, test, checked_at)
  values (p_token, p_user, p_email, p_kind, p_product, p_state, p_auto, p_expires, coalesce(p_test, false), now())
  on conflict (token) do update set state = excluded.state, auto_renew = excluded.auto_renew, product = excluded.product,
    expires_at = excluded.expires_at, checked_at = now(), updated_at = now()
  returning * into g;

  insert into public.cf_orders (order_id, user_id, email, package, credits, amount, status, payment_key, method, note, paid_at)
  values (v_oid, p_user, p_email, p_product, p_credits, greatest(0, coalesce(p_amount, 0)), 'paid', p_order, 'Google Play', case when p_test then '구글 테스트 결제' end, now())
  on conflict (order_id) do nothing;
  get diagnostics v_n = row_count;
  v_new := v_n > 0;
  if not v_new and not exists (select 1 from public.cf_orders where order_id = v_oid and user_id = p_user) then
    return json_build_object('ok', false, 'reason', 'other');
  end if;

  if v_new then
    if p_kind = 'sub' then   -- 지난달 남은 구독 크레딧 소멸 → 이번 달 크레딧 (토스 구독과 같은 규칙)
      perform public.cf_sub_expire_one(p_user, 'renew', v_oid, p_credits);
    end if;
    perform public.cf_topup(p_user, p_credits, 'Google Play ' || v_oid);
  end if;

  if p_kind = 'sub' then
    v_st := case when g.cancel_want or not coalesce(p_auto, true) then 'canceled' else 'active' end;
    perform set_config('cf.gplay', '1', true);
    if g.sub_id is null then
      insert into public.cf_subs (user_id, email, plan, credits, amount, customer_key, card, status, period, started_at, paid_until)
      values (p_user, p_email, p_plan, p_credits, greatest(coalesce(p_tier, 0), coalesce(p_amount, 0)), 'gplay_' || md5(p_token), 'Google Play', v_st, 1, now(), p_expires)
      returning id into v_sub;
      update public.cf_gplay set sub_id = v_sub where token = p_token;
    else
      update public.cf_subs set status = v_st, paid_until = p_expires, period = period + (case when v_new then 1 else 0 end),
             plan = p_plan, credits = p_credits, next_at = null,
             amount = case when v_new then greatest(coalesce(p_tier, 0), coalesce(p_amount, 0)) else amount end,
             canceled_at = case when v_st = 'canceled' then coalesce(canceled_at, now()) end, updated_at = now()
       where id = g.sub_id;
    end if;
    perform set_config('cf.gplay', '', true);
  end if;
  return json_build_object('ok', true, 'new', v_new, 'credits', p_credits, 'order_id', v_oid);
end
$$;

-- 3) 구독 상태만 맞춤 (충전 없음): 해지 · 일시정지 · 만료
create or replace function public.cf_gplay_state(p_token text, p_state text, p_expires timestamptz, p_auto boolean, p_ended boolean)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare g public.cf_gplay;
begin
  update public.cf_gplay set state = p_state, expires_at = coalesce(p_expires, expires_at), auto_renew = p_auto, ended = coalesce(p_ended, false),
         checked_at = now(), updated_at = now() where token = p_token returning * into g;
  if not found then return json_build_object('ok', false); end if;
  if g.sub_id is not null then
    perform set_config('cf.gplay', '1', true);
    update public.cf_subs set paid_until = g.expires_at, next_at = null,
           status = case when p_auto and not g.cancel_want and not coalesce(p_ended, false) then 'active' else 'canceled' end,
           canceled_at = case when p_auto and not g.cancel_want and not coalesce(p_ended, false) then null else coalesce(canceled_at, now()) end, updated_at = now()
     where id = g.sub_id;
    perform set_config('cf.gplay', '', true);
  end if;
  return json_build_object('ok', true);
end
$$;

-- 4) 환불된 주문: 크레딧을 거둠 (주문마다 한 번만). p_status 'pending' = coverfo 가 구글에 환불을 보내는 중 · 'done' = 구글에서 환불됨
create or replace function public.cf_gplay_void(p_order text, p_reason text, p_status text default 'done')
returns json
language plpgsql
security definer
set search_path = public
as $$
declare o public.cf_orders; v_bal numeric; v_short numeric; v_idem text; r public.cf_refunds; g public.cf_gplay; v_take integer;
begin
  perform pg_advisory_xact_lock(hashtext('cf_gplay_void:' || p_order));
  select * into o from public.cf_orders where order_id = 'gp_' || p_order;
  if not found then return json_build_object('ok', false, 'reason', 'none'); end if;
  v_idem := o.order_id || ':void';
  select * into r from public.cf_refunds where idem_key = v_idem;
  if found then
    if r.status = 'pending' and p_status = 'done' then
      update public.cf_refunds set status = 'done' where id = r.id;
    end if;
    return json_build_object('ok', true, 'already', true, 'status', case when p_status = 'done' then 'done' else r.status end);
  end if;
  select coalesce(balance, 0) into v_bal from public.cf_credits where user_id = o.user_id for update;
  v_take := floor(least(o.credits, coalesce(v_bal, 0)));
  v_short := o.credits - v_take;
  insert into public.cf_refunds (order_id, user_id, email, credits, gross, fee, amount, method, status, reason, error, idem_key)
  values (o.order_id, o.user_id, o.email, o.credits, o.amount, 0, o.amount, 'Google Play', p_status, p_reason,
          case when v_short > 0 then '이미 쓴 크레딧 ' || v_short || ' 은 거두지 못함' end, v_idem);
  if v_take > 0 then perform public.cf_topup(o.user_id, -v_take, '구글 환불 ' || o.order_id); end if;
  update public.cf_orders set note = trim(both ' ' from coalesce(note, '') || ' 환불 회수 ' || v_take) where order_id = o.order_id;
  return json_build_object('ok', true, 'taken', v_take, 'short', v_short);
end
$$;

-- 5) 구글이 환불을 받아 주지 않았으면 되돌림 (pending 인 것만)
create or replace function public.cf_gplay_unvoid(p_order text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare r public.cf_refunds; o public.cf_orders; v_take integer;
begin
  perform pg_advisory_xact_lock(hashtext('cf_gplay_void:' || p_order));
  select * into r from public.cf_refunds where idem_key = 'gp_' || p_order || ':void' and status = 'pending';
  if not found then return json_build_object('ok', false); end if;
  select * into o from public.cf_orders where order_id = r.order_id;
  v_take := r.credits - coalesce((regexp_match(coalesce(r.error, ''), '크레딧 ([0-9]+)'))[1]::integer, 0);
  perform public.cf_topup(r.user_id, v_take, '구글 환불 취소 ' || r.order_id);
  if o.package like 'sub\_%' then
    update public.cf_credits set sub_left = least(balance, sub_left + v_take) where user_id = r.user_id;
  end if;
  update public.cf_orders set note = replace(coalesce(note, ''), '환불 회수 ' || v_take, '') where order_id = r.order_id;
  update public.cf_refunds set status = 'failed', idem_key = r.idem_key || ':f:' || extract(epoch from clock_timestamp())::bigint where id = r.id;
  return json_build_object('ok', true);
end
$$;

-- 6) coverfo 웹 충전 화면 · 환불 · 탈퇴에서 구독을 해지하면 구글에도 해지를 보내야 함 → 표시만 해 두면 5분 안에 서버가 구글에 보냄
--    (이것이 없으면 화면에는 '해지됨'인데 구글에서 계속 결제되는 일이 생긴다)
create or replace function public.cf_gplay_sub_touch()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(current_setting('cf.gplay', true), '') <> '1' and new.status = 'canceled' then
    update public.cf_gplay set cancel_want = true, updated_at = now() where sub_id = old.id and not ended;
  end if;
  return new;
end
$$;
drop trigger if exists cf_gplay_sub_touch_trg on public.cf_subs;
create trigger cf_gplay_sub_touch_trg before update of status on public.cf_subs
  for each row when (old.customer_key like 'gplay\_%') execute function public.cf_gplay_sub_touch();

-- 7) 브라우저(anon · authenticated)는 이 함수들을 부를 수 없게 — 서버만
revoke all on function public.cf_gplay_grant(uuid, text, text, text, text, text, integer, integer, text, integer, timestamptz, boolean, text, boolean) from public, anon, authenticated;
revoke all on function public.cf_gplay_state(text, text, timestamptz, boolean, boolean) from public, anon, authenticated;
revoke all on function public.cf_gplay_void(text, text, text) from public, anon, authenticated;
revoke all on function public.cf_gplay_unvoid(text) from public, anon, authenticated;
grant execute on function public.cf_gplay_grant(uuid, text, text, text, text, text, integer, integer, text, integer, timestamptz, boolean, text, boolean) to service_role;
grant execute on function public.cf_gplay_state(text, text, timestamptz, boolean, boolean) to service_role;
grant execute on function public.cf_gplay_void(text, text, text) to service_role;
grant execute on function public.cf_gplay_unvoid(text) to service_role;

-- 8) 5분마다: 구독 갱신 · 해지 보내기 · 구글 환불 확인 (열쇠는 cf_cron_tick.sql 이 만든 것을 같이 씀)
select cron.unschedule(jobid) from cron.job where jobname = 'coverfo-gplay';
select cron.schedule(
  'coverfo-gplay',
  '*/5 * * * *',
  $job$
  select net.http_post(
    url := 'https://coverfo.com/api/gplay',
    body := '{"op":"cron"}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json',
                                  'X-Cf-Tick', (select token from public.cf_cron_key where id = 1)),
    timeout_milliseconds := 60000
  );
  $job$
);

-- 확인: 아래에 coverfo-gplay 한 줄이 나오면 성공
select jobid, jobname, schedule, active from cron.job where jobname = 'coverfo-gplay';
