// functions/api/pa-route.js — coverfo 🤖 포도야 비서 '한 마디로 맡기기' (v664)
// © 2026 coverfo All Rights Reserved
//
// GET  /api/pa-route                    → { cost }  (화면 표시용)
// POST /api/pa-route  (Authorization: Bearer 로그인키 — coverfo 로그인 또는 coverfo 소리 앱의 기기 키 sd1.…)
//   { text }                            → { ok, tasks:[{ k, say }], reply, cost }
//
// · 하는 일: "내일 엄마 생일인데 선물 사고 저녁 식당도 잡아줘" 같은 한 문장을 AI 가 36개 비서 중 맞는 비서 순서로 나눈다 (최대 4개).
//   각 비서 화면은 이용자가 열고 진행한다 → 이 서버는 전화·예약·결제·주문·외부 사이트 접속을 하지 않는다.
// · 크레딧: 1번 PA_ROUTE_COST(기본 1) — AI 를 쓰는 이 기능에만 (2026-12-10 결정: 크레딧이 필요한 것에는 크레딧).
//   낱말로 바로 비서를 찾는 /pa/ 검색은 서버를 부르지 않아 무료. AI 가 실패하면 돌려준다 (cf_spend · cf_refund — 결제·충전 코드는 건드리지 않음).
// · AI: Anthropic (HUB_MODEL, 기본 claude-sonnet-5-5) — plan.js 와 같은 경유 방식.
// · 문장·결과는 저장하지 않는다. 건강·고민 이야기를 판단·진단하지 않는다 (비서 이름만 고름).

import { withFallback } from './ai-router.js';   // v789 🔀 AI 라우터 — 원래 AI 가 실패하면 다른 AI 로 자동 전환 (화면 그대로)
const MODEL_DEFAULT = 'claude-sonnet-5-5';
const ROUTE_COST = 1;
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

export async function onRequestGet(context) {
  return json({ ok: true, cost: costOf(context.env || {}) });
}

export async function onRequestPost(context) {
  const env = context.env || {};
  const uid = await userId(context.request, env);
  if (!uid) return json({ error: '로그인이 필요합니다', login: true }, 401);
  let b = {};
  try { b = await context.request.json(); } catch { return json({ error: '잘못된 요청입니다' }, 400); }
  const text = String(b.text || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 300);
  if (text.length < 2) return json({ error: '무엇을 맡길지 말씀해 주세요' }, 400);
  if (!env.ANTHROPIC_API_KEY && !(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY)) return json({ error: 'AI 설정이 없어요 (ANTHROPIC_API_KEY)' }, 500);

  const cost = costOf(env);
  let job = null;
  try { job = await spend(env, uid, cost, '[한 마디로 맡기기] ' + text.slice(0, 80)); }
  catch (e) { return json({ error: String((e && e.message) || e).slice(0, 200) }, 500); }
  if (job === false) return json({ error: '크레딧이 부족합니다', need: cost }, 402);

  let out;
  try { out = clean(await askAI(env, text)); }
  catch (e) {
    await refund(env, job);
    return json({ error: '나누지 못했어요 · 크레딧은 돌려드렸어요 (' + String((e && e.message) || e).slice(0, 160) + ')', refunded: true }, 500);
  }
  await doneJob(env, job);
  return json({ ok: true, tasks: out.tasks, reply: out.reply, cost });
}

function costOf(env) {
  const n = Number(env.PA_ROUTE_COST);
  return Number.isFinite(n) && n >= 0 ? n : ROUTE_COST;
}

function nowKst() {
  const d = new Date(Date.now() + 9 * 3600e3);
  const wd = ['일', '월', '화', '수', '목', '금', '토'][d.getUTCDay()];
  return d.toISOString().slice(0, 10) + ' (' + wd + '요일), ' + d.toISOString().slice(11, 16) + ' Asia/Seoul';
}

const ROUTE_TOOL = {
  name: 'route_tasks',
  description: 'Split the request into assistant tasks.',
  input_schema: {
    type: 'object',
    properties: {
      tasks: {
        type: 'array', maxItems: 4,
        items: {
          type: 'object',
          properties: {
            k: { type: 'string', enum: KEYS },
            say: { type: 'string', description: 'What to tell that assistant, one short sentence in the user\'s language, using only words the user said (no invented names, places, prices or times)' },
          },
          required: ['k', 'say'],
        },
      },
      reply: { type: 'string', description: 'One short sentence in the user\'s language shown above the list. If no assistant fits, explain briefly what coverfo can and cannot do here.' },
    },
    required: ['tasks', 'reply'],
  },
};

function system() {
  return [
    'You route one Korean (or other language) request to coverfo\'s assistants. You do NOT perform anything; the user opens each assistant screen and continues there.',
    'Current date/time: ' + nowKst() + '.',
    'Assistants (key: name — what it does):',
    ...PA.map((x) => '- ' + x[0] + ': ' + x[1] + ' — ' + x[2]),
    'Rules:',
    '- Choose only assistants that clearly fit, in the order the user should do them (max 4). Never repeat the same key.',
    '- "say" must stay faithful to the user\'s words; do not add facts.',
    '- Use "call" only when a shop/office must be asked by phone and no other assistant covers it.',
    '- Health: pick "clinic" for symptoms or medicine; never diagnose or suggest medicine.',
    '- If the user expresses thoughts of self-harm or crisis, return tasks [] and a reply that kindly shares 자살예방상담전화 109 (24시간).',
    '- If nothing fits, return tasks [] and a short reply.',
    'Always answer by calling the route_tasks tool exactly once (no other text). If you cannot call it, reply with only the same JSON object.',
  ].join('\n');
}

async function askAI(env, text) {   /* v789 먼저 원래대로(Claude) → 실패하면 GPT·Gemini 로 */
  return withFallback(env, 'plan', 'anthropic', () => askAI0(env, text), { system: system(), user: text, tool: ROUTE_TOOL, maxTokens: 600 });
}
async function askAI0(env, text) {
  const r = await anthropicFetch(env, '/v1/messages', {
    method: 'POST',
    body: JSON.stringify({ model: env.HUB_MODEL || MODEL_DEFAULT, max_tokens: 600, system: system(), tools: [ROUTE_TOOL], messages: [{ role: 'user', content: text }] }),
  });
  const t = await r.text();
  let j = null;
  try { j = JSON.parse(t); } catch {}
  if (!r.ok || !j || !Array.isArray(j.content)) throw new Error('AI 오류 ' + r.status + ': ' + ((j && j.error && j.error.message) || t).slice(0, 120));
  const tu = j.content.find((c) => c && c.type === 'tool_use' && c.name === 'route_tasks');
  if (tu && tu.input && typeof tu.input === 'object') return tu.input;
  const txt = j.content.filter((c) => c && c.type === 'text').map((c) => c.text || '').join('\n');
  const m = txt.match(/\{[\s\S]*\}/);
  if (m) { try { const o = JSON.parse(m[0]); if (o && typeof o === 'object') return o; } catch {} }
  throw new Error('AI 가 답을 돌려주지 않았어요');
}

function s(v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); }
function clean(p) {
  const seen = new Set(), tasks = [];
  for (const x of Array.isArray(p.tasks) ? p.tasks : []) {
    const k = String((x && x.k) || '');
    if (!KEYS.includes(k) || seen.has(k)) continue;
    seen.add(k);
    tasks.push({ k, say: s(x.say, 80) });
    if (tasks.length >= 4) break;
  }
  return { tasks, reply: s(p.reply, 160) };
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
