// functions/api/country.js — coverfo 🌐 국가 설정 엔진 (v907)
// © 2026 coverfo All Rights Reserved
//   geo-config.js 한 파일의 설정을 합쳐서 화면에 준다:  공통 기본 → 나라 묶음 → 그 나라   (뒤가 우선)
//   GET /api/country           → 지금 접속한 나라의 설정
//   GET /api/country?cc=CL     → 그 나라의 설정
//   GET /api/country?js=1      → 화면용 글(window.cfCountry) — 생활 정보 전체. <script src> 로 읽음
//   · 로그인 없이 · 저장 안 함 · 개인정보 없음 · 준비 중인 지역에서도 열림 (_middleware.js OPEN — 긴급번호 때문에)
//   · 법 규칙(나이·동의·막기)은 실제 접속한 나라로 서버가 따로 정한다(geo-policy.js · _middleware.js). 여기 값은 보여 주기용
//   · 🔒 나라 줄에 무엇을 적어도 나이는 공통보다 낮아지지 않고, 음성 저장·AI 학습·판매·광고는 켜지지 않는다
import { COMMON, LIMIT, GROUPS, TODO, LIFE, LIFE_BASE, LIFE_CHECKED } from './geo-config.js';
import { geoStatus, geoPack, countryOf } from './geo-policy.js';

const LOCKED = ['voiceStorage', 'aiTraining', 'saleShare', 'ads'];
export function settingsOf(cc) {
  const c = String(cc || '').toUpperCase(), life = LIFE[c] || null, pack = geoPack(c), g = GROUPS[pack] || {};
  const s = { cc: c, name: (life && life.n) || '', status: geoStatus(c), pack, packName: g.name || '',
    minAge: Math.max(COMMON.minAge, Number(g.minAge) || 0, Number(life && life.minAge) || 0),
    memDefault: !!g.memDefault, xfer: !!g.xfer, consentVer: g.consentVer || '', law: g.law || '', off: [...(LIMIT[c] || [])],
    lang: (life && life.lang) || '', money: (life && life.money) || '', map: (life && life.map) || LIFE_BASE.map, sos: (life && life.sos) || null, checked: life ? LIFE_CHECKED : '' };
  for (const k of LOCKED) s[k] = false;
  return s;
}
/* 제재 대상 나라 — 목록은 geo-config.js TODO 한 곳 */
export const SANCTION = new Set(Object.keys(TODO).filter((c) => TODO[c][0].includes('sanction')));
/* 설정표 검사 — 운영자 할 일에 보임 */
export function checkSettings(open, now = Date.now()) {
  const L = [], days = Math.floor((now - Date.parse(LIFE_CHECKED)) / 864e5);
  if (days > 180) L.push('긴급번호를 확인한 지 ' + days + '일이 지났어요. 다시 확인하고 LIFE_CHECKED 날짜를 고쳐 주세요');
  for (const c of open) { const v = LIFE[c]; if (!v) L.push(c + ' 의 생활 정보가 없어요'); else if (!v.sos || !/^\d{2,6}$/.test(v.sos.m) || !/^\d{2,6}$/.test(v.sos.p)) L.push(c + ' 의 긴급번호가 없어요'); else if (!/^[A-Z]{3}$/.test(v.money || '')) L.push(c + ' 의 통화가 없어요'); }
  for (const c of Object.keys(LIFE)) { const v = LIFE[c], N = new Set(((v.sos && v.sos.list) || []).map((x) => x[0])); if (v.sos && ![v.sos.m, v.sos.p, v.sos.f].every((n) => N.has(n))) L.push(c + ' 의 단추 번호가 목록에 없어요'); for (const k of LOCKED) if (v[k]) L.push(c + ' 의 ' + k + ' 는 켤 수 없어요'); if (v.minAge && v.minAge < COMMON.minAge) L.push(c + ' 의 나이는 ' + COMMON.minAge + '세보다 낮출 수 없어요'); }
  return L;
}
export async function onRequestGet({ request }) {
  const u = new URL(request.url), H = { 'X-Content-Type-Options': 'nosniff', 'Access-Control-Allow-Origin': '*' };
  if (u.searchParams.get('js')) return new Response('/* coverfo 🌐 나라별 생활 정보 (functions/api/geo-config.js 에서 만듦) */window.cfCountry=' + JSON.stringify({ checked: LIFE_CHECKED, base: LIFE_BASE, life: LIFE }).replace(/</g, '\\u003c') + ';', { headers: { ...H, 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'public, max-age=300' } });
  const q = u.searchParams.get('cc'), c = q === null ? countryOf(request) : String(q).toUpperCase();
  if (q !== null && !/^[A-Z]{2}(-[A-Z]{2})?$/.test(c)) return new Response(JSON.stringify({ ok: false, error: '나라 코드가 맞지 않아요' }), { status: 400, headers: { ...H, 'Content-Type': 'application/json; charset=utf-8' } });
  return new Response(JSON.stringify({ ok: true, ...settingsOf(c) }), { headers: { ...H, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}
