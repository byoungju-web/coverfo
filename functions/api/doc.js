// functions/api/doc.js — coverfo 📄 문서 만들기 · v799 (2026-12-22)
// © 2026 coverfo All Rights Reserved
//
//   GET  /api/doc                       → { ok, cost }
//   POST /api/doc  { kind, text, f:{…} } → { ok, doc:{ title, sub, blocks:[…], items?, sum? }, cost }   (로그인 · 크레딧 DOC_COST, 기본 3)
//     kind: quote 견적서 · minutes 회의록 · report 보고서 · notice 공지문 · resume 이력서 · guide 안내문 · contract 계약서 초안
//     blocks: { t:'h', x } 소제목 · { t:'p', x } 문단 · { t:'ul', li:[…] } 목록 · { t:'table', head:[…], rows:[[…]] } 표 · { t:'kv', rows:[[항목, 내용]] } 항목표
//
//   · AI 는 글(구조)만 쓴다. 견적서 금액(공급가액·부가세·합계)은 AI 가 아니라 여기 코드가 계산한다 (틀린 숫자 방지)
//   · 계약서는 '참고용 초안' 안내를 문서에 넣는다 · 도장·서명 그림은 만들지 않는다
//   · 받은 내용·만든 문서는 저장하지 않는다 (파일은 이용자 폰 브라우저에서 만든다)
//   · 크레딧: DOC_COST(기본 3) · 못 만들면 돌려준다 · 결제·충전 코드는 건드리지 않는다
import { withFallback } from './ai-router.js';

const KINDS = {
  quote: '견적서', minutes: '회의록', report: '보고서', notice: '공지문', resume: '이력서', guide: '안내문', contract: '계약서 초안',
};
const GUIDE = {
  quote: 'A quotation (견적서). Put line items in "items" (name, spec, qty, unit_price as plain numbers in KRW, no totals). Blocks: short greeting/conditions (유효기간, 납기, 결제 조건) only if given or clearly generic; never invent prices — if the user gave no price, set unit_price to 0.',
  minutes: 'Meeting minutes (회의록). Blocks: kv rows (회의명, 일시, 장소, 참석자 — only what was given), then 안건, 논의 내용, 결정 사항, 할 일(담당·기한 if given) as h + ul.',
  report: 'A business report (보고서). Blocks: 개요, 현황/내용, 문제점 또는 시사점, 향후 계획 — using only facts the user gave; mark unknowns as "(작성 필요)".',
  notice: 'A notice (공지문) for customers or members. Clear title, date/period, what changes, contact line if given. Polite and short.',
  resume: 'A Korean resume (이력서). Blocks: kv 인적 사항(only given), then 학력·경력·자격·기술·자기소개 as h + ul/p using only what was given; mark missing parts "(작성 필요)".',
  guide: 'An information guide (안내문). Clear sections with h + ul, steps if helpful.',
  contract: 'A DRAFT contract (계약서 초안) for reference only. Use 제1조(목적)… numbered articles as h + p. Put parties as 갑/을 with names only if given. Include amount/period only if given, otherwise "(작성 필요)". Do not add signatures or seals.',
};
const DOC_TOOL = {
  name: 'write_document',
  description: 'Write the document as structured blocks.',
  input_schema: {
    type: 'object',
    properties: {
      title: { type: 'string', description: 'Document title in Korean, e.g. "견적서", "12월 정기 회의록"' },
      sub: { type: 'string', description: 'One short line under the title (date, recipient) — optional' },
      blocks: { type: 'array', items: { type: 'object', properties: {
        t: { type: 'string', enum: ['h', 'p', 'ul', 'table', 'kv'] },
        x: { type: 'string', description: 'text for h or p' },
        li: { type: 'array', items: { type: 'string' }, description: 'items for ul' },
        head: { type: 'array', items: { type: 'string' }, description: 'header cells for table' },
        rows: { type: 'array', items: { type: 'array', items: { type: 'string' } }, description: 'rows for table or kv ([label, value])' },
      }, required: ['t'] } },
      items: { type: 'array', description: 'quote only', items: { type: 'object', properties: {
        name: { type: 'string' }, spec: { type: 'string' }, qty: { type: 'number' }, unit_price: { type: 'number' },
      }, required: ['name', 'qty', 'unit_price'] } },
    },
    required: ['title', 'blocks'],
  },
};
function docCost(env) { const n = Number(env.DOC_COST); return Number.isFinite(n) && n >= 0 ? n : 3; }   /* 기본 3 (2026-12-22 정함) */
function s(v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, n); }
function num(v) { const n = Number(String(v == null ? '' : v).replace(/[^\d.-]/g, '')); return Number.isFinite(n) && n >= 0 ? Math.round(n) : 0; }

export async function onRequestGet(context) {
  return json({ ok: true, cost: docCost(context.env || {}), kinds: KINDS });
}

export async function onRequestPost(context) {
  const env = context.env || {};
  const uid = await userId(context.request, env);
  if (!uid) return json({ error: '로그인이 필요합니다', login: true }, 401);
  let b = {};
  try { b = await context.request.json(); } catch { return json({ error: '잘못된 요청입니다' }, 400); }
  const kind = KINDS[b.kind] ? String(b.kind) : '';
  const text = s(b.text, 4000);
  if (!kind) return json({ error: '문서 종류를 골라 주세요' }, 400);
  if (text.length < 2) return json({ error: '무엇을 쓸지 적어 주세요' }, 400);
  const f = b.f && typeof b.f === 'object' ? b.f : {};
  const fields = Object.keys(f).slice(0, 12).map((k) => s(k, 20) + ': ' + s(f[k], 400)).filter((x) => !/:\s*$/.test(x)).join('\n');
  const cost = docCost(env);
  let job = null;
  try { job = await spend(env, uid, cost, '[문서] ' + KINDS[kind]); } catch (e) { return json({ error: String((e && e.message) || e).slice(0, 200) }, 500); }
  if (job === false) return json({ error: '크레딧이 부족합니다', need: cost }, 402);
  try {
    const sys = [
      'You write Korean business documents for coverfo users. Today (KST): ' + new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10) + '.',
      'Document type: ' + KINDS[kind] + '. ' + GUIDE[kind],
      'Write in natural, polite Korean (문서체). Use ONLY facts the user gave; never invent names, numbers, prices, dates, phone numbers or addresses — write "(작성 필요)" where something essential is missing.',
      'Keep it to what fits about 1-2 A4 pages. Do not include the sender\'s own company block (coverfo adds it).',
      'Always answer by calling the write_document tool exactly once (no other text). If you cannot call it, reply with only the same JSON object.',
    ].join('\n');
    const user = '요청: ' + text + (fields ? '\n\n입력한 칸:\n' + fields : '');
    const out = await withFallback(env, 'plan', 'anthropic', () => docAI(env, sys, user), { system: sys, user, tool: DOC_TOOL, maxTokens: 3000 });
    const doc = clean(out, kind, f);
    if (!doc.blocks.length && !(doc.items && doc.items.length)) throw new Error('문서 내용이 비어 있어요');
    await doneJob(env, job);
    return json({ ok: true, kind, doc, cost });
  } catch (e) {
    await refund(env, job);
    return json({ error: '문서를 만들지 못했어요 · 크레딧은 돌려드렸어요 (' + String((e && e.message) || e).slice(0, 140) + ')', refunded: true }, 500);
  }
}

async function docAI(env, sys, user) {
  const r = await anthropicFetch(env, '/v1/messages', {
    method: 'POST',
    body: JSON.stringify({ model: env.HUB_MODEL || MODEL_DEFAULT, max_tokens: 3000, system: sys, tools: [DOC_TOOL], messages: [{ role: 'user', content: user }] }),
  });
  const t = await r.text();
  let j = null;
  try { j = JSON.parse(t); } catch {}
  if (!r.ok || !j || !Array.isArray(j.content)) throw new Error('AI 오류 ' + r.status + ': ' + ((j && j.error && j.error.message) || t).slice(0, 120));
  const tu = j.content.find((c) => c && c.type === 'tool_use' && c.name === 'write_document');
  if (tu && tu.input && typeof tu.input === 'object') return tu.input;
  const txt = j.content.filter((c) => c && c.type === 'text').map((c) => c.text || '').join('\n');
  const m = txt.match(/\{[\s\S]*\}/);
  if (m) { try { const o = JSON.parse(m[0]); if (o && typeof o === 'object') return o; } catch {} }
  throw new Error('AI 가 문서를 돌려주지 않았어요');
}

/* AI 결과를 정리 + 견적서 금액은 코드로 계산 */
function clean(o, kind, f) {
  const blocks = [];
  (Array.isArray(o && o.blocks) ? o.blocks : []).slice(0, 60).forEach((x) => {
    if (!x || typeof x !== 'object') return;
    const t = String(x.t || '');
    if ((t === 'h' || t === 'p') && s(x.x, 2000)) blocks.push({ t, x: s(x.x, 2000) });
    else if (t === 'ul') { const li = (Array.isArray(x.li) ? x.li : []).map((v) => s(v, 600)).filter(Boolean).slice(0, 30); if (li.length) blocks.push({ t, li }); }
    else if (t === 'table' || t === 'kv') {
      const rows = (Array.isArray(x.rows) ? x.rows : []).slice(0, 40).map((r) => (Array.isArray(r) ? r : []).slice(0, 8).map((v) => s(v, 300)));
      const head = t === 'table' ? (Array.isArray(x.head) ? x.head : []).slice(0, 8).map((v) => s(v, 60)) : [];
      if (rows.length) blocks.push(t === 'table' ? { t, head, rows } : { t, rows: rows.map((r) => [r[0] || '', r[1] || '']) });
    }
  });
  const doc = { title: s(o && o.title, 80) || KINDS[kind], sub: s(o && o.sub, 120), blocks };
  if (kind === 'contract') doc.blocks.push({ t: 'p', x: '※ 이 문서는 참고용 초안입니다. 실제 계약 전에 내용을 꼭 확인하시고, 중요한 계약은 전문가의 검토를 받으세요.' });
  if (kind === 'quote') {
    doc.items = (Array.isArray(o && o.items) ? o.items : []).slice(0, 40).map((it) => ({ name: s(it && it.name, 120), spec: s(it && it.spec, 80), qty: num(it && it.qty) || 1, price: num(it && it.unit_price) })).filter((it) => it.name);
    doc.vat = ['add', 'incl', 'none'].includes(String(f.vat || '')) ? String(f.vat) : 'add';
    doc.sum = quoteSum(doc.items, doc.vat);
  }
  return doc;
}
/* 견적서 합계 (부가세: add 별도 10% · incl 포함(합계에서 역산) · none 없음) — 화면에서 고칠 때도 같은 계산 */
function quoteSum(items, vat) {
  const amt = items.reduce((a, it) => a + it.qty * it.price, 0);
  if (vat === 'incl') { const supply = Math.round(amt / 1.1); return { supply, vat: amt - supply, total: amt }; }
  if (vat === 'none') return { supply: amt, vat: 0, total: amt };
  const v = Math.round(amt * 0.1); return { supply: amt, vat: v, total: amt + v };
}

const MODEL_DEFAULT = 'claude-sonnet-5-5';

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
