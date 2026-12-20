// functions/api/ai-router.js — coverfo 🔀 AI 라우터 + 자동 전환 (v789)
// © 2026 coverfo All Rights Reserved
//
// 하는 일: 서버 기능이 AI 를 부를 때 "작업 종류 → AI 회사 순서" 표를 보고, 한 회사가 실패하면(오류·시간 초과·빈 답·JSON 못 읽음)
//          다음 회사로 자동으로 넘어간다. 화면은 바뀌지 않는다.
//
// 쓰는 법 (다른 서버 파일에서):
//   import { aiJson } from './ai-router.js';
//   const r = await aiJson(env, 'plan', { system, user, tool, maxTokens, skip: ['anthropic'] });
//   r.data = 받은 JSON · r.provider = 실제로 답한 회사 · r.model · r.tried = 시도한 회사들
//
// · 작업 종류(task): plan(계획·나누기·단계) · chat(대화·정리) · search(최신 정보) · vision(사진)
// · 순서 바꾸기(코드 수정 없이): Cloudflare 비밀값 AI_ROUTE = {"plan":["openai","anthropic","gemini"]} 처럼 JSON
// · 자동 전환 끄기: AI_FALLBACK = off  → 각 기능은 예전처럼 원래 회사 하나만 쓴다
// · 모델: anthropic = HUB_MODEL(기본 claude-sonnet-5-5) · openai = ROUTER_OPENAI_MODEL → TRANS_MODEL(기본 gpt-4o-mini)
//         gemini = ROUTER_GEMINI_MODEL(기본 gemini-2.5-flash)
// · 키가 없는 회사는 건너뛴다. 키 값·문장·답은 저장하거나 기록하지 않는다.
// · 크레딧·결제는 이 파일에서 다루지 않는다 (각 기능의 차감·환불 그대로).
//
// GET /api/ai-router → { ok, fallback, routes, keys:{anthropic,openai,gemini} }  (키가 있는지 true/false 만 · 배포 확인용)

const ROUTES = {
  plan: ['anthropic', 'openai', 'gemini'],
  chat: ['openai', 'anthropic', 'gemini'],
  search: ['gemini', 'openai', 'anthropic'],
  vision: ['openai', 'anthropic', 'gemini'],
};
const PROVIDERS = ['anthropic', 'openai', 'gemini'];
const TIMEOUT_MS = 40000;

export function routeOf(env, task) {
  let r = null;
  try { const o = JSON.parse(String(env.AI_ROUTE || '') || '{}'); if (Array.isArray(o[task])) r = o[task]; } catch (e) {}
  const base = (r || ROUTES[task] || ROUTES.chat).filter((p) => PROVIDERS.includes(p));
  return base.length ? base : ROUTES.chat.slice();
}
export function fallbackOn(env) { return String(env.AI_FALLBACK || 'on').toLowerCase() !== 'off'; }
function hasKey(env, p) {
  if (p === 'anthropic') return !!env.ANTHROPIC_API_KEY;
  if (p === 'openai') return !!env.OPENAI_API_KEY;
  if (p === 'gemini') return !!env.GOOGLE_GENERATIVE_AI_API_KEY;
  return false;
}
function modelOf(env, p) {
  if (p === 'anthropic') return env.HUB_MODEL || 'claude-sonnet-5-5';
  if (p === 'openai') return env.ROUTER_OPENAI_MODEL || env.TRANS_MODEL || 'gpt-4o-mini';
  return env.ROUTER_GEMINI_MODEL || 'gemini-2.5-flash';
}

/* 받은 글에서 JSON 하나 꺼내기 */
export function pickJson(txt) {
  const s = String(txt || '');
  try { const o = JSON.parse(s); if (o && typeof o === 'object') return o; } catch (e) {}
  const m = s.match(/\{[\s\S]*\}/);
  if (m) { try { const o = JSON.parse(m[0]); if (o && typeof o === 'object') return o; } catch (e) {} }
  return null;
}

/* 도구(tool) 대신 글로 JSON 을 받을 때 붙이는 지시 */
function schemaNote(tool) {
  if (!tool) return '\nReply with ONLY one JSON object. No other text.';
  return '\nReply with ONLY one JSON object (no other text) that matches this JSON schema for "' + tool.name + '":\n' + JSON.stringify(tool.input_schema || {});
}

function dataUrl(img) { const m = /^data:(image\/[a-z0-9.+-]+);base64,(.+)$/i.exec(String(img || '')); return m ? { mime: m[1], b64: m[2] } : null; }

/* ── 회사별 부르기: 모두 { text, json } 을 돌려주거나 오류를 던진다 ── */
async function callAnthropic(env, o) {
  const ms = (o.history || []).map((h) => ({ role: h.role === 'assistant' ? 'assistant' : 'user', content: String(h.content || '') }));
  if (ms[0] && ms[0].role === 'assistant') ms.unshift({ role: 'user', content: '(대화 시작)' });
  let content = String(o.user || '');
  const im = dataUrl(o.image);
  if (im) content = [{ type: 'image', source: { type: 'base64', media_type: im.mime, data: im.b64 } }, { type: 'text', text: content }];
  ms.push({ role: 'user', content });
  const body = { model: o.model || modelOf(env, 'anthropic'), max_tokens: o.maxTokens || 1200, system: String(o.system || '') + (o.json && !o.tool ? schemaNote(null) : ''), messages: ms };
  if (o.tool) body.tools = [o.tool];
  if (typeof o.temperature === 'number') body.temperature = o.temperature;
  const r = await anthropicFetch(env, '/v1/messages', { method: 'POST', body: JSON.stringify(body), signal: AbortSignal.timeout(o.timeout || TIMEOUT_MS) });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) {}
  if (!r.ok || !j || !Array.isArray(j.content)) throw new Error('anthropic ' + r.status);
  if (o.tool) { const tu = j.content.find((c) => c && c.type === 'tool_use' && c.name === o.tool.name); if (tu && tu.input && typeof tu.input === 'object') return { text: '', json: tu.input }; }
  const text = j.content.filter((c) => c && c.type === 'text').map((c) => c.text || '').join('\n');
  return { text, json: null };
}
async function callOpenAI(env, o) {
  const msgs = [{ role: 'system', content: String(o.system || '') + (o.json ? schemaNote(o.tool) : '') }];
  for (const h of o.history || []) msgs.push({ role: h.role === 'assistant' ? 'assistant' : 'user', content: String(h.content || '') });
  const q = String(o.user || '');
  msgs.push({ role: 'user', content: o.image ? [{ type: 'text', text: q }, { type: 'image_url', image_url: { url: o.image } }] : q });
  const body = { model: o.model || modelOf(env, 'openai'), max_tokens: o.maxTokens || 1200, messages: msgs };
  if (typeof o.temperature === 'number') body.temperature = o.temperature;
  if (o.json) body.response_format = { type: 'json_object' };
  const r = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST', headers: { Authorization: 'Bearer ' + env.OPENAI_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body), signal: AbortSignal.timeout(o.timeout || TIMEOUT_MS),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('openai ' + r.status);
  return { text: (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '', json: null };
}
async function callGemini(env, o) {
  const contents = [];
  for (const h of o.history || []) contents.push({ role: h.role === 'assistant' ? 'model' : 'user', parts: [{ text: String(h.content || '') }] });
  const parts = [{ text: String(o.user || '') }];
  const im = dataUrl(o.image); if (im) parts.unshift({ inlineData: { mimeType: im.mime, data: im.b64 } });
  contents.push({ role: 'user', parts });
  const gc = { maxOutputTokens: o.maxTokens || 1200 };
  if (typeof o.temperature === 'number') gc.temperature = o.temperature;
  if (o.json) gc.responseMimeType = 'application/json';
  const body = { contents, generationConfig: gc };
  const sys = String(o.system || '') + (o.json ? schemaNote(o.tool) : '');
  if (sys.trim()) body.systemInstruction = { parts: [{ text: sys }] };
  if (o.grounding) body.tools = [{ google_search: {} }];
  const model = o.model || modelOf(env, 'gemini');
  const r = await googleFetch(env, '/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(o.timeout || TIMEOUT_MS),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('gemini ' + r.status);
  const ps = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [];
  return { text: ps.map((p) => p.text || '').join('\n'), json: null };
}
const CALL = { anthropic: callAnthropic, openai: callOpenAI, gemini: callGemini };

/* 순서대로 시도 · opts.skip = 이미 시도한 회사(원래 기능이 먼저 써 본 회사) · opts.model 은 첫 번째로 시도하는 회사에만 */
async function run(env, task, opts, wantJson) {
  const tried = [], skip = new Set(opts.skip || []);
  let order = routeOf(env, task).filter((p) => !skip.has(p) && hasKey(env, p));
  if (opts.only) order = order.filter((p) => opts.only.includes(p));
  let last = null;
  for (let i = 0; i < order.length; i++) {
    const p = order[i];
    tried.push(p);
    try {
      const o = Object.assign({}, opts, { json: wantJson, model: i === 0 && opts.model && opts.modelFor === p ? opts.model : undefined });
      const out = await CALL[p](env, o);
      if (wantJson) {
        const data = out.json || pickJson(out.text);
        if (data) return { data, provider: p, model: o.model || modelOf(env, p), tried };
        throw new Error(p + ' JSON 없음');
      }
      if (String(out.text || '').trim()) return { text: out.text, provider: p, model: o.model || modelOf(env, p), tried };
      throw new Error(p + ' 빈 답');
    } catch (e) { last = e; }
  }
  const err = new Error('AI 오류 — 모든 AI 가 답하지 못했어요' + (last ? ' (' + String(last.message || last).slice(0, 80) + ')' : ''));
  err.tried = tried; throw err;
}
export function aiJson(env, task, opts = {}) { return run(env, task, opts, true); }
export function aiText(env, task, opts = {}) { return run(env, task, opts, false); }

/* 원래 기능의 AI 부르기(first)가 실패하면 → 라우터로 나머지 회사 시도. AI_FALLBACK=off 면 예전과 똑같이 오류를 그대로 던진다 */
export async function withFallback(env, task, firstProvider, first, opts) {
  try { return await first(); }
  catch (e) {
    if (!fallbackOn(env)) throw e;
    try { const r = await aiJson(env, task, Object.assign({}, opts, { skip: [firstProvider] })); return r.data; }
    catch (e2) { throw e; }   /* 모두 실패하면 원래 오류 그대로 (화면 문구·환불 흐름 그대로) */
  }
}

/* ── 경유 (다른 서버 파일과 같은 방식: Supabase 서울 중계 · ENGINE_PROXY=off 면 바로) ── */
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
function googleFetch(env, path, init = {}) {
  const headers = new Headers(init.headers || {});
  headers.set('x-goog-api-key', env.GOOGLE_GENERATIVE_AI_API_KEY || '');
  const HOST = 'https://generativelanguage.googleapis.com';
  let target = HOST + path;
  const sbUrl = (env.SUPABASE_URL || '').replace(/\/+$/, '');
  const svc = env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (sbUrl && svc && (env.ENGINE_PROXY || env.GOOGLE_PROXY || 'on') !== 'off') {
    target = sbUrl + '/functions/v1/google-proxy' + path;
    headers.set('Authorization', 'Bearer ' + svc);
    headers.set('apikey', svc);
    headers.set('x-region', env.GOOGLE_PROXY_REGION || 'ap-northeast-2');
  }
  return fetch(target, { ...init, headers });
}

/* 배포 확인용 — 키 값은 보여 주지 않고 있는지만 */
export async function onRequestGet(context) {
  const env = context.env || {};
  const routes = {}; for (const k of Object.keys(ROUTES)) routes[k] = routeOf(env, k);
  return new Response(JSON.stringify({ ok: true, fallback: fallbackOn(env), routes, keys: { anthropic: hasKey(env, 'anthropic'), openai: hasKey(env, 'openai'), gemini: hasKey(env, 'gemini') } }),
    { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}
