// functions/api/country.js — coverfo 🌐 국가 설정 엔진 (v907 · v908 택시·배달·숙소 · v909 기차·버스·쇼핑·이름)
// © 2026 coverfo All Rights Reserved
//   geo-config.js 한 파일의 설정을 합쳐서 화면에 준다:  공통 기본 → 나라 묶음 → 그 나라   (뒤가 우선)
//   GET /api/country           → 지금 접속한 나라의 설정
//   GET /api/country?cc=CL     → 그 나라의 설정
//   GET /api/country?js=1      → 화면용 글(window.cfCountry) — 생활 정보 전체. <script src> 로 읽음
//   GET /api/country?go=1      → 나라별 택시·배달·숙소·쇼핑·기차·버스 여는 곳과 나라 이름 (public/cf-quick.js 가 읽음)
//   · 로그인 없이 · 저장 안 함 · 개인정보 없음 · 준비 중인 지역에서도 열림 (_middleware.js OPEN — 긴급번호 때문에)
//   · 법 규칙(나이·동의·막기)은 실제 접속한 나라로 서버가 따로 정한다(geo-policy.js · _middleware.js). 여기 값은 보여 주기용
//   · 🔒 나라 줄에 무엇을 적어도 나이는 공통보다 낮아지지 않고, 음성 저장·AI 학습·판매·광고는 켜지지 않는다
import { COMMON, LIMIT, GROUPS, TODO, LIFE, LIFE_BASE, LIFE_CHECKED, LINK, LINK_BASE, LINK_CHECKED, APPS, RIDE, RIDE_CHECKED, NO_TRAIN, OPEN, EMB, EMB_CHECKED, WX, DZ, WMO_MAP, WX_CHECKED } from './geo-config.js';
import { geoStatus, geoPack, countryOf } from './geo-policy.js';

const LOCKED = ['voiceStorage', 'aiTraining', 'saleShare', 'ads'];
export function settingsOf(cc) {
  const c = String(cc || '').toUpperCase(), life = LIFE[c] || null, pack = geoPack(c), g = GROUPS[pack] || {};
  const s = { cc: c, name: (life && life.n) || '', status: geoStatus(c), pack, packName: g.name || '',
    minAge: Math.max(COMMON.minAge, Number(g.minAge) || 0, Number(life && life.minAge) || 0),
    memDefault: !!g.memDefault, xfer: !!g.xfer, consentVer: g.consentVer || '', law: g.law || '', off: [...(LIMIT[c] || [])],
    lang: (life && life.lang) || '', money: (life && life.money) || '', map: (life && life.map) || LIFE_BASE.map, sos: (life && life.sos) || null, checked: life ? LIFE_CHECKED : '' };
  for (const k of LOCKED) s[k] = false;
  s.link = SANCTION.has(c) ? { taxi: '막음 (제재 대상)', food: '막음 (제재 대상)', stay: '막음 (제재 대상)', shop: '막음 (제재 대상)', train: '막음 (제재 대상)', bus: '막음 (제재 대상)' } : { taxi: taxiName(c), food: foodName(c), stay: stayOf(c) === 'off' ? '끔' : 'Hotels.com', shop: { coupang: '쿠팡', none: '앱에서 직접', off: '끔' }[shopOf(c)] || '구글 쇼핑', train: trainName(c), bus: busName(c) };
  return s;
}
/* v908 🔗 택시 · 배달 · 숙소 */
const FIX = { taxi: { uber: 'Uber', grab: 'Grab', kakaot: '카카오T', none: '앱에서 직접' }, food: { ubereats: 'Uber Eats', doordash: 'DoorDash', grabfood: 'GrabFood', wolt: 'Wolt', glovo: 'Glovo', korea: '배민·쿠팡이츠·요기요', none: '앱에서 직접' } };
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k), foods = (c) => [].concat((LINK[c] && LINK[c].food) || []);
const nameOf = (kind, v) => { const k = String(v).split(':')[0]; return has(FIX[kind], k) ? FIX[kind][k] : has(APPS[kind], k) ? APPS[kind][k].n : ''; };
const taxiName = (c) => (LINK[c] && LINK[c].taxi ? nameOf('taxi', LINK[c].taxi) || '⚠️ 모르는 이름' : '구글 지도 길찾기');
const foodName = (c) => foods(c).map((v) => nameOf('food', v) || '⚠️ 모르는 이름').join(' · ') || '구글 지도에서 찾기';
const stayOf = (c) => (LINK[c] && LINK[c].stay) || LINK_BASE.stay, shopOf = (c) => (LINK[c] && LINK[c].shop) || LINK_BASE.shop;
/* v909 🚄🚌 기차 · 버스 · 나라 이름 */
const trainName = (c) => { if (c === 'KR') return '코레일'; const v = RIDE[c] || {}, t = v.train || v.trainInfo; return t ? (t[1].web || t[1]) + (v.train ? '' : ' (시간표·문의)') : v.trainMore === 'eu' ? 'Trainline' : v.trainMore === 'sea' ? '12Go' : v.trainNone ? '온라인 예매 없음' : '구글 지도 대중교통'; };
const busName = (c) => { if (c === 'KR') return '코버스 · 티머니'; const b = RIDE[c] && RIDE[c].bus; return b && b[0] ? b[1] : '구글 지도 대중교통'; };
const lifeName = (c) => LIFE[c].name || String(LIFE[c].n || '').replace(/^[^\p{L}]+/u, '').trim();
function goTable() {
  const t = { ok: true, checked: LINK_CHECKED, taxi: {}, note: {}, food: {}, stayOff: [], shopOff: [], ride: {}, noTrain: NO_TRAIN, names: {}, apps: APPS, sanction: [...SANCTION] };
  for (const c of Object.keys(LINK)) { if (SANCTION.has(c)) continue; const v = LINK[c]; if (v.taxi) t.taxi[c] = v.taxi; if (v.taxiNote) t.note[c] = v.taxiNote; if (v.food) t.food[c] = foods(c); if (stayOf(c) === 'off') t.stayOff.push(c); if (shopOf(c) === 'off') t.shopOff.push(c); }
  for (const c of Object.keys(RIDE)) if (!SANCTION.has(c) && c !== 'KR') t.ride[c] = RIDE[c];
  for (const c of Object.keys(LIFE)) t.names[c] = lifeName(c);
  return t;
}
function checkLinks(now) {
  const L = [], days = Math.floor((now - Date.parse(LINK_CHECKED)) / 864e5), ok = (u) => /^https:\/\/[a-z0-9.-]+\//i.test(String(u || ''));
  if (days > 180) L.push('택시 앱을 확인한 지 ' + days + '일이 지났어요. 다시 확인하고 LINK_CHECKED 날짜를 고쳐 주세요');
  for (const c of Object.keys(LINK)) {
    const v = LINK[c];
    if (v.taxi && !nameOf('taxi', v.taxi)) L.push(c + ' 의 택시 이름 ' + v.taxi + ' 을 몰라요');
    for (const f of foods(c)) { if (!nameOf('food', f)) L.push(c + ' 의 배달 이름 ' + f + ' 을 몰라요'); else if (/^(grabfood|glovo|wolt)/.test(f) && !/^(grabfood:[a-z]{2}|glovo:[a-z]{2}|wolt:[a-z]{3})$/.test(f)) L.push(c + ' 의 배달 ' + f + ' 뒤에 나라 글자가 없어요'); }
    if (v.stay && !['hotels', 'off'].includes(v.stay)) L.push(c + ' 의 숙소 값은 hotels 나 off 만 돼요');
    if (v.shop && !['google', 'coupang', 'none', 'off'].includes(v.shop)) L.push(c + ' 의 쇼핑 값은 google 이나 off 만 돼요');
    if (SANCTION.has(c)) L.push(c + ' 는 제재 대상이라 택시·배달을 열 수 없어요');
  }
  const rd = Math.floor((now - Date.parse(RIDE_CHECKED)) / 864e5), web = (x) => /^https?:\/\/[a-z0-9.-]+\//i.test(String(x || '')), urls = (x) => (x && typeof x === 'object' ? ['ios', 'and', 'web'].every((k) => web(x[k])) : web(x)), nm = (x) => !!(x && (typeof x === 'string' || (x.app && x.web)));
  if (rd > 180) L.push('기차·버스 예매 화면을 확인한 지 ' + rd + '일이 지났어요. 다시 확인하고 RIDE_CHECKED 날짜를 고쳐 주세요');
  for (const c of Object.keys(RIDE)) {
    const v = RIDE[c];
    for (const [k, w] of [['train', '기차'], ['trainInfo', '기차 문의'], ['bus', '버스']]) if (v[k] && !(k === 'bus' && !v[k][0] && v[k][2]) && !(Array.isArray(v[k]) && urls(v[k][0]) && nm(v[k][1]))) L.push(c + ' 의 ' + w + ' 주소나 이름이 맞지 않아요');
    if (v.trainMore && !['eu', 'sea'].includes(v.trainMore)) L.push(c + ' 의 trainMore 는 eu 나 sea 만 돼요');
    if (SANCTION.has(c)) L.push(c + ' 는 제재 대상이라 기차·버스를 열 수 없어요');
    if (c === 'KR') L.push('KR 의 기차·버스는 화면 규칙이 따로 있어 RIDE 에 적어도 쓰이지 않아요');
  }
  for (const k of Object.keys(APPS.taxi)) if (!['ios', 'and', 'web'].every((x) => ok(APPS.taxi[k][x]))) L.push('택시 앱 ' + k + ' 의 주소가 https 가 아니에요');
  for (const k of Object.keys(APPS.food)) if (!ok(APPS.food[k].web)) L.push('배달 앱 ' + k + ' 의 주소가 https 가 아니에요');
  return L;
}
/* 제재 대상 나라 — 목록은 geo-config.js TODO 한 곳 */
export const SANCTION = new Set(Object.keys(TODO).filter((c) => TODO[c][0].includes('sanction')));
/* 설정표 검사 — 운영자 할 일에 보임 */
export function checkSettings(open, now = Date.now()) {
  const L = [], days = Math.floor((now - Date.parse(LIFE_CHECKED)) / 864e5);
  if (days > 180) L.push('긴급번호를 확인한 지 ' + days + '일이 지났어요. 다시 확인하고 LIFE_CHECKED 날짜를 고쳐 주세요');
  for (const c of open) { const v = LIFE[c]; if (!v) L.push(c + ' 의 생활 정보가 없어요'); else if (!v.sos || !/^\d{2,6}$/.test(v.sos.m) || !/^\d{2,6}$/.test(v.sos.p)) L.push(c + ' 의 긴급번호가 없어요'); else if (!/^[A-Z]{3}$/.test(v.money || '')) L.push(c + ' 의 통화가 없어요'); }
  for (const c of Object.keys(LIFE)) { const v = LIFE[c], N = new Set(((v.sos && v.sos.list) || []).map((x) => x[0])); if (v.sos && ![v.sos.m, v.sos.p, v.sos.f].every((n) => N.has(n))) L.push(c + ' 의 단추 번호가 목록에 없어요'); for (const k of LOCKED) if (v[k]) L.push(c + ' 의 ' + k + ' 는 켤 수 없어요'); if (v.minAge && v.minAge < COMMON.minAge) L.push(c + ' 의 나이는 ' + COMMON.minAge + '세보다 낮출 수 없어요'); }
  const ed = Math.floor((now - Date.parse(EMB_CHECKED)) / 864e5);   /* v916 🏛 공식 대사관 목록 */
  if (ed > 180) L.push('나라별 대사관 목록 주소를 확인한 지 ' + ed + '일이 지났어요. 다시 확인하고 EMB_CHECKED 날짜를 고쳐 주세요');
  for (const c of Object.keys(EMB)) if (!/^https:\/\/[a-z0-9.-]+\//i.test(EMB[c][0]) || !EMB[c][1]) L.push(c + ' 의 대사관 목록 주소나 이름이 맞지 않아요');
  const wd = Math.floor((now - Date.parse(WX_CHECKED)) / 864e5);   /* v918 ⛈ 공식 날씨 · 재난 사이트 */
  if (wd > 180) L.push('나라별 날씨·재난 사이트 주소를 확인한 지 ' + wd + '일이 지났어요. 다시 확인하고 WX_CHECKED 날짜를 고쳐 주세요');
  for (const T of [WX, DZ]) for (const c of Object.keys(T)) if (!/^https?:\/\/[a-z0-9.-]+\//i.test(T[c][0]) || !T[c][1]) L.push(c + ' 의 날씨·재난 사이트 주소나 이름이 맞지 않아요');
  return L.concat(checkLinks(now));
}
export async function onRequestGet({ request }) {
  const u = new URL(request.url), H = { 'X-Content-Type-Options': 'nosniff', 'Access-Control-Allow-Origin': '*' };
  /* v910 ?js=1&v=… 는 📱 로컬 화면용 — 여는 곳(goTable)도 함께 */
  if (u.searchParams.get('js')) return new Response('/* coverfo 🌐 나라별 생활 정보 (functions/api/geo-config.js 에서 만듦) */window.cfCountry=' + JSON.stringify({ checked: LIFE_CHECKED, base: LIFE_BASE, life: LIFE, open: OPEN, emb: EMB, wx: WX, dz: DZ, wmo: WMO_MAP, go: u.searchParams.get('v') ? goTable() : undefined }).replace(/</g, '\\u003c') + ';', { headers: { ...H, 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'public, max-age=300' } });
  if (u.searchParams.get('go')) return new Response(JSON.stringify(goTable()), { headers: { ...H, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=300' } });
  const q = u.searchParams.get('cc'), c = q === null ? countryOf(request) : String(q).toUpperCase();
  if (q !== null && !/^[A-Z]{2}(-[A-Z]{2})?$/.test(c)) return new Response(JSON.stringify({ ok: false, error: '나라 코드가 맞지 않아요' }), { status: 400, headers: { ...H, 'Content-Type': 'application/json; charset=utf-8' } });
  return new Response(JSON.stringify({ ok: true, ...settingsOf(c) }), { headers: { ...H, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}
