-- v572 같이 정하기(장소) 링크: 예전에 저장된 가게 이름·분류·주소·전화를 지우고 카카오맵 장소 주소(url)만 남긴다.
-- (카카오 로컬 API 운영정책: 검색 결과를 서버에 저장하지 않음 · 장소 ID·URL 은 저장 가능)
-- Supabase → SQL Editor 에 붙여넣고 Run 한 번. 여러 번 실행해도 결과는 같다.
update public.cf_share
set data = jsonb_build_object(
      'q', coalesce(data->'q', '""'::jsonb),
      'items', coalesce((
        select jsonb_agg(jsonb_build_object('url', i->'url'))
        from jsonb_array_elements(coalesce(data->'items', '[]'::jsonb)) as i
        where coalesce(i->>'url', '') <> ''
      ), '[]'::jsonb)
    )
    || case when data ? 'final' then jsonb_build_object('final', data->'final') else '{}'::jsonb end
where kind = 'places';
