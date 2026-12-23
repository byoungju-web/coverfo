// functions/_middleware.js — coverfo 🌍 지역 제한 (v807 · 글로벌 1차)
// © 2026 coverfo All Rights Reserved
//
// 로그인키(Authorization: Bearer …)가 붙은 /api 요청이 로그인 기능을 쓸 수 없는 지역(api/geo-policy.js 의 목록)에서 오면
// 451 과 안내 글을 돌려준다. 그 밖의 요청(화면, 로그인 없이 보는 정보, 결제사·텔레그램 서버의 알림, 알림 깨우기 워커)은 그대로 보낸다.
// 이 파일에서 오류가 나도 사이트가 멈추지 않게, 모든 오류는 그냥 통과시킨다.
import { geoStatus, countryOf, GEO_MSG } from './api/geo-policy.js';

export async function onRequest(context) {
  try {
    const req = context.request;
    const p = new URL(req.url).pathname;
    if (p.startsWith('/api/') && p !== '/api/geo-policy' && /^Bearer\s+\S/i.test(req.headers.get('Authorization') || '')) {
      const st = geoStatus(countryOf(req));
      if (st !== 'ok') {
        return new Response(JSON.stringify({ ok: false, geo: st, error: GEO_MSG }), {
          status: 451,
          headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
        });
      }
    }
  } catch {}
  return context.next();
}
