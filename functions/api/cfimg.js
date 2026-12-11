// functions/api/cfimg.js — coverfo 🪜 chat 단계 모드 사진 중계 (v674)
// © 2026 coverfo All Rights Reserved
//
// GET /api/cfimg?u=<한국관광공사 사진 주소>
//   chat 화면은 앱 미리보기 때문에 'Cross-Origin-Embedder-Policy: require-corp' 를 쓰고 있어서(app/entry.server.tsx),
//   다른 사이트의 사진(tong.visitkorea.or.kr)을 바로 띄우면 브라우저가 막는다.
//   그래서 관광공사 사진만 coverfo 주소로 한 번 거쳐 보여 준다 (같은 주소의 사진은 막히지 않음).
// · 받는 주소: 한국관광공사 사진 서버(*.visitkorea.or.kr)만 · https 로 바꿔서 · 사진(image/*)만 · 5MB 까지
// · 사진은 바꾸지 않고 그대로 보낸다 (출처 '한국관광공사'는 카드에 표시) · 하루 동안 Cloudflare 캐시
// · coverfo 화면에서 부른 것만 (다른 사이트가 이 주소를 사진 중계로 쓰지 못하게 Sec-Fetch-Site 확인)
// · 이용자 정보는 보내지도 저장하지도 않는다 · 결제·충전 코드와 무관

const HOSTS = /(^|\.)visitkorea\.or\.kr$/i;
const MAX = 5 * 1024 * 1024;

function no(status) {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function onRequestGet({ request }) {
  const site = request.headers.get('Sec-Fetch-Site') || '';
  if (site && site !== 'same-origin' && site !== 'none') return no(403);

  let u;
  try { u = new URL(String(new URL(request.url).searchParams.get('u') || '')); } catch (e) { return no(400); }
  if (!/^https?:$/.test(u.protocol) || !HOSTS.test(u.hostname)) return no(400);
  u.protocol = 'https:';

  const cache = typeof caches !== 'undefined' && caches.default ? caches.default : null;
  const ck = new Request('https://cache.coverfo.com/cfimg/' + encodeURIComponent(u.toString()));
  if (cache) { const hit = await cache.match(ck).catch(() => null); if (hit) return hit; }

  let r;
  try { r = await fetch(u.toString(), { headers: { Accept: 'image/*' } }); } catch (e) { return no(502); }
  const type = String(r.headers.get('Content-Type') || '');
  if (!r.ok || !/^image\//i.test(type)) return no(502);
  const len = +(r.headers.get('Content-Length') || 0);
  if (len > MAX) return no(413);
  const buf = await r.arrayBuffer();
  if (buf.byteLength > MAX) return no(413);

  const res = new Response(buf, {
    headers: {
      'Content-Type': type,
      'Cache-Control': 'public, max-age=86400',
      'Cross-Origin-Resource-Policy': 'same-origin',
      'X-Content-Type-Options': 'nosniff',
    },
  });
  if (cache) { try { await cache.put(ck, res.clone()); } catch (e) {} }
  return res;
}
