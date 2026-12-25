// functions/api/world-battle.js — coverfo 🏆 World Battle 2.0 (v692 · coverfo.com/world/battle)
// © 2026 coverfo All Rights Reserved
//
// 나라 대 나라 투표 배틀 — 누가 배틀(예: 한국 김치 vs 일본 스시)을 만들면 24시간 동안 투표, 끝나면 이긴 나라 표시
//   GET  /api/world-battle?op=list&sort=new|hot&cat=food…  → { ok, items:[{id,nick,title,ca,cb,cat,va,vb,at,end,open,my,mine}], me, more }
//   GET  /api/world-battle?op=rank                         → { ok, rank:[{country, pts, wins, battles}] }  최근 7일 실제 투표만 셈
//   POST { op:'add', title, ca, cb, cat }                  배틀 만들기 (로그인 · 닉네임 · 만 18세 · 하루 5개 · 같은 사람 1분 간격)
//   POST { op:'vote', id, side:'a'|'b' }                   한 사람 한 배틀 1표 (24시간 안 · 바꾸기 없음)
//   POST { op:'report', id, reason } · { op:'del', id }    신고 3번이면 내려감 · 내 배틀 지우기
// · 사실과 같게: 숫자는 실제 투표만 · 가짜 배틀·가짜 점수 없음
// · 제목은 다른 게시판(ticket.js)과 같은 기준으로 거름 (욕설·비하 / 부정적인 말 / 판매·연락처·링크)
// · 필요한 것: sql/cf_wbattle_v1.sql 1회 실행 · SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY (이미 있음)
// · 결제 · 크레딧 코드는 건드리지 않음 (투표·배틀 만들기는 무료)
import { screenText, SCREEN_WHY } from './ticket.js';

const DAY = 864e5, OPEN_MS = DAY, PAGE = 20, HIDE_AT = 3, MAX_DAY = 5, GAP_SEC = 60;
const COUNTRIES = ['KR', 'JP', 'CN', 'TW', 'TH', 'VN', 'PH', 'ID', 'IN', 'US', 'MX', 'BR', 'GB', 'FR', 'DE', 'IT', 'ES', 'TR', 'EG', 'AU'];
const CATS = ['food', 'music', 'fashion', 'view', 'sport', 'lang'];

export async function onRequestGet(context) {
  const { request, env } = context;
  const c = sb(env); if (!c) return json({ error: 'Supabase 설정이 없습니다' }, 500);
  const url = new URL(request.url);
  const op = url.searchParams.get('op') || 'list';
  if (op === 'rank') return json(await rank(c));
  const uid = await userId(request, c);
  const p = uid ? await profile(c, uid) : null;
  const me = { login: !!uid, nick: p ? p.nick : '', has_profile: !!p, age_ok: p ? (p.age_ok == null ? null : !!p.age_ok) : null /* v833 빈 값 = 만 18세 확인을 다시 받을 분 */ };
  const sort = url.searchParams.get('sort') === 'hot' ? 'hot' : 'new';
  const cat = CATS.includes(url.searchParams.get('cat')) ? url.searchParams.get('cat') : '';
  const page = Math.min(20, num(url.searchParams.get('page')));
  let q = `cf_wbattle?status=eq.live&select=id,user_id,nick,title,ca,cb,cat,va,vb,created_at${cat ? '&cat=eq.' + cat : ''}`;
  if (sort === 'hot') q += `&created_at=gte.${new Date(Date.now() - 7 * DAY).toISOString()}`;
  q += `&order=${sort === 'hot' ? 'va.desc,vb.desc,id.desc' : 'id.desc'}&limit=${PAGE}&offset=${page * PAGE}`;
  const rows = await get(c, q);
  if (rows === null) return json({ ok: true, items: [], me, more: false, setup: true });
  let my = {};
  if (uid && rows.length) ((await get(c, `cf_wbattle_votes?user_id=eq.${uid}&battle_id=in.(${rows.map((r) => r.id).join(',')})&select=battle_id,side`)) || []).forEach((v) => { my[v.battle_id] = v.side; });
  const now = Date.now();
  const items = rows.map((r) => { const t = Date.parse(r.created_at); return { id: r.id, nick: r.nick, title: r.title, ca: r.ca, cb: r.cb, cat: r.cat, va: r.va, vb: r.vb, at: r.created_at, end: new Date(t + OPEN_MS).toISOString(), open: now - t < OPEN_MS, my: my[r.id] || '', mine: !!uid && r.user_id === uid }; });
  if (sort === 'hot') items.sort((a, b) => (b.va + b.vb) - (a.va + a.vb) || b.id - a.id);
  return json({ ok: true, items, me, more: rows.length === PAGE });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const c = sb(env); if (!c) return json({ error: 'Supabase 설정이 없습니다' }, 500);
  let b = {}; try { b = await request.json(); } catch { return json({ error: '잘못된 요청입니다' }, 400); }
  const op = String(b.op || '');
  const uid = await userId(request, c);
  if (!uid) return json({ error: '로그인하면 배틀에 참여할 수 있어요', login: true }, 401);

  if (op === 'del') {
    const id = num(b.id); if (!id) return json({ error: 'id 가 없습니다' }, 400);
    const row = ((await get(c, `cf_wbattle?id=eq.${id}&select=id,user_id`)) || [])[0];
    if (!row) return json({ ok: true });
    if (row.user_id !== uid) return json({ error: '내가 만든 배틀만 지울 수 있어요' }, 403);
    await patch(c, `cf_wbattle?id=eq.${id}`, { status: 'removed' });
    return json({ ok: true });
  }

  const p = await profile(c, uid);
  if (!p) return json({ error: '닉네임을 먼저 정해 주세요', profile: true }, 403);
  if (op !== 'report' && !p.age_ok) return json({ error: '만 18세 미만은 배틀 만들기·투표를 할 수 없어요', age: true }, 403);

  if (op === 'add') {
    const title = cleanText(b.title, 61);
    if (title.length < 3) return json({ error: '배틀 제목을 3글자 이상 적어 주세요' }, 400);
    if (title.length > 60) return json({ error: '배틀 제목은 60글자까지 쓸 수 있어요' }, 400);
    const ca = COUNTRIES.includes(b.ca) ? b.ca : '', cb = COUNTRIES.includes(b.cb) ? b.cb : '';
    if (!ca || !cb) return json({ error: '두 나라를 골라 주세요' }, 400);
    if (ca === cb) return json({ error: '서로 다른 나라를 골라 주세요' }, 400);
    const cat = CATS.includes(b.cat) ? b.cat : 'food';
    const bad = screenText(title);
    if (bad) return json({ error: bad === 'neg' ? '자랑만 할 수 있어요 — 다른 나라를 깎아내리는 말은 쓸 수 없어요' : SCREEN_WHY[bad], blocked: bad }, 400);
    if (await count(c, `cf_wbattle?user_id=eq.${uid}&created_at=gte.${new Date(Date.now() - GAP_SEC * 1000).toISOString()}`)) return json({ error: '1분 뒤에 다시 만들어 주세요' }, 429);
    if ((await count(c, `cf_wbattle?user_id=eq.${uid}&created_at=gte.${new Date(Date.now() - DAY).toISOString()}`)) >= MAX_DAY) return json({ error: `배틀은 하루 ${MAX_DAY}개까지 만들 수 있어요` }, 429);
    const r = await fetch(`${c.url}/rest/v1/cf_wbattle`, { method: 'POST', headers: hdr(c, { Prefer: 'return=representation' }), body: JSON.stringify({ user_id: uid, nick: p.nick, title, ca, cb, cat }) });
    if (!r.ok) return json({ error: r.status === 404 ? '배틀 표가 아직 없어요 (sql/cf_wbattle_v1.sql 실행 필요)' : '배틀을 만들지 못했어요 (' + r.status + ')' }, 500);
    const row = (await r.json())[0];
    const t = Date.parse(row.created_at);
    return json({ ok: true, item: { id: row.id, nick: p.nick, title, ca, cb, cat, va: 0, vb: 0, at: row.created_at, end: new Date(t + OPEN_MS).toISOString(), open: true, my: '', mine: true } });
  }

  if (op === 'vote') {
    const id = num(b.id), side = b.side === 'a' || b.side === 'b' ? b.side : '';
    if (!id || !side) return json({ error: '잘못된 투표예요' }, 400);
    const row = ((await get(c, `cf_wbattle?id=eq.${id}&status=eq.live&select=id,created_at`)) || [])[0];
    if (!row) return json({ error: '없거나 내려간 배틀이에요' }, 404);
    if (Date.now() - Date.parse(row.created_at) >= OPEN_MS) return json({ error: '투표가 끝난 배틀이에요' }, 400);
    const had = ((await get(c, `cf_wbattle_votes?battle_id=eq.${id}&user_id=eq.${uid}&select=side`)) || [])[0];
    if (had) return json({ error: '이 배틀에는 이미 투표했어요', my: had.side }, 400);
    const w = await fetch(`${c.url}/rest/v1/cf_wbattle_votes`, { method: 'POST', headers: hdr(c, { Prefer: 'resolution=ignore-duplicates,return=minimal' }), body: JSON.stringify({ battle_id: id, user_id: uid, side }) });
    if (!w.ok) return json({ error: '투표하지 못했어요 (' + w.status + ')' }, 500);
    const va = await count(c, `cf_wbattle_votes?battle_id=eq.${id}&side=eq.a`), vb = await count(c, `cf_wbattle_votes?battle_id=eq.${id}&side=eq.b`);
    await patch(c, `cf_wbattle?id=eq.${id}`, { va, vb });
    return json({ ok: true, va, vb, my: side });
  }

  if (op === 'report') {
    const id = num(b.id); if (!id) return json({ error: 'id 가 없습니다' }, 400);
    const row = ((await get(c, `cf_wbattle?id=eq.${id}&select=id,user_id`)) || [])[0];
    if (!row) return json({ error: '없는 배틀이에요' }, 404);
    if (row.user_id === uid) return json({ error: '내 배틀은 신고할 수 없어요' }, 400);
    await fetch(`${c.url}/rest/v1/cf_wbattle_reports`, { method: 'POST', headers: hdr(c, { Prefer: 'resolution=ignore-duplicates,return=minimal' }), body: JSON.stringify({ battle_id: id, user_id: uid, reason: cleanText(b.reason, 40) }) });
    const n = await count(c, `cf_wbattle_reports?battle_id=eq.${id}`);
    await patch(c, `cf_wbattle?id=eq.${id}`, Object.assign({ reports: n }, n >= HIDE_AT ? { status: 'removed' } : {}));
    return json({ ok: true, hidden: n >= HIDE_AT });
  }
  return json({ error: '모르는 요청입니다' }, 400);
}

/* 🏅 World Ranking — 최근 7일 배틀의 실제 투표 수 (나라별 받은 표) · 끝난 배틀에서 이긴 횟수 */
async function rank(c) {
  const rows = await get(c, `cf_wbattle?status=eq.live&created_at=gte.${new Date(Date.now() - 7 * DAY).toISOString()}&select=ca,cb,va,vb,created_at&limit=2000`);
  if (rows === null) return { ok: true, rank: [], setup: true };
  const m = {}, now = Date.now();
  const add = (k) => (m[k] = m[k] || { country: k, pts: 0, wins: 0, battles: 0 });
  rows.forEach((r) => {
    const A = add(r.ca), B = add(r.cb); A.pts += r.va; B.pts += r.vb; A.battles++; B.battles++;
    if (now - Date.parse(r.created_at) >= OPEN_MS && r.va !== r.vb) (r.va > r.vb ? A : B).wins++;
  });
  return { ok: true, rank: Object.values(m).filter((x) => x.pts > 0 || x.wins > 0).sort((a, b) => b.pts - a.pts || b.wins - a.wins).slice(0, 10) };
}

async function profile(c, uid) { const r = await get(c, `cf_trip_profile?user_id=eq.${uid}&select=nick,age_ok`); return r && r[0] ? r[0] : null; }
async function get(c, path) { try { const r = await fetch(`${c.url}/rest/v1/${path}`, { headers: hdr(c) }); return r.ok ? await r.json() : null; } catch { return null; } }
async function patch(c, path, body) { try { await fetch(`${c.url}/rest/v1/${path}`, { method: 'PATCH', headers: hdr(c, { Prefer: 'return=minimal' }), body: JSON.stringify(body) }); } catch {} }
async function count(c, path) {
  try {
    const r = await fetch(`${c.url}/rest/v1/${path}${path.includes('?') ? '&' : '?'}select=*`, { method: 'HEAD', headers: hdr(c, { Prefer: 'count=exact', Range: '0-0' }) });
    const m = /\/(\d+)$/.exec(r.headers.get('Content-Range') || ''); return m ? Number(m[1]) : 0;
  } catch { return 0; }
}
function num(v) { const n = parseInt(v, 10); return n > 0 && n < 9e15 ? n : 0; }
function cleanText(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max); }
function json(d, s = 200) { return new Response(JSON.stringify(d), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } }); }
function sb(env) { const u = String(env.SUPABASE_URL || '').replace(/\/+$/, ''); const k = env.SUPABASE_SERVICE_ROLE_KEY || ''; return u && k ? { url: u, svc: k } : null; }
function hdr(c, extra) { return Object.assign({ apikey: c.svc, Authorization: 'Bearer ' + c.svc, 'Content-Type': 'application/json' }, extra || {}); }
async function userId(request, c) {
  const token = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return '';
  try {
    const r = await fetch(c.url + '/auth/v1/user', { headers: { apikey: c.svc, Authorization: 'Bearer ' + token } });
    if (!r.ok) return '';
    const u = await r.json();
    return u && u.id && /^[0-9a-f-]{36}$/i.test(u.id) ? u.id : '';
  } catch { return ''; }
}
