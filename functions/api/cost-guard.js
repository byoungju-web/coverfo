// functions/api/cost-guard.js — coverfo 💰 비용 한도 · 알림 (v926)
// © 2026 coverfo All Rights Reserved
//   모든 요청이 지나는 functions/_middleware.js 가 씀: costPlan(무슨 기능인지) → costStop(막을지) → costCount(끝난 뒤 세기)
//   운영자(이메일 + 6자리 인증번호)만:
//   GET                                                  → 오늘 · 이번 달 예상 원가, 나라별 · 기능별, 한도
//   POST { op:'conf', day_all, day_kr, day_each, month_all } → 한도 바꾸기      POST { op:'boost', on } → 오늘만 2배
//   · 적는 것: 날짜 · 나라 · 기능 · 횟수 · 예상 원가 (sql/v926_cost.sql). 누가 썼는지, 무엇을 물었는지는 적지 않음
//   · 나라 한도 100% → 그 나라에서 비싼 기능(영상 · 3D · 앱 만들기 · 음악)만 쉼 / 전체 한도 100% → AI 기능이 모두 쉼. 크레딧을 빼기 전에 막음
//   · 이미 시작한 엔진 작업(stage…) · 이어지는 소리 대화(tick)는 끝까지 돌아감. 결제 · 로그인 · SOS · 저장 · 지우기는 세지도 막지도 않음
//   · 세다가 오류가 나면 이용자를 막지 않고 운영자에게 알림. 멈춤 표시는 R2 의 sys/cost.json (밖에서 못 여는 칸) · 날짜가 바뀌면 저절로 풀림
//   · 예상 원가 바꾸기(코드 수정 없이): Cloudflare 변수 COST_WON = {"gen:video":1100}
import { otpNeed, OTP_MSG } from './admin-gate.js';

const FILE = 'sys/cost.json', ERR = 'sys/cost-err.json';
export const CREDIT_WON = 69;   // 충전 크레딧 1개에서 실제로 남는 돈(가장 싸게 팔 때, 부가세 · 수수료 뺌) — 원가표에 없는 기능은 이만큼 든다고 넉넉히 봄

/* 1번 예상 원가(원 · 1달러 1,450원 · 2026-12~2027-01 각 회사 가격표로 계산). 영상은 10초마다. 여기 없는 기능 = 받은 크레딧 × 69 */
const WON = {
  'gen:image': 150, 'gen:video': 1500,
  'engine:app': 1600, 'engine:3d': 2800, 'engine:edit': 300, 'engine:edit_img': 500, 'engine:edit_video': 2100, 'engine:edit_3d': 1700, 'engine:edit_both': 3100, 'engine:toapp': 450, 'engine:extend': 1500,
  'chat:build': 600,   /* v929 모델·길이를 고정한 뒤의 값. 해외 일정은 답에 적힌 크레딧(5~15) × 69 로 셈 */
  'chat:discuss': 11, 'quick-intent': 1, 'enhancer': 1, 'llmcall': 1, 'brave-search': 7, 'talk-live:search': 7, 'talk-live:places': 51, 'near-world': 51, 'near-world:more': 39,
};
/* 답에 크레딧이 안 적혀 오는 기능의 크레딧 */
const CR = { 'chat:build': 8, stt: 2, tts: 2, voice: 2, podcast: 6, 'relay-ai': 3, research: 5, music: 2, 'yt-top': 1, day: 1, doc: 3, 'pa-route': 1, vnote: 1, news: 0.5, naver: 0.5 };
/* 셀 기능. 배열이 있으면 그 동작(op)만, true 면 저장 · 지우기 같은 동작을 뺀 나머지 */
const API = {
  abroad: true, apps: ['ai'], claim: true, day: true, doc: true, gen: true, haggle: true, kortrip: true, 'lens-ask': true, listen: true, music: true, news: true, naver: ['blogsum'], 'near-world': true,
  'pa-route': true, pal: ['talk'], plan: true, podcast: true, podoya: true, 'relay-ai': true, research: true, step: true, stt: true, 'talk-live': ['start', 'tick', 'token', 'app_start', 'places', 'search'], tg: ['app_chat'], trans: true,
  trip: ['ai_plan'], tts: true, vnote: true, voice: true, world: true, 'world-friend': ['say', 'photo', 'ai'], 'yt-top': true,
  chat: true, lens: true, 'lens-snap': true, llmcall: true, enhancer: true, 'quick-intent': true, 'brave-search': true, 'engine-credit': ['spend'], hub: true, chatroom: true,
};
const SKIP = /^(admin_.*|.*_?status|.*(get|list|save|set|balance)|me|del|delete|leave|unfriend|block|unblock_all|report|end|seen|rooms|msgs|join|open|download|home_devices|price|prices|wx|todo)$/;
const COUNT_ONLY = new Set(['hub', 'chatroom']);   // 안의 동작이 많아 크레딧이 적혀 온 답만 세고, 막지는 않음
const HEAVY = (k) => k === 'gen:video' || k === 'lens:video' || k.startsWith('engine:') || k === 'chat:build' || k === 'music';

const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const cfg = (env) => ({ url: String(env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').replace(/\/+$/, ''), svc: env.SUPABASE_SERVICE_ROLE_KEY || '', admins: String(env.ADMIN_EMAILS || '').toLowerCase().split(/[,\s]+/).filter(Boolean) });
async function rpc(c, name, args) {
  const r = await fetch(c.url + '/rest/v1/rpc/' + name, { method: 'POST', headers: { apikey: c.svc, Authorization: 'Bearer ' + c.svc, 'Content-Type': 'application/json' }, body: JSON.stringify(args || {}), signal: AbortSignal.timeout(8000) });
  if (!r.ok) { const e = new Error('db ' + r.status); e.status = r.status; throw e; } const t = await r.text(); return t ? JSON.parse(t) : null;
}
const getJ = async (env, k) => { try { const o = env.MEDIA && (await env.MEDIA.get(k)); return o ? JSON.parse(await o.text()) : null; } catch { return null; } };
const putJ = async (env, k, v) => { try { await env.MEDIA.put(k, JSON.stringify(v), { httpMetadata: { contentType: 'application/json' } }); return true; } catch { return false; } };
const kst = (t = Date.now()) => new Date(t + 9 * 36e5).toISOString().slice(0, 10);

/* ── 무슨 기능인지. 세지 않을 것이면 null ── */
export async function costPlan(req, path, cc) {
  if (req.method !== 'POST' || !path.startsWith('/api/')) return null;
  const a = path.slice(5), want = Object.prototype.hasOwnProperty.call(API, a) ? API[a] : null; if (!want) return null;
  const len = Number(req.headers.get('Content-Length') || 0), js = /json|text\/plain/i.test(req.headers.get('Content-Type') || 'json');
  let b = {}, big = false; if (js) { if (len > 12e6) big = true; else { try { b = (await req.clone().json()) || {}; } catch {} } }
  const op = String(b.op || ''); if (Array.isArray(want) ? !want.includes(op) : op && SKIP.test(op)) return null;
  let k = a, x = 1, block = !COUNT_ONLY.has(a);
  if (a === 'gen') { k = b.kind === 'video' || big ? 'gen:video' : 'gen:image'; if (k === 'gen:video' && !b.extend_job && [20, 30, 40].includes(parseInt(b.seconds, 10))) x = parseInt(b.seconds, 10) / 10; }
  else if (a === 'chat') k = b.chatMode === 'discuss' ? 'chat:discuss' : 'chat:build';
  else if (a === 'engine-credit') k = 'engine:' + String(b.kind || '').replace(/^engine_/, '').slice(0, 20);
  else if (a === 'lens' && op === 'video') k = 'lens:video';
  else if (a === 'near-world' && op === 'more') k = 'near-world:more';
  else if (a === 'talk-live') { if (op === 'tick') block = false; if (op === 'places' || op === 'search') k = 'talk-live:' + op; }
  return { k, x, block, heavy: HEAVY(k), cr: a === 'research' && b.depth === 'deep' ? 10 : a === 'music' && b.mode === 'song' ? 4 : a === 'tts' ? (String(b.text || '').length > 3000 ? 4 : String(b.text || '').length > 2000 ? 3 : 2) : CR[k], cc: /^[A-Z]{2}/.test(cc || '') ? cc.slice(0, 2) : 'ZZ', chat: a === 'chat' };
}

/* ── 막을지 (서버마다 15초 기억). 멈춤 표시의 날짜가 오늘이 아니면 저절로 풀린 것 ── */
let SEEN = { at: 0, s: null };
export function stopKind(s, plan, now = Date.now()) {
  if (!s || !plan || !plan.block) return ''; const d = kst(now);
  if (s.month && s.m === d.slice(0, 7)) return 'month'; if (s.d !== d) return '';
  return s.day ? 'day' : plan.heavy && (s.cc || []).includes(plan.cc) ? 'cc' : '';
}
const SAY = {
  day: '오늘은 AI 기능을 잠시 쉬어요. 크레딧은 빠지지 않았어요. 밤 12시(한국 시간)에 다시 열려요. (AI features are resting for today. No credits were used. They reopen at midnight, Korea time.)',
  cc: '오늘은 이 기능을 잠시 쉬어요. 크레딧은 빠지지 않았어요. 밤 12시(한국 시간)에 다시 열려요. (This feature is resting for today. No credits were used. It reopens at midnight, Korea time.)',
  month: '이번 달은 AI 기능을 잠시 쉬어요. 크레딧은 빠지지 않았어요. 다음 달 1일에 다시 열려요. (AI features are resting this month. No credits were used. They reopen on the 1st.)',
};
export async function costStop(env, plan) {
  if (!plan || !plan.block) return null;
  if (Date.now() - SEEN.at > 15e3) SEEN = { at: Date.now(), s: await getJ(env, FILE) };
  const w = stopKind(SEEN.s, plan); if (!w) return null;
  return J(plan.chat ? { error: true, code: 'cost_limit', message: SAY[w], statusCode: 503, isRetryable: false, stopped: true } : { ok: false, stopped: true, limit: w, error: SAY[w] }, 503);
}

/* ── 끝난 뒤 세기 (답을 먼저 보내고 뒤에서). r = 답의 복사본 ── */
export function wonOf(env, plan, cost) {
  let o = null; try { o = JSON.parse(env.COST_WON || 'null'); } catch {}
  const v = o && Number(o[plan.k]); if (o && o[plan.k] !== undefined && Number.isFinite(v) && v >= 0) return v * plan.x;
  if (WON[plan.k] !== undefined) return WON[plan.k] * plan.x;
  return (Number.isFinite(cost) ? cost : plan.cr !== undefined ? plan.cr : 0) * CREDIT_WON;
}
const nameOf = (c) => { if (c === 'ZZ') return '모르는 곳'; try { return new Intl.DisplayNames(['ko'], { type: 'region' }).of(c) || c; } catch { return c; } };
const isJson = (r) => /application\/json/i.test(r.headers.get('Content-Type') || '');
export function costCopy(plan, r) {   // 답을 보내기 전에 부름: 읽어 볼 것만 복사
  if (!plan || !r.ok) return null; return isJson(r) && Number(r.headers.get('Content-Length') || 0) < 3e6 ? r.clone() : true;
}
export async function costCount(env, plan, copy) {
  if (!plan || !copy) return; let cost;
  if (copy !== true) { let j = null; try { j = await copy.json(); } catch {} if (j) { if (j.ok === false || j.error || j.cached === true) return; if (typeof j.cost === 'number') cost = j.cost; if (cost === 0 && plan.k !== 'quick-intent') return; } }
  if (COUNT_ONLY.has(plan.k) && !(cost > 0)) return;
  const won = Math.round(wonOf(env, plan, cost) * 10) / 10; if (!(won > 0)) return;
  const c = cfg(env); if (!c.url || !c.svc) return;
  try {
    const s = await rpc(c, 'cf_cost_add', { p_cc: plan.cc, p_name: nameOf(plan.cc), p_feat: plan.k, p_won: won }); if (!s || !s.d) return;
    const old = SEEN.s || {}, same = old.d === s.d, more = (s.day && !(same && old.day)) || (s.month && !(old.m === s.m && old.month)) || (s.cc || []).some((x) => !(same && (old.cc || []).includes(x)));
    if (more) { await putJ(env, FILE, s); SEEN = { at: Date.now(), s }; }
  } catch (e) { if (e && e.status === 404) return; /* SQL 을 아직 실행하지 않음 */ await putJ(env, ERR, { at: Date.now() }); }
}

/* ── 5분마다(guard.js): 멈춤 표시를 데이터베이스와 맞추고, 세지 못한 일이 있으면 알림. 아침 보고에 어제 원가 한 줄 ── */
export async function costTick(env, list) {
  const c = cfg(env);
  try {
    const s = await rpc(c, 'cf_cost_state'), o = await getJ(env, FILE), on = (v) => !!(v && (v.day || v.month || (v.cc || []).length));
    if (s && s.d && (on(s) || on(o)) && JSON.stringify(s) !== JSON.stringify(o)) await putJ(env, FILE, s);
    const e = await getJ(env, ERR);
    if (e && Date.now() - e.at < 6 * 6e4) await rpc(c, 'cf_guard_add', { p_k: 'costerr:' + kst(), p_kind: 'cost', p_title: '비용을 세지 못하고 있어요', p_body: '이용자는 그대로 쓸 수 있지만 한도가 걸리지 않아요. Supabase 가 정상인지 확인해 주세요.' });
    const rep = (list || []).filter((a) => a.kind === 'report');
    if (rep.length) { const v = await rpc(c, 'cf_cost_view'), y = ((v && v.days) || []).find((x) => x.day === kst(Date.now() - 864e5)), f = (n) => Math.round(n || 0).toLocaleString('ko-KR') + '원'; rep.forEach((a) => { a.body += '\n💰 어제 예상 원가 약 ' + f(y && y.won) + ' · 이번 달 약 ' + f(v.month && v.month.won); }); }
  } catch {}
}

/* ── 운영자 ── */
async function operator(c, request) {
  const a = request.headers.get('Authorization') || ''; if (!/^Bearer\s+\S/i.test(a)) return J({ error: '로그인이 필요해요' }, 401);
  const r = await fetch(c.url + '/auth/v1/user', { headers: { apikey: c.svc, Authorization: a } }), u = r.ok ? await r.json() : null;
  if (!u || !u.id) return J({ error: '로그인이 필요해요' }, 401);
  if (!u.email || !c.admins.includes(String(u.email).toLowerCase())) return J({ error: '운영자만 쓸 수 있어요' }, 403);
  const need = otpNeed(request, u); return need ? J({ error: OTP_MSG[need], need }, 403) : null;
}
async function view(c) { try { return { ok: true, ready: true, credit: CREDIT_WON, ...(await rpc(c, 'cf_cost_view')) }; } catch (e) { if (e && e.status === 404) return { ok: true, ready: false }; throw e; } }
export async function onRequestGet({ request, env }) {
  try { const c = cfg(env); if (!c.url || !c.svc) return J({ error: '서버 설정이 없어요' }, 500); return (await operator(c, request)) || J(await view(c)); } catch { return J({ error: '불러오지 못했어요' }, 500); }
}
export async function onRequestPost({ request, env }) {
  try {
    const c = cfg(env); if (!c.url || !c.svc) return J({ error: '서버 설정이 없어요' }, 500);
    const no = await operator(c, request); if (no) return no; let b = {}; try { b = (await request.json()) || {}; } catch {}
    const p = { updated_at: new Date().toISOString() };
    if (b.op === 'boost') p.boost_day = b.on ? kst() : null;
    else if (b.op === 'conf') { for (const k of ['day_all', 'day_kr', 'day_each', 'month_all']) { const v = Number(b[k]); if (!Number.isInteger(v) || v < 1000 || v > 1e8) return J({ error: '한도는 1,000원부터 1억 원까지 숫자로 적어 주세요' }, 400); p[k] = v; } }
    else return J({ error: '모르는 요청이에요' }, 400);
    const r = await fetch(c.url + '/rest/v1/cf_cost_conf?id=eq.1', { method: 'PATCH', headers: { apikey: c.svc, Authorization: 'Bearer ' + c.svc, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(p) });
    if (!r.ok) return J({ error: '저장하지 못했어요. sql/v926_cost.sql 을 실행했는지 확인해 주세요.' }, 500);
    const v = await view(c); if (v.state) { if (!(await putJ(env, FILE, v.state))) return J({ error: '숫자는 저장했지만 바로 적용하지 못했어요. 5분 안에 저절로 적용돼요.' }, 500); SEEN = { at: Date.now(), s: v.state }; }
    return J(v);
  } catch { return J({ error: '처리하지 못했어요. 잠시 뒤 다시 해 주세요.' }, 500); }
}
