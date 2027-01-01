// functions/api/plan.js — coverfo 🧳 한 번에 준비 (v285, 에이전트 실행 1단계)
// © 2026 coverfo All Rights Reserved
//
// GET  /api/plan                         → { cost }  (화면 표시용)
// POST /api/plan  (Authorization: Bearer 로그인키 — coverfo 로그인 또는 coverfo 소리 앱의 기기 키 sd1.…)
//   { text, country }                    → { ok, plan, cost }
//
// · 하는 일: "내일 제주 1박 출장 준비해줘" 같은 말을 AI 가 '계획'으로만 나눈다 (어디서 → 어디로, 날짜, 인원, 필요한 단계, 준비물).
//   항공권·숙소·렌터카·날씨 주소를 만드는 일은 화면(cf-quick.js 의 기존 규칙)이 한다 → 이 서버는 예약·결제·외부 사이트 접속을 하지 않는다.
// · 출발지를 말하지 않으면 (한국 이용자): 국내 목적지는 김포, 해외 목적지는 인천 (2026-10-29 결정).
// · AI: Anthropic (HUB_MODEL, 기본 claude-sonnet-5-5) — hub.js 와 같은 경유 방식(ENGINE_PROXY → Supabase anthropic-relay).
// · 크레딧: 1번 PLAN_COST(기본 1). AI 가 실패하면 돌려준다 (cf_spend · cf_refund — 결제·충전 코드는 건드리지 않음).
// · 문장·계획은 저장하지 않는다.
//
// v795 🗺 여행 일정 · 🌤 기상청 날씨 (한국 안 여행만)
//   { op:"wx", to, dep, ret }             → { ok, days:[{ d:"YYYYMMDD", lo, hi, sky, pty, pop, wf, src }], want, label, link }  (무료 · 로그인)
//        · 기상청 단기예보(오늘~3일 뒤 · tour.js 와 같은 함수) + 기상청 중기예보(4~10일 뒤 · MidFcstInfoService · 같은 공공데이터포털 키, [활용신청] 필요)
//        · 예보 기간 밖이거나 중기예보 신청이 안 돼 있으면 그날은 빼고 돌려준다 (지어내지 않음) → 화면은 기상청 날씨누리 링크
//   { op:"itin", p:{ to, area, dep, ret, ppl } } → { ok, days:[{ d, title, stops:[{ id, title, type, addr, img, x, y, slot, about, eat:[…] }] }], stays:[…], src, cost }
//        · 장소 후보 = 한국관광공사 TourAPI (관광지·문화시설 · 음식점 · 숙박, 사진 포함 · 공공데이터) — 카카오·구글 장소 정보는 쓰지 않는다
//        · AI 는 받은 후보 id 로 날짜별 순서만 정한다 (없는 곳을 만들지 않음) · 설명은 관광공사 소개글 첫 문장 그대로
//        · 맛집 = 각 장소에서 가까운 관광공사 음식점 · 숙소 = 고른 장소들 가운데에서 가까운 관광공사 숙박 (거리 계산 · AI 아님)
//        · 크레딧 ITIN_COST(기본 1) · 실패하면 돌려준다 · 저장하지 않는다
//   v797 해외: p.abroad 이면 Google 지도 장소(인기순) + 거리로 날짜별 묶기(AI 안 씀) + 나라 공식 관광청 링크 · 크레딧 v929: 1일 5 · 2일 8 · 3일 10 · 4일 12 · 5일 15 (변수 ITIN_WORLD_COST 를 넣으면 날 수와 상관없이 그 값)

import { withFallback } from './ai-router.js';
import { tourWhere, tourList, tourCall, tourTxt, tourWeather, tourCenter, tourKm } from './tour.js';   // v795 🗺 🌤
import { nwOfficial, nwCity, nwBlock, nwCname } from './near-world.js';   // v797 🗺 해외 일정 · 공식 관광청   // v789 🔀 AI 라우터 — 원래 AI 가 실패하면 다른 AI 로 자동 전환 (화면 그대로)
const MODEL_DEFAULT = 'claude-sonnet-5-5';
const PLAN_COST = 1;
const STEP_KINDS = ['flight', 'train', 'stay', 'rental', 'weather', 'food'];

export async function onRequestGet(context) {
  const e = context.env || {};
  return json({ ok: true, cost: costOf(e), itin: itinCost(e), itinWorld: itinWorldCost(e, 1), itinWorldDays: [1, 2, 3, 4, 5].map((d) => itinWorldCost(e, d)) });   /* v797 일정 크레딧도 화면에 */
}

export async function onRequestPost(context) {
  const env = context.env || {};
  const uid = await userId(context.request, env);
  if (!uid) return json({ error: '로그인이 필요합니다', login: true }, 401);
  let b = {};
  try { b = await context.request.json(); } catch { return json({ error: '잘못된 요청입니다' }, 400); }
  if (b.op === 'wx') return wxOp(env, b);          /* v795 🌤 */
  if (b.op === 'itin') return itinOp(env, uid, b);   /* v795 🗺 */
  const text = String(b.text || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 500);
  if (!text) return json({ error: '무엇을 준비할지 말씀해 주세요' }, 400);
  const country = /^[A-Z]{2}$/.test(String(b.country || '')) ? String(b.country) : 'KR';
  if (!env.ANTHROPIC_API_KEY && !(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY)) return json({ error: 'AI 설정이 없어요 (ANTHROPIC_API_KEY)' }, 500);

  const cost = costOf(env);
  let job = null;
  try { job = await spend(env, uid, cost, '[한 번에 준비] ' + text.slice(0, 80)); }
  catch (e) { return json({ error: String((e && e.message) || e).slice(0, 200) }, 500); }
  if (job === false) return json({ error: '크레딧이 부족합니다', need: cost }, 402);

  let plan;
  try {
    plan = clean(await askAI(env, text, country), country);
  } catch (e) {
    await refund(env, job);
    return json({ error: '계획을 세우지 못했어요 · 크레딧은 돌려드렸어요 (' + String((e && e.message) || e).slice(0, 160) + ')', refunded: true }, 500);
  }
  await doneJob(env, job);
  return json({ ok: true, plan, cost });
}

function costOf(env) {
  const n = Number(env.PLAN_COST);
  return Number.isFinite(n) && n >= 0 ? n : PLAN_COST;
}

/* ───────────── AI 에게 계획만 받기 (도구 하나로 모양을 고정) ───────────── */

function nowKst() {
  const d = new Date(Date.now() + 9 * 3600e3);
  const wd = ['일', '월', '화', '수', '목', '금', '토'][d.getUTCDay()];
  return d.toISOString().slice(0, 10) + ' (' + wd + '요일), ' + d.toISOString().slice(11, 16) + ' Asia/Seoul';
}

const PLAN_TOOL = {
  name: 'make_plan',
  description: 'Return the trip plan.',
  input_schema: {
    type: 'object',
    properties: {
      title: { type: 'string', description: 'Short title in the user\'s language, e.g. "제주 1박 출장"' },
      kind: { type: 'string', enum: ['business', 'leisure'] },
      from: { type: 'string', description: 'Departure city as the user said it. "" if not said.' },
      to: { type: 'string', description: 'Destination city (common short name, e.g. 제주, 부산, 도쿄, 오사카, 방콕)' },
      area: { type: 'string', description: 'Where to stay / rent a car. Usually same as "to"; a more specific area only if the user named one (e.g. 서귀포)' },
      abroad: { type: 'boolean', description: 'true if the destination is in a different country from the user\'s country' },
      dep: { type: 'string', description: 'Departure / check-in date YYYY-MM-DD' },
      ret: { type: 'string', description: 'Return / check-out date YYYY-MM-DD. "" for a day trip or one-way' },
      ppl: { type: 'integer', minimum: 1, maximum: 9 },
      guessed: { type: 'boolean', description: 'true if the user gave no usable date and you guessed dep/ret' },
      steps: { type: 'array', items: { type: 'string', enum: STEP_KINDS }, description: 'What to prepare, in order' },
      checklist: { type: 'array', items: { type: 'string' }, description: '6-12 short packing / to-do items in the user\'s language' },
      tip: { type: 'string', description: 'One short practical tip in the user\'s language (no prices, no made-up facts). "" if none.' },
    },
    required: ['title', 'kind', 'from', 'to', 'area', 'abroad', 'dep', 'ret', 'ppl', 'guessed', 'steps', 'checklist', 'tip'],
  },
};

function system(country) {
  return [
    'You turn one sentence like "내일 제주 1박 출장 준비해줘" into a travel preparation plan for coverfo. You do NOT book or pay anything; the app only opens search pages.',
    'Current date/time: ' + nowKst() + '. User country: ' + country + '. Resolve 오늘/내일/모레/이번 주말/다음 주 금요일 etc. from this date.',
    'Rules:',
    '- dep = departure (check-in) date. ret = dep + nights for stays ("1박" → ret = dep + 1 day; "2박3일" → ret = dep + 2). Day trip → ret "". If the user said a return date, use it.',
    '- If no usable date at all, use tomorrow as dep, set ret from nights (default 1 night for a trip), and set guessed=true.',
    '- ppl: number of people if said; otherwise 1 for business trips and 2 when the sentence implies a couple/family (둘이, 가족, 아내와 …); otherwise 1.',
    '- from: only what the user said (city name). Leave "" if not said. Do not invent a departure city.',
    '- to / area: city names in the user\'s language. For Korea use short names: 제주, 부산, 서울, 강릉, 여수, 경주, 속초, 대구, 광주.',
    '- steps (choose only what fits, in this order):',
    '  flight — destination is abroad, or an island such as 제주, or the user mentioned 비행기/항공. Not for short domestic mainland trips unless asked.',
    '  train — domestic mainland trip in Korea (e.g. 서울→부산, 서울→강릉) or the user mentioned KTX/SRT/기차. Not together with flight.',
    '  stay — only if there is at least one night (ret after dep) or the user asked for a hotel.',
    '  rental — the user asked for a car, or the destination is 제주 or a place people usually drive around (e.g. 하와이, 괌, 오키나와).',
    '  weather — always.',
    '  food — only if the user asked about restaurants/맛집.',
    '- checklist: 6-12 short items fitting the trip (business: 신분증, 노트북·충전기, 명함, 회의 자료 …; abroad: 여권, 환전·카드, 유심/로밍, 여행자보험, 전원 어댑터 …; Jeju with rental: 운전면허증). User\'s language.',
    '- tip: one short practical tip, or "". Never state prices, flight times or availability.',
    'Always answer by calling the make_plan tool exactly once (no other text). If you cannot call it, reply with only the same JSON object.',
  ].join('\n');
}

async function askAI(env, text, country) {   /* v789 먼저 원래대로(Claude) → 실패하면 GPT·Gemini 로 */
  return withFallback(env, 'plan', 'anthropic', () => askAI0(env, text, country), { system: system(country), user: text, tool: PLAN_TOOL, maxTokens: 1200 });
}
async function askAI0(env, text, country) {
  const r = await anthropicFetch(env, '/v1/messages', {
    method: 'POST',
    body: JSON.stringify({
      model: env.HUB_MODEL || MODEL_DEFAULT,
      max_tokens: 1200,
      system: system(country),
      tools: [PLAN_TOOL],
      /* v293: 이 모델은 tool_choice 로 도구를 강제하는 것(type tool·any)을 받지 않는다 (AI 오류 400 실측) → 기본(auto) + 지시문으로 부르게 하고, 글로 답하면 그 안의 JSON 을 읽는다 */
      messages: [{ role: 'user', content: text }],
    }),
  });
  const t = await r.text();
  let j = null;
  try { j = JSON.parse(t); } catch {}
  if (!r.ok || !j || !Array.isArray(j.content)) throw new Error('AI 오류 ' + r.status + ': ' + ((j && j.error && j.error.message) || t).slice(0, 120));
  const tu = j.content.find((c) => c && c.type === 'tool_use' && c.name === 'make_plan');
  if (tu && tu.input && typeof tu.input === 'object') return tu.input;
  const txt = j.content.filter((c) => c && c.type === 'text').map((c) => c.text || '').join('\n');
  const m = txt.match(/\{[\s\S]*\}/);
  if (m) { try { const o = JSON.parse(m[0]); if (o && typeof o === 'object') return o; } catch {} }
  throw new Error('AI 가 계획을 돌려주지 않았어요');
}

/* ───────────── 받은 계획 다듬기 (모양·길이·날짜 확인 + 출발지 기본값) ───────────── */

function s(v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); }
function isDate(v) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(v || ''))) return false;
  const d = new Date(v + 'T00:00:00Z');
  return !isNaN(d) && d.toISOString().slice(0, 10) === v;
}
function kstToday() { return new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); }
function addDays(ymd, n) { const d = new Date(ymd + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }

function clean(p, country) {
  const to = s(p.to, 40);
  if (!to) throw new Error('목적지를 찾지 못했어요');
  const today = kstToday();
  let dep = isDate(p.dep) && p.dep >= today ? p.dep : addDays(today, 1);
  let ret = isDate(p.ret) && p.ret > dep ? p.ret : '';
  if (ret && ret > addDays(dep, 60)) ret = '';
  const abroad = !!p.abroad;
  let from = s(p.from, 40);
  let fromDefault = false;
  /* 출발지를 말하지 않으면 (한국 이용자): 국내 목적지는 김포, 해외 목적지는 인천 */
  let steps = Array.isArray(p.steps) ? p.steps.filter((k, i, a) => STEP_KINDS.includes(k) && a.indexOf(k) === i) : [];
  if (steps.includes('flight') && steps.includes('train')) steps = steps.filter((k) => k !== 'train');
  /* 출발지를 말하지 않으면 (한국 이용자): 해외 인천 · 국내 비행기 김포 · v795 국내 기차는 서울 (김포는 기차역이 아님 — '김포 → 부산 기차'로 보였음) */
  if (!from && country === 'KR') { from = abroad ? '인천' : steps.includes('train') ? '서울' : '김포'; fromDefault = true; }
  if (!ret) steps = steps.filter((k) => k !== 'stay');   /* 당일치기면 숙소 없음 */
  if (!steps.includes('weather')) steps.push('weather');
  const ppl = Math.min(9, Math.max(1, parseInt(p.ppl, 10) || 1));
  const checklist = (Array.isArray(p.checklist) ? p.checklist : []).map((x) => s(x, 40)).filter(Boolean).slice(0, 15);
  return {
    title: s(p.title, 40) || to,
    kind: p.kind === 'leisure' ? 'leisure' : 'business',
    from, fromDefault,
    to,
    area: s(p.area, 40) || to,
    abroad,
    dep, ret,
    nights: ret ? Math.round((new Date(ret + 'T00:00:00Z') - new Date(dep + 'T00:00:00Z')) / 86400e3) : 0,
    ppl,
    guessed: !!p.guessed,
    steps,
    checklist,
    tip: s(p.tip, 120),
  };
}

/* ───────────── v795 🌤 기상청 날씨 (여행 날짜) ───────────── */

/* 중기예보 지역 코드 — 육상예보(하늘·비)는 권역, 기온은 도시 (기상청 중기예보 구역) · 목록에 없는 곳은 단기예보만 */
const MID_LAND = { '서울': '11B00000', '인천': '11B00000', '경기': '11B00000', '수원': '11B00000', '춘천': '11D10000', '강릉': '11D20000', '속초': '11D20000', '대전': '11C20000', '세종': '11C20000', '청주': '11C10000',
  '광주': '11F20000', '여수': '11F20000', '목포': '11F20000', '전주': '11F10000', '대구': '11H10000', '경주': '11H10000', '포항': '11H10000', '안동': '11H10000', '부산': '11H20000', '울산': '11H20000', '창원': '11H20000', '통영': '11H20000', '거제': '11H20000', '제주': '11G00000', '서귀포': '11G00000' };
const MID_TA = { '서울': '11B10101', '인천': '11B20201', '춘천': '11D10301', '강릉': '11D20501', '대전': '11C20401', '광주': '11F20501', '전주': '11F10201', '대구': '11H10701', '부산': '11H20201', '울산': '11H20101', '제주': '11G00201', '서귀포': '11G00401', '여수': '11F20401' };
function midKey(name) { const t = String(name || '').replace(/\s+/g, ''); for (const k of Object.keys(MID_LAND)) if (t.startsWith(k)) return k; return ''; }
function ymd8(d) { return d.toISOString().slice(0, 10).replace(/-/g, ''); }
async function midGet(key, op, regId, tmFc) {
  const q = new URLSearchParams({ pageNo: '1', numOfRows: '10', dataType: 'JSON', regId, tmFc });
  const ck = new Request('https://cache.coverfo.com/kmamid/' + op + '?' + q.toString());
  const cache = typeof caches !== 'undefined' && caches.default ? caches.default : null;
  if (cache) { const h = await cache.match(ck).catch(() => null); if (h) { const j = await h.json().catch(() => null); if (j) return j; } }
  const r = await fetch('https://apis.data.go.kr/1360000/MidFcstInfoService/' + op + '?serviceKey=' + encodeURIComponent(key) + '&' + q.toString(), { headers: { Accept: 'application/json' } });
  const t = await r.text();
  let d; try { d = JSON.parse(t); } catch { return null; }
  const code = String((d && d.response && d.response.header && d.response.header.resultCode) || '');
  if (code !== '00' && code !== '0000') return null;
  let it = d.response.body && d.response.body.items ? d.response.body.items.item : null;
  if (Array.isArray(it)) it = it[0];
  if (!it || typeof it !== 'object') return null;
  if (cache) { try { await cache.put(ck, new Response(JSON.stringify(it), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600' } })); } catch {} }
  return it;
}
async function midWx(env, name) {
  const key = String(env.KMA_API_KEY || env.TOUR_API_KEY || '').trim(), k = midKey(name);
  if (!key || !k) return [];
  /* 발표: 매일 06시·18시 — 가장 최근 발표(아직 안 나왔으면 그 앞 발표) */
  const n = new Date(Date.now() + 9 * 3600e3), h = n.getUTCHours(), today = ymd8(n), yest = ymd8(new Date(n.getTime() - 864e5));
  const tries = h >= 18 ? [today + '1800', today + '0600'] : h >= 6 ? [today + '0600', yest + '1800'] : [yest + '1800', yest + '0600'];
  for (const tm of tries) {
    const [land, ta] = await Promise.all([midGet(key, 'getMidLandFcst', MID_LAND[k], tm).catch(() => null), MID_TA[k] ? midGet(key, 'getMidTa', MID_TA[k], tm).catch(() => null) : Promise.resolve(null)]);
    if (!land) continue;
    const base = new Date(Date.UTC(+tm.slice(0, 4), +tm.slice(4, 6) - 1, +tm.slice(6, 8)));
    const out = [];
    for (let i = 3; i <= 10; i++) {
      const wf = String(land['wf' + i + 'Pm'] || land['wf' + i] || land['wf' + i + 'Am'] || '').trim();
      if (!wf) continue;
      const pop = Math.max(+land['rnSt' + i + 'Am'] || 0, +land['rnSt' + i + 'Pm'] || 0, +land['rnSt' + i] || 0);
      const lo = ta ? +ta['taMin' + i] : NaN, hi = ta ? +ta['taMax' + i] : NaN;
      out.push({ d: ymd8(new Date(base.getTime() + i * 864e5)), wf, pop, lo: isFinite(lo) ? lo : null, hi: isFinite(hi) ? hi : null, src: '기상청 중기예보' });
    }
    if (out.length) return out;
  }
  return [];
}
function skyOf(wf) { return /눈/.test(wf) ? { sky: 4, pty: 3 } : /비|소나기/.test(wf) ? { sky: 4, pty: 1 } : /흐림/.test(wf) ? { sky: 4, pty: 0 } : /구름/.test(wf) ? { sky: 3, pty: 0 } : { sky: 1, pty: 0 }; }
async function wxOp(env, b) {
  const to = s(b.to, 40), dep = String(b.dep || ''), ret = String(b.ret || '');
  const link = 'https://www.weather.go.kr/w/index.do';
  if (!to || !isDate(dep)) return json({ ok: false, error: '잘못된 요청입니다' }, 400);
  const last = isDate(ret) && ret > dep ? ret : dep, want = [];
  for (let d = dep; want.length < 10 && d <= last; d = addDays(d, 1)) want.push(d.replace(/-/g, ''));
  let geo = null;
  try { geo = await tourWhere(env, to); } catch {}
  const c = geo ? await tourCenter(env, geo).catch(() => null) : null;
  const [sh, mid] = await Promise.all([c ? tourWeather(env, c).catch(() => null) : null, midWx(env, to).catch(() => [])]);
  const days = [];
  for (const d of want) {
    const a = sh && Array.isArray(sh.days) ? sh.days.find((x) => x.d === d) : null;
    if (a) { days.push({ d, lo: a.lo, hi: a.hi, sky: a.sky, pty: a.pty, pop: a.pop, src: '기상청 단기예보' }); continue; }
    const m = mid.find((x) => x.d === d);
    if (m) days.push(Object.assign({ d }, skyOf(m.wf), { lo: m.lo, hi: m.hi, pop: m.pop, wf: m.wf, src: m.src }));
  }
  return json({ ok: true, days, want, label: geo ? geo.label : to, link });
}

/* ───────────── v795 🗺 여행 일정 · 숙소 · 맛집 (한국관광공사 TourAPI + AI 는 순서만) ───────────── */

const SLOTS = ['오전', '점심 무렵', '오후', '저녁'];
const ITIN_TOOL = {
  name: 'make_itinerary',
  description: 'Arrange the given places into a day-by-day trip.',
  input_schema: {
    type: 'object',
    properties: {
      days: { type: 'array', items: { type: 'object', properties: {
        title: { type: 'string', description: 'Short theme in Korean made from the places of that day, e.g. "해운대·광안리 바다"' },
        stops: { type: 'array', items: { type: 'object', properties: {
          id: { type: 'string', description: 'id from the list (exactly)' },
          slot: { type: 'string', enum: SLOTS },
        }, required: ['id', 'slot'] } },
      }, required: ['title', 'stops'] } },
    },
    required: ['days'],
  },
};
function itinCost(env) { const n = Number(env.ITIN_COST); return Number.isFinite(n) && n >= 0 ? n : 1; }
function firstSent(t, n) { const x = String(t || ''); const m = x.match(/^.{20,}?[.!?。](\s|$)/); return (m ? m[0] : x).trim().slice(0, n); }
async function itinOp(env, uid, b) {
  const p = b.p && typeof b.p === 'object' ? b.p : {};
  const to = s(p.to, 40), area = s(p.area, 40) || to, dep = String(p.dep || ''), ret = String(p.ret || '');
  if (!to || !isDate(dep)) return json({ error: '잘못된 요청입니다' }, 400);
  const nights = isDate(ret) && ret > dep ? Math.round((new Date(ret + 'T00:00:00Z') - new Date(dep + 'T00:00:00Z')) / 864e5) : 0;
  const nDays = Math.min(5, nights + 1);
  /* v797 해외(또는 한국 밖 이용자의 여행)는 Google 지도 장소 + 나라 공식 관광청 */
  if (p.abroad || (b.c && b.c !== 'KR')) return itinWorld(env, uid, b, p, to, area, dep, ret, nights, nDays);
  const key = String(env.TOUR_API_KEY || '').trim();
  if (!key) return json({ error: '관광정보 설정이 아직 없어요 (TOUR_API_KEY)' }, 500);
  /* 후보를 먼저 모은다 (크레딧 쓰기 전) — 못 찾으면 크레딧 없이 끝 */
  let geo = null;
  try { geo = await tourWhere(env, area); if (!geo && area !== to) geo = await tourWhere(env, to); }
  catch (e) { return json({ error: String((e && e.message) || e).slice(0, 160) }, (e && e.status) || 502); }
  if (!geo) return json({ error: '"' + area + '" 지역의 관광정보를 찾지 못했어요' }, 404);
  const [spots, foods, stays] = await Promise.all(['spot', 'food', 'stay'].map((k) => tourList(env, key, geo, k).catch(() => [])));
  const pick = (a, n) => a.filter((x) => x.img).concat(a.filter((x) => !x.img)).slice(0, n);
  const cand = pick(spots.filter((x) => x.x && x.y), 45);
  if (cand.length < 3) return json({ error: '이 지역의 관광지 정보가 적어서 일정을 짜지 못했어요' }, 404);

  const cost = itinCost(env);
  let job = null;
  try { job = await spend(env, uid, cost, '[여행 일정] ' + to); } catch (e) { return json({ error: String((e && e.message) || e).slice(0, 200) }, 500); }
  if (job === false) return json({ error: '크레딧이 부족합니다', need: cost }, 402);
  try {
    const list = cand.map((x) => x.id + ' | ' + x.title + ' | ' + (x.type || '') + ' | ' + x.y.toFixed(4) + ',' + x.x.toFixed(4) + ' | ' + String(x.addr || '').split(' ').slice(0, 3).join(' ')).join('\n');
    const sys = [
      'You arrange a Korean domestic trip for coverfo. Trip: ' + to + ', ' + nDays + ' day(s) from ' + dep + '.',
      'Use ONLY ids from the given list (format: id | name | type | lat,lng | address). Never invent places.',
      nDays > 1 ? 'Day 1 starts around midday after arrival; the last day ends by mid-afternoon. 2-4 stops per day, no place twice.' : 'One day: 3-4 stops, no place twice.',
      'Group places that are close to each other (use the coordinates) and order them to avoid back-and-forth. Mix famous sights with culture spots.',
      'Always answer by calling the make_itinerary tool exactly once (no other text). If you cannot call it, reply with only the same JSON object.',
    ].join('\n');
    const user = '여행: ' + to + ' ' + nDays + '일\n장소 목록:\n' + list;
    const out = await withFallback(env, 'plan', 'anthropic', () => itinAI(env, sys, user), { system: sys, user, tool: ITIN_TOOL, maxTokens: 1400 });
    const byId = new Map(cand.map((x) => [x.id, x]));
    const used = new Set(), usedFood = new Set(), days = [];
    (Array.isArray(out && out.days) ? out.days : []).slice(0, nDays).forEach((d, i) => {
      const stops = [];
      (Array.isArray(d && d.stops) ? d.stops : []).forEach((st) => {
        const x = byId.get(String((st && st.id) || '')); if (!x || used.has(x.id) || stops.length >= 4) return;
        used.add(x.id);
        stops.push({ id: x.id, title: x.title, type: x.type, addr: x.addr, img: x.img, x: x.x, y: x.y, slot: SLOTS.includes(st.slot) ? st.slot : '' });
      });
      if (stops.length) days.push({ d: addDays(dep, days.length), title: s(d && d.title, 30), stops });
    });
    if (!days.length) throw new Error('AI 가 목록에 있는 장소로 일정을 만들지 못했어요');
    const all = [].concat(...days.map((d) => d.stops));
    /* 장소 소개: 관광공사 소개글 첫 문장 그대로 (AI 가 쓰지 않음) */
    await Promise.all(all.map(async (x) => {
      try { const c = (await tourCall(env, key, 'detailCommon2', { contentId: x.id }))[0] || {}; x.about = firstSent(tourTxt(c.overview, 600), 110); } catch { x.about = ''; }
    }));
    /* 근처 맛집: 각 장소에서 3km 안 관광공사 음식점 (사진 있는 곳 먼저 · 가까운 순 · 겹치지 않게) */
    const fd = foods.filter((f) => f.x && f.y);
    for (const x of all) {
      const near = fd.filter((f) => !usedFood.has(f.id)).map((f) => Object.assign({}, f, { km: tourKm(x, f) })).filter((f) => f.km <= 3)
        .sort((a, b) => (b.img ? 1 : 0) - (a.img ? 1 : 0) || a.km - b.km);
      x.eat = near.slice(0, 2).map((f) => { usedFood.add(f.id); return { id: f.id, title: f.title, addr: f.addr, img: f.img, km: Math.round(f.km * 10) / 10 }; });
    }
    /* 숙소: 고른 장소들의 가운데에서 12km 안 관광공사 숙박 (사진 있는 곳 먼저 · 가까운 순) — 자고 오는 여행만 */
    const mid = { x: all.reduce((a, x) => a + x.x, 0) / all.length, y: all.reduce((a, x) => a + x.y, 0) / all.length };
    const sv = nights ? stays.filter((f) => f.x && f.y).map((f) => Object.assign({}, f, { km: tourKm(mid, f) })).filter((f) => f.km <= 12)
      .sort((a, b) => (b.img ? 1 : 0) - (a.img ? 1 : 0) || a.km - b.km).slice(0, 4)
      .map((f) => ({ id: f.id, title: f.title, addr: f.addr, img: f.img, km: Math.round(f.km * 10) / 10 })) : [];
    await doneJob(env, job);
    return json({ ok: true, days, stays: sv, src: '한국관광공사 TourAPI', cost });
  } catch (e) {
    await refund(env, job);
    return json({ error: '일정을 짜지 못했어요 · 크레딧은 돌려드렸어요 (' + String((e && e.message) || e).slice(0, 140) + ')', refunded: true }, 500);
  }
}
async function itinAI(env, sys, user) {
  const r = await anthropicFetch(env, '/v1/messages', {
    method: 'POST',
    body: JSON.stringify({ model: env.HUB_MODEL || MODEL_DEFAULT, max_tokens: 1400, system: sys, tools: [ITIN_TOOL], messages: [{ role: 'user', content: user }] }),
  });
  const t = await r.text();
  let j = null;
  try { j = JSON.parse(t); } catch {}
  if (!r.ok || !j || !Array.isArray(j.content)) throw new Error('AI 오류 ' + r.status + ': ' + ((j && j.error && j.error.message) || t).slice(0, 120));
  const tu = j.content.find((c) => c && c.type === 'tool_use' && c.name === 'make_itinerary');
  if (tu && tu.input && typeof tu.input === 'object') return tu.input;
  const txt = j.content.filter((c) => c && c.type === 'text').map((c) => c.text || '').join('\n');
  const m = txt.match(/\{[\s\S]*\}/);
  if (m) { try { const o = JSON.parse(m[0]); if (o && typeof o === 'object') return o; } catch {} }
  throw new Error('AI 가 일정을 돌려주지 않았어요');
}


/* ───────────── v797 🗺 해외 여행 일정 · 숙소 · 맛집 (Google 지도 장소 + 나라 공식 관광청) ─────────────
   · 장소·사진·평점: Google Places API (New) — 내주변(near-world.js)과 같은 비밀값 GOOGLE_PLACES_KEY
   · 구글 장소 정보는 AI 에 넘기지 않는다 → 날짜별 묶기·순서는 거리 계산으로 (AI 를 쓰지 않음)
   · 구글 약관대로 결과는 서버에 저장하지 않고(캐시 없음), 장소는 구글 지도 주소로만 연결 (다른 지도 링크를 옆에 두지 않음), '장소·사진: Google 지도'와 사진 올린 사람 이름을 밝힌다
   · 공식 안내: 나라·도시 공식 관광청 링크 (near-world.js 의 목록 그대로 · 내용을 가져오지 않음) · 제재 대상 나라는 하지 않음
   · 크레딧은 날 수대로(v929) — 구글 장소 검색·사진을 하루마다 더 부르기 때문 · 쓰기 전에 몇 크레딧인지 물어보고, 그러자고 한 값(okCost)이 맞을 때만 뺀다 · 실패하면 돌려준다 */
const ITIN_WORLD_DAY = [5, 8, 10, 12, 15];
const GF = 'places.id,places.displayName,places.shortFormattedAddress,places.formattedAddress,places.location,places.googleMapsUri,places.primaryTypeDisplayName,places.rating,places.userRatingCount,places.editorialSummary,places.photos';
function itinWorldCost(env, days) { const v = String(env.ITIN_WORLD_COST ?? '').trim(), n = Number(v); return v && Number.isFinite(n) && n >= 0 ? n : ITIN_WORLD_DAY[Math.min(5, Math.max(1, days || 1)) - 1]; }
async function gPost(gk, path, body, mask) {
  const r = await fetch('https://places.googleapis.com/v1/' + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': gk, 'X-Goog-FieldMask': mask },
    body: JSON.stringify(body), signal: AbortSignal.timeout(10000),
  });
  if (!r.ok) throw new Error('구글 장소 ' + r.status);
  const d = await r.json().catch(() => ({}));
  return Array.isArray(d.places) ? d.places : [];
}
function gItem(p) {
  const lat = Number(p.location && p.location.latitude), lng = Number(p.location && p.location.longitude);
  const ph = Array.isArray(p.photos) && p.photos[0] ? p.photos[0] : null;
  const au = ph && Array.isArray(ph.authorAttributions) ? ph.authorAttributions.map((a) => s(a && a.displayName, 40)).filter(Boolean).join(', ') : '';
  return {
    id: /^[\w-]{10,300}$/.test(String(p.id || '')) ? String(p.id) : '',
    title: s(p.displayName && p.displayName.text, 80), type: s(p.primaryTypeDisplayName && p.primaryTypeDisplayName.text, 40),
    addr: s(p.shortFormattedAddress || p.formattedAddress, 120), x: lng, y: lat,
    rating: typeof p.rating === 'number' ? Math.round(p.rating * 10) / 10 : null, count: typeof p.userRatingCount === 'number' ? p.userRatingCount : null,
    about: s(p.editorialSummary && p.editorialSummary.text, 160),
    url: /^https:\/\/(maps\.google\.com|www\.google\.com\/maps)/.test(String(p.googleMapsUri || '')) ? String(p.googleMapsUri) : '',
    _ph: ph && /^places\/[\w-]+\/photos\/[\w-]+$/.test(String(ph.name || '')) ? String(ph.name) : '', by: au,
  };
}
async function gPhoto(gk, name) {
  if (!name) return '';
  try {
    const r = await fetch('https://places.googleapis.com/v1/' + name + '/media?maxWidthPx=400&skipHttpRedirect=true&key=' + encodeURIComponent(gk), { signal: AbortSignal.timeout(8000) });
    if (!r.ok) return '';
    const d = await r.json().catch(() => ({}));
    return /^https:\/\/[\w.-]+\.(googleusercontent|ggpht|google)\.com\//.test(String(d.photoUri || '')) ? String(d.photoUri) : '';
  } catch { return ''; }
}
function gkm(a, b) { const R = 6371, r = Math.PI / 180, dl = (b.y - a.y) * r, dg = (b.x - a.x) * r; const h = Math.sin(dl / 2) ** 2 + Math.cos(a.y * r) * Math.cos(b.y * r) * Math.sin(dg / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }
function nearCircle(c, rad) { return { circle: { center: { latitude: c.y, longitude: c.x }, radius: rad } }; }
async function itinWorld(env, uid, b, p, to, area, dep, ret, nights, nDays) {
  const gk = String(env.GOOGLE_PLACES_KEY || '').trim();
  if (!gk) return json({ error: '해외 장소 검색 설정이 아직 없어요 (GOOGLE_PLACES_KEY)' }, 500);
  const cost = itinWorldCost(env, nDays);
  if (cost > 0 && Number(b.okCost) !== cost) return json({ error: `해외 여행 일정은 ${nDays}일에 ${cost}크레딧이에요. 아직 크레딧은 빠지지 않았어요`, confirm: 'itin_world', cost, days: nDays }, 409);   /* v929 */
  let job = null;
  try { job = await spend(env, uid, cost, '[해외 여행 일정] ' + to); } catch (e) { return json({ error: String((e && e.message) || e).slice(0, 200) }, 500); }
  if (job === false) return json({ error: '크레딧이 부족합니다', need: cost }, 402);
  const fail = async (msg, st) => { await refund(env, job); return json({ error: msg + ' · 크레딧은 돌려드렸어요', refunded: true }, st || 500); };
  try {
    /* 1) 여행지 위치 · 나라 */
    const g = await gPost(gk, 'places:searchText', { textQuery: area || to, languageCode: 'ko', maxResultCount: 1 }, 'places.location,places.addressComponents,places.displayName');
    const g0 = g[0];
    const c = g0 && g0.location ? { x: Number(g0.location.longitude), y: Number(g0.location.latitude) } : null;
    if (!c || !isFinite(c.x) || !isFinite(c.y)) return fail('"' + (area || to) + '" 위치를 찾지 못했어요', 404);
    const comp = Array.isArray(g0.addressComponents) ? g0.addressComponents : [];
    const ctry = comp.find((x) => Array.isArray(x.types) && x.types.includes('country'));
    const cc = String((ctry && ctry.shortText) || '').toUpperCase();
    const cityC = comp.find((x) => Array.isArray(x.types) && (x.types.includes('locality') || x.types.includes('administrative_area_level_1')));
    if (nwBlock.has(cc)) return fail('이 나라는 coverfo 가 서비스하지 않아요', 403);
    if (cc === 'KR') return fail('한국 여행은 관광공사 정보로 짜요 — 날짜·장소를 확인해 주세요', 400);
    /* 2) 가볼 곳 (구글 인기순 20곳) */
    const spots = (await gPost(gk, 'places:searchNearby', { includedTypes: ['tourist_attraction'], maxResultCount: 20, rankPreference: 'POPULARITY', languageCode: 'ko', locationRestriction: nearCircle(c, 15000) }, GF))
      .map(gItem).filter((x) => x.title && x.url && isFinite(x.x) && isFinite(x.y));
    if (spots.length < 3) return fail('이 지역의 가볼 곳 정보가 적어서 일정을 짜지 못했어요', 404);
    /* 3) 날짜별로 묶기 (거리 계산): 인기 1등부터 씨앗 → 가까운 곳을 붙임 · 첫날 3곳(도착 뒤) · 중간 3곳 · 마지막 날 2곳 */
    const per = (i) => (nDays === 1 ? 4 : i === nDays - 1 ? 2 : 3);
    const SL = (i, n) => (nDays === 1 ? ['오전', '점심 무렵', '오후', '저녁'] : i === 0 ? ['점심 무렵', '오후', '저녁'] : i === nDays - 1 ? ['오전', '점심 무렵'] : ['오전', '점심 무렵', '오후']).slice(0, n);
    const pool = spots.slice(), days = [];
    for (let i = 0; i < nDays && pool.length; i++) {
      const seed = pool.shift(), grp = [seed];
      while (grp.length < per(i) && pool.length) {
        let bi = -1, bd = 1e9;
        pool.forEach((q, k) => { const d = Math.min(...grp.map((x) => gkm(x, q))); if (d < bd) { bd = d; bi = k; } });
        if (bi < 0 || bd > 25) break;
        grp.push(pool.splice(bi, 1)[0]);
      }
      /* 순서: 가까운 곳 차례로 */
      const ord = [grp.shift()];
      while (grp.length) { let bi = 0, bd = 1e9; grp.forEach((q, k) => { const d = gkm(ord[ord.length - 1], q); if (d < bd) { bd = d; bi = k; } }); ord.push(grp.splice(bi, 1)[0]); }
      const sl = SL(i, ord.length);
      ord.forEach((x, k) => { x.slot = sl[k] || ''; });
      days.push({ d: addDays(dep, i), title: ord.slice(0, 2).map((x) => x.title).join('·').slice(0, 30), stops: ord });
    }
    const all = [].concat(...days.map((d) => d.stops));
    /* 4) 근처 맛집: 날마다 그날 장소들 가운데에서 구글 인기 음식점 → 장소마다 2km 안 가까운 2곳 (겹치지 않게) */
    const used = new Set();
    await Promise.all(days.map(async (d) => {
      const m = { x: d.stops.reduce((a, x) => a + x.x, 0) / d.stops.length, y: d.stops.reduce((a, x) => a + x.y, 0) / d.stops.length };
      let fs = [];
      try { fs = (await gPost(gk, 'places:searchNearby', { includedTypes: ['restaurant'], maxResultCount: 15, rankPreference: 'POPULARITY', languageCode: 'ko', locationRestriction: nearCircle(m, 3000) }, GF)).map(gItem).filter((x) => x.title && x.url && isFinite(x.x)); } catch {}
      d._fs = fs;
    }));
    days.forEach((d) => d.stops.forEach((x) => {
      x.eat = (d._fs || []).filter((f) => !used.has(f.id)).map((f) => Object.assign({}, f, { km: gkm(x, f) })).filter((f) => f.km <= 2).sort((a, z) => a.km - z.km).slice(0, 2)
        .map((f) => { used.add(f.id); f.km = Math.round(f.km * 10) / 10; return f; });
      delete d._fs;
    }));
    /* 5) 숙소: 가볼 곳들 가운데에서 구글 인기 숙소 4곳 (자고 오는 여행만) */
    const mid = { x: all.reduce((a, x) => a + x.x, 0) / all.length, y: all.reduce((a, x) => a + x.y, 0) / all.length };
    let stays = [];
    if (nights) {
      try { stays = (await gPost(gk, 'places:searchNearby', { includedTypes: ['lodging'], maxResultCount: 10, rankPreference: 'POPULARITY', languageCode: 'ko', locationRestriction: nearCircle(mid, 6000) }, GF)).map(gItem).filter((x) => x.title && x.url && isFinite(x.x)).slice(0, 4); } catch {}
      stays.forEach((f) => { f.km = Math.round(gkm(mid, f) * 10) / 10; });
    }
    /* 6) 사진 (구글 · 사진 올린 사람 이름 함께) */
    const ph = [].concat(all, ...all.map((x) => x.eat), stays);
    await Promise.all(ph.map(async (x) => { x.img = await gPhoto(gk, x._ph); if (!x.img) x.by = ''; delete x._ph; }));
    const o = nwOfficial[cc] && nwOfficial[cc][1] ? { t: nwOfficial[cc][0], u: nwOfficial[cc][1] } : null;
    const cityName = String((cityC && (cityC.longText || cityC.shortText)) || '');
    const cy = nwCity.find((x) => x[1] === cc && x[0].test(cityName));
    const links = [];
    if (cy && cy[3]) links.push({ t: cy[2], u: cy[3] });
    if (o) links.push(o);
    await doneJob(env, job);
    return json({ ok: true, g: 1, cc, country: nwCname[cc] || cc, days, stays, links, src: 'Google 지도', cost });
  } catch (e) {
    return fail('일정을 짜지 못했어요 (' + String((e && e.message) || e).slice(0, 120) + ')');
  }
}

/* ───────────── 공통 (hub.js 와 같은 방식) ───────────── */

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}
function anthropicFetch(env, path, init = {}) {
  const headers = new Headers(init.headers || {});
  headers.set('x-api-key', env.ANTHROPIC_API_KEY || '');
  headers.set('anthropic-version', '2023-06-01');
  headers.set('content-type', 'application/json');
  let target = 'https://api.anthropic.com' + path;
  const sbUrl = (env.SUPABASE_URL || '').replace(/\/+$/, '');
  const svc = env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (sbUrl && svc && (env.ENGINE_PROXY || 'on') !== 'off') {
    target = sbUrl + '/functions/v1/anthropic-relay' + path;
    headers.set('Authorization', 'Bearer ' + svc);
    headers.set('apikey', svc);
    headers.set('x-region', env.GOOGLE_PROXY_REGION || 'ap-northeast-2');
  }
  return fetch(target, { ...init, headers });
}
function sb(env) {
  const url = String(env.SUPABASE_URL || '').replace(/\/+$/, '');
  const svc = env.SUPABASE_SERVICE_ROLE_KEY || '';
  return url && svc ? { url, svc } : null;
}
async function userId(request, env) {
  const c = sb(env);
  const token = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!c || !token) return '';
  if (token.startsWith('sd1.')) return checkDevice(env, token);
  try {
    const r = await fetch(c.url + '/auth/v1/user', { headers: { apikey: c.svc, Authorization: 'Bearer ' + token } });
    if (!r.ok) return '';
    const u = await r.json();
    return u && u.id ? String(u.id) : '';
  } catch { return ''; }
}
async function checkDevice(env, token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return '';
    const base = env.SUPABASE_SERVICE_ROLE_KEY || '';
    if (!base) return '';
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode('coverfo-sori-device:' + base), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify('HMAC', k, fromB64u(parts[2]), new TextEncoder().encode('sd1.' + parts[1]));
    if (!ok) return '';
    const p = JSON.parse(new TextDecoder().decode(fromB64u(parts[1])));
    if (!p || !p.u || !(p.e > Date.now())) return '';
    return String(p.u);
  } catch { return ''; }
}
function fromB64u(v) {
  v = String(v).replace(/-/g, '+').replace(/_/g, '/'); while (v.length % 4) v += '=';
  return Uint8Array.from(atob(v), (c) => c.charCodeAt(0));
}
async function rpc(c, name, args) {
  const r = await fetch(c.url + '/rest/v1/rpc/' + name, {
    method: 'POST',
    headers: { apikey: c.svc, Authorization: 'Bearer ' + c.svc, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  const t = await r.text();
  if (!r.ok) throw new Error('rpc ' + name + ' ' + r.status + ': ' + t.slice(0, 200));
  try { return JSON.parse(t); } catch { return t; }
}
/* 크레딧 (hub.js 와 같은 방식): kind 'relay' 가 안 되면 'chat'. 반환 job_id · false(부족) · null(설정 없음) */
async function spend(env, uid, cost, label) {
  const c = sb(env);
  if (!c || !cost) return null;
  for (const kind of ['relay', 'chat']) {
    try {
      const res = await rpc(c, 'cf_spend', { p_user: uid, p_cost: cost, p_kind: kind, p_prompt: label });
      if (res && res.ok) return res.job_id != null ? res.job_id : null;
      return false;
    } catch {}
  }
  throw new Error('크레딧 처리 실패');
}
async function refund(env, job) {
  const c = sb(env);
  if (c && job != null && job !== false) await rpc(c, 'cf_refund', { p_job: job }).catch(() => {});
}
async function doneJob(env, job) {
  const c = sb(env);
  if (!c || job == null || job === false) return;
  await fetch(c.url + '/rest/v1/cf_jobs?id=eq.' + encodeURIComponent(job), {
    method: 'PATCH',
    headers: { apikey: c.svc, Authorization: 'Bearer ' + c.svc, 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'done', updated_at: new Date().toISOString() }),
  }).catch(() => {});
}
