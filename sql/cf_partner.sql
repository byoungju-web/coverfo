-- coverfo 🤝 제휴 · 국가 파트너 — v646
-- Supabase → SQL Editor 에 통째로 붙여넣고 Run 1회. 다시 돌려도 안전합니다.
--   · 서버(service_role)만 읽고 씁니다 (RLS 켜고 정책 없음 = 브라우저에서 직접 못 건드림).
--   · 결제 · 크레딧 표(cf_orders · cf_refunds · cf_credits)는 바꾸지 않습니다. 대시보드는 cf_orders · cf_refunds 를 읽기만 합니다.
--   · 정산 계좌 · 신분증 번호는 화면에서 받지 않습니다 (약정서 서명 때 따로).

-- 파트너 신청 · 허가 (1명 1줄)
create table if not exists public.cf_partners (
  id          bigserial primary key,
  user_id     uuid not null unique,
  name        text not null,
  country     text not null,                    -- US · JP · VN · TH · PH · ID · CA · AU
  email       text not null,
  plan        text not null default '',
  agree_ver   text not null default '',         -- 동의한 약정서 판
  agreed_at   timestamptz,
  status      text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'ended')),
  code        text unique,                      -- 허가 때 발급 · 예) US-001
  admin_note  text not null default '',
  quit_req_at timestamptz,                      -- 파트너가 해지를 요청한 때 (약정서 제9조 · 30일 전 통보)
  created_at  timestamptz not null default now(),
  decided_at  timestamptz,
  ended_at    timestamptz
);
create index if not exists cf_partners_status_idx on public.cf_partners (status, created_at desc);

-- 이용자 귀속 (1명은 평생 1코드 · 바꾸지 않음 — 약정서 제3조)
create table if not exists public.cf_partner_refs (
  user_id    uuid primary key,
  code       text not null,
  partner_id bigint not null references public.cf_partners(id),
  created_at timestamptz not null default now()
);
create index if not exists cf_partner_refs_code_idx on public.cf_partner_refs (code, created_at desc);

alter table public.cf_partners enable row level security;
alter table public.cf_partner_refs enable row level security;

-- 🔒 제휴 열기 · 닫기 (관리자만 · 1줄) — v646
create table if not exists public.cf_partner_settings (
  id         int primary key default 1 check (id = 1),
  open       boolean not null default true,
  updated_at timestamptz not null default now()
);
insert into public.cf_partner_settings (id, open) values (1, true) on conflict (id) do nothing;
alter table public.cf_partner_settings enable row level security;
