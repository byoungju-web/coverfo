// functions/api/india.js — coverfo 🇮🇳 인도 이용자 권리 (v901)
// © 2026 coverfo All Rights Reserved
//
// 👤 대신할 사람 (DPDP Act 제14조 · Rules 14(4)) — 화면 /india/nominee/
//   이용자(인도에서 가입했거나 인도에서 접속 · 운영자는 시험용):
//     { op:'nom_list' } · { op:'nom_add' } → { code } (한 번만 보여 줌 · 서버에는 해시만 · 3개까지) · { op:'nom_del', id } · { op:'nom_stop' } 요청 멈추기(그 코드도 없앰) · { op:'nom_keep' } 요청만 멈추기
//   대신할 사람(로그인 없이 코드로):
//     { op:'claim', code, reason:'death'|'incapacity', truth:true } → 30일 기다림 시작 · { op:'claim_state', code }
//     30일 뒤, 그동안 계정이 쓰이지 않았을 때만: { op:'claim_export', code, part } 내려받기 · { op:'claim_erase', code, confirm:'DELETE' } 계정 삭제
//   · 요청한 뒤 이용자가 로그인하거나 coverfo 를 열면 요청은 저절로 멈춤 · 이용자 화면에 알림
//   · 이름·연락처·증명서는 받지 않음 (유출돼도 문제없게)
// 🚨 유출 안내문
//     { op:'alert' } (로그인) → { breach:{id,body}|null, claim:{at}|null } · { op:'breach_seen', id }
//     운영자: { op:'breach_on', body:{en,hi,ko} } · { op:'breach_off' }
// 🎙 운영자: { op:'vnote_left', del:false|true } 이미 탈퇴한 사람의 남은 음성 메모 찾기·지우기
// 표: sql/v901_india_more.sql

import { TABLES, PER, clean } from './my-data.js';
import { otpNeed } from './admin-gate.js';   // v903 🔐
const WAIT = 30 * 864e5, MAX = 3, NOTES = 40;
const J = (o, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const E = (code, st) => J({ ok: false, error: code }, st);

export async function onRequestPost({ request, env }) {
  const url = String((env && env.SUPABASE_URL) || '').replace(/\/+$/, ''), svc = (env && env.SUPABASE_SERVICE_ROLE_KEY) || '';
  if (!url || !svc) return E('setup', 500);
  let b = {}; try { b = await request.json(); } catch { return E('bad', 400); }
  const op = String((b && b.op) || ''), H = { apikey: svc, Authorization: 'Bearer ' + svc, 'Content-Type': 'application/json' };
  const db = async (method, path, body, prefer) => {
    const r = await fetch(url + '/rest/v1/' + path, { method, headers: prefer ? Object.assign({ Prefer: prefer }, H) : H, body: body === undefined ? undefined : JSON.stringify(body) });
    const t = await r.text(); if (!r.ok) throw new Error('db ' + r.status); try { return t ? JSON.parse(t) : null; } catch { return null; }
  };
  const rpc = (n, a) => db('POST', 'rpc/' + n, a || {});
  try {
    if (op.startsWith('claim')) return await claim({ op, b, db, rpc, url, H, env });

    /* 로그인한 이용자 */
    const tok = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
    let u = null; if (tok) { const r = await fetch(url + '/auth/v1/user', { headers: { apikey: svc, Authorization: 'Bearer ' + tok } }); if (r.ok) u = await r.json(); }
    const uid = u && /^[0-9a-f-]{36}$/i.test(u.id || '') ? u.id : ''; if (!uid) return E('login', 401);
    const admins = String((env && env.ADMIN_EMAILS) || '').toLowerCase().split(',').map((x) => x.trim()).filter(Boolean), admin = !!u.email && admins.includes(String(u.email).toLowerCase()) && !otpNeed(request, u);   /* v903 6자리 인증번호까지 */
    const me = 'user_id=eq.' + uid, inIndia = String((request.cf && request.cf.country) || '') === 'IN';

    if (op === 'breach_on' || op === 'breach_off' || op === 'vnote_left') {
      if (!admin) return E('admin', 403);
      if (op === 'vnote_left') return J(await vnoteLeft(env, rpc, b.del === true));
      if (op === 'breach_on') {
        const x = {}; for (const l of ['en', 'hi', 'ko']) x[l] = String((b.body && b.body[l]) || '').trim().slice(0, 6000);
        if (!x.en || !x.hi || !x.ko) return E('empty', 400);
        if (/TO BE CONFIRMED/.test(x.en + x.hi + x.ko)) return E('tbc', 400);
        await db('PATCH', 'cf_in_breach?is_on=eq.true', { is_on: false, ended_at: new Date().toISOString() }, 'return=minimal');
        const r = await db('POST', 'cf_in_breach', { body: x }, 'return=representation');
        return J({ ok: true, id: r && r[0] && r[0].id });
      }
      await db('PATCH', 'cf_in_breach?is_on=eq.true', { is_on: false, ended_at: new Date().toISOString() }, 'return=minimal');
      return J({ ok: true });
    }

    const can = inIndia || (await rpc('cf_in_is', { p_user: uid })) === true;
    if (op === 'alert') {
      const [br, cl] = await Promise.all([can ? db('GET', 'cf_in_breach?select=id,body&is_on=eq.true&order=id.desc&limit=1') : [], db('GET', 'cf_in_nominee?select=claimed_at&claimed_at=not.is.null&order=claimed_at.asc&limit=1&' + me)]);
      let breach = (br && br[0]) || null;
      if (breach) { const s = await db('GET', 'cf_in_breach_seen?select=breach_id&breach_id=eq.' + breach.id + '&' + me); if (s && s[0]) breach = null; }
      return J({ ok: true, breach, claim: cl && cl[0] ? { at: cl[0].claimed_at } : null });
    }
    if (op === 'breach_seen') {
      if (!can || !/^\d{1,15}$/.test(String(b.id))) return E('bad', 400);
      await db('POST', 'cf_in_breach_seen?on_conflict=breach_id,user_id', { breach_id: +b.id, user_id: uid }, 'resolution=ignore-duplicates,return=minimal'); return J({ ok: true });
    }
    if (op === 'nom_stop') { await db('DELETE', 'cf_in_nominee?claimed_at=not.is.null&' + me, undefined, 'return=minimal'); return J({ ok: true }); }
    if (op === 'nom_keep') { await db('PATCH', 'cf_in_nominee?claimed_at=not.is.null&' + me, { claimed_at: null, reason: 'stopped' }, 'return=minimal'); return J({ ok: true }); }
    if (op === 'nom_del') { if (!/^\d{1,15}$/.test(String(b.id))) return E('bad', 400); await db('DELETE', 'cf_in_nominee?id=eq.' + b.id + '&' + me, undefined, 'return=minimal'); return J({ ok: true }); }
    if (op === 'nom_list' || op === 'nom_add') {
      const L = (await db('GET', 'cf_in_nominee?select=id,created_at,claimed_at&order=id.asc&' + me)) || [];
      if (op === 'nom_list') return J({ ok: true, can: can || admin, max: MAX, items: L });
      if (!can && !admin) return E('country', 403);
      if (L.length >= MAX) return E('max', 409);
      const code = newCode(); await db('POST', 'cf_in_nominee', { user_id: uid, code_hash: await hash(code) }, 'return=minimal');
      return J({ ok: true, code });
    }
    return E('bad', 400);
  } catch (e) { return E(/^db 404/.test(String(e && e.message)) ? 'setup' : 'server', 500); }
}

/* 헷갈리는 글자(0 O 1 I L U)를 뺀 30자 가운데 20자 */
const ABC = '23456789ABCDEFGHJKMNPQRSTVWXYZ';
function newCode() { let s = ''; while (s.length < 20) for (const x of crypto.getRandomValues(new Uint8Array(40))) if (x < 240 && s.length < 20) s += ABC[x % 30]; return s.replace(/(.{5})(?=.)/g, '$1-'); }
async function hash(code) { const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('cf-nominee:' + String(code).toUpperCase().replace(/[^0-9A-Z]/g, ''))); return [...new Uint8Array(d)].map((x) => x.toString(16).padStart(2, '0')).join(''); }

async function claim({ op, b, db, rpc, url, H, env }) {
  if (String(b.code || '').replace(/[^0-9a-z]/gi, '').length !== 20) return E('code', 404);
  const n = ((await db('GET', 'cf_in_nominee?select=id,user_id,claimed_at,reason&code_hash=eq.' + (await hash(b.code)))) || [])[0]; if (!n) return E('code', 404);
  const row = 'cf_in_nominee?id=eq.' + n.id;
  if (op === 'claim') {
    if (!['death', 'incapacity'].includes(b.reason) || b.truth !== true) return E('bad', 400);
    if (!n.claimed_at) { n.claimed_at = new Date().toISOString(); n.reason = b.reason; await db('PATCH', row, { claimed_at: n.claimed_at, reason: n.reason }, 'return=minimal'); }
  }
  if (!n.claimed_at) return J({ ok: true, state: n.reason === 'stopped' ? 'used' : 'none' });
  const at = Date.parse(n.claimed_at), last = Date.parse((await rpc('cf_in_last_use', { p_user: n.user_id })) || '') || 0;
  if (last > at) { await db('PATCH', row, { claimed_at: null, reason: 'stopped' }, 'return=minimal'); return J({ ok: true, state: 'used' }); }   /* 요청 뒤에 계정이 쓰임 → 멈춤 */
  const open = at + WAIT; if (Date.now() < open) return J({ ok: true, state: 'wait', open: new Date(open).toISOString() });
  const uid = n.user_id, q = encodeURIComponent(uid), parts = Math.ceil(TABLES.length / PER) + 1;
  if (op === 'claim_export') {   /* 이용자 본인의 📥 내 데이터 다운로드와 같은 내용 */
    const part = Math.floor(+b.part); if (!(part >= 0 && part < parts)) return E('bad', 400);
    const out = { ok: true, part, parts };
    if (part === 0) { const r = await fetch(url + '/auth/v1/admin/users/' + q, { headers: H }); const u = r.ok ? await r.json() : {}; out.account = { id: uid, email: u.email || '', created_at: u.created_at || '', last_sign_in_at: u.last_sign_in_at || '' }; }
    if (part === parts - 1) {
      out.vnote = []; if (env.MEDIA) { const l = await env.MEDIA.list({ prefix: 'vnote/' + uid + '/', limit: NOTES }); for (const o of l.objects || []) { const g = await env.MEDIA.get(o.key); if (g) try { out.vnote.push(JSON.parse(await g.text())); } catch {} } out.vnoteMore = !!l.truncated; }
      return J(out);
    }
    out.tables = {};
    await Promise.all(TABLES.slice(part * PER, part * PER + PER).map(async ([t, col]) => { try { const r = await db('GET', t + '?select=*&' + col + '=eq.' + q + '&limit=1000'); if (r && r.length) out.tables[t] = clean(r); } catch {} }));
    return J(out);
  }
  if (op === 'claim_erase') {
    if (b.confirm !== 'DELETE') return E('bad', 400);
    /* 계정만 지우면 월 구독 결제가 이어지므로, 설정의 계정 탈퇴와 똑같이 구독을 먼저 해지한다. 해지하지 못하면 지우지 않는다 */
    const now = new Date().toISOString(), s = await fetch(url + '/rest/v1/cf_subs?user_id=eq.' + q + '&status=in.(active,canceled,pending,charging)', { method: 'PATCH', headers: Object.assign({ Prefer: 'return=minimal' }, H), body: JSON.stringify({ status: 'canceled', next_at: null, billing_key: null, paid_until: now, canceled_at: now, updated_at: now }) });
    if (!s.ok && s.status !== 404) return E('server', 502);
    const r = await fetch(url + '/auth/v1/admin/users/' + q, { method: 'DELETE', headers: H }); if (!r.ok && r.status !== 404) return E('server', 502);
    return J({ ok: true, state: 'erased' });
  }
  return J({ ok: true, state: 'open', parts });
}

/* 이미 탈퇴한 사람의 음성 메모 글 (v901 전에는 탈퇴해도 남았음) — 계정이 정말 없는 번호만 */
async function vnoteLeft(env, rpc, del) {
  const m = env.MEDIA; if (!m || typeof m.list !== 'function') return { ok: false, error: 'store' };
  const ids = []; let cur;
  for (let i = 0; i < 10; i++) { const l = await m.list({ prefix: 'vnote/', delimiter: '/', cursor: cur }); (l.delimitedPrefixes || []).forEach((p) => { const x = p.split('/')[1]; if (/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(x)) ids.push(x); }); if (!l.truncated) break; cur = l.cursor; }
  const gone = ids.length ? await rpc('cf_gone_users', { p_ids: ids }) : [], list = (Array.isArray(gone) ? gone : []).map((x) => (typeof x === 'string' ? x : x && x.cf_gone_users)).filter((x) => ids.includes(x));
  let files = 0; if (del) for (const id of list.slice(0, 20)) { const l = await m.list({ prefix: 'vnote/' + id + '/', limit: 1000 }), k = (l.objects || []).map((o) => o.key); if (k.length) { await m.delete(k); files += k.length; } }
  return { ok: true, people: list.length, files, left: del ? Math.max(0, list.length - 20) : list.length };
}
