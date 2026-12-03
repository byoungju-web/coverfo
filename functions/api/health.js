// functions/api/health.js — coverfo 🩺 AI 건강비서 2단계 (v553)
// © 2026 coverfo All Rights Reserved
//
// POST /api/health
//   ── 본인 (로그인) ──
//   { op:"share_get" }                                   → { ok, share:{ id, url, data, expires_at, comments:[…] } | null }
//   { op:"share_set", consent:true, data, pin, days }    → 보호자 공유 링크 만들기·고치기 (민감정보 별도 동의 필수 · PIN 6자리)
//   { op:"share_del" }                                   → 공유 링크와 댓글 모두 지우기 (언제든)
//   { op:"comment_del", cid }                            → 내 공유에 달린 댓글 하나 지우기
//   { op:"advice", consent:true, q, card, country }      → 🤖 AI 조언 1회 1크레딧 (진단·처방 없음 · 실패하면 크레딧 돌려줌 · 저장 안 함)
//   ── 보호자 (가입 없이 · 링크 + PIN) ──
//   { op:"view", id, pin }                               → { ok, owner, data, comments, expires_at }
//   { op:"comment", id, pin, name, text }                → 댓글 쓰기
//
// · 법 지키기 (개인정보보호법 민감정보):
//   - 건강 정보는 이용자가 '보호자 공유'를 켜고 별도 동의(consent:true)를 했을 때만, 이용자가 고른 항목만 서버에 저장한다.
//   - 링크 + PIN(6자리) 둘 다 있어야 열린다. PIN 은 해시로만 저장. 10번 틀리면 1시간 잠금.
//   - 보관 기간: 이용자가 고른 7일 또는 30일. 지나면 열리지 않고 지운다. 이용자는 언제든 지울 수 있고, 탈퇴하면 함께 지워진다.
//   - AI 조언: 질문·건강 카드 요약은 답을 만드는 데에만 쓰고 저장하지 않는다 (국외 이전 안내 + 동의 필수 · 화면에서).
//   - 진단·약 이름·용량 추천을 하지 않는다 (의료법). 위급 신호면 긴급번호 먼저.
// · 저장소: Supabase cf_health_share · cf_health_comment (sql/cf_health.sql 1번 실행). 서버(service_role)만 읽고 씀.
// · 크레딧: 다른 기능과 같은 cf_spend / cf_refund 를 부르기만 함 (결제·충전 코드는 건드리지 않음).

const AI_MODEL = 'claude-haiku-5-5';
const ADVICE_COST = 1;
const COMMENT_MAX = 200;
const FAIL_MAX = 10;
const FIELDS = ['name', 'birth', 'blood', 'cond', 'meds', 'allg', 'memo'];

export async function onRequestPost(context) {
  const env = context.env || {};
  const request = context.request;
  const c = sb(env);
  if (!c) return json({ error: 'Supabase 설정이 없습니다' }, 500);
  let b = {};
  try { b = await request.json(); } catch { return json({ error: '잘못된 요청입니다' }, 400); }
  const op = String(b.op || '');
  try {
    if (op === 'view') return json(await view(c, b));
    if (op === 'comment') return json(await comment(c, b));
    const uid = await userId(request, c);
    if (!uid) return json({ error: '로그인이 필요합니다', login: true }, 401);
    if (op === 'share_get') return json(await shareGet(c, uid, request));
    if (op === 'share_set') return json(await shareSet(c, uid, b, request));
    if (op === 'share_del') { await req(c, 'DELETE', 'cf_health_share?user_id=eq.' + uid); return json({ ok: true }); }
    if (op === 'comment_del') {
      const cid = parseInt(b.cid, 10);
      const s = await myShare(c, uid);
      if (!s || !Number.isFinite(cid)) return json({ error: '지울 댓글이 없어요' }, 400);
      await req(c, 'DELETE', 'cf_health_comment?id=eq.' + cid + '&share_id=eq.' + s.id);
      return json({ ok: true });
    }
    if (op === 'advice') return await advice(env, c, uid, b);
    return json({ error: '잘못된 요청입니다' }, 400);
  } catch (e) {
    if (e && e.status) return json({ error: e.message }, e.status);
    const m = String((e && e.message) || e);
    if (/cf_health/.test(m) && /404|42P01|does not exist|schema cache/.test(m)) return json({ error: '건강비서 표가 아직 없어요. Supabase 에서 sql/cf_health.sql 을 한 번 실행해 주세요.', setup: true }, 500);
    return json({ error: m.slice(0, 300) }, 500);
  }
}

/* ── 공유 ── */
function cleanData(d) {
  const o = {};
  d = d && typeof d === 'object' ? d : {};
  FIELDS.forEach((k) => { const v = clean(d[k], k === 'name' ? 20 : k === 'birth' ? 10 : k === 'blood' ? 4 : 200); if (v) o[k] = v; });
  if (o.birth && !/^\d{4}-\d{2}-\d{2}$/.test(o.birth)) delete o.birth;
  if (o.blood && !/^(A|B|O|AB)[+-]$/.test(o.blood)) delete o.blood;
  const ppl = Array.isArray(d.ppl) ? d.ppl.slice(0, 5).map((p) => ({ name: clean(p && p.name, 20), tel: clean(p && p.tel, 24).replace(/[^0-9+\- ]/g, '') })).filter((p) => p.name || p.tel) : [];
  if (ppl.length) o.ppl = ppl;
  const nick = clean(d.nick, 12); if (nick) o.nick = nick;
  return o;
}
async function myShare(c, uid) {
  const r = await req(c, 'GET', 'cf_health_share?select=id,data,expires_at,updated_at&user_id=eq.' + uid + '&limit=1');
  const s = Array.isArray(r) && r[0];
  if (!s) return null;
  if (new Date(s.expires_at).getTime() < Date.now()) { await req(c, 'DELETE', 'cf_health_share?id=eq.' + s.id); return null; }
  return s;
}
async function comments(c, id) {
  const r = await req(c, 'GET', 'cf_health_comment?select=id,name,text,created_at&share_id=eq.' + id + '&order=created_at.desc&limit=' + COMMENT_MAX);
  return Array.isArray(r) ? r : [];
}
async function shareGet(c, uid, request) {
  const s = await myShare(c, uid);
  if (!s) return { ok: true, share: null };
  return { ok: true, share: { id: s.id, url: new URL(request.url).origin + '/health/v/?id=' + s.id, data: s.data, expires_at: s.expires_at, comments: await comments(c, s.id) } };
}
async function shareSet(c, uid, b, request) {
  if (b.consent !== true) throw httpErr(400, '건강 정보(민감정보)를 보호자에게 보여 주려면 동의가 필요해요');
  const data = cleanData(b.data);
  if (!Object.keys(data).length) throw httpErr(400, '공유할 내용을 하나 이상 골라 주세요');
  const days = Number(b.days) === 7 ? 7 : 30;
  const pin = String(b.pin || '').trim();
  const old = await myShare(c, uid);
  if (!/^\d{6}$/.test(pin) && !old) throw httpErr(400, 'PIN 6자리 숫자를 정해 주세요');
  if (pin && !/^\d{6}$/.test(pin)) throw httpErr(400, 'PIN 은 숫자 6자리예요');
  const now = new Date().toISOString();
  const expires_at = new Date(Date.now() + days * 86400e3).toISOString();
  if (old) {
    const patch = { data, expires_at, updated_at: now, consent_at: now };
    if (pin) { patch.pin_hash = await pinHash(old.id, pin); patch.fails = 0; patch.locked_until = null; }
    await req(c, 'PATCH', 'cf_health_share?id=eq.' + old.id + '&user_id=eq.' + uid, patch);
    return shareGet(c, uid, request);
  }
  for (let i = 0; i < 4; i++) {
    const id = newId();
    try {
      await req(c, 'POST', 'cf_health_share', { id, user_id: uid, data, pin_hash: await pinHash(id, pin), expires_at, consent_at: now }, 'return=minimal');
      return shareGet(c, uid, request);
    } catch (e) { if (!/409|23505|duplicate/.test(String(e && e.message))) throw e; }
  }
  throw httpErr(500, '링크를 만들지 못했어요. 다시 해 주세요');
}

/* ── 보호자 ── */
async function openShare(c, b) {
  const id = cleanId(b.id);
  if (!id) throw httpErr(404, '링크가 올바르지 않아요');
  const r = await req(c, 'GET', 'cf_health_share?select=id,data,pin_hash,fails,locked_until,expires_at&id=eq.' + id + '&limit=1');
  const s = Array.isArray(r) && r[0];
  if (!s) throw httpErr(404, '없거나 지워진 링크예요');
  if (new Date(s.expires_at).getTime() < Date.now()) { await req(c, 'DELETE', 'cf_health_share?id=eq.' + id); throw httpErr(404, '기간이 지나 지워진 링크예요'); }
  if (s.locked_until && new Date(s.locked_until).getTime() > Date.now()) throw httpErr(429, 'PIN 을 여러 번 틀려서 1시간 동안 잠겼어요');
  const pin = String(b.pin || '').trim();
  if (!/^\d{6}$/.test(pin) || (await pinHash(id, pin)) !== s.pin_hash) {
    const fails = (s.fails | 0) + 1;
    await req(c, 'PATCH', 'cf_health_share?id=eq.' + id, fails >= FAIL_MAX ? { fails: 0, locked_until: new Date(Date.now() + 3600e3).toISOString() } : { fails });
    throw httpErr(403, 'PIN 이 맞지 않아요' + (fails >= FAIL_MAX ? ' (1시간 잠김)' : ' (' + (FAIL_MAX - fails) + '번 더 틀리면 잠겨요)'));
  }
  if (s.fails) await req(c, 'PATCH', 'cf_health_share?id=eq.' + id, { fails: 0 });
  return s;
}
async function view(c, b) {
  const s = await openShare(c, b);
  return { ok: true, data: s.data, expires_at: s.expires_at, comments: await comments(c, s.id) };
}
async function comment(c, b) {
  const s = await openShare(c, b);
  const name = clean(b.name, 12), text = clean(b.text, 300);
  if (!name || !text) throw httpErr(400, '이름(관계)과 댓글을 적어 주세요');
  const cnt = await comments(c, s.id);
  if (cnt.length >= COMMENT_MAX) throw httpErr(429, '댓글이 너무 많아요 (' + COMMENT_MAX + '개)');
  await req(c, 'POST', 'cf_health_comment', { share_id: s.id, name, text }, 'return=minimal');
  return { ok: true, comments: await comments(c, s.id) };
}

/* ── 🤖 AI 조언 (1크레딧) ── */
const EMN = { KR: '119', JP: '119', CN: '120', TW: '119', HK: '999', US: '911', CA: '911', MX: '911', GB: '999', AU: '000', NZ: '111', TH: '1669', VN: '115', PH: '911', SG: '995', MY: '999', IN: '112', AE: '998', CH: '144', NO: '113' };
const SYS = [
  'You are "AI 건강비서" inside the coverfo app. Answer in Korean, warm and plain, for a non-expert adult.',
  'You give general health information and self-care guidance only. You are NOT a doctor.',
  'NEVER diagnose ("~병입니다", "~일 가능성이 높아요" are not allowed). Do not name a disease as the cause.',
  'NEVER recommend a specific medicine, dose or change to prescribed medicine. For medicine questions say to ask a pharmacist (약사) or the doctor who prescribed it.',
  'If anything sounds like an emergency (chest pain, trouble breathing, fainting/unconscious, heavy bleeding, sudden weakness or slurred speech, severe allergic reaction, suicidal thoughts, high fever in an infant, poisoning), start with one line: "🚨 지금 바로 {EMN}에 전화하세요" and keep the rest very short.',
  'Format (short, max about 500 Korean characters):',
  '1) 🚦 지금 할 일 — one or two lines (긴급 / 오늘 병원 / 지켜보기).',
  '2) 🏡 생활 관리 — 2~4 short bullet tips (rest, water, food, sleep, what to watch).',
  '3) 🏥 병원에 가 볼 때 — when to go and which 진료과 is usually seen first (e.g. 내과, 가정의학과, 이비인후과), without saying what the disease is.',
  '4) End with exactly: "※ 진단이 아닌 일반 정보예요. 걱정되면 의사·약사와 상담하세요."',
  'Use the health card only as background (e.g. allergies). Never repeat the person\'s private details back in full.',
].join('\n');
async function advice(env, c, uid, b) {
  if (b.consent !== true) return json({ error: 'AI 조언을 받으려면 안내에 동의해 주세요' }, 400);
  const q = clean(b.q, 600);
  if (q.length < 2) return json({ error: '어디가 어떤지 적어 주세요' }, 400);
  if (!env.ANTHROPIC_API_KEY) return json({ error: 'AI 설정이 없어요' }, 500);
  const card = cleanData(b.card); delete card.name; delete card.ppl; delete card.nick;
  const ctry = /^[A-Z]{2}$/.test(String(b.country || '')) ? String(b.country) : 'KR';
  const em = EMN[ctry] || '112';
  const job = await spend(c, uid, ADVICE_COST, 'health-advice');
  if (job === false) return json({ error: '크레딧이 부족해요 (' + ADVICE_COST + '크레딧 필요)', need: ADVICE_COST, short: true }, 402);
  if (job == null) return json({ error: '크레딧 차감을 못 했어요. 잠시 뒤 다시 해 주세요' }, 500);
  try {
    const bg = Object.keys(card).length ? '\n\n[건강 카드 참고]\n' + Object.keys(card).map((k) => ({ birth: '생년월일', blood: '혈액형', cond: '지병', meds: '먹는 약', allg: '알레르기', memo: '메모' })[k] + ': ' + card[k]).join('\n') : '';
    const body = { model: AI_MODEL, max_tokens: 900, system: SYS.replace('{EMN}', em) + '\nThe emergency number in this person\'s country is ' + em + '.', messages: [{ role: 'user', content: '[질문]\n' + q + bg }] };
    const r = await anthropic(env, body);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { await refund(c, job); return json({ error: 'AI 오류 (' + r.status + ') — 크레딧은 돌려드렸어요' }, 502); }
    const text = (j.content || []).filter((x) => x.type === 'text').map((x) => x.text).join('').trim();
    if (!text) { await refund(c, job); return json({ error: 'AI 답이 비었어요 — 크레딧은 돌려드렸어요' }, 502); }
    await done(c, job);
    return json({ ok: true, text, cost: ADVICE_COST, em });
  } catch (e) {
    await refund(c, job);
    return json({ error: 'AI 오류 — 크레딧은 돌려드렸어요' }, 500);
  }
}

/* ── 도우미 ── */
function json(d, s = 200) { return new Response(JSON.stringify(d), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } }); }
function httpErr(status, message) { const e = new Error(message); e.status = status; return e; }
function clean(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b-\u001f<>]/g, ' ').trim().slice(0, max); }
function cleanId(v) { const s = String(v || ''); return /^[A-Za-z0-9]{10}$/.test(s) ? s : ''; }
function newId() { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'; const u = new Uint8Array(10); crypto.getRandomValues(u); let s = ''; u.forEach((x) => { s += A[x % A.length]; }); return s; }
async function pinHash(id, pin) { const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('cf-health:' + id + ':' + pin)); return [...new Uint8Array(d)].map((x) => x.toString(16).padStart(2, '0')).join(''); }
function sb(env) { const url = String(env.SUPABASE_URL || '').replace(/\/+$/, ''); const svc = env.SUPABASE_SERVICE_ROLE_KEY || ''; return url && svc ? { url, svc } : null; }
function hdr(c) { return { apikey: c.svc, Authorization: 'Bearer ' + c.svc, 'Content-Type': 'application/json' }; }
async function userId(request, c) {
  const token = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!token || token.startsWith('sd1.')) return '';
  try {
    const r = await fetch(c.url + '/auth/v1/user', { headers: { apikey: c.svc, Authorization: 'Bearer ' + token } });
    if (!r.ok) return '';
    const u = await r.json();
    return u && u.id && /^[0-9a-f-]{36}$/i.test(String(u.id)) ? String(u.id) : '';
  } catch { return ''; }
}
async function req(c, method, path, body, prefer) {
  const h = hdr(c);
  if (prefer) h.Prefer = prefer;
  const r = await fetch(c.url + '/rest/v1/' + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text();
  if (!r.ok) throw new Error('cf_health DB ' + r.status + ': ' + t.slice(0, 200));
  try { return t ? JSON.parse(t) : null; } catch { return null; }
}
/* 크레딧 (apps.js 와 같은 방식: cf_spend 를 부르기만 함) */
async function spend(c, uid, cost, label) {
  for (const kind of ['app', 'relay', 'chat']) {
    try {
      const r = await fetch(c.url + '/rest/v1/rpc/cf_spend', { method: 'POST', headers: hdr(c), body: JSON.stringify({ p_user: uid, p_cost: cost, p_kind: kind, p_prompt: label }) });
      if (!r.ok) continue;
      const res = await r.json();
      if (res && res.ok) return res.job_id != null ? String(res.job_id) : 'ok';
      return false;
    } catch {}
  }
  return null;
}
async function refund(c, job) {
  if (!job || job === 'ok') return;
  try { await fetch(c.url + '/rest/v1/rpc/cf_refund', { method: 'POST', headers: hdr(c), body: JSON.stringify({ p_job: isNaN(Number(job)) ? job : Number(job) }) }); } catch {}
}
async function done(c, job) {
  if (!job || job === 'ok') return;
  try { await fetch(c.url + '/rest/v1/cf_jobs?id=eq.' + encodeURIComponent(job), { method: 'PATCH', headers: hdr(c), body: JSON.stringify({ status: 'done', updated_at: new Date().toISOString() }) }); } catch {}
}
function anthropic(env, body) {
  const headers = new Headers({ 'x-api-key': env.ANTHROPIC_API_KEY || '', 'anthropic-version': '2023-06-01', 'content-type': 'application/json' });
  let target = 'https://api.anthropic.com/v1/messages';
  const sbUrl = (env.SUPABASE_URL || '').replace(/\/+$/, ''), svc = env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (sbUrl && svc && (env.ENGINE_PROXY || 'on') !== 'off') {
    target = sbUrl + '/functions/v1/anthropic-relay/v1/messages';
    headers.set('Authorization', 'Bearer ' + svc); headers.set('apikey', svc); headers.set('x-region', env.GOOGLE_PROXY_REGION || 'ap-northeast-2');
  }
  return fetch(target, { method: 'POST', headers, body: JSON.stringify(body) });
}
