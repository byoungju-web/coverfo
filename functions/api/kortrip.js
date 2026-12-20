// functions/api/kortrip.js — coverfo ✈️ 포도야 한국 여행 비서 (v645) · 외국인이 한국에 올 때
// © 2026 coverfo All Rights Reserved
//
// POST /api/kortrip   (Authorization: Bearer coverfo 로그인 키)
//   { q, trip:{home, air, dep, ret, hotel, people, lang}, stage, hist:[{r:'u'|'a', t}], img?: dataURL(jpeg), loc?: {lat,lng} }
//   → { ok, say, text, show:{ko,rom,tr}, routes:[], places:[], costs:[], checks:[], maps:[], next, warn, sources:[{title,url,site}], cost }
//
// · /api/abroad(🧳 해외여행 — 한국 → 해외)의 반대 방향: 외국인이 자기 나라 공항 → 한국 입국심사 → 공항에서 호텔 → 호텔 주변 → 다른 곳 여행
//   → 숙소로 돌아오기 → 공항 가는 길 → 출국심사·택스리펀 순서로 묻고 답한다 (단계는 화면이 고름)
// · 답은 사용자가 고른 언어로(trip.lang) · 직원에게 보여 줄 한국어 문장(show)을 함께 준다
// · 최신 정보: 질문마다 Brave 웹 검색 5개를 AI 에게 주고 화면에 '참고한 글'로 보여 준다 (abroad.js 와 같은 방식)
// · 저장하지 않는다: 여행 정보·대화는 이 기기(localStorage)에만. 서버는 답만 만들고 버린다
// · 크레딧: 질문 1번 0.5 · 사진 질문 1 (abroad.js 와 같은 cf_tr_take · cf_spend 방식 그대로) · AI 가 실패하면 돌려준다
// · 카카오 장소 정보는 쓰지 않는다 (장소는 AI·검색 · 지도는 화면이 공개 링크로 엶)
// · 결제·예약은 하지 않는다. 여권번호 등 개인정보는 묻지 않는다

import { withFallback } from './ai-router.js';   // v789 🔀 AI 라우터 — 원래 AI 가 실패하면 다른 AI 로 자동 전환 (화면 그대로)
const COST_Q = 5;       // 0.5 크레딧
const COST_IMG = 10;    // 1 크레딧
const IMG_MAX = 700000; // dataURL 글자 수 (화면이 1024px jpeg 로 줄여 보냄)
const STAGES = {
  depart: 'Departure from the home-country airport (passport, visa / K-ETA / arrival card rules for Korea, check-in, what to pack)',
  arrive: 'Arrival in Korea (immigration, baggage, customs, SIM/eSIM, money exchange, T-money transit card)',
  hotel: 'Airport to hotel (airport railroad, airport limousine bus, subway, taxi — compare time and fare)',
  near: 'Hotel check-in and nearby (luggage storage, nearby food, convenience stores, places to walk)',
  trip: 'Day trip to other areas (how to get there from the hotel, what to see, how long to stay)',
  back: 'Back to the hotel (night transport, last subway, taxi, safety)',
  toair: 'Hotel to the airport (how early to leave, which terminal, transport options)',
  leave: 'Departing Korea (check-in, tax refund, departure immigration, duty-free, boarding)',
};
const LANG = { en: 'English', ja: 'Japanese', zh: 'Simplified Chinese', 'zh-TW': 'Traditional Chinese', vi: 'Vietnamese', th: 'Thai', id: 'Indonesian', fr: 'French', es: 'Spanish', ko: 'Korean' };
const AIRPORT = { ICN: 'Incheon International Airport', GMP: 'Gimpo International Airport', PUS: 'Gimhae International Airport (Busan)', CJU: 'Jeju International Airport', TAE: 'Daegu International Airport', CJJ: 'Cheongju International Airport' };

export async function onRequestPost(context) {
  const env = context.env || {};
  const c = sb(env);
  if (!c) return json({ error: 'Supabase 설정이 없습니다' }, 500);
  let b = {};
  try { b = await context.request.json(); } catch { return json({ error: 'Bad request · 잘못된 요청입니다' }, 400); }
  const user = await getUser(c, context.request);
  if (!user) return json({ error: 'Please log in to coverfo · 로그인이 필요합니다', login: true }, 401);

  const q = clean(b.q, 300);
  const img = typeof b.img === 'string' && b.img.length <= IMG_MAX && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(b.img) ? b.img : '';
  if (!q && !img) return json({ error: 'Ask a question · 무엇이 궁금한지 말해 주세요' });
  if (b.img && !img) return json({ error: 'The photo could not be read — please take it again · 사진을 읽을 수 없어요' });
  const t = b.trip || {};
  const trip = {
    home: clean(t.home, 40), air: AIRPORT[t.air] ? t.air : '',   /* v738 공항을 안 정했으면 비워 둠 (인천으로 넘겨짚지 않음) */
    dep: day(t.dep), ret: day(t.ret), hotel: clean(t.hotel, 80),
    people: Math.min(20, Math.max(0, parseInt(t.people, 10) || 0)), lang: LANG[t.lang] ? t.lang : 'en',
  };
  const stage = STAGES[b.stage] ? b.stage : '';
  const hist = (Array.isArray(b.hist) ? b.hist : []).slice(-6).map((h) => ({ role: h && h.r === 'a' ? 'assistant' : 'user', content: clean(h && h.t, 600) })).filter((h) => h.content);
  let loc = null;
  if (b.loc && isFinite(+b.loc.lat) && isFinite(+b.loc.lng) && Math.abs(+b.loc.lat) <= 90 && Math.abs(+b.loc.lng) <= 180) loc = { lat: (+b.loc.lat).toFixed(5), lng: (+b.loc.lng).toFixed(5) };

  const tenths = img ? COST_IMG : COST_Q;
  const paid = await charge(env, user.id, tenths, '[한국 여행 비서] ' + (q || '사진 질문').slice(0, 40)).catch(() => ({ ok: false }));
  if (!paid.ok) return json({ error: `Not enough credits (${tenths / 10} per question) · 크레딧이 부족합니다`, needCredit: true });
  try {
    /* 최신 정보 — 사진만 온 질문은 검색하지 않음 */
    const sq = q ? (/korea|한국|서울|seoul|busan|부산|jeju|제주/i.test(q) ? '' : 'Korea ') + q : '';
    const found = sq ? await webSearch(env, sq) : [];
    const sys = system(trip, stage, loc, found);
    const user1 = (q || 'What is in this photo and what should I do?') + (loc ? `\n(my current location: ${loc.lat},${loc.lng})` : '');
    const o = await ai(env, sys, hist, user1, img);
    const out = shape(o, found);
    out.cost = tenths / 10;
    return json(out);
  } catch (e) {
    await rpc(c, 'cf_tr_add', { p_user: user.id, p_add: tenths }).catch(() => {});
    return json({ error: 'Could not make an answer — credits refunded · 답을 만들지 못했어요 · 크레딧은 돌려드렸어요' }, 500);
  }
}

function system(trip, stage, loc, found) {
  const now = new Date(Date.now() + 9 * 36e5);
  const lang = LANG[trip.lang] || 'English';
  const L = [
    'You are "Podo" (포도야), coverfo\'s Korea travel assistant for FOREIGN visitors coming to South Korea. You walk with them from their home airport, through arrival in Korea, to the hotel, around the city, and back to the airport. Be friendly, short and practical.',
    `Write "say", "text", "tip", "why", "checks", "warn", "label" and "show.tr" in ${lang}. Place names: give the English name and the Korean name, e.g. "Gyeongbokgung Palace (경복궁)".`,
    `Now (Korea time): ${now.toISOString().slice(0, 16).replace('T', ' ')}`,
    `Trip: from ${trip.home || '(unknown country/city)'} · arriving at ${AIRPORT[trip.air] || '(airport not set — use the airport named in the question; if none is named and it matters, say which airport the answer is for)'} · arrive ${trip.dep || '?'} · leave ${trip.ret || '?'} · hotel ${trip.hotel || '(not set)'} · ${trip.people || '?'} people`,
    stage ? `Current step: ${STAGES[stage]}` : '',
    loc ? `The user's current location is given. Answer "from here" questions around it and use "${loc.lat},${loc.lng}" as maps.from.` : '',
    'How to answer:',
    '- Getting somewhere (airport↔hotel, hotel↔sights, back to hotel): put 2-4 REAL options in routes (airport railroad AREX, airport limousine bus, subway, city bus, taxi, KTX, walk) with time and fare in KRW, and say in tip which suits luggage, group size and time of day. Add a maps entry (from, to). If you are not sure of a fare or time, say it is approximate.',
    '- Food, sights, shopping: 3-6 REAL, well-known places in places (English + Korean name). Never invent a restaurant name. If unsure, put a search phrase like "Korean BBQ near Myeongdong" as name.',
    '- Procedures (immigration, customs, tax refund, check-in): ordered steps in checks.',
    '- show: ONE short polite Korean sentence the user can show to staff, a taxi driver or a passer-by for this question (ko), its romanization (rom), and its meaning in the user\'s language (tr). Empty if not useful.',
    '- Entry rules (visa, K-ETA, arrival card), customs limits and tax refund rules change — tell them to check official sites (k-eta.go.kr, visa.go.kr, customs.go.kr) and do not state exemptions you are not sure about.',
    '- Photo: read the sign, menu, ticket or notice, translate it into the user\'s language, and say what to do next.',
    '- Live facts (today\'s timetable, exact price today, last train) — do not guess; say where to check. Prefer the search results below and never contradict them.',
    '- Do not book or pay. Never ask for passport or card numbers. Emergencies: police 112, fire/ambulance 119, Korea Travel Hotline 1330 (24h, interpretation).',
    '- next: the step that should come after this question (depart·arrive·hotel·near·trip·back·toair·leave, or empty).',
    found.length ? 'Search results (recent, for reference):\n' + found.map((x, i) => `[${i + 1}] ${x.title} — ${x.desc} (${x.site})`).join('\n') : '',
    'Reply with ONE JSON object only: {"say":"1-2 sentence summary to read aloud","text":"detailed answer (line breaks and • bullets ok, under 700 characters)","show":{"ko":"","rom":"","tr":""},"routes":[{"mode":"taxi|bus|train|subway|walk|car|ferry","title":"","time":"","cost":"","tip":""}],"places":[{"name":"","area":"","why":"","kind":"food|sight|shop|etc"}],"costs":[{"item":"","amount":"","krw":""}],"checks":[""],"maps":[{"label":"","from":"","to":"","mode":"transit|driving|walking"}],"next":"","warn":""}  (empty arrays / strings when not relevant)',
  ];
  return L.filter(Boolean).join('\n');
}

/* AI 결과를 화면이 그릴 수 있는 모양으로 (길이·개수 제한 · 이상한 값 버림) */
function shape(o, found) {
  const s = (v, n) => clean(v, n);
  const MODES = ['taxi', 'bus', 'train', 'subway', 'walk', 'car', 'ferry'];
  const routes = arr(o.routes, 4).map((r) => ({ mode: MODES.includes(r.mode) ? r.mode : 'car', title: s(r.title, 60), time: s(r.time, 40), cost: s(r.cost, 60), tip: s(r.tip, 160) })).filter((r) => r.title);
  const places = arr(o.places, 6).map((p) => ({ name: s(p.name, 80), area: s(p.area, 60), why: s(p.why, 140), kind: ['food', 'sight', 'shop', 'etc'].includes(p.kind) ? p.kind : 'etc' })).filter((p) => p.name);
  const costs = arr(o.costs, 10).map((x) => ({ item: s(x.item, 40), amount: s(x.amount, 40), krw: s(x.krw, 40) })).filter((x) => x.item);
  const checks = arr(o.checks, 10).map((x) => s(typeof x === 'string' ? x : (x && x.t) || '', 140)).filter(Boolean);
  const maps = arr(o.maps, 3).map((m) => ({ label: s(m.label, 50), from: s(m.from, 120), to: s(m.to, 120), mode: ['transit', 'driving', 'walking'].includes(m.mode) ? m.mode : 'transit' })).filter((m) => m.to);
  const next = STAGES[o.next] ? o.next : '';
  const sh = o.show && typeof o.show === 'object' ? o.show : {};
  const show = { ko: s(sh.ko, 120), rom: s(sh.rom, 160), tr: s(sh.tr, 160) };
  return { ok: true, show: show.ko ? show : null, say: s(o.say, 200), text: String(o.text == null ? '' : o.text).replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, 1500), routes, places, costs, checks, maps, next, warn: s(o.warn, 160), sources: found.slice(0, 5) };
}
function arr(v, n) { return (Array.isArray(v) ? v : []).filter((x) => x && typeof x === 'object' || typeof x === 'string').slice(0, n); }

/* ── 웹 검색 (Brave · talk-live.js webSearch 와 같은 주소·머리표) ── 무료 · 저장하지 않음 */
async function webSearch(env, q) {
  if (!env.BRAVE_API_KEY) return [];
  const qs = new URLSearchParams({ q: q.slice(0, 150), count: '8', safesearch: 'moderate', text_decorations: 'false', search_lang: 'en', country: 'KR' });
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
      body: JSON.stringify({ model: env.KORTRIP_MODEL || env.ABROAD_MODEL || env.TRANS_MODEL || 'gpt-4o-mini', temperature: 0.4, max_tokens: 1400, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: sys }].concat(hist, [{ role: 'user', content }]) }),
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
