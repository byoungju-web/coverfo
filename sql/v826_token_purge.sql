-- coverfo v826 🔒 다른 서비스 열쇠 지우기 — Supabase → SQL Editor 에서 1번만 실행
--
-- 개인정보 보호(서버가 털려도 남의 계정으로 메시지를 보낼 수 없게)를 위해 두 연결 기능을 끝냈다.
--   1) 💬 아침 브리핑 카톡으로 받기(카카오 '나에게 보내기') — 카카오 열쇠(토큰) 줄을 모두 지움
--   2) 📮 발송 채널의 ✈️ 내 텔레그램 봇 — 봇 토큰 · 대화 ID 를 비움 (🔔 알림으로 받기 설정은 그대로)
-- 📨 텔레그램 연결(coverfo 알림 봇 · 열쇠 없이 대화 번호만)은 그대로 둔다.
-- 표가 없으면 그 줄은 조용히 건너뛴다. 여러 번 실행해도 괜찮다.

do $$
begin
  if to_regclass('public.cf_kakao_memo') is not null then
    delete from public.cf_kakao_memo;
  end if;
  if to_regclass('public.cf_deliver') is not null then
    update public.cf_deliver set tg_token = null, tg_chat = null where tg_token is not null or tg_chat is not null;
  end if;
end $$;

-- 확인: 두 숫자가 모두 0 이면 끝
select
  (select count(*) from public.cf_kakao_memo) as "남은 카카오 열쇠",
  (select count(*) from public.cf_deliver where tg_token is not null) as "남은 텔레그램 봇 토큰";
