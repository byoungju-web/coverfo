// functions/_middleware.js — coverfo 🌍 지역 제한 (v807 · 글로벌 1차)
// © 2026 coverfo All Rights Reserved
//
// 로그인키(Authorization: Bearer …)가 붙은 /api 요청이 로그인 기능을 쓸 수 없는 지역(api/geo-policy.js 의 목록)에서 오면
// 451 과 안내 글을 돌려준다. 그 밖의 요청(화면, 로그인 없이 보는 정보, 결제사·텔레그램 서버의 알림, 알림 깨우기 워커)은 그대로 보낸다.
// v821 해외 가벼운 모드: 준비 중인 지역에서는 coverfo 화면(같은 사이트)이 보내는 로그인 없는 /api 요청도 451 로 막는다.
//   → 그 지역 이용자의 글·사진·말을 서버가 받지 않는다. 열어 두는 것은 나라 코드만 돌려주는 /api/geo-policy · /api/where 뿐.
//   결제사·텔레그램 서버의 알림, 알림 깨우기 워커처럼 서버끼리 오는 요청(Sec-Fetch-Site·Origin 없음)은 지금처럼 통과.
// v822 🛡️ 개인정보 보호 센터: 준비 중인 지역에서도 📥 내 데이터 다운로드(/api/my-data)와 🚪 계정 탈퇴(/api/account-delete)는 열어 둔다 (열람·삭제 권리).
// 이 파일에서 오류가 나도 사이트가 멈추지 않게, 모든 오류는 그냥 통과시킨다.
import { geoStatus, countryOf, GEO_MSG } from './api/geo-policy.js';

const OPEN = new Set(['/api/geo-policy', '/api/where', '/api/my-data', '/api/account-delete']);   // v821 나라 코드만 돌려주는 주소 · v822 📥 내 데이터 다운로드·🚪 계정 탈퇴(이용자 권리)는 어디서나
function fromOurPage(req) {   // v821 브라우저에서 coverfo 화면이 보낸 요청인가
  if ((req.headers.get('Sec-Fetch-Site') || '') === 'same-origin') return true;
  const o = req.headers.get('Origin') || '';
  if (!o) return false;
  try { const h = new URL(o).hostname; return h === 'coverfo.com' || h.endsWith('.coverfo.com') || h.endsWith('.pages.dev'); } catch { return false; }
}

export async function onRequest(context) {
  try {
    const req = context.request;
    const p = new URL(req.url).pathname;
    if (p.startsWith('/api/') && !OPEN.has(p) && (/^Bearer\s+\S/i.test(req.headers.get('Authorization') || '') || fromOurPage(req))) {   // v821 로그인 없는 화면 요청도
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
