-- coverfo 📱 실용앱 첫 앱: 🎬 숏츠 · 릴스 생성기 정보 넣기 (v541)
-- 먼저 sql/cf_apps.sql 을 Run 한 뒤에, 이것을 Supabase SQL Editor 에 붙여넣고 Run 1회. 다시 돌려도 안전합니다 (정보만 덮어씀, 버전 · 판매 기록은 그대로).
-- 그다음 coverfo.com/apps-admin → ② 앱 파일에 apps-src/shorts/index.html 을 올리면 v1 이 되고 받기가 열립니다.
insert into public.cf_apps (id, name, icon, summary, features, price, ai_cost, published, sort)
values (
  'shorts', '숏츠 · 릴스 생성기', '🎬',
  '주제만 넣으면 대본 10개 + TTS 읽기 + 한·영 자막',
  '["AI 로 대본 1~10개 만들기 (1번 3크레딧 · 바로 쓰기에서)","후킹 3초 + 본문 + CTA 구조","TTS 목소리로 읽어 주기 · 자막 타이밍 자동","9:16 세로 미리보기 · 스타일별 자막 · BGM · 효과음","자막 .srt + 대본 .txt 한 번에 내려받기 (.zip)","유튜브 · 인스타 · 틱톡 업로드용 제목 · 설명 · 해시태그"]'::jsonb,
  30, 3, true, 10
)
on conflict (id) do update set
  name = excluded.name, icon = excluded.icon, summary = excluded.summary, features = excluded.features,
  price = excluded.price, ai_cost = excluded.ai_cost, published = excluded.published, sort = excluded.sort, updated_at = now();

-- 확인용:  select id, name, price, ai_cost, ver, published from public.cf_apps;
