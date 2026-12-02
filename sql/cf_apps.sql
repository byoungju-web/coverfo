-- coverfo 📱 실용앱 판매대 (v540) — coverfo 가 한 번 만든 앱을, 필요한 사람이 크레딧을 1번 내고 받아서 계속 쓰기
-- Supabase SQL Editor 에 붙여넣고 Run 1회. 다시 돌려도 안전합니다.
--   · 기존 크레딧 표·함수(cf_credits, cf_spend, cf_refund, 충전 …)는 하나도 바꾸지 않습니다. 차감은 서버(/api/apps)가 cf_spend 를 불러서 합니다.
--   · 앱 파일(HTML)과 미리보기 그림은 R2(MEDIA) apps/<앱>/… 에 있고, 여기에는 앱 정보와 "누가 샀는지"만 남깁니다.
--   · 서버(service_role)만 읽고 씁니다 (RLS 켜고 정책 없음).

-- 1) 앱 목록 (관리자가 /apps-admin 에서 등록)
create table if not exists public.cf_apps (
  id          text primary key,                 -- 주소에 쓰는 이름 (예: shorts → coverfo.com/apps/shorts)
  name        text not null,                    -- 화면 이름 (예: 숏츠 · 릴스 생성기)
  icon        text not null default '📱',
  summary     text not null default '',         -- 한 줄 설명
  features    jsonb not null default '[]'::jsonb, -- "할 수 있는 것" 목록 (글자 배열)
  price       int  not null default 30,         -- 받기 가격 (크레딧, 1번만)
  ai_cost     int  not null default 3,          -- 바로 쓰기 안 AI 기능 1번 가격 (예: 대본 10개 3크레딧)
  ver         int  not null default 0,          -- 지금 버전 (0 = 아직 파일 없음)
  ver_note    text not null default '',         -- 이번 버전에서 바뀐 것
  shots       int  not null default 0,          -- 미리보기 그림 수 (R2 apps/<id>/shot-1 …)
  published   boolean not null default false,   -- true 면 실용앱 탭에 보임
  sort        int  not null default 100,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table public.cf_apps enable row level security;

-- 2) 받은 기록 — 같은 사람이 같은 앱을 두 번 사지 않게 (user_id, app_id) 하나만
create table if not exists public.cf_app_buys (
  user_id     uuid not null,
  app_id      text not null,
  price       int  not null default 0,          -- 낸 크레딧
  status      text not null default 'pending',  -- pending(차감 중) | paid(받기 완료)
  job         text,                             -- cf_spend 가 돌려준 작업 번호 (환불 추적용)
  got_ver     int  not null default 0,          -- 마지막으로 열거나 받은 버전 ("새 버전 있음" 표시용)
  created_at  timestamptz not null default now(),
  primary key (user_id, app_id)
);
create index if not exists cf_app_buys_app_idx on public.cf_app_buys(app_id, status);
alter table public.cf_app_buys enable row level security;

-- 확인용:
--   select id, name, price, ai_cost, ver, published from public.cf_apps order by sort;
--   select app_id, count(*) as 받은사람, sum(price) as 크레딧합계 from public.cf_app_buys where status = 'paid' group by app_id;
