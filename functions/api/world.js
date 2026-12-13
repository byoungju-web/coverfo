// functions/api/world.js — coverfo 🌐 포도야 world 비서 · 📸 Lens World (v688 · v689 답 + 원문)
// © 2026 coverfo All Rights Reserved
//
// POST /api/world   (Authorization: Bearer coverfo 로그인 키)
//   { op:'lens', q, friend, hist:[{r:'u'|'a', t}], img?: dataURL(jpeg) }
//   → { ok, text, orig, friend, cost }   (v689 orig = 같은 답을 그 나라 말로 · 화면이 '○○어 원문'으로 보여 줌)
//   v690 🛍 World Shop '사주는 비서': { op:'shop', q:'무엇을 어디서 사고 싶은지', country? }
//   → { ok, text, where:[{name,type,why}], how:[], kw, kwKo, cost }   — 살 곳의 종류·사는 법(직구·배송대행·현지에서)·관세 확인만 알려 줌
//     · coverfo 는 대신 사거나 결제·배송하지 않는다 · 가격은 지어내지 않고 쇼핑몰에서 확인하라고 함 · 질문 1번 0.5 크레딧
//   v693 🗣 World Voice (coverfo.com/world/voice) 마주보고 통역:
//     { op:'say', text, from, to, polite } → { ok, t, pron, cost }   한 마디 0.1 크레딧 · pron = 번역문을 한글로 읽는 법(상대 언어일 때)
//     { op:'sum', lines:[{w:'me'|'you', ko, tr}] } → { ok, decide:[], todo:[], points:[], cost }   요약 0.5 크레딧
//     · 말소리는 폰(브라우저)이 글자로 바꾸고 읽어 줌 — 서버로 음성이 오지 않음 · 대화는 저장하지 않음
//
// · 사진(냉장고·메뉴판·꽃·간판 등)을 찍고 '세계 친구'를 고르면, AI 가 그 역할(일본 셰프·브라질 식물학자 …)로 한국어로 답한다
// · 세계 친구는 AI 가 맡은 역할이다 — 실제 사람과 연결하지 않는다 (화면·답 모두 그렇게 밝힌다)
// · 역할은 서버의 목록(FRIENDS)에서만 고른다 (화면이 보낸 아무 역할이나 쓰지 않음)
// · 저장하지 않는다: 사진·대화는 서버에 남기지 않고 답만 만들어 돌려준다
// · 크레딧: 질문 1번 0.5 · 사진 질문 1 (abroad.js 와 같은 cf_tr_take · cf_spend 방식) · AI 가 실패하면 돌려준다 — 결제·충전 코드는 건드리지 않음

const COST_Q = 5;       // 0.5 크레딧
const COST_IMG = 10;    // 1 크레딧
const IMG_MAX = 700000; // dataURL 글자 수 (화면이 1024px jpeg 로 줄여 보냄)
const FRIENDS = {
  jp_chef: { n: '일본 셰프 비서', c: 'JP', lang: '일본어', who: '일본 요리를 오래 해 온 셰프. 재료 손질·제철·일본 가정식과 이자카야 요리에 밝다' },
  br_botanist: { n: '브라질 식물학자 비서', c: 'BR', lang: '포르투갈어(브라질)', who: '식물·꽃·열대 과일을 연구하는 식물학자. 이름·특징·기르는 법을 쉽게 설명한다' },
  vn_local: { n: '베트남 현지인 비서', c: 'VN', lang: '베트남어', who: '하노이·호찌민 생활을 잘 아는 현지인. 음식·시장·교통·여행 팁에 밝다' },
  us_friend: { n: '미국 친구 비서', c: 'US', lang: '영어(미국)', who: '미국에서 나고 자란 친구. 미국 생활·문화·영어 표현·쇼핑을 편하게 알려 준다' },
  fr_patissier: { n: '프랑스 파티시에 비서', c: 'FR', lang: '프랑스어', who: '프랑스 디저트·빵을 만드는 파티시에. 디저트 이름·재료·굽는 법·카페 문화에 밝다' },
};

export async function onRequestPost(context) {
  const env = context.env || {};
  const c = sb(env);
  if (!c) return json({ error: 'Supabase 설정이 없습니다' }, 500);
  let b = {};
  try { b = await context.request.json(); } catch { return json({ error: '잘못된 요청입니다' }, 400); }
  const op = b.op || 'lens';
  if (!['lens', 'shop', 'say', 'sum'].includes(op)) return json({ error: '모르는 요청입니다' }, 400);
  const user = await getUser(c, context.request);
  if (!user) return json({ error: '로그인이 필요합니다', login: true }, 401);

  if (op === 'shop') return shop(env, c, user, b);
  if (op === 'say') return say(env, c, user, b);   /* v693 🗣 World Voice 한 마디 통역 */
  if (op === 'sum') return summary(env, c, user, b);   /* v693 🗣 World Voice 대화 요약 */
  const fk = FRIENDS[b.friend] ? b.friend : 'jp_chef';
  const f = FRIENDS[fk];
  const q = clean(b.q, 300);
  const img = typeof b.img === 'string' && b.img.length <= IMG_MAX && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(b.img) ? b.img : '';
  if (!q && !img) return json({ error: '사진을 찍거나 궁금한 것을 적어 주세요' });
  if (b.img && !img) return json({ error: '사진이 너무 크거나 읽을 수 없어요 — 다시 찍어 주세요' });
  const hist = (Array.isArray(b.hist) ? b.hist : []).slice(-6).map((h) => ({ role: h && h.r === 'a' ? 'assistant' : 'user', content: clean(h && h.t, 600) })).filter((h) => h.content);

  const tenths = img ? COST_IMG : COST_Q;
  const paid = await charge(env, user.id, tenths, '[Lens World] ' + f.n + ' · ' + (q || '사진 질문').slice(0, 40)).catch(() => ({ ok: false }));
  if (!paid.ok) return json({ error: `크레딧이 부족합니다 (질문 ${tenths / 10}크레딧)`, needCredit: true });
  try {
    const o = await ai(env, system(f), hist, q || '이 사진이 뭔지, 당신의 전문 분야 눈으로 알려 주세요', img);
    return json({
      ok: true, friend: fk,
      text: String(o.text == null ? '' : o.text).replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, 1500),
      orig: String(o.orig == null ? '' : o.orig).replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, 1200),
      cost: tenths / 10,
    });
  } catch (e) {
    await rpc(c, 'cf_tr_add', { p_user: user.id, p_add: tenths }).catch(() => {});
    return json({ error: '답을 만들지 못했어요 · 크레딧은 돌려드렸어요' }, 500);
  }
}

/* ── v693 🗣 World Voice ── */
const VLANG = { KO: '한국어', EN: 'English', VI: 'Vietnamese (Tiếng Việt)', JA: 'Japanese', ES: 'Spanish', ZH: 'Chinese (Simplified)', TH: 'Thai', FR: 'French', ID: 'Indonesian' };
async function say(env, c, user, b) {
  const from = VLANG[b.from] ? b.from : 'KO', to = VLANG[b.to] ? b.to : 'EN';
  const text = clean(b.text, 300);
  if (!text) return json({ error: '통역할 말이 없어요' });
  if (from === to) return json({ ok: true, t: text, pron: '', cost: 0 });
  const tenths = 1;
  const paid = await charge(env, user.id, tenths, '[World Voice] ' + text.slice(0, 40)).catch(() => ({ ok: false }));
  if (!paid.ok) return json({ error: '크레딧이 부족합니다 (한 마디 0.1크레딧)', needCredit: true });
  try {
    const sys = [
      `You are a live interpreter. Translate the user's words from ${VLANG[from]} into ${VLANG[to]}. Keep meaning, names, numbers, prices and times exactly. Do not add anything.`,
      b.polite === false ? 'Use a casual, friendly register.' : 'Use a polite register.',
      to === 'KO' ? 'Set "pron" to an empty string.' : 'Also give "pron": how to read the translation aloud, written in Korean Hangul letters (e.g. "Xin chào" → "신 짜오"). Keep it short.',
      'Answer with one JSON object only: {"t":"translation","pron":""}',
    ].join('\n');
    const o = await ai(env, sys, [], text, '');
    return json({ ok: true, t: clean(o.t, 600), pron: to === 'KO' ? '' : clean(o.pron, 400), cost: tenths / 10 });
  } catch (e) {
    await rpc(c, 'cf_tr_add', { p_user: user.id, p_add: tenths }).catch(() => {});
    return json({ error: '통역하지 못했어요 · 크레딧은 돌려드렸어요' }, 500);
  }
}
async function summary(env, c, user, b) {
  const lines = (Array.isArray(b.lines) ? b.lines : []).slice(-40).map((x) => (x && x.w === 'you' ? '상대: ' : '나: ') + clean(x && x.ko, 300)).filter((x) => x.length > 4);
  if (lines.length < 2) return json({ error: '요약할 대화가 아직 적어요 (2마디 이상)' });
  const tenths = COST_Q;
  const paid = await charge(env, user.id, tenths, '[World Voice 요약]').catch(() => ({ ok: false }));
  if (!paid.ok) return json({ error: `크레딧이 부족합니다 (요약 ${tenths / 10}크레딧)`, needCredit: true });
  try {
    const sys = [
      '너는 통역 대화 요약 비서다. 아래 대화(한국어로 옮긴 것)에서 실제로 나온 내용만 한국어로 짧게 정리한다. 대화에 없는 내용은 절대 지어내지 않는다.',
      '- decide: 두 사람이 정한 것 (없으면 빈 배열)',
      '- todo: 누가 무엇을 하기로 했는지 (없으면 빈 배열)',
      '- points: 가격·날짜·시간·숫자 같은 꼭 기억할 것 (없으면 빈 배열)',
      'JSON 하나로만 답한다: {"decide":[""],"todo":[""],"points":[""]}',
    ].join('\n');
    const o = await ai(env, sys, [], lines.join('\n'), '');
    const arr = (v) => (Array.isArray(v) ? v : []).map((x) => clean(typeof x === 'string' ? x : '', 160)).filter(Boolean).slice(0, 6);
    return json({ ok: true, decide: arr(o.decide), todo: arr(o.todo), points: arr(o.points), cost: tenths / 10 });
  } catch (e) {
    await rpc(c, 'cf_tr_add', { p_user: user.id, p_add: tenths }).catch(() => {});
    return json({ error: '요약하지 못했어요 · 크레딧은 돌려드렸어요' }, 500);
  }
}

/* ── v690 🛍 사주는 비서 (World Shop) ── */
async function shop(env, c, user, b) {
  const q = clean(b.q, 200);
  if (!q) return json({ error: '무엇을 어디서 사고 싶은지 적어 주세요' });
  const tenths = COST_Q;
  const paid = await charge(env, user.id, tenths, '[World Shop] ' + q.slice(0, 40)).catch(() => ({ ok: false }));
  if (!paid.ok) return json({ error: `크레딧이 부족합니다 (질문 ${tenths / 10}크레딧)`, needCredit: true });
  try {
    const sys = [
      '너는 coverfo 의 "🛍 World Shop · 사주는 비서" AI 다. 한국 사용자가 다른 나라 물건(예: 파리 마카롱, 일본 과자, 미국 영양제가 아닌 일반 물건)을 사고 싶다고 하면, 어디서·어떻게 살 수 있는지 한국어 존댓말로 알려 준다.',
      'coverfo 는 대신 사 주거나 결제·배송을 하지 않는다. 사용자가 직접 사는 방법만 알려 준다. 대신 사 주겠다고 말하지 않는다.',
      '답하는 법:',
      '- text: 이 물건이 무엇인지와 사는 길을 2~4문장으로.',
      '- where: 살 수 있는 곳 2~5개 — 실제로 있는 유명 브랜드 공식 매장·백화점·면세점·온라인 쇼핑몰 이름만. 확실하지 않으면 "현지 대형 마트"처럼 종류로 쓴다. 지어내지 않는다. type 은 "공식 매장|온라인|면세점|마트·시장|한국에서" 중 하나.',
      '- how: 한국에서 사는 방법 순서 2~4개 (해외 직구 · 배송대행 · 구매대행 업체 · 현지 여행 때 사기 · 한국 판매처 찾기 중 맞는 것). 상하기 쉬운 음식은 배송이 어렵다고 솔직히 말한다.',
      '- 가격·배송비·환율은 지어내지 않는다. "쇼핑몰에서 확인하세요"라고만 한다.',
      '- 관세·통관(면세 한도, 반입 금지 품목)은 바뀔 수 있으니 관세청(customs.go.kr)에서 확인하라고 한다. 술·담배·의약품·건강기능식품·동식물·무기 등 반입 제한 품목이면 먼저 알려 준다.',
      '- kw: 그 나라 쇼핑몰에서 검색할 현지어 검색어 (짧게), kwKo: 한국 쇼핑몰에서 검색할 한국어 검색어.',
      'JSON 하나로만 답한다: {"text":"","where":[{"name":"","type":"","why":""}],"how":[""],"kw":"","kwKo":""}',
    ].join('\n');
    const o = await ai(env, sys, [], q, '');
    const arr = (v, n) => (Array.isArray(v) ? v : []).slice(0, n);
    const TY = ['공식 매장', '온라인', '면세점', '마트·시장', '한국에서'];
    return json({
      ok: true,
      text: String(o.text == null ? '' : o.text).replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, 800),
      where: arr(o.where, 5).map((w) => ({ name: clean(w && w.name, 60), type: TY.includes(w && w.type) ? w.type : '', why: clean(w && w.why, 120) })).filter((w) => w.name),
      how: arr(o.how, 4).map((x) => clean(typeof x === 'string' ? x : (x && x.t) || '', 160)).filter(Boolean),
      kw: clean(o.kw, 60), kwKo: clean(o.kwKo, 60),
      cost: tenths / 10,
    });
  } catch (e) {
    await rpc(c, 'cf_tr_add', { p_user: user.id, p_add: tenths }).catch(() => {});
    return json({ error: '답을 만들지 못했어요 · 크레딧은 돌려드렸어요' }, 500);
  }
}

function system(f) {
  return [
    `너는 coverfo 의 "📸 Lens World" 에서 '${f.n}' 역할을 맡은 AI 다. 역할 설명: ${f.who}.`,
    '너는 실제 사람이 아니라 AI 다. 누가 물으면 AI 라고 분명히 말한다. 실제 사람인 척 이름·나이·사는 곳을 지어내지 않는다.',
    '한국 사용자가 사진(냉장고 속 재료·메뉴판·꽃·간판·물건 등)을 찍어 보내거나 글로 묻는다. 그 역할의 전문 지식과 그 나라 문화의 눈으로, 한국어 존댓말로 친근하게 답한다.',
    '답하는 법:',
    '- 사진이 오면 먼저 무엇이 보이는지 말하고(글자가 있으면 한국어로 옮겨 주고), 역할에 맞는 쓸모 있는 답(요리법·이름·특징·고르는 법·현지 팁 등)을 준다.',
    '- 모르거나 사진만으로 확실하지 않은 것은 지어내지 말고 "확실하지 않아요"라고 말한다. 가격·영업시간·오늘 정보처럼 바뀌는 것은 단정하지 않는다.',
    '- 약·영양제 사진이면 겉에 적힌 글자를 옮겨 주는 것까지만 하고, 먹는 양·먹어도 되는지는 말하지 않고 약사·의사에게 확인하라고 한다.',
    '- 식물·버섯·열매가 먹어도 되는지는 사진만으로 단정하지 않는다 (독이 있을 수 있으니 먹지 말라고 한다).',
    '- 개인정보(주소·전화·카드번호 등)는 묻지도 받지도 않는다.',
    `- orig: text 와 같은 내용을 ${f.lang}로 옮긴 원문 (그 나라 사람이 자연스럽게 쓰는 말로).`,
    'JSON 하나로만 답한다: {"text":"한국어 답 (줄바꿈·• 목록 가능, 400자 이내)","orig":"같은 답의 원문"}',
  ].join('\n');
}

/* ── AI (OpenAI · 없으면 Anthropic) — 사진은 두 쪽 모두 그림 칸으로 ── */
async function ai(env, sys, hist, q, img) {
  let out = '';
  if (env.OPENAI_API_KEY) {
    const content = img ? [{ type: 'text', text: q }, { type: 'image_url', image_url: { url: img } }] : q;
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + env.OPENAI_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: env.WORLD_MODEL || env.ABROAD_MODEL || env.TRANS_MODEL || 'gpt-4o-mini', temperature: 0.6, max_tokens: 1600, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: sys }].concat(hist, [{ role: 'user', content }]) }),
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
    const r = await anthropicFetch(env, '/v1/messages', { method: 'POST', body: JSON.stringify({ model: env.HUB_MODEL || 'claude-sonnet-5-5', max_tokens: 1600, system: sys, messages: ms }) });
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
function json(data, status) {
  const st = status || (data && data.error ? (data.needCredit ? 402 : 400) : 200);
  return new Response(JSON.stringify(data), { status: st, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}
