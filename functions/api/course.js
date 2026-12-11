// functions/api/course.js — coverfo 🧳 여행 일정 짜기(/course/) 서버 · v676
// © 2026 coverfo All Rights Reserved
//
// POST /api/course   (Authorization: Bearer coverfo 로그인키 — 공공데이터포털 하루 호출 한도를 지키려고 로그인한 사람만)
//   { op:"cfg" }                                  → { ok, js }  카카오 지도 JavaScript 키 (브라우저 공개용 · 등록한 도메인에서만 동작)
//   { op:"term", mode:"bus"|"train", q }          → { ok, items:[{ id, name }] }  고속버스 터미널 · 기차역 이름 찾기
//   { op:"times", mode, dep, arr, date:"YYYYMMDD" } → { ok, items:[{ dep:"HH:MM", arr:"HH:MM", grade, fare, no }] }  그날 시간표
//
// · 자료: 국토교통부 (TAGO) 고속버스정보(공공데이터포털 15098522) · (TAGO) 열차정보(15098552)
//        공공데이터포털에서 각각 [활용신청]이 필요 (관광공사와 같은 인증키 TOUR_API_KEY 사용)
// · 2026년에 주소가 바뀜(…/ExpBusInfo/GetExpBusTrminlList · …/TrainInfo/GetStrtpntAlocFndTrainInfo).
//   새 주소가 "없는 서비스(12)"라고 하면 예전 주소(…Service/get…)로 한 번 더 묻는다.
// · 예매는 하지 않는다. 시간표만 보여 주고 예매는 코레일·고속버스 통합예매 사이트로 넘긴다.
// · 이용자 정보는 보내지 않는다 (역·터미널 이름과 날짜만). 결과는 저장하지 않는다 (Cloudflare 캐시: 역 목록 7일 · 시간표 1시간)

const GO = 'https://apis.data.go.kr/1613000/';
const API = {
  busTerm: [['ExpBusInfo/GetExpBusTrminlList'], ['ExpBusInfoService/getExpBusTrminlList']],
  busTimes: [['ExpBusInfo/GetStrtpntAlocFndExpbusInfo'], ['ExpBusInfoService/getStrtpntAlocFndExpbusInfo']],
  trainCity: [['TrainInfo/GetCtyCodeList'], ['TrainInfoService/getCtyCodeList']],
  trainSttn: [['TrainInfo/GetCtyAcctoTrainSttnList'], ['TrainInfoService/getCtyAcctoTrainSttnList']],
  trainTimes: [['TrainInfo/GetStrtpntAlocFndTrainInfo'], ['TrainInfoService/getStrtpntAlocFndTrainInfo']],
};
const DAY7 = 7 * 86400, HOUR = 3600;

export async function onRequestPost(context) {
  const env = context.env || {};
  let b = {};
  try { b = await context.request.json(); } catch { return json({ error: '잘못된 요청입니다' }, 400); }
  const op = String(b.op || '');
  if (!['cfg', 'term', 'times'].includes(op)) return json({ error: '잘못된 요청입니다' }, 400);
  const uid = await userId(context.request, env);
  if (!uid) return json({ error: '로그인이 필요합니다', login: true }, 401);

  if (op === 'cfg') {
    const js = String(env.KAKAO_JS_KEY || '').trim();
    return json({ ok: true, js: /^[A-Za-z0-9_-]{16,80}$/.test(js) ? js : '' });
  }

  const key = String(env.TOUR_API_KEY || '').trim();
  if (!key) return json({ error: '공공데이터 설정이 아직 없어요 (TOUR_API_KEY)', setup: true }, 500);
  const mode = b.mode === 'train' ? 'train' : 'bus';
  try {
    if (op === 'term') {
      const q = clean(b.q, 20).replace(/(역|터미널|고속버스|버스터미널)$/g, '').trim();
      if (q.length < 1) return json({ ok: true, items: [] });
      if (mode === 'bus') {
        const rows = await call(key, API.busTerm, { terminalNm: q, numOfRows: '100', pageNo: '1' }, DAY7);
        const items = rows.map((r) => ({ id: str(r.terminalid), name: clean(r.terminalnm, 40) })).filter((x) => x.id && x.name);
        return json({ ok: true, items: uniq(items).slice(0, 30), src: '국토교통부 (TAGO) 고속버스정보' });
      }
      const all = await stations(key);
      const items = all.filter((s) => s.name.includes(q)).sort((a, b2) => (a.name === q ? -1 : 0) - (b2.name === q ? -1 : 0) || a.name.length - b2.name.length);
      return json({ ok: true, items: uniq(items).slice(0, 30), src: '국토교통부 (TAGO) 열차정보' });
    }
    /* times */
    const dep = clean(b.dep, 30), arr = clean(b.arr, 30), date = String(b.date || '').replace(/\D/g, '');
    if (!/^[A-Za-z0-9_-]{2,30}$/.test(dep) || !/^[A-Za-z0-9_-]{2,30}$/.test(arr) || !/^\d{8}$/.test(date)) return json({ error: '잘못된 요청입니다' }, 400);
    let items;
    if (mode === 'bus') {
      const rows = await call(key, API.busTimes, { depTerminalId: dep, arrTerminalId: arr, depPlandTime: date, numOfRows: '300', pageNo: '1' }, HOUR);
      items = rows.map((r) => ({ dep: hm(r.depplandtime), arr: hm(r.arrplandtime), grade: clean(r.gradenm, 20), fare: +r.charge || 0, no: '', from: clean(r.depplacenm, 30), to: clean(r.arrplacenm, 30) }));
    } else {
      const rows = await call(key, API.trainTimes, { depPlaceId: dep, arrPlaceId: arr, depPlandTime: date, numOfRows: '300', pageNo: '1' }, HOUR);
      items = rows.map((r) => ({ dep: hm(r.depplandtime), arr: hm(r.arrplandtime), grade: clean(r.traingradename, 20), fare: +r.adultcharge || 0, no: str(r.trainno).slice(0, 10), from: clean(r.depplacename, 30), to: clean(r.arrplacename, 30) }));
    }
    items = items.filter((x) => x.dep).sort((a, c) => a.dep.localeCompare(c.dep));
    return json({ ok: true, items: items.slice(0, 200), src: mode === 'bus' ? '국토교통부 (TAGO) 고속버스정보' : '국토교통부 (TAGO) 열차정보' });
  } catch (e) {
    if (e && e.status) return json({ error: e.message, apply: !!e.apply }, e.status);
    return json({ error: String((e && e.message) || e).slice(0, 200) }, 502);
  }
}

/* 기차역: 시·도 목록 → 시·도마다 역 목록 (7일 캐시) */
async function stations(key) {
  const cities = await call(key, API.trainCity, {}, DAY7);
  const codes = cities.map((c) => str(c.citycode)).filter((c) => /^\d{1,3}$/.test(c));
  const lists = await Promise.all(codes.map((c) => call(key, API.trainSttn, { cityCode: c, numOfRows: '500', pageNo: '1' }, DAY7).catch(() => [])));
  return [].concat(...lists).map((r) => ({ id: str(r.nodeid), name: clean(r.nodename, 30) })).filter((x) => x.id && x.name);
}

/* 공공데이터포털 부르기 — 새 주소가 없는 서비스(12)면 예전 주소로 · 응답 칸 이름은 소문자로 맞춤 */
async function call(key, paths, params, ttl) {
  let last = null;
  for (const [p] of paths) {
    try { return await one(key, p, params, ttl); } catch (e) {
      last = e;
      if (!e || !e.gone) throw e;
    }
  }
  throw last || httpErr(502, '시간표 자료를 불러오지 못했어요');
}
async function one(key, path, params, ttl) {
  const q = new URLSearchParams(Object.assign({ _type: 'json' }, params));
  const cacheKey = new Request('https://cache.coverfo.com/tago/' + path + '?' + q.toString());
  const cache = typeof caches !== 'undefined' && caches.default ? caches.default : null;
  if (cache) { const hit = await cache.match(cacheKey).catch(() => null); if (hit) { const j = await hit.json().catch(() => null); if (Array.isArray(j)) return j; } }
  const r = await fetch(GO + path + '?serviceKey=' + encodeURIComponent(key) + '&' + q.toString(), { headers: { Accept: 'application/json' } });
  const t = await r.text();
  if (/NO_OPENAPI_SERVICE/i.test(t) || /<returnReasonCode>\s*12\s*</.test(t)) { const e = httpErr(502, '시간표 서비스 주소를 찾지 못했어요'); e.gone = true; throw e; }
  if (/SERVICE_KEY_IS_NOT_REGISTERED|SERVICE KEY IS NOT REGISTERED|UNREGISTERED/i.test(t)) { const e = httpErr(502, '공공데이터포털에서 ' + (/Train/.test(path) ? '국토교통부_(TAGO)_열차정보' : '국토교통부_(TAGO)_고속버스정보') + ' 활용신청이 아직 안 됐어요 (승인 직후면 잠시 뒤 다시)'); e.apply = true; throw e; }
  if (/LIMITED_NUMBER_OF_SERVICE_REQUESTS/i.test(t)) throw httpErr(429, '오늘 시간표 조회 한도를 다 썼어요. 내일 다시 해 주세요');
  if (!r.ok) throw httpErr(502, '시간표 자료를 불러오지 못했어요 (' + r.status + ')');
  let d;
  try { d = JSON.parse(t); } catch { throw httpErr(502, '시간표 응답을 읽지 못했어요'); }
  const h = (d && d.response && d.response.header) || {};
  const code = String(h.resultCode || '');
  if (code && code !== '00' && code !== '0000') {
    if (code === '03' || /NODATA/i.test(String(h.resultMsg || ''))) return [];
    throw httpErr(502, '시간표 자료 오류 (' + code + ' ' + String(h.resultMsg || '').slice(0, 60) + ')');
  }
  let it = d && d.response && d.response.body && d.response.body.items ? d.response.body.items.item : [];
  if (!it) it = [];
  if (!Array.isArray(it)) it = [it];
  it = it.map(low);
  if (cache) { try { await cache.put(cacheKey, new Response(JSON.stringify(it), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=' + ttl } })); } catch {} }
  return it;
}

function low(o) { const r = {}; for (const k of Object.keys(o || {})) r[k.toLowerCase()] = o[k]; return r; }
function hm(v) { const s = String(v == null ? '' : v).replace(/\D/g, ''); return s.length >= 12 ? s.slice(8, 10) + ':' + s.slice(10, 12) : ''; }
function str(v) { return String(v == null ? '' : v).trim(); }
function uniq(a) { const s = new Set(); return a.filter((x) => (s.has(x.id) ? false : (s.add(x.id), true))); }
function clean(v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); }
function httpErr(status, message) { const e = new Error(message); e.status = status; return e; }
function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}
async function userId(request, env) {
  const url = String(env.SUPABASE_URL || '').replace(/\/+$/, ''), svc = env.SUPABASE_SERVICE_ROLE_KEY || '';
  const token = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!url || !svc || !token || token.startsWith('sd1.')) return '';
  try {
    const r = await fetch(url + '/auth/v1/user', { headers: { apikey: svc, Authorization: 'Bearer ' + token } });
    if (!r.ok) return '';
    const u = await r.json();
    return u && u.id ? String(u.id) : '';
  } catch { return ''; }
}
