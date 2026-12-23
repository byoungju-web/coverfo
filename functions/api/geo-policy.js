// functions/api/geo-policy.js — coverfo 🌍 나라별 개인정보 규칙 (v807 · 글로벌 1차 · v808 2차: ② GDPR 계열 · ③ 미국 묶음)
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
// GET /api/geo-policy → { ok, country, status, pack, msg, rule:{ minAge, memDefault, consentVer, law, gpc } }   (로그인 없이 · 저장 안 함)
//
// v808 규칙 묶음 (나라 → 묶음은 PACK_OF · 묶음 내용은 PACKS — 나라 추가는 한 줄)
//   kr   ① 한국 개인정보보호법 — 만 14세 이상 · 기억하기 처음 꺼짐(켤 때 동의 기록)
//   gdpr ② EU·EEA GDPR · 영국 UK GDPR · 스위스 FADP — 만 16세 이상 · 기억하기 처음 꺼짐 · 동의(근거: 동의) 기록 · 이동권 등 권리
//        ※ 지금은 GEO_PAUSE(대리인 지정 전) 라 로그인 기능이 멈춰 있음 — 대리인 지정 후 GEO_PAUSE 에서 빼면 이 묶음이 바로 적용됨
//   us   ③ 미국 — COPPA(13세 미만 금지)보다 엄격한 coverfo 기준 만 14세 · 판매·공유 안 함 · 브라우저 GPC 신호를 '판매·공유 거부'로 존중
//   base 공통 기본 — 만 14세 · 기억하기 처음 꺼짐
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
export const PACKS = {
  kr: { minAge: 14, memDefault: false, consentVer: '2026-12-23', law: '개인정보 보호법' },
  gdpr: { minAge: 16, memDefault: false, consentVer: '2026-12-23', law: 'GDPR · UK GDPR · 스위스 FADP' },
  us: { minAge: 14, memDefault: false, consentVer: '2026-12-23', law: 'COPPA · 주별 개인정보법(CCPA/CPRA 등)' },
  base: { minAge: 14, memDefault: false, consentVer: '2026-12-23', law: '' },
};
const GDPR_CC = new Set([...GEO_PAUSE]);   /* 유럽 목록과 같은 나라 = ② GDPR 계열 */
export function geoPack(cc) {
  const c = String(cc || '').toUpperCase();
  if (c === 'KR') return 'kr';
  if (GDPR_CC.has(c)) return 'gdpr';
  if (c === 'US' || c === 'PR' || c === 'GU' || c === 'VI' || c === 'AS' || c === 'MP') return 'us';   /* 미국 + 미국령 */
  return 'base';
}
export function geoRule(cc) { return PACKS[geoPack(cc)] || PACKS.base; }
export function countryOf(request) {
  return String((request && request.cf && request.cf.country) || '').toUpperCase();
}

export async function onRequestGet({ request }) {
  const cc = countryOf(request), st = geoStatus(cc), pk = geoPack(cc), R = PACKS[pk] || PACKS.base;
  const gpc = (request.headers.get('Sec-GPC') || '') === '1';   /* v808 ③ 브라우저의 '판매·공유 거부' 신호 — coverfo 는 원래 판매·공유를 안 함 */
  return new Response(JSON.stringify({ ok: true, country: cc, status: st, pack: pk, msg: st === 'ok' ? '' : GEO_MSG, rule: { minAge: R.minAge, memDefault: R.memDefault, consentVer: R.consentVer, law: R.law, gpc } }), {
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
