// functions/api/step.js — coverfo 🪜 포도야 단계 비서 (v667 · v669 AI 호출 고침)
// © 2026 coverfo All Rights Reserved
//
// 말·글로 무엇을 시키든 단계로 나눠 끝까지 진행하고 마지막에 꼭 답을 주는 비서의 서버. 화면은 public/step/index.html.
// 단계: 1 받기 → 2 이해 → 3 계획 → 4 실행 ×N(최대 11) → 5 확인 → 6 답 → 7 챙기기 (짧은 질문은 3단계로 줄고, 실행이 많으면 7단계를 넘는다)
//
// GET  /api/step → { ok, costs:{plan,research,think,check,answer}, max }
// POST /api/step  (Authorization: Bearer 로그인키 — pa-route.js 와 같은 방식)
//   { op:"plan", text, noask? }            → { ok, kind, understood, ask, choices, answer, steps:[{t,k,n,say,q}], when, reply, cost, refunded? }
//   { op:"research", text, q, results }    → { ok, found, summary, facts:[{t,src}], cost }   results = 채팅의 검색(/api/brave-search, Brave)이 돌려준 것
//   { op:"think", text, say, ctx }         → { ok, out, cost }
//   { op:"check", text, items }            → { ok, good, issues:[{i,why,q}], cost }
//   { op:"answer", text, items }           → { ok, conclusion, confirmed:[{t,src}], made:[], unconfirmed:[], next:[], cost }
//
// · 웹 검색은 채팅과 같은 검색(/api/brave-search · Brave)을 화면이 직접 부른다 — 이 서버는 검색하지 않고, 받은 결과를 정리만 한다.
// · 크레딧 (2026-12-11 결정): AI 를 쓰는 칸만 1씩 — 계획 STEP_PLAN_COST · 조사 STEP_RESEARCH_COST · 정리 STEP_THINK_COST · 점검 STEP_CHECK_COST · 답 STEP_ANSWER_COST (기본 1)
//   AI 가 실패하면 돌려준다. 계획에서 되묻기만 할 때(ask)도 돌려준다. (cf_spend · cf_refund — 결제·충전 코드는 건드리지 않음)
// · 정직: 출처(검색 결과 주소)가 없는 사실은 "확인한 것"에 넣지 않는다. 가격·시간·번호를 지어내지 않는다.
// · 이 서버는 전화·예약·결제·주문·메시지 보내기를 하지 않는다 (그런 칸은 화면에서 이용자가 눌러서 기존 화면으로 감).
// · 문장·결과는 저장하지 않는다. 건강·고민 내용을 진단하지 않는다.

import { withFallback } from './ai-router.js';   // v789 🔀 AI 라우터 — 원래 AI 가 실패하면 다른 AI 로 자동 전환 (화면 그대로)
const MODEL_DEFAULT = 'claude-sonnet-5-5';
const EXEC_MAX = 11;
const PA = [
  ['money', '돈 찾아주기', '놓친 환급금·포인트, 찾는 곳 알려줘요'],
  ['waiting', '기다림 + 예약', '웨이팅·식당 예약, 포도야가 전화로 물어봐요'],
  ['gift', '기념일 + 선물', '기념일 챙기고 선물까지 골라줘요'],
  ['clinic', '병원 / 약', '병원 찾고, 물어보고, 약까지 챙겨요'],
  ['haggle', '흥정 / 문의', '어렵게 말하기(가격 흥정·문의 문장), 대신 해줄게요'],
  ['work', '업무', '자료 모아 핵심 3줄·PPT까지 만들어요'],
  ['fix', '차 / 집수리', '차 소리·집 고장, 원인 짚고 기사 불러요'],
  ['lang', '외국어', '말하고 싶은 문장, 바로 번역해요'],
  ['fridge', '냉장고 + 요리', '있는 재료로 오늘 메뉴 정해줘요'],
  ['wear', '날씨 + 옷', '오늘 날씨에 맞는 옷 골라줘요'],
  ['go', '교통 + 약속', '늦지 않게 출발 시간 알려줘요'],
  ['move', '운동 + 건강', '오늘 할 운동, 같이 골라줘요'],
  ['pet', '반려동물', '강아지·고양이 일정도 같이 챙겨요'],
  ['tz', '시차 비서', '시차 계산하고 연락 시간 잡아줘요'],
  ['pay', '해외 결제 비서', '해외 결제, 환율·수수료 먼저 봐요'],
  ['sleep', '잠 비서', '잘 시각 정하고 시간 맞춰 알려줘요'],
  ['manner', '글로벌 매너 비서', '나라별 예절, 실수 전에 알려줘요'],
  ['lost', '잃어버린 물건 비서', '찾을 곳·신고할 곳 같이 정리해요'],
  ['ticket', '티켓팅 비서', '티켓팅 시간, 미리 준비해줘요'],
  ['fan', '덕질 / 취미 비서', '좋아하는 거, 더 깊게 파줘요'],
  ['home1', '첫 자취 비서', '처음 자취, 할 일부터 정리해요'],
  ['due', '마감 비서', '마감 전에 끝내게 시간을 쪼개줘요'],
  ['brag', '자랑 배틀', '오늘 자랑, 배틀로 붙여줘요'],
  ['roulette', '챌린지 룰렛', '오늘 챌린지, 룰렛으로 골라줘요'],
  ['short', '숏폼 자동', '숏폼 아이디어·자막까지 만들어줘요'],
  ['ootd', '코디 배틀', '오늘 코디, 배틀로 붙여줘요'],
  ['meme', '밈 비서', '오늘 기분에 맞는 밈 만들어줘요'],
  ['taste', '취향 친구', '취향 맞는 친구 찾아줘요'],
  ['cheer', '익명 응원', '익명으로 응원 나눠요'],
  ['duet', '듀엣', '듀엣 친구 찾고 영상 나란히 붙여요'],
  ['room', '방 자랑 배틀', '내 방 자랑, 배틀로 붙여줘요'],
  ['playlist', '플레이리스트 배틀', '플레이리스트로 대결해줘요'],
  ['kortrip', '한국 여행', '외국인 한국 여행, 공항부터 출국까지'],
  ['abroad', '해외여행', '해외여행, 출국부터 귀국까지 함께해요'],
  ['travel', 'For visitors', '한국 앱 쓰는 법, 영어로 안내해요'],
  ['world', '세계 배틀', '내 자랑으로 다른 나라와 겨뤄요'],
  ['call', 'AI 전화', '가게·기관에 포도야가 대신 전화로 물어봐요 (다른 비서에 맞는 게 없을 때만)'],
];

const KEYS = PA.map((x) => x[0]);
const NAME = Object.fromEntries(PA.map((x) => [x[0], x[1]]));
const COST_ENV = { plan: 'STEP_PLAN_COST', research: 'STEP_RESEARCH_COST', think: 'STEP_THINK_COST', check: 'STEP_CHECK_COST', answer: 'STEP_ANSWER_COST' };

export async function onRequestGet(context) {
  const env = context.env || {};
  const costs = {};
  for (const k of Object.keys(COST_ENV)) costs[k] = costOf(env, k);
  return json({ ok: true, costs, max: EXEC_MAX });
}

export async function onRequestPost(context) {
  const env = context.env || {};
  const uid = await userId(context.request, env);
  if (!uid) return json({ error: '로그인이 필요합니다', login: true }, 401);
  let b = {};
  try { b = await context.request.json(); } catch { return json({ error: '잘못된 요청입니다' }, 400); }
  const op = String(b.op || '');
  if (!COST_ENV[op]) return json({ error: '알 수 없는 요청입니다' }, 400);
  const text = s(b.text, 400);
  if (text.length < 2) return json({ error: '무엇을 맡길지 말씀해 주세요' }, 400);
  if (!env.ANTHROPIC_API_KEY && !(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY)) return json({ error: 'AI 설정이 없어요 (ANTHROPIC_API_KEY)' }, 500);

  let input;
  try { input = OPS[op].input(b, text); } catch (e) { return json({ error: String((e && e.message) || e) }, 400); }

  const cost = costOf(env, op);
  let job = null;
  try { job = await spend(env, uid, cost, '[단계 비서 · ' + op + '] ' + text.slice(0, 70)); }
  catch (e) { return json({ error: String((e && e.message) || e).slice(0, 200) }, 500); }
  if (job === false) return json({ error: '크레딧이 부족합니다', need: cost }, 402);

  let out;
  try { out = OPS[op].clean(await askAI(env, OPS[op].system(b) + hereLine(context.request), input, OPS[op].tool, OPS[op].max), b); }
  catch (e) {
    await refund(env, job);
    return json({ error: '이 칸을 하지 못했어요 · 크레딧은 돌려드렸어요 (' + String((e && e.message) || e).slice(0, 160) + ')', refunded: true }, 500);
  }
  /* 계획에서 되묻기만 했으면 아직 계획을 세운 게 아니므로 돌려준다 (대답을 받고 다시 계획할 때 1번만 쓰게) */
  if (op === 'plan' && out.ask && !b.noask) { await refund(env, job); return json({ ok: true, ...out, cost: 0, refunded: true }); }
  await doneJob(env, job);
  return json({ ok: true, ...out, cost });
}

function costOf(env, op) {
  const n = Number(env[COST_ENV[op]]);
  return Number.isFinite(n) && n >= 0 ? n : 1;
}

function nowKst() {
  const d = new Date(Date.now() + 9 * 3600e3);
  const wd = ['일', '월', '화', '수', '목', '금', '토'][d.getUTCDay()];
  return d.toISOString().slice(0, 10) + ' (' + wd + '요일), ' + d.toISOString().slice(11, 16) + ' Asia/Seoul';
}

/* v856 📍 지금 있는 나라 — 화면(cf-ui-lang.js)이 쿠키로 알려 준 나라 코드·시간대 이름만. 위도·경도·동네는 받지 않는다. 저장하지 않음 */
function hereLine(req) {
  try {
    const m = /(?:^|;\s*)cf_here=([^;]+)/.exec(req.headers.get('Cookie') || '');
    const p = m ? decodeURIComponent(m[1]).split('|') : [];
    if (!/^[A-Z]{2}$/.test(p[0] || '')) return '';
    const name = new Intl.DisplayNames(['en'], { type: 'region' }).of(p[0]) || p[0];
    let t = ''; if (/^[A-Za-z_]+(\/[A-Za-z0-9_+-]+){1,2}$/.test(p[1] || '')) { try { t = ' Local time there: ' + new Intl.DateTimeFormat('sv-SE', { timeZone: p[1], dateStyle: 'short', timeStyle: 'short' }).format(new Date()) + '.'; } catch {} }
    return '\nThe user is in ' + name + ' (' + p[0] + ') right now.' + t + ' Base the answer, searches, apps, currency and laws on that country unless the user names another place. You do not know their city or exact position — never guess it.';
  } catch { return ''; }
}

const HONEST = [
  'Honesty rules (strict): never invent prices, times, phone numbers, addresses, names, numbers or results. If something is not in the given material, say it was not confirmed.',
  'You cannot book, pay, order, call or send messages. Never say something was done unless the material shows it.',
  'Health: never diagnose or recommend medicine; suggest seeing a professional. Law/tax/medical: general information only, and say a professional should confirm.',
  'If the user expresses thoughts of self-harm or crisis, kindly share 자살예방상담전화 109 (24시간) and do nothing else.',
  'Write in the user\'s language (usually Korean), short and plain.',
];

/* ── 3 계획 ── */
const PLAN_TOOL = {
  name: 'make_plan',
  description: 'Understand the request and split it into execution steps.',
  input_schema: {
    type: 'object',
    properties: {
      kind: { type: 'string', enum: ['quick', 'research', 'assist', 'multi', 'make', 'chat'], description: 'quick = can be answered right away from stable general knowledge; research = needs current facts from the web; assist = one coverfo assistant does it; multi = several different jobs; make = build an app/site/game; chat = free writing or conversation that fits a chat window better' },
      understood: { type: 'string', description: 'One short sentence: what the user wants, in their words' },
      ask: { type: 'string', description: 'ONE question only if essential info is missing (e.g. dates for a trip). Otherwise empty.' },
      choices: { type: 'array', maxItems: 3, items: { type: 'string' }, description: 'Up to 3 short answer options for ask (no invented facts)' },
      answer: { type: 'string', description: 'Only for kind quick: the direct answer (stable general knowledge only, never current prices/news/weather/schedules). Otherwise empty.' },
      steps: {
        type: 'array', maxItems: EXEC_MAX,
        items: {
          type: 'object',
          properties: {
            t: { type: 'string', enum: ['pa', 'search', 'think', 'call', 'make'], description: 'pa = open a coverfo assistant; search = web search for current facts; think = write/organize something (list, schedule, draft) from what is known; call = a shop/office must be asked by phone; make = build an app' },
            k: { type: 'string', enum: KEYS, description: 'assistant key, only for t=pa' },
            say: { type: 'string', description: 'What this step does, one short sentence using only the user\'s words' },
            q: { type: 'string', description: 'Search query, only for t=search (short, specific)' },
          },
          required: ['t', 'say'],
        },
      },
      when: { type: 'string', description: 'If the user gave a specific date/time for the thing (event, departure, deadline), as ISO local date-time like 2026-12-18T09:00. Otherwise empty.' },
      reply: { type: 'string', description: 'One short sentence shown above the plan' },
    },
    required: ['kind', 'understood', 'steps', 'reply'],
  },
};
function planSystem(b) {
  return [
    'You are 포도야, coverfo\'s step assistant. You plan; the app then runs each step one by one and finally answers.',
    'Current date/time: ' + nowKst() + '.',
    'coverfo assistants (key: name — what it does):',
    ...PA.map((x) => '- ' + x[0] + ': ' + x[1] + ' — ' + x[2]),
    'Planning rules:',
    '- Short question answerable from stable knowledge → kind quick, fill answer, steps [].',
    '- Anything current (prices, news, weather, opening hours, rules this year, exchange rates) → a search step. Never answer current facts from memory.',
    '- Use t=pa when an assistant fits that part; t=call only when a shop/office must be asked by phone; t=make for building an app/site/game.',
    '- Use t=think for writing/organizing (packing list, schedule, message draft).',
    '- At most ' + EXEC_MAX + ' steps, in the order to do them. Keep each step small (one search or one job).',
    b.noask ? '- The user already answered your question once: do NOT ask again; plan with what you have.' : '- Ask only when the plan would be wrong without it (max one question).',
    ...HONEST,
    'Always answer by calling make_plan exactly once.',
  ].join('\n');
}
function planClean(p, b) {
  const steps = [];
  for (const x of Array.isArray(p.steps) ? p.steps : []) {
    const t = String((x && x.t) || '');
    if (!['pa', 'search', 'think', 'call', 'make'].includes(t)) continue;
    const st = { t, say: s(x.say, 90) };
    if (t === 'pa') { const k = String(x.k || ''); if (!KEYS.includes(k)) continue; st.k = k; st.n = NAME[k]; }
    if (t === 'search') { st.q = s(x.q || x.say, 120); if (!st.q) continue; }
    steps.push(st);
    if (steps.length >= EXEC_MAX) break;
  }
  const kind = ['quick', 'research', 'assist', 'multi', 'make', 'chat'].includes(p.kind) ? p.kind : 'multi';
  const when = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?/.test(String(p.when || '')) ? String(p.when).slice(0, 16) : '';
  return {
    kind, understood: s(p.understood, 160), ask: b && b.noask ? '' : s(p.ask, 140),   /* 되묻기는 한 번만 */
    choices: (Array.isArray(p.choices) ? p.choices : []).map((c) => s(c, 40)).filter(Boolean).slice(0, 3),
    answer: kind === 'quick' ? s(p.answer, 900) : '', steps: kind === 'quick' ? [] : steps, when, reply: s(p.reply, 160),
  };
}

/* ── 4 실행: 조사 (채팅의 검색 결과를 정리) ── */
const RESEARCH_TOOL = {
  name: 'report',
  description: 'Report what the search results say.',
  input_schema: {
    type: 'object',
    properties: {
      found: { type: 'boolean', description: 'true only if the results actually answer the query' },
      summary: { type: 'string', description: 'Two or three short sentences, only from the results' },
      facts: { type: 'array', maxItems: 6, items: { type: 'object', properties: { t: { type: 'string' }, src: { type: 'integer', description: 'result number (1-based) that states it' } }, required: ['t', 'src'] } },
    },
    required: ['found', 'summary', 'facts'],
  },
};
function researchInput(b, text) {
  const q = s(b.q, 120);
  const rs = (Array.isArray(b.results) ? b.results : []).slice(0, 8).map((r) => ({ title: s(r && r.title, 140), url: url(r && r.url), d: s(r && r.description, 400), age: s(r && r.age, 30) })).filter((r) => r.url);
  if (!q || !rs.length) throw new Error('검색 결과가 없어요');
  b._urls = rs.map((r) => r.url);
  return 'User request: ' + text + '\nSearch query: ' + q + '\nSearch results (web search, ' + nowKst().slice(0, 10) + '):\n' + rs.map((r, i) => (i + 1) + '. ' + r.title + (r.age ? ' (' + r.age + ')' : '') + '\n   ' + r.d + '\n   ' + r.url).join('\n');
}
function researchClean(p, b) {
  const urls = b._urls || [];
  const facts = (Array.isArray(p.facts) ? p.facts : []).map((f) => ({ t: s(f && f.t, 200), src: urls[(Number(f && f.src) || 0) - 1] || '' })).filter((f) => f.t && f.src).slice(0, 6);
  return { found: !!p.found && facts.length > 0, summary: s(p.summary, 500), facts };
}

/* ── 4 실행: 정리 (목록·일정·문장 만들기) ── */
const THINK_TOOL = { name: 'write', description: 'Write the requested piece.', input_schema: { type: 'object', properties: { out: { type: 'string', description: 'The result, plain text, short lines' }, guess: { type: 'boolean', description: 'true if it relies on general assumptions rather than the given facts' } }, required: ['out'] } };
function thinkInput(b, text) {
  const say = s(b.say, 120); if (!say) throw new Error('할 일이 없어요');
  return 'User request: ' + text + '\nThis step: ' + say + '\nWhat earlier steps found (may be empty):\n' + s(b.ctx, 2500);
}
function thinkClean(p) { return { out: String(p.out || '').replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, 1500), guess: !!p.guess }; }

/* ── 5 확인 ── */
const CHECK_TOOL = {
  name: 'check',
  description: 'Check the step results against the request.',
  input_schema: {
    type: 'object',
    properties: {
      good: { type: 'boolean' },
      issues: { type: 'array', maxItems: 4, items: { type: 'object', properties: { i: { type: 'integer', description: 'step index as given' }, why: { type: 'string' }, q: { type: 'string', description: 'a better search query to retry, only for search steps; else empty' } }, required: ['i', 'why'] } },
    },
    required: ['good', 'issues'],
  },
};
function itemsText(b) {
  const it = (Array.isArray(b.items) ? b.items : []).slice(0, EXEC_MAX).map((x, i) => {
    const facts = (Array.isArray(x && x.facts) ? x.facts : []).slice(0, 6).map((f) => '   - ' + s(f && f.t, 200) + (f && f.src ? ' [' + url(f.src) + ']' : '')).join('\n');
    return '#' + i + ' [' + s(x && x.t, 10) + '] ' + s(x && x.say, 90) + ' → ' + s(x && x.st, 20) + (x && x.summary ? '\n   ' + s(x.summary, 500) : '') + (facts ? '\n' + facts : '') + (x && x.out ? '\n   ' + s(x.out, 1200) : '');
  });
  if (!it.length) throw new Error('확인할 결과가 없어요');
  b._urls = [];
  (Array.isArray(b.items) ? b.items : []).forEach((x) => (Array.isArray(x && x.facts) ? x.facts : []).forEach((f) => { const u = url(f && f.src); if (u) b._urls.push(u); }));
  return it.join('\n');
}
function checkInput(b, text) { return 'User request: ' + text + '\nStep results:\n' + itemsText(b) + '\nFind missing parts, conflicting values and claims without a source. Do not invent fixes.'; }
function checkClean(p, b) {
  const n = Array.isArray(b.items) ? b.items.length : 0;
  const issues = (Array.isArray(p.issues) ? p.issues : []).map((x) => ({ i: Number(x && x.i), why: s(x && x.why, 160), q: s(x && x.q, 120) })).filter((x) => Number.isInteger(x.i) && x.i >= 0 && x.i < n && x.why).slice(0, 4);
  return { good: !!p.good && !issues.length, issues };
}

/* ── 6 답 ── */
const ANSWER_TOOL = {
  name: 'answer',
  description: 'Final answer card.',
  input_schema: {
    type: 'object',
    properties: {
      conclusion: { type: 'string', description: 'Answer first, 1-3 short sentences' },
      confirmed: { type: 'array', maxItems: 8, items: { type: 'object', properties: { t: { type: 'string' }, src: { type: 'string', description: 'source URL copied exactly from the step results' } }, required: ['t', 'src'] } },
      made: { type: 'array', maxItems: 8, items: { type: 'string' }, description: 'Things 포도야 wrote/organized (lists, drafts) — not verified facts' },
      unconfirmed: { type: 'array', maxItems: 6, items: { type: 'string' }, description: 'What could not be confirmed' },
      next: { type: 'array', maxItems: 4, items: { type: 'string' }, description: 'What the user can do next' },
    },
    required: ['conclusion', 'confirmed', 'unconfirmed', 'next'],
  },
};
function answerInput(b, text) { return 'User request: ' + text + '\nStep results:\n' + itemsText(b) + '\nWrite the final answer. Facts go in "confirmed" only with a source URL from above.'; }
function answerClean(p, b) {
  const ok = new Set(b._urls || []);
  const confirmed = [], unconfirmed = [];
  for (const c of Array.isArray(p.confirmed) ? p.confirmed : []) {
    const t = s(c && c.t, 220), u = url(c && c.src);
    if (!t) continue;
    if (u && ok.has(u)) confirmed.push({ t, src: u }); else unconfirmed.push(t + ' (출처 없음)');
  }
  const list = (a, n, m) => (Array.isArray(a) ? a : []).map((x) => s(x, m)).filter(Boolean).slice(0, n);
  return { conclusion: s(p.conclusion, 600), confirmed: confirmed.slice(0, 8), made: list(p.made, 8, 400), unconfirmed: unconfirmed.concat(list(p.unconfirmed, 6, 200)).slice(0, 8), next: list(p.next, 4, 140) };
}

const OPS = {
  plan: { tool: PLAN_TOOL, max: 1500, system: planSystem, input: (b, text) => text, clean: planClean },
  research: { tool: RESEARCH_TOOL, max: 900, system: () => ['You summarize web search results for 포도야\'s step assistant. Use ONLY the given results.', ...HONEST, 'Call report exactly once.'].join('\n'), input: researchInput, clean: researchClean },
  think: { tool: THINK_TOOL, max: 1500, system: () => ['You are 포도야. Write the one piece this step asks for, using the facts given; if you must assume, keep it general and set guess true.', ...HONEST, 'Call write exactly once.'].join('\n'), input: thinkInput, clean: thinkClean },
  check: { tool: CHECK_TOOL, max: 700, system: () => ['You check 포도야\'s step results before the final answer.', ...HONEST, 'Call check exactly once.'].join('\n'), input: checkInput, clean: checkClean },
  answer: { tool: ANSWER_TOOL, max: 1500, system: () => ['You write 포도야\'s final answer card from the step results only. Current date/time: ' + nowKst() + '.', ...HONEST, 'Call answer exactly once.'].join('\n'), input: answerInput, clean: answerClean },
};

async function askAI(env, sys, user, tool, max) {   /* v789 먼저 원래대로(Claude) → 실패하면 GPT·Gemini 로 */
  return withFallback(env, 'plan', 'anthropic', () => askAI0(env, sys, user, tool, max), { system: sys, user, tool, maxTokens: max });
}
async function askAI0(env, sys, user, tool, max) {
  const r = await anthropicFetch(env, '/v1/messages', {
    method: 'POST',
    /* v669: 이 모델은 tool_choice 로 도구를 강제하는 것(type tool·any)을 받지 않는다 (AI 오류 400 실측 — plan.js v293 과 같음) → 기본(auto) + 지시문으로 부르게 하고, 글로 답하면 그 안의 JSON 을 읽는다 */
    body: JSON.stringify({ model: env.HUB_MODEL || MODEL_DEFAULT, max_tokens: max, system: sys, tools: [tool], messages: [{ role: 'user', content: user }] }),
  });
  const t = await r.text();
  let j = null;
  try { j = JSON.parse(t); } catch {}
  if (!r.ok || !j || !Array.isArray(j.content)) throw new Error('AI 오류 ' + r.status + ': ' + ((j && j.error && j.error.message) || t).slice(0, 120));
  const tu = j.content.find((c) => c && c.type === 'tool_use' && c.name === tool.name);
  if (tu && tu.input && typeof tu.input === 'object') return tu.input;
  const txt = j.content.filter((c) => c && c.type === 'text').map((c) => c.text || '').join('\n');
  const m = txt.match(/\{[\s\S]*\}/);
  if (m) { try { const o = JSON.parse(m[0]); if (o && typeof o === 'object') return o; } catch {} }
  throw new Error('AI 가 답을 돌려주지 않았어요');
}

function s(v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); }
function url(v) { const u = String(v || '').trim(); return /^https?:\/\/[^\s<>"']{3,400}$/.test(u) ? u : ''; }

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
