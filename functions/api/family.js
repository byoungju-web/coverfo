// functions/api/family.js — coverfo 👪 가족 챙김 1단계 (v557) · 무료
// © 2026 coverfo All Rights Reserved
//
// POST /api/family  (모두 로그인)
//   { op:"list" }                                     → 내가 챙기는 가족(owner) · 나를 챙기는 가족(member) + 항목 + 최근 7일 기록
//   { op:"invite", owner_name, member_name }          → 초대 링크 만들기 (24시간) → { url }
//   { op:"join_info", token }                         → 초대한 사람 이름 (수락 전 보여 주기)
//   { op:"join", token, consent:true, tz }            → 부모님이 수락 (건강 정보 공유 별도 동의 필수)
//   { op:"item_set", link_id, id?, title, times[] }   → 챙길 항목 만들기·고치기 (자녀만)
//   { op:"item_del", id }                             → 항목 지우기 (자녀만)
//   { op:"check", item_id, tm }                       → ✔ 먹었어요 (부모님만 · 오늘 · 부모님 폰 날짜)
//   { op:"due", tz }                                  → 지금 먹을 것 (부모님 · 앞뒤 2시간) — 소리 "약 먹었어"
//   { op:"unlink", link_id }                          → 연결 끊기 (둘 중 누구나) → 항목·기록 함께 삭제
// · 알림(부모님께 약 시간 · 자녀에게 확인/미확인)은 5분마다 깨는 /api/hub cron_tick 의 familyCron 이 보낸다 (웹 알림 · 자녀 카톡 나에게).
// · 법: 약 복용 기록은 건강 정보(민감정보) → 정보 주인(부모님)이 수락할 때 별도 동의를 받는다. 위치·병명은 받지 않는다.
// · 저장소: sql/cf_family.sql (cf_family_link · cf_family_item · cf_family_check). 결제·크레딧 코드 없음.

const INVITE_HOURS = 24;
const LINK_MAX = 10;
const ITEM_MAX = 10;

export async function onRequestPost(context) {
  const env = context.env || {};
  const request = context.request;
  const c = sb(env);
  if (!c) return json({ error: 'Supabase 설정이 없습니다' }, 500);
  let b = {};
  try { b = await request.json(); } catch { return json({ error: '잘못된 요청입니다' }, 400); }
  const op = String(b.op || '');
  try {
    if (op === 'join_info') return json(await joinInfo(c, b));
    const uid = await userId(request, c);
    if (!uid) return json({ error: '로그인이 필요합니다', login: true }, 401);
    if (op === 'list') return json(await list(c, uid));
    if (op === 'invite') return json(await invite(c, uid, b, request));
    if (op === 'join') return json(await join(c, uid, b));
    if (op === 'item_set') return json(await itemSet(c, uid, b));
    if (op === 'item_del') return json(await itemDel(c, uid, b));
    if (op === 'check') return json(await check(c, uid, b));
    if (op === 'due') return json(await due(c, uid, b));
    if (op === 'unlink') return json(await unlink(c, uid, b));
    return json({ error: '잘못된 요청입니다' }, 400);
  } catch (e) {
    if (e && e.status) return json({ error: e.message }, e.status);
    const m = String((e && e.message) || e);
    if (/cf_family/.test(m) && /404|42P01|does not exist|schema cache/.test(m)) return json({ error: '가족 챙김 표가 아직 없어요. Supabase 에서 sql/cf_family.sql 을 한 번 실행해 주세요.', setup: true }, 500);
    return json({ error: m.slice(0, 300) }, 500);
  }
}

/* ── 시각 (부모님 폰 시간대) ── */
function localNow(tz) { return new Date(Date.now() + (Number(tz) || 0) * 60000); }   // UTC 필드를 그 시간대 시각으로 읽음
function dayOf(tz) { return localNow(tz).toISOString().slice(0, 10); }
function minsOf(tm) { const m = /^(\d{2}):(\d{2})$/.exec(tm || ''); return m ? (+m[1]) * 60 + (+m[2]) : -1; }
function cleanTz(v) { const n = parseInt(v, 10); return Number.isFinite(n) && n >= -720 && n <= 840 ? n : 540; }

/* ── 목록 ── */
async function list(c, uid) {
  const links = await req(c, 'GET', 'cf_family_link?select=id,owner,member,owner_name,member_name,invite,invite_exp,consent_at,tz,created_at&or=(owner.eq.' + uid + ',member.eq.' + uid + ')&order=created_at.asc&limit=40');
  const L = (Array.isArray(links) ? links : []).filter((l) => l.member || (l.invite_exp && Date.parse(l.invite_exp) > Date.now()));
  const ids = L.filter((l) => l.member).map((l) => l.id);
  let items = [], checks = [];
  if (ids.length) {
    const inL = 'in.(' + ids.join(',') + ')';
    items = await req(c, 'GET', 'cf_family_item?select=id,link_id,title,times,is_on&link_id=' + inL + '&order=id.asc&limit=200') || [];
    const since = new Date(Date.now() - 8 * 86400e3).toISOString().slice(0, 10);
    checks = await req(c, 'GET', 'cf_family_check?select=item_id,link_id,day,tm,status,at&link_id=' + inL + '&day=gte.' + since + '&order=day.desc&limit=1000') || [];
  }
  const pack = (l) => ({
    id: l.id, role: l.owner === uid ? 'owner' : 'member', owner_name: l.owner_name, member_name: l.member_name,
    joined: !!l.member, invite_url: !l.member && l.invite ? 'https://coverfo.com/family/?join=' + l.invite : '', invite_exp: l.member ? null : l.invite_exp,
    tz: l.tz, today: dayOf(l.tz),
    items: items.filter((x) => x.link_id === l.id),
    checks: checks.filter((x) => x.link_id === l.id),
  });
  return { ok: true, links: L.map(pack) };
}

/* ── 초대 (자녀) ── */
async function invite(c, uid, b, request) {
  const owner_name = clean(b.owner_name, 10), member_name = clean(b.member_name, 10);
  if (!owner_name || !member_name) throw httpErr(400, '서로 부르는 이름을 적어 주세요 (예: 딸 · 엄마)');
  const mine = await req(c, 'GET', 'cf_family_link?select=id&owner=eq.' + uid + '&limit=' + (LINK_MAX + 1));
  if (Array.isArray(mine) && mine.length >= LINK_MAX) throw httpErr(429, '가족은 ' + LINK_MAX + '명까지 연결할 수 있어요');
  for (let i = 0; i < 4; i++) {
    const id = rid(10), token = rid(20);
    try {
      await req(c, 'POST', 'cf_family_link', { id, owner: uid, owner_name, member_name, invite: token, invite_exp: new Date(Date.now() + INVITE_HOURS * 3600e3).toISOString() }, 'return=minimal');
      return { ok: true, id, url: new URL(request.url).origin + '/family/?join=' + token, hours: INVITE_HOURS };
    } catch (e) { if (!/409|23505|duplicate/.test(String(e && e.message))) throw e; }
  }
  throw httpErr(500, '초대 링크를 만들지 못했어요');
}
async function byToken(c, token) {
  const t = String(token || '');
  if (!/^[A-Za-z0-9]{20}$/.test(t)) throw httpErr(404, '초대 링크가 올바르지 않아요');
  const r = await req(c, 'GET', 'cf_family_link?select=id,owner,member,owner_name,member_name,invite_exp&invite=eq.' + t + '&limit=1');
  const l = Array.isArray(r) && r[0];
  if (!l || l.member) throw httpErr(404, '이미 쓴 초대 링크이거나 없는 링크예요');
  if (!l.invite_exp || Date.parse(l.invite_exp) < Date.now()) throw httpErr(410, '초대 링크 기간(24시간)이 지났어요. 새 링크를 받아 주세요');
  return l;
}
async function joinInfo(c, b) {
  const l = await byToken(c, b.token);
  return { ok: true, owner_name: l.owner_name, member_name: l.member_name };
}
async function join(c, uid, b) {
  if (b.consent !== true) throw httpErr(400, '약 복용 기록(건강 정보)을 보여 주는 데 동의해야 연결돼요');
  const l = await byToken(c, b.token);
  if (l.owner === uid) throw httpErr(400, '초대한 본인 계정이에요. 가족(부모님) 폰에서 로그인한 뒤 열어 주세요');
  const now = new Date().toISOString();
  const r = await req(c, 'PATCH', 'cf_family_link?id=eq.' + l.id + '&member=is.null', { member: uid, invite: null, invite_exp: null, consent_at: now, tz: cleanTz(b.tz) }, 'return=representation');
  if (!Array.isArray(r) || !r.length) throw httpErr(409, '이미 연결된 링크예요');
  return { ok: true, id: l.id, owner_name: l.owner_name };
}

/* ── 항목 (자녀) ── */
async function ownLink(c, uid, id) {
  const r = await req(c, 'GET', 'cf_family_link?select=id,owner,member,tz&id=eq.' + cleanId(id) + '&limit=1');
  const l = Array.isArray(r) && r[0];
  if (!l || l.owner !== uid) throw httpErr(403, '내가 챙기는 가족만 고칠 수 있어요');
  return l;
}
async function itemSet(c, uid, b) {
  const l = await ownLink(c, uid, b.link_id);
  const title = clean(b.title, 20);
  if (!title) throw httpErr(400, '챙길 이름을 적어 주세요 (예: 혈압약)');
  const times = [...new Set((Array.isArray(b.times) ? b.times : []).map((t) => String(t || '').trim()).filter((t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t)))].sort().slice(0, 4);
  if (!times.length) throw httpErr(400, '시각을 하나 이상 골라 주세요');
  const id = parseInt(b.id, 10);
  if (Number.isFinite(id)) {
    await req(c, 'PATCH', 'cf_family_item?id=eq.' + id + '&link_id=eq.' + l.id, { title, times, is_on: b.is_on !== false });
  } else {
    const n = await req(c, 'GET', 'cf_family_item?select=id&link_id=eq.' + l.id + '&limit=' + (ITEM_MAX + 1));
    if (Array.isArray(n) && n.length >= ITEM_MAX) throw httpErr(429, '한 사람에 ' + ITEM_MAX + '개까지 챙길 수 있어요');
    /* 오늘 이미 지난 시각은 알리지 않게 (지금까지를 '알림 보냄'으로 표시) */
    const ln = localNow(l.tz);
    await req(c, 'POST', 'cf_family_item', { link_id: l.id, title, times, last_remind: ln.toISOString().slice(0, 10) + ' ' + ln.toISOString().slice(11, 16) }, 'return=minimal');
  }
  return list(c, uid);
}
async function itemDel(c, uid, b) {
  const id = parseInt(b.id, 10);
  const r = await req(c, 'GET', 'cf_family_item?select=id,link_id&id=eq.' + (Number.isFinite(id) ? id : 0) + '&limit=1');
  const it = Array.isArray(r) && r[0];
  if (!it) throw httpErr(404, '없는 항목이에요');
  await ownLink(c, uid, it.link_id);
  await req(c, 'DELETE', 'cf_family_item?id=eq.' + it.id);
  return list(c, uid);
}

/* ── 부모님 ✔ ── */
async function memberItem(c, uid, itemId) {
  const r = await req(c, 'GET', 'cf_family_item?select=id,link_id,title,times&id=eq.' + (parseInt(itemId, 10) || 0) + '&limit=1');
  const it = Array.isArray(r) && r[0];
  if (!it) throw httpErr(404, '없는 항목이에요');
  const lr = await req(c, 'GET', 'cf_family_link?select=id,member,tz&id=eq.' + it.link_id + '&limit=1');
  const l = Array.isArray(lr) && lr[0];
  if (!l || l.member !== uid) throw httpErr(403, '나를 챙기는 가족의 항목만 확인할 수 있어요');
  return { it, l };
}
async function check(c, uid, b) {
  const { it, l } = await memberItem(c, uid, b.item_id);
  const tm = String(b.tm || '');
  if (!(it.times || []).includes(tm)) throw httpErr(400, '없는 시각이에요');
  const day = dayOf(l.tz);
  if (minsOf(tm) - 180 > minsOf(localNow(l.tz).toISOString().slice(11, 16))) throw httpErr(400, '아직 시간이 많이 남았어요 (3시간 전부터 확인할 수 있어요)');
  const now = new Date().toISOString();
  const ex = await req(c, 'GET', 'cf_family_check?select=id,status&item_id=eq.' + it.id + '&day=eq.' + day + '&tm=eq.' + encodeURIComponent(tm) + '&limit=1');
  if (Array.isArray(ex) && ex[0]) {
    if (ex[0].status !== 'done') await req(c, 'PATCH', 'cf_family_check?id=eq.' + ex[0].id, { status: 'done', at: now, sent: false });
  } else {
    await req(c, 'POST', 'cf_family_check', { item_id: it.id, link_id: l.id, day, tm, status: 'done', at: now }, 'return=minimal');
  }
  return { ok: true, title: it.title, tm, day };
}
async function due(c, uid, b) {
  const lr = await req(c, 'GET', 'cf_family_link?select=id,owner_name,tz&member=eq.' + uid + '&limit=20');
  const L = Array.isArray(lr) ? lr : [];
  if (!L.length) return { ok: true, due: [], linked: false };
  if (b && b.tz != null) { const tz = cleanTz(b.tz); for (const l of L) if (l.tz !== tz) { await req(c, 'PATCH', 'cf_family_link?id=eq.' + l.id, { tz }).catch(() => {}); l.tz = tz; } }
  const items = await req(c, 'GET', 'cf_family_item?select=id,link_id,title,times&is_on=eq.true&link_id=in.(' + L.map((l) => l.id).join(',') + ')&limit=100') || [];
  const out = [];
  for (const it of items) {
    const l = L.find((x) => x.id === it.link_id); const day = dayOf(l.tz), nm = minsOf(localNow(l.tz).toISOString().slice(11, 16));
    const ch = await req(c, 'GET', 'cf_family_check?select=tm,status&item_id=eq.' + it.id + '&day=eq.' + day + '&limit=10') || [];
    for (const tm of it.times || []) {
      const d = nm - minsOf(tm);
      if (d < -120 || d > 120) continue;
      if (ch.some((x) => x.tm === tm && x.status === 'done')) continue;
      out.push({ item_id: it.id, title: it.title, tm, owner_name: l.owner_name });
    }
  }
  return { ok: true, due: out, linked: true };
}
async function unlink(c, uid, b) {
  const id = cleanId(b.link_id);
  const r = await req(c, 'GET', 'cf_family_link?select=id,owner,member&id=eq.' + id + '&limit=1');
  const l = Array.isArray(r) && r[0];
  if (!l || (l.owner !== uid && l.member !== uid)) throw httpErr(404, '없는 연결이에요');
  await req(c, 'DELETE', 'cf_family_link?id=eq.' + id);
  return list(c, uid);
}

/* ── 도우미 ── */
function json(d, s = 200) { return new Response(JSON.stringify(d), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } }); }
function httpErr(status, message) { const e = new Error(message); e.status = status; return e; }
function clean(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, max); }
function cleanId(v) { const s = String(v || ''); return /^[A-Za-z0-9]{10}$/.test(s) ? s : 'x'; }
function rid(n) { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'; const u = new Uint8Array(n); crypto.getRandomValues(u); let s = ''; u.forEach((x) => { s += A[x % A.length]; }); return s; }
function sb(env) { const url = String(env.SUPABASE_URL || '').replace(/\/+$/, ''); const svc = env.SUPABASE_SERVICE_ROLE_KEY || ''; return url && svc ? { url, svc } : null; }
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
  const h = { apikey: c.svc, Authorization: 'Bearer ' + c.svc, 'Content-Type': 'application/json' };
  if (prefer) h.Prefer = prefer;
  const r = await fetch(c.url + '/rest/v1/' + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text();
  if (!r.ok) throw new Error('cf_family DB ' + r.status + ': ' + t.slice(0, 200));
  try { return t ? JSON.parse(t) : null; } catch { return null; }
}
