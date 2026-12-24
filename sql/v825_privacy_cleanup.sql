-- coverfo v825 🔒 개인정보 줄이기 — Supabase → SQL Editor 에서 1번만 실행
--
-- 1) AI 대화 서버 연동을 껐으므로(app/lib/persistence/cloudSync.ts), 서버에 남아 있던 대화 사본(cf_chats)을 모두 지운다.
--    각 폰(브라우저)에 저장된 대화는 그대로 남는다. 앞으로 서버에는 대화를 올리지 않는다.
-- 2) 💌 World Friend 대화 줄 중 30일이 지난 것을 지금 한 번 지운다.
--    (앞으로는 서버가 저절로 지움 — functions/api/world-friend.js · 사진 파일은 기존 SQL 규칙이 함께 지움)
--
-- 표가 아직 없으면 그 줄은 조용히 건너뛴다. 여러 번 실행해도 괜찮다.

do $$
begin
  if to_regclass('public.cf_chats') is not null then
    delete from public.cf_chats;
  end if;
  if to_regclass('public.cf_wf_msgs') is not null then
    delete from public.cf_wf_msgs where created_at < now() - interval '30 days';
  end if;
end $$;

-- 확인: 아래 결과가 0 이면 끝 (표가 없다는 오류가 나면 원래 없던 것이라 괜찮음)
select count(*) as "서버에 남은 AI 대화" from public.cf_chats;
