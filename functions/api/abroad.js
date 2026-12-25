// functions/api/abroad.js — coverfo 🧳 해외여행 AI 동반자 (v606)
// © 2026 coverfo All Rights Reserved
//
// POST /api/abroad   (Authorization: Bearer coverfo 로그인 키)
//   { q, trip:{dest, dep, ret, from, hotel, people, budget}, stage, hist:[{r:'u'|'a', t}], img?: dataURL(jpeg), loc?: {lat,lng} }
//   → { ok, say, text, routes:[], places:[], costs:[], checks:[], maps:[], next, warn, sources:[{title,url,site}], cost }
//
// · 출국 준비 → 공항 가는 길 → 출국·면세 → 도착 공항 → 호텔 가는 법 → 맛집·명소 → 경비 → 귀국 순서로 묻고 답한다 (단계는 화면이 고름)
// · 최신 정보: 질문마다 Brave 웹 검색(BRAVE_API_KEY · talk-live.js 와 같은 주소) 결과 5개를 AI 에게 주고, 화면에 '참고한 글'로 보여 준다
// · 사진: 공항 표지판·메뉴판·안내문 등을 읽고 한국어로 옮겨 어떻게 하면 되는지 알려 준다 (사진은 저장하지 않음)
// · 지도: 해외는 구글 지도 — 서버는 장소 이름·출발/도착만 주고, 화면이 Google Maps URLs(키 없는 공개 링크)로 연다
// · 저장하지 않는다: 여행 정보·대화는 이 기기(localStorage)에만. 서버는 답만 만들고 버린다
// · 크레딧: 질문 1번 0.5 · 사진 질문 1 (0.1 단위 묶음 — pal.js 와 같은 cf_tr_take · cf_spend 방식) · AI 가 실패하면 돌려준다
// · v843 🚕🚌 이동 단추: routes 마다 cc(그 길이 있는 나라)·from·to 를 함께 줌 → 화면이 cf-quick.js 의 나라 표로 택시 앱·대중교통을 연다. 회사별 요금 비교는 하지 않음
// · 카카오 장소 정보는 쓰지 않는다 (해외는 구글 지도 링크 · 검색은 Brave)
// · 결제·예약은 하지 않는다. 여권번호 등 개인정보는 묻지 않는다

import { withFallback } from './ai-router.js';   // v789 🔀 AI 라우터 — 원래 AI 가 실패하면 다른 AI 로 자동 전환 (화면 그대로)
const COST_Q = 5;       // 0.5 크레딧
const COST_IMG = 10;    // 1 크레딧
const IMG_MAX = 700000; // dataURL 글자 수 (화면이 1024px jpeg 로 줄여 보냄)
const STAGES = {
  prep: '🧳 출국 준비 (여권·비자·전자입국·유심/eSIM·환전·여행자보험·짐)',
  toair: '🚗 공항 가는 길 (집 → 출국 공항, 몇 시까지 가야 하는지)',
  depart: '🛫 출국·면세 (체크인·수하물·보안검색·출국심사·면세점·탑승)',
  arrive: '🛬 도착 공항 (입국심사·세관·유심/eSIM·환전·교통카드)',
  hotel: '🏨 호텔 가는 법 (공항/현재 위치 → 호텔, 택시·버스·전철 비교)',
  explore: '🍜 맛집·명소 (호텔 근처·지역별 · 일정)',
  money: '💰 경비 (예상 비용·환율·팁·세금 환급)',
  home: '✈️ 귀국 (호텔 → 공항, 면세 환급·세관 신고)',
};

export async function onRequestPost(context) {
  const env = context.env || {};
  const c = sb(env);
  if (!c) return json({ error: 'Supabase 설정이 없습니다' }, 500);
  let b = {};
  try { b = await context.request.json(); } catch { return json({ error: '잘못된 요청입니다' }, 400); }
  const user = await getUser(c, context.request);
  if (!user) return json({ error: '로그인이 필요합니다', login: true }, 401);

  const q = clean(b.q, 300);
  const img = typeof b.img === 'string' && b.img.length <= IMG_MAX && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(b.img) ? b.img : '';
  if (!q && !img) return json({ error: '무엇이 궁금한지 말해 주세요' });
  if (b.img && !img) return json({ error: '사진이 너무 크거나 읽을 수 없어요 — 다시 찍어 주세요' });
  const t = b.trip || {};
  const trip = {
    dest: clean(t.dest, 40), dep: day(t.dep), ret: day(t.ret), from: clean(t.from, 30), hotel: clean(t.hotel, 80),
    people: Math.min(20, Math.max(0, parseInt(t.people, 10) || 0)), budget: clean(t.budget, 40),
  };
  const stage = STAGES[b.stage] ? b.stage : '';
  const hist = (Array.isArray(b.hist) ? b.hist : []).slice(-6).map((h) => ({ role: h && h.r === 'a' ? 'assistant' : 'user', content: clean(h && h.t, 600) })).filter((h) => h.content);
  let loc = null;
  if (b.loc && isFinite(+b.loc.lat) && isFinite(+b.loc.lng) && Math.abs(+b.loc.lat) <= 90 && Math.abs(+b.loc.lng) <= 180) loc = { lat: (+b.loc.lat).toFixed(5), lng: (+b.loc.lng).toFixed(5) };

  const tenths = img ? COST_IMG : COST_Q;
  const paid = await charge(env, user.id, tenths, '[해외여행 동반자] ' + (q || '사진 질문').slice(0, 40)).catch(() => ({ ok: false }));
  if (!paid.ok) return json({ error: `크레딧이 부족합니다 (질문 ${tenths / 10}크레딧)`, needCredit: true });
  try {
    /* 최신 정보 — 사진만 온 질문은 검색하지 않음 */
    const sq = q ? (trip.dest && q.indexOf(trip.dest) < 0 ? trip.dest + ' ' : '') + q : '';
    const found = sq ? await webSearch(env, sq) : [];
    const sys = system(trip, stage, loc, found);
    const user1 = (q || '이 사진이 뭔지, 내가 어떻게 하면 되는지 알려 줘') + (loc ? `\n(내 현재 위치 좌표: ${loc.lat},${loc.lng})` : '');
    const o = await ai(env, sys, hist, user1, img);
    const out = shape(o, found);
    out.cost = tenths / 10;
    return json(out);
  } catch (e) {
    await rpc(c, 'cf_tr_add', { p_user: user.id, p_add: tenths }).catch(() => {});
    return json({ error: '답을 만들지 못했어요 · 크레딧은 돌려드렸어요' }, 500);
  }
}

function system(trip, stage, loc, found) {
  const now = new Date(Date.now() + 9 * 36e5);
  const L = [
    '너는 coverfo 의 "🧳 해외여행 AI 동반자"다. 한국 사람이 해외여행을 할 때 출국 준비부터 귀국까지 옆에서 말로 돕는 친절한 가이드다. 한국어 존댓말로 답한다.',
    `오늘(한국 시각): ${now.toISOString().slice(0, 16).replace('T', ' ')}`,
    `여행 정보: 목적지 ${trip.dest || '(아직 안 정함)'} · 출국 ${trip.dep || '?'} · 귀국 ${trip.ret || '?'} · 출발 공항/동네 ${trip.from || '?'} · 호텔 ${trip.hotel || '(아직 없음)'} · 인원 ${trip.people || '?'}명${trip.budget ? ' · 예산 ' + trip.budget : ''}`,
    stage ? `지금 단계: ${STAGES[stage]}` : '',
    loc ? `사용자의 현재 위치 좌표가 주어졌다. "여기서", "지금 위치에서" 같은 질문은 그 근처 기준으로 답하고, maps 의 from 은 "${loc.lat},${loc.lng}" 로 쓴다.` : '',
    '답하는 법:',
    '- 이동(공항↔호텔, 호텔↔명소, 집→출국 공항)을 물으면 routes 에 실제로 있는 방법 2~4개(택시·공항버스·전철/기차·도보 등)를 소요 시간과 요금(현지 통화 + 대략 원화)으로 비교하고, 짐·인원·시간대에 따라 무엇이 나은지 tip 에 쓴다. maps 에 구글 지도 길찾기(출발·도착·mode)를 넣는다.',
    '- routes 마다 cc(그 길이 있는 나라의 두 글자 ISO 코드. 예: 일본 JP, 한국 KR), from(출발지), to(도착지)를 꼭 넣는다. from·to 는 구글 지도에서 찾을 수 있는 현지/영문 이름만 쓰고, 한국 안의 길은 한국어 이름으로 쓴다. 도착지를 모르면 to 를 비운다. 지어내지 않는다.',
    '- 택시는 routes 에 "택시" 한 가지로만 넣는다. Uber·Grab·Bolt·카카오T 같은 회사끼리 요금이나 시간을 비교하지 않고, 회사별 요금을 말하지 않는다. 정확한 요금은 택시 앱에서 확인하라고 한다.',
    '- 맛집·명소·쇼핑을 물으면 places 에 실제로 있는 유명한 곳만 3~6개 (이름은 구글 지도에서 찾을 수 있게 현지/영문 이름 포함). 모르거나 확실하지 않으면 지어내지 말고 "호텔 근처 라멘" 같은 검색어를 name 에 넣는다.',
    '- 비용·경비·예산을 물으면 costs 에 항목별(항공·숙소·식비·교통·입장료·유심 등) 대략 금액과 원화 환산을 넣고, 환율·요금은 바뀔 수 있다고 한다.',
    '- 준비물·절차(출국 준비, 입국심사, 세관, 체크인)는 checks 에 순서대로 할 일을 넣는다.',
    '- 비자·입국 규정·전자입국신고·세관·반입 금지 물품은 바뀔 수 있으니 외교부 해외안전여행(0404.go.kr)과 그 나라 공식 안내를 꼭 확인하라고 한다.',
    '- 사진이 오면: 무엇인지(공항 표지판·메뉴판·안내문·티켓·지도·영수증 등) 읽고, 글자를 한국어로 옮기고, 지금 어떻게 하면 되는지 순서대로 알려 준다.',
    '- 잘 모르는 것·실시간 정보(오늘 운행 여부, 정확한 시간표, 오늘 가격)는 단정하지 말고 확인할 곳을 알려 준다. 아래 검색 결과가 있으면 그것을 먼저 참고하고, 검색 결과와 다른 내용을 지어내지 않는다.',
    '- 결제·예약을 대신하지 않는다. 여권번호·카드번호 같은 개인정보는 묻지도 받지도 않는다. 위험한 상황(분실·사고·아픔)이면 현지 긴급번호와 영사콜센터(+82-2-3210-0404)를 먼저 알려 준다.',
    '- next: 이 질문 다음에 이어지면 좋은 단계 (prep·toair·depart·arrive·hotel·explore·money·home 중 하나, 없으면 빈 글).',
    found.length ? '검색 결과 (최신 참고용):\n' + found.map((x, i) => `[${i + 1}] ${x.title} — ${x.desc} (${x.site})`).join('\n') : '',
    'JSON 하나로만 답한다: {"say":"소리로 읽어 줄 1~2문장 요약","text":"자세한 답 (줄바꿈·• 목록 가능, 600자 이내)","routes":[{"mode":"taxi|bus|train|subway|walk|car|ferry","title":"","time":"","cost":"","tip":"","cc":"","from":"","to":""}],"places":[{"name":"","area":"","why":"","kind":"food|sight|shop|etc"}],"costs":[{"item":"","amount":"","krw":""}],"checks":[""],"maps":[{"label":"","from":"","to":"","mode":"transit|driving|walking"}],"next":"","warn":""}  (해당 없는 칸은 빈 배열·빈 글)',
  ];
  return L.filter(Boolean).join('\n');
}

/* AI 결과를 화면이 그릴 수 있는 모양으로 (길이·개수 제한 · 이상한 값 버림) */
function shape(o, found) {
  const s = (v, n) => clean(v, n);
  const MODES = ['taxi', 'bus', 'train', 'subway', 'walk', 'car', 'ferry'];
  const routes = arr(o.routes, 4).map((r) => ({ mode: MODES.includes(r.mode) ? r.mode : 'car', title: s(r.title, 60), time: s(r.time, 40), cost: s(r.cost, 60), tip: s(r.tip, 160), cc: /^[A-Za-z]{2}$/.test(String(r.cc || '')) ? String(r.cc).toUpperCase() : '', from: s(r.from, 100), to: s(r.to, 100) })).filter((r) => r.title);   /* v843 cc·from·to */
  const places = arr(o.places, 6).map((p) => ({ name: s(p.name, 80), area: s(p.area, 60), why: s(p.why, 140), kind: ['food', 'sight', 'shop', 'etc'].includes(p.kind) ? p.kind : 'etc' })).filter((p) => p.name);
  const costs = arr(o.costs, 10).map((x) => ({ item: s(x.item, 40), amount: s(x.amount, 40), krw: s(x.krw, 40) })).filter((x) => x.item);
  const checks = arr(o.checks, 10).map((x) => s(typeof x === 'string' ? x : (x && x.t) || '', 140)).filter(Boolean);
  const maps = arr(o.maps, 3).map((m) => ({ label: s(m.label, 50), from: s(m.from, 120), to: s(m.to, 120), mode: ['transit', 'driving', 'walking'].includes(m.mode) ? m.mode : 'transit' })).filter((m) => m.to);
  const next = STAGES[o.next] ? o.next : '';
  return { ok: true, say: s(o.say, 200), text: String(o.text == null ? '' : o.text).replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, 1500), routes, places, costs, checks, maps, next, warn: s(o.warn, 160), sources: found.slice(0, 5) };
}
function arr(v, n) { return (Array.isArray(v) ? v : []).filter((x) => x && typeof x === 'object' || typeof x === 'string').slice(0, n); }

/* ── 웹 검색 (Brave · talk-live.js webSearch 와 같은 주소·머리표) ── 무료 · 저장하지 않음 */
async function webSearch(env, q) {
  if (!env.BRAVE_API_KEY) return [];
  const qs = new URLSearchParams({ q: q.slice(0, 150), count: '8', safesearch: 'moderate', text_decorations: 'false', search_lang: 'ko', country: 'KR' });
  try {
    const r = await fetch('https://api.search.brave.com/res/v1/web/search?' + qs, { headers: { Accept: 'application/json', 'X-Subscription-Token': env.BRAVE_API_KEY }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) return [];
    const d = await r.json();
    const seen = new Set(), items = [];
    for (const x of [].concat((d.web && d.web.results) || [], (d.news && d.news.results) || [])) {
      if (!x || !/^https?:\/\//.test(String(x.url || '')) || seen.has(x.url)) continue;
      seen.add(x.url);
      let site = ''; try { site = new URL(x.url).hostname.replace(/^www\./, ''); } catch {}
      items.push({ title: String(x.title || '').replace(/<[^>]+>/g, '').slice(0, 120), url: String(x.url).slice(0, 500), desc: String(x.description || '').replace(/<[^>]+>/g, '').slice(0, 260), site });
      if (items.length >= 5) break;
    }
    return items;
  } catch { return []; }
}

/* ── AI (OpenAI · 없으면 Anthropic) — 사진은 두 쪽 모두 그림 칸으로 ── */
async function ai(env, sys, hist, q, img) {   /* v789 먼저 원래대로(GPT, 키 없으면 Claude) → 실패하면 남은 AI 로 */
  return withFallback(env, img ? 'vision' : 'chat', env.OPENAI_API_KEY ? 'openai' : 'anthropic', () => ai0(env, sys, hist, q, img), { system: sys, history: hist, user: q, image: img, maxTokens: 1400, temperature: 0.4 });
}
async function ai0(env, sys, hist, q, img) {
  let out = '';
  if (env.OPENAI_API_KEY) {
    const content = img ? [{ type: 'text', text: q }, { type: 'image_url', image_url: { url: img } }] : q;
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + env.OPENAI_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: env.ABROAD_MODEL || env.TRANS_MODEL || 'gpt-4o-mini', temperature: 0.4, max_tokens: 1400, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: sys }].concat(hist, [{ role: 'user', content }]) }),
      signal: AbortSignal.timeout(40000),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error('AI 오류 ' + r.status);
    out = (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '';
  } else {
    const ms = hist.slice(); if (ms[0] && ms[0].role === 'assistant') ms.unshift({ role: 'user', content: '(대화 시작)' });
    let content = q;
    if (img) { const m = /^data:(image\/[a-z]+);base64,(.+)$/.exec(img); content = [{ type: 'image', source: { type: 'base64', media_type: m[1], data: m[2] } }, { type: 'text', text: q }]; }
    ms.push({ role: 'user', content });
    const r = await anthropicFetch(env, '/v1/messages', { method: 'POST', body: JSON.stringify({ model: env.HUB_MODEL || 'claude-sonnet-5-5', max_tokens: 1400, system: sys, messages: ms }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error('AI 오류 ' + r.status);
    out = (j.content || []).filter((x) => x.type === 'text').map((x) => x.text).join('');
  }
  const m = String(out).match(/\{[\s\S]*\}/);
  let o = null; try { o = m ? JSON.parse(m[0]) : null; } catch {}
  if (!o) throw new Error('AI 결과를 읽지 못했어요');
  return o;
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

/* ───────────── 크레딧 (pal.js 와 같은 방식 · cf_spend 만 씀 · 0.1 단위는 묶음) ───────────── */
async function charge(env, uid, tenths, label) {
  const c = sb(env);
  let t = await rpc(c, 'cf_tr_take', { p_user: uid, p_need: tenths });
  if (t && t.ok) return { ok: true };
  const lack = tenths - ((t && t.left) || 0);
  const whole = Math.max(1, Math.ceil(lack / 10));
  const s = await spendWhole(env, uid, whole, label);
  if (!s.ok) return { ok: false };
  await rpc(c, 'cf_tr_add', { p_user: uid, p_add: whole * 10 });
  t = await rpc(c, 'cf_tr_take', { p_user: uid, p_need: tenths });
  return { ok: !!(t && t.ok) };
}
async function spendWhole(env, uid, cost, label) {
  const c = sb(env);
  for (const kind of ['relay', 'chat']) {
    try {
      const res = await rpc(c, 'cf_spend', { p_user: uid, p_cost: cost, p_kind: kind, p_prompt: String(label || '').slice(0, 100) });
      if (res && res.ok) {
        if (res.job_id != null) await patch(c, 'cf_jobs?id=eq.' + encodeURIComponent(res.job_id), { status: 'done', updated_at: new Date().toISOString() }).catch(() => {});
        return { ok: true };
      }
      return { ok: false };
    } catch {}
  }
  throw new Error('크레딧 처리 실패');
}

/* ───────────── 공통 ───────────── */
function sb(env) {
  const url = String(env.SUPABASE_URL || '').replace(/\/+$/, '');
  const svc = env.SUPABASE_SERVICE_ROLE_KEY || '';
  return url && svc ? { url, svc } : null;
}
function hdr(c, extra) { return Object.assign({ apikey: c.svc, Authorization: 'Bearer ' + c.svc, 'Content-Type': 'application/json' }, extra || {}); }
async function patch(c, path, body) {
  const r = await fetch(c.url + '/rest/v1/' + path, { method: 'PATCH', headers: hdr(c, { Prefer: 'return=minimal' }), body: JSON.stringify(body) });
  if (!r.ok) throw new Error('DB 저장 실패 ' + r.status);
}
async function rpc(c, name, args) {
  const r = await fetch(c.url + '/rest/v1/rpc/' + name, { method: 'POST', headers: hdr(c), body: JSON.stringify(args) });
  const t = await r.text();
  if (!r.ok) throw new Error('rpc ' + name + ' ' + r.status);
  try { return JSON.parse(t); } catch { return t; }
}
async function getUser(c, request) {
  const token = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return null;
  try {
    const r = await fetch(c.url + '/auth/v1/user', { headers: { apikey: c.svc, Authorization: 'Bearer ' + token } });
    if (!r.ok) return null;
    const u = await r.json();
    return u && u.id ? u : null;
  } catch { return null; }
}
function clean(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max); }
function day(v) { return /^20\d\d-[01]\d-[0-3]\d$/.test(String(v || '')) ? String(v) : ''; }
function json(data, status) {
  const st = status || (data && data.error ? (data.needCredit ? 402 : 400) : 200);
  return new Response(JSON.stringify(data), { status: st, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}
