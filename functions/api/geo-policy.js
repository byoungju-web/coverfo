// functions/api/geo-policy.js — coverfo 🌍 나라별 개인정보 규칙 (v807 · 글로벌 1차)
// © 2026 coverfo All Rights Reserved
//
// 접속한 나라(Cloudflare 가 알려 주는 request.cf.country)로 그 나라에서 로그인 기능을 쓸 수 있는지 정한다.
//   ok     : 쓸 수 있음 (한국 묶음 · 그 밖의 나라는 공통 기본)
//   pause  : 🇪🇺 유럽(EU·EEA·영국·스위스 등) — 대리인 지정 전까지 그곳에 있는 동안 로그인 기능(AI·기억·저장·결제) 멈춤 (B 방식)
//            → 한국 등 다른 곳으로 돌아가면 그대로 씀 · 로그인 없이 보는 정보는 씀
//   block  : 베트남(국외이전 영향평가 전) · 중국 · 태국(현지 대리인 규정 확인 전) · 제재 대상국 → 가입·로그인 안 됨
// 나라 이름을 들며 안 된다고 하지 않는다 (AI 전화와 같은 방식) — "지금 계신 지역에서는 … 준비 중이에요"
// 나중에 대리인 지정·서류 제출이 끝나면 아래 목록에서 그 나라를 빼면 열린다.
//
// GET /api/geo-policy → { ok, country, status, pack, msg }   (로그인 없이 · 저장 안 함)
// 다른 파일: functions/_middleware.js (로그인키가 붙은 /api 요청을 막음) · tg.js (텔레그램 미니앱)

/* 🇪🇺 유럽 — EU 27 + EEA(아이슬란드·리히텐슈타인·노르웨이) + 영국 + 스위스 + EU 해외 영토(국가 코드가 따로 있는 곳) + 영국 왕실령·지브롤터 */
export const GEO_PAUSE = new Set([
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE',
  'IS', 'LI', 'NO', 'GB', 'CH',
  'GF', 'GP', 'MQ', 'RE', 'YT', 'MF', 'AX',
  'GI', 'IM', 'JE', 'GG',
]);
/* 🚫 가입·로그인 안 됨 — 베트남 · 중국 · 태국(확인 전) · 제재 대상국(내주변과 같은 목록) */
export const GEO_BLOCK = new Set(['VN', 'CN', 'TH', 'KP', 'IR', 'SY', 'CU', 'RU', 'BY']);

export const GEO_MSG = '지금 계신 지역에서는 로그인 기능(AI·저장·결제)을 준비 중이에요. 로그인 없이 보는 정보는 그대로 쓸 수 있어요.';

export function geoStatus(cc) {
  const c = String(cc || '').toUpperCase();
  if (GEO_BLOCK.has(c)) return 'block';
  if (GEO_PAUSE.has(c)) return 'pause';
  return 'ok';
}
export function geoPack(cc) {
  const c = String(cc || '').toUpperCase();
  return c === 'KR' ? 'kr' : 'base';   /* 1차: 한국 묶음 + 공통 기본 — 다른 묶음은 다음 버전부터 */
}
export function countryOf(request) {
  return String((request && request.cf && request.cf.country) || '').toUpperCase();
}

export async function onRequestGet({ request }) {
  const cc = countryOf(request), st = geoStatus(cc);
  return new Response(JSON.stringify({ ok: true, country: cc, status: st, pack: geoPack(cc), msg: st === 'ok' ? '' : GEO_MSG }), {
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
