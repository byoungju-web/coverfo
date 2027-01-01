/*
 * coverfo — 홈 빠른 실행의 "AI 보조 판단" (규칙에 안 걸린 문장만 한 번 물어봄)
 *   POST /api/quick-intent  {text, country}  → {kind, query, body, cost, free, paid, left}
 *     kind : place | navi | music | shop | call | sms | taxi | train | delivery | pay | stay
 *            | flight | rental | used | weather (v254) | none
 *     query: 지도·쇼핑·유튜브에 넣을 검색어 (해외면 영어로), body: 문자 본문
 *   · 모델: Claude Haiku 5.5 (v922 · 전에는 Fable 5.1 — 값이 100분의 1) — 서울 중계(anthropic-relay) 경유. Cloudflare 변수 QUICK_MODEL 로 바꿀 수 있음
 *   · 크레딧 (v922): AI 판단 1회 = 0.1크레딧 (COST_QUICK ÷ QUICK_PACK). 0.1 단위는 통역톡과 같은 묶음(cf_tr_pack)에서 꺼내므로 새 SQL 이 없다.
 *     모델 호출이 실패하면 돌려준다. 크레딧이 모자라면 402 → 브라우저가 채팅으로 보낸다(막지 않음)
 *     Cloudflare 변수 QUICK_FREE=1 을 넣으면 무료 (v338 에서는 기본이 무료였음)
 *   · 크레딧 기록에 이용자가 쓴 말은 적지 않는다
 *   · 로그인한 사용자만. 판단만 하고, 실제로 여는 주소는 브라우저(public/cf-quick.js)가 나라별 공식 링크 형식으로 만든다
 */
import type { ActionFunctionArgs, LoaderFunctionArgs } from '@remix-run/cloudflare';
import { anthropicText, envOf, extractJson, fail, getUserId, ok, readJson } from '~/lib/engine/server';

type Env = Record<string, any>;
type SB = { url: string; service: string };

const KINDS = new Set([
  'place',
  'navi',
  'music',
  'shop',
  'call',
  'sms',
  'taxi',
  'train',
  'delivery',
  'pay',
  'stay',
  'flight',
  'rental',
  'used',
  'weather',
  'none',
]);

/** 묶음 1개를 열 때 차감하는 크레딧 (정수, 기본 1) */
function costOf(env: Env) {
  const n = Number(env.COST_QUICK);

  return Number.isFinite(n) && n >= 0 ? n : 1;
}

/** 묶음 1개의 AI 판단 횟수 (기본 10 → 1회 0.1크레딧) */
function packOf(env: Env) {
  const n = Math.floor(Number(env.QUICK_PACK));

  return Number.isFinite(n) && n >= 1 && n <= 1000 ? n : 10;
}

/** AI 판단 무료 여부 (v922 기본 유료 · QUICK_FREE=1 이면 무료) */
function isFree(env: Env) {
  return String(env.QUICK_FREE ?? '').trim() === '1';
}

function modelOf(env: Env) {
  return String(env.QUICK_MODEL || '').trim() || 'claude-haiku-5-5';
}

/** 1회 단가 (표시용, 소수 둘째 자리까지) */
function unitOf(env: Env) {
  return Math.round((costOf(env) / packOf(env)) * 100) / 100;
}

function sb(env: Env): SB | null {
  const url = String(env.SUPABASE_URL || '').replace(/\/+$/, '');
  const service = env.SUPABASE_SERVICE_ROLE_KEY || '';

  return url && service ? { url, service } : null;
}

async function rpc(c: SB, name: string, args: any) {
  const r = await fetch(`${c.url}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: c.service, Authorization: `Bearer ${c.service}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args || {}),
  });
  const t = await r.text();

  if (!r.ok) {
    throw new Error(`supabase rpc ${name} ${r.status}: ${t.slice(0, 300)}`);
  }

  try {
    return JSON.parse(t);
  } catch {
    return t;
  }
}

/** 크레딧 차감 (렌즈와 같은 방식: kind 허용 목록에 걸리면 'chat' 으로 한 번 더) */
async function spend(c: SB, userId: string, cost: number, prompt: string) {
  try {
    return await rpc(c, 'cf_spend', { p_user: userId, p_cost: cost, p_kind: 'quick', p_prompt: prompt });
  } catch {
    return await rpc(c, 'cf_spend', { p_user: userId, p_cost: cost, p_kind: 'chat', p_prompt: prompt });
  }
}

/** 0.1크레딧 묶음(cf_tr_pack)에서 꺼낸다. 모자라면 크레딧을 정수로 빼서 묶음을 채운다 (trans.js · cost.js 와 같은 방식) */
async function charge(c: SB, userId: string, tenths: number): Promise<{ ok: boolean; s?: any }> {
  let t: any = await rpc(c, 'cf_tr_take', { p_user: userId, p_need: tenths });

  if (t && t.ok) {
    return { ok: true };
  }

  const whole = Math.max(1, Math.ceil((tenths - Number((t && t.left) || 0)) / 10));
  const s: any = await spend(c, userId, whole, '[빠른 실행] AI 판단');

  if (!s || !s.ok) {
    return { ok: false, s };
  }

  if (s.job_id != null) {
    await fetch(`${c.url}/rest/v1/cf_jobs?id=eq.${encodeURIComponent(s.job_id)}`, {
      method: 'PATCH',
      headers: { apikey: c.service, Authorization: `Bearer ${c.service}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ status: 'done', updated_at: new Date().toISOString() }),
    }).catch(() => undefined);
  }

  await rpc(c, 'cf_tr_add', { p_user: userId, p_add: whole * 10 });
  t = await rpc(c, 'cf_tr_take', { p_user: userId, p_need: tenths });

  return { ok: !!(t && t.ok), s };
}

function prompt(text: string, country: string) {
  const abroad = country && country !== 'KR';

  return [
    'You classify ONE user request typed into a chat box. Decide whether it should open an app/site directly instead of being answered by chat.',
    'Return ONLY a JSON object: {"kind": K, "query": Q, "body": B}',
    'K is one of:',
    '  place    - find restaurants / cafes / attractions / shops / any kind of place to go (opens a map search)',
    '  navi     - directions / navigation to a destination',
    '  music    - play a song / video / YouTube',
    '  shop     - buy a product, compare prices, find the cheapest (opens a shopping search)',
    '  call     - make a phone call (only if a phone number is in the text)',
    '  sms      - send a text message (only if a phone number is in the text)',
    '  taxi     - hail a taxi / ride',
    '  train    - book a train ticket',
    '  delivery - order food delivery',
    '  pay      - send money / pay someone',
    '  stay     - book a hotel / accommodation',
    '  flight   - search or book a flight / plane ticket',
    '  rental   - rent a car',
    '  used     - buy or sell second-hand / used items',
    '  weather  - weather forecast for a place or date',
    '  none     - anything else: questions, explanations, how-to, opinions, coding, writing, images, video, 3D, app building, chit-chat',
    'Rules: when in doubt answer "none". A question ABOUT a place (history, opening hours, "what is") is "none". Requests to make/create/write/explain anything are "none".',
    `Q = the short search term for place/navi/music/shop/stay/used/weather (destination name, product name, song name, city). ${abroad ? 'Write Q in English (the user is outside Korea; the local map/shopping service needs English).' : 'Keep Q in the language of the request.'} Q is "" for other kinds.`,
    'B = message text for sms, else "".',
    `User country: ${country || 'KR'}`,
    'Request: ' + JSON.stringify(text),
  ].join('\n');
}

/** GET: 단가 안내 (브라우저가 "AI 판단 · 크레딧 N" 표시에 씀) — v254: 1회 단가(0.1) */
export async function loader({ context }: LoaderFunctionArgs) {
  const env = envOf(context);

  return ok({ cost: isFree(env) ? 0 : unitOf(env), pack: packOf(env), packCost: costOf(env), free: isFree(env) });
}

export async function action({ request, context }: ActionFunctionArgs) {
  if (request.method !== 'POST') {
    return fail('POST only', 405);
  }

  const env = envOf(context);
  const user = await getUserId(request, env);

  if (!user) {
    return fail('로그인이 필요합니다', 401);
  }

  const body = await readJson<{ text?: string; country?: string }>(request);
  const text = String(body.text || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 300);
  const country = String(body.country || 'KR')
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 2);
  if (!text) {
    return ok({ kind: 'none', query: '', body: '', cost: 0 });
  }

  const c = sb(env);

  if (!c) {
    return fail('SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY 가 없습니다', 500);
  }

  const unit = isFree(env) ? 0 : unitOf(env);
  const tenths = unit > 0 ? Math.max(1, Math.round(unit * 10)) : 0;

  // 크레딧 차감 (모델 호출 전). 모자라면 402 — 브라우저는 채팅으로 보낸다
  if (tenths) {
    const p = await charge(c, user.id, tenths).catch((e: any) => ({ ok: false, s: { reason: String(e?.message || e) } }));

    if (!p.ok) {
      return fail('insufficient', 402, { need: tenths / 10, free: p.s?.free ?? 0, paid: p.s?.paid ?? 0, reason: p.s?.reason || '' });
    }
  }

  try {
    const r = await anthropicText(env, modelOf(env), prompt(text, country), 200);
    const j = extractJson(r.text) || {};
    const kind = KINDS.has(String(j.kind)) ? String(j.kind) : 'none';

    return ok({ kind, query: String(j.query || '').slice(0, 200), body: String(j.body || '').slice(0, 300), cost: tenths / 10 });
  } catch (e: any) {
    // 모델 호출 실패 → 돌려주고 조용히 "none" (브라우저가 채팅으로 보낸다)
    if (tenths) {
      await rpc(c, 'cf_tr_add', { p_user: user.id, p_add: tenths }).catch(() => undefined);
    }

    return ok({ kind: 'none', query: '', body: '', cost: 0, refunded: true, error: String(e?.message || e).slice(0, 200) });
  }
}
