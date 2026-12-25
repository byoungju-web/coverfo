// functions/api/world-live.js — coverfo 🔴 World Live (coverfo.com/world/live) 라이브 방송 + 실시간 번역 채팅 · v705 (2026-12-13)
// © 2026 coverfo All Rights Reserved
//
//   POST /api/world-live  { op, ... }   (로그인 필요 · 게시판 닉네임 + 만 18세 이상)
//     rooms                           → { rooms:[{code,title,nick,lang,viewers,at}] }   지금 방송 중인 방
//     start  {title, lang}            → { code, ice }                                  내 방송 시작 (하나만)
//     host   {code, frame?}          → { status, viewers, pending:[{id,nick,lang,offer}] }   방송하는 폰이 2초마다 · 20초마다 장면 1장 자동 검사
//     answer {code, peer, sdp}        → { ok }                                         방송하는 폰이 시청자에게 연결 답
//     end    {code}                   → { ok }                                         방송 끝 (방 · 채팅 · 자막 · 연결 정보 모두 지움)
//     join   {code, lang}             → { peer, ice, room }                            보러 들어가기 (한 방에 최대 MAX_VIEW 명)
//     offer  {code, peer, sdp}        → { ok }                                         보는 폰의 연결 요청
//     view   {code, peer}             → { answer, status, viewers }                    보는 폰이 2초마다
//     say    {code, text, kind}       → { ok, msg, cost }                              채팅(chat) · 방송하는 사람의 말 자막(cap)
//     msgs   {code, after}            → { msgs:[…] }                                    새 채팅 · 자막
//     report {code, reason}           → { ok, ended }                                  신고 ('불법 · 성적' 은 1번에 바로 방송 중단)
//
//   · 영상 · 소리는 서버를 거치지 않음 — 방송하는 폰이 시청자마다 직접 보냄(WebRTC). 서버는 연결 정보(SDP)만 잠깐 건넴
//     직접 연결이 안 되는 망이면 Cloudflare TURN 이 중계 (Cloudflare 변수 TURN_KEY_ID · TURN_KEY_TOKEN 이 있을 때 · 포도랑과 같은 방식)
//   · 번역: 방에 있는 사람들의 언어로만 AI 번역 — 모두 같은 언어면 번역 안 함(무료) · 번역하면 보낸 사람이 한 마디 0.1 크레딧 (World Voice 와 같은 값)
//   · 안전: 제목 · 채팅 · 자막에 욕설 · 연락처 · 성적 · 불법촬영 낱말 막기 · 방송 장면을 20초마다 자동 검사(성적 · 미성년자 · 잔혹 → 바로 중단)
//           '불법 · 성적인 방송' 신고 1번이면 바로 중단 · 다른 신고 3번이면 중단
//   · 저장: 방송이 끝나면 지움 · 끝내지 않고 나간 방은 24시간 뒤 지움 · 탈퇴하면 자동 삭제 (sql/cf_wlive_v1.sql)
//   · 결제 · 충전 코드는 건드리지 않음 (크레딧은 world.js 의 charge 그대로)
import { charge, ai, rpc, getUser, sb, hdr, clean, frameVerdict, VLANG } from './world.js';
import { screenText, SCREEN_WHY, sexText } from './ticket.js';

const MAX_VIEW = 6;            // 방송하는 폰 한 대가 직접 보내므로 시청자 수를 작게
const SEEN_SEC = 25;           // 이 시간 동안 소식이 없으면 나간 것으로 봄
const CHECK_SEC = 20;          // 장면 자동 검사 간격
const SAY_TENTHS = 1;          // 번역 한 마디 0.1 크레딧
const FRAME_RE = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/;

export async function onRequestPost(context) {
  const { request, env } = context;
  const c = sb(env);
  if (!c) return out({ error: 'Supabase 설정이 없습니다' }, 500);
  let b = {};
  try { b = await request.json(); } catch { return out({ error: '잘못된 요청입니다' }, 400); }
  const op = String(b.op || '');
  const user = await getUser(c, request);
  if (!user) return out({ error: '로그인이 필요합니다', login: true }, 401);
  try {
    if (op === 'rooms') return out(await rooms(c));
    const prof = await profile(c, user.id);
    if (!prof) return out({ error: '게시판 닉네임을 먼저 정해 주세요', profile: true }, 403);
    if (!prof.age_ok) return out({ error: '만 18세 미만은 라이브를 쓸 수 없어요', age: true }, 403);
    if (op === 'start') return out(await start(env, c, user, prof, b));
    const room = await roomOf(c, b.code);
    if (!room) return out({ ended: true, error: '끝난 방송이에요' }, 404);
    const isHost = room.host === user.id;
    if (op === 'host' && isHost) return out(await hostBeat(env, c, room, b));
    if (op === 'answer' && isHost) return out(await setAnswer(c, room, b));
    if (op === 'end' && isHost) { await del(c, `cf_wlive_rooms?id=eq.${room.id}`); return out({ ok: true }); }
    if (room.status !== 'live') return out({ ended: true, error: room.reason || '방송이 중단됐어요' }, 410);
    if (op === 'join' && !isHost) return out(await join(env, c, room, user, prof, b));
    if (op === 'offer' && !isHost) return out(await setOffer(c, room, user, b));
    if (op === 'view' && !isHost) return out(await viewBeat(c, room, user, b));
    if (op === 'say') return out(await say(env, c, room, user, prof, isHost, b));
    if (op === 'msgs') return out(await msgs(c, room, b));
    if (op === 'report' && !isHost) return out(await report(c, room, user, b));
    return out({ error: '모르는 요청입니다' }, 400);
  } catch (e) {
    if (/cf_wlive|relation|does not exist|42P01/i.test(String(e && e.message))) return out({ error: '라이브 준비가 아직 안 됐어요 (sql/cf_wlive_v1.sql 실행 필요)' }, 503);
    return out({ error: String((e && e.message) || e).slice(0, 200) }, 500);
  }
}

/* ── 방 목록 · 오래된 방 정리 ── */
async function rooms(c) {
  await del(c, `cf_wlive_rooms?created_at=lt.${iso(-24 * 3600)}`).catch(() => {});
  const rs = (await get(c, `cf_wlive_rooms?status=eq.live&seen_at=gte.${iso(-SEEN_SEC)}&select=id,code,title,nick,lang,created_at&order=id.desc&limit=30`)) || [];
  const ids = rs.map((r) => r.id);
  const ps = ids.length ? (await get(c, `cf_wlive_peers?room_id=in.(${ids.join(',')})&answer=not.is.null&seen_at=gte.${iso(-SEEN_SEC)}&select=room_id`)) || [] : [];
  return { ok: true, max: MAX_VIEW, rooms: rs.map((r) => ({ code: r.code, title: r.title, nick: r.nick, lang: r.lang, at: r.created_at, viewers: ps.filter((p) => p.room_id === r.id).length })) };
}

/* ── 방송 시작 ── */
async function start(env, c, user, prof, b) {
  const title = clean(b.title, 40), lang = VLANG[b.lang] ? b.lang : 'KO';
  if (title.length < 2) return { error: '방송 제목을 적어 주세요' };
  if (sexText(title)) return { error: '성적인 내용 · 불법촬영 · 성매매와 관련된 말은 쓸 수 없어요' };
  const sc = screenText(title); if (sc) return { error: SCREEN_WHY[sc] || '쓸 수 없는 말이 있어요' };
  await del(c, `cf_wlive_rooms?host=eq.${user.id}`);   // 한 사람 한 방
  const code = newCode();
  await ins(c, 'cf_wlive_rooms', { code, host: user.id, nick: prof.nick, title, lang });
  return { ok: true, code, max: MAX_VIEW, ice: await iceServers(env) };
}

/* ── 방송하는 폰: 2초마다 ── */
async function hostBeat(env, c, room, b) {
  const up = { seen_at: new Date().toISOString() };
  if (room.status === 'live' && typeof b.frame === 'string' && b.frame.length < 400000 && FRAME_RE.test(b.frame)
    && (!room.checked_at || Date.parse(room.checked_at) < Date.now() - (CHECK_SEC - 3) * 1000)) {
    up.checked_at = up.seen_at;
    let bad = '';
    try { bad = await frameVerdict(env, [b.frame]); } catch { bad = ''; }   // 검사 서비스가 잠깐 안 되면 다음 장면에서 다시
    if (bad) { up.status = 'blocked'; up.reason = '🛡 자동 검사: ' + bad.replace('올리지 않았어요', '방송을 멈췄어요'); }
  }
  await patch(c, `cf_wlive_rooms?id=eq.${room.id}`, up);
  if (up.status === 'blocked' || room.status !== 'live') return { ok: true, status: 'blocked', reason: up.reason || room.reason || '방송이 중단됐어요' };
  const ps = (await get(c, `cf_wlive_peers?room_id=eq.${room.id}&seen_at=gte.${iso(-SEEN_SEC)}&select=id,nick,lang,offer,answer&order=id.asc`)) || [];
  return { ok: true, status: 'live', viewers: ps.filter((p) => p.answer).length, pending: ps.filter((p) => p.offer && !p.answer).map((p) => ({ id: p.id, nick: p.nick, lang: p.lang, offer: p.offer })) };
}
async function setAnswer(c, room, b) {
  const sdp = String(b.sdp || ''); const id = parseInt(b.peer, 10);
  if (!id || !/^v=0/.test(sdp) || sdp.length > 20000) return { error: '연결 정보가 이상해요' };
  await patch(c, `cf_wlive_peers?id=eq.${id}&room_id=eq.${room.id}`, { answer: sdp });
  return { ok: true };
}

/* ── 보는 폰 ── */
async function join(env, c, room, user, prof, b) {
  const lang = VLANG[b.lang] ? b.lang : 'EN';
  const live = (await get(c, `cf_wlive_peers?room_id=eq.${room.id}&answer=not.is.null&seen_at=gte.${iso(-SEEN_SEC)}&user_id=neq.${user.id}&select=id`)) || [];
  if (live.length >= MAX_VIEW) return { error: `지금은 자리가 꽉 찼어요 (한 방에 ${MAX_VIEW}명까지) — 조금 뒤 다시 들어와 주세요`, full: true };
  await del(c, `cf_wlive_peers?room_id=eq.${room.id}&user_id=eq.${user.id}`);
  const row = await ins(c, 'cf_wlive_peers', { room_id: room.id, user_id: user.id, nick: prof.nick, lang });
  return { ok: true, peer: row.id, ice: await iceServers(env), room: { title: room.title, nick: room.nick, lang: room.lang } };
}
async function setOffer(c, room, user, b) {
  const sdp = String(b.sdp || ''); const id = parseInt(b.peer, 10);
  if (!id || !/^v=0/.test(sdp) || sdp.length > 20000) return { error: '연결 정보가 이상해요' };
  await patch(c, `cf_wlive_peers?id=eq.${id}&room_id=eq.${room.id}&user_id=eq.${user.id}`, { offer: sdp, answer: null, seen_at: new Date().toISOString() });
  return { ok: true };
}
async function viewBeat(c, room, user, b) {
  const id = parseInt(b.peer, 10);
  await patch(c, `cf_wlive_peers?id=eq.${id}&room_id=eq.${room.id}&user_id=eq.${user.id}`, { seen_at: new Date().toISOString() });
  const p = ((await get(c, `cf_wlive_peers?id=eq.${id}&select=answer`)) || [])[0];
  if (!p) return { ended: true, error: '연결이 끊겼어요 — 다시 들어와 주세요' };
  return { ok: true, status: room.status, answer: p.answer || null, live: Date.parse(room.seen_at) > Date.now() - SEEN_SEC * 1000 };
}

/* ── 채팅 · 자막 (방에 있는 언어로만 번역) ── */
async function say(env, c, room, user, prof, isHost, b) {
  const kind = b.kind === 'cap' && isHost ? 'cap' : 'chat';
  const text = clean(b.text, kind === 'cap' ? 200 : 120);
  if (!text) return { error: '할 말을 적어 주세요' };
  if (sexText(text)) return { error: '성적인 내용 · 불법촬영 · 성매매와 관련된 말은 쓸 수 없어요' };
  const sc = screenText(text); if (sc) return { error: SCREEN_WHY[sc] || '쓸 수 없는 말이 있어요' };
  let from = 'KO';
  if (isHost) from = room.lang;
  else { const me = ((await get(c, `cf_wlive_peers?room_id=eq.${room.id}&user_id=eq.${user.id}&select=lang`)) || [])[0]; if (!me) return { error: '방에 먼저 들어와 주세요' }; from = me.lang; }
  const ps = (await get(c, `cf_wlive_peers?room_id=eq.${room.id}&seen_at=gte.${iso(-SEEN_SEC)}&select=lang`)) || [];
  const want = [...new Set([room.lang].concat(ps.map((p) => p.lang)))].filter((l) => VLANG[l] && l !== from).slice(0, 8);
  const tr = {}; tr[from] = text;
  let cost = 0;
  if (want.length) {
    const paid = await charge(env, user.id, SAY_TENTHS, kind === 'cap' ? '[World Live] 자막 번역' : '[World Live] 채팅 번역').catch(() => ({ ok: false }));
    if (!paid.ok) return { error: '크레딧이 부족해요 (번역 한 마디 0.1크레딧)', needCredit: true };
    try {
      const sys = [
        `Translate this ${kind === 'cap' ? 'live broadcaster\'s spoken sentence' : 'live chat message'} from ${VLANG[from]} into: ${want.map((k) => k + '=' + VLANG[k]).join(', ')}.`,
        'Keep meaning, names and numbers exactly. Short, natural, casual-polite. Do not add anything.',
        'Answer with one JSON object only, keys are the language codes.',
      ].join('\n');
      const o = await ai(env, sys, [], text, '');
      want.forEach((k) => { const v = clean(o && o[k], 400); if (v) tr[k] = v; });
      cost = SAY_TENTHS / 10;
    } catch (e) {
      await rpc(c, 'cf_tr_add', { p_user: user.id, p_add: SAY_TENTHS }).catch(() => {});
      return { error: '번역하지 못했어요 · 크레딧은 돌려드렸어요' };
    }
  }
  const row = await ins(c, 'cf_wlive_msgs', { room_id: room.id, user_id: user.id, nick: prof.nick, lang: from, kind, body: text, tr });
  return { ok: true, cost, msg: { id: row.id, nick: prof.nick, lang: from, kind, body: text, tr, host: isHost, at: row.created_at } };
}
async function msgs(c, room, b) {
  const after = parseInt(b.after, 10) || 0;
  const q = after ? `cf_wlive_msgs?room_id=eq.${room.id}&id=gt.${after}&order=id.asc&limit=60` : `cf_wlive_msgs?room_id=eq.${room.id}&order=id.desc&limit=40`;
  let rs = (await get(c, q + '&select=id,user_id,nick,lang,kind,body,tr,created_at')) || [];
  if (!after) rs = rs.reverse();
  return { ok: true, msgs: rs.map((m) => ({ id: m.id, nick: m.nick, lang: m.lang, kind: m.kind, body: m.body, tr: m.tr || {}, host: m.user_id === room.host, at: m.created_at })) };
}

/* ── 신고 ── */
async function report(c, room, user, b) {
  const reason = clean(b.reason, 40) || '기타';
  await fetch(`${c.url}/rest/v1/cf_wlive_reports`, { method: 'POST', headers: hdr(c, { Prefer: 'resolution=ignore-duplicates,return=minimal' }), body: JSON.stringify({ room_id: room.id, user_id: user.id, reason }) });
  const n = ((await get(c, `cf_wlive_reports?room_id=eq.${room.id}&select=user_id`)) || []).length;
  const urgent = /불법|성적/.test(reason);
  if (urgent || n >= 3) { await patch(c, `cf_wlive_rooms?id=eq.${room.id}`, { status: 'blocked', reason: '신고가 들어와 방송을 멈췄어요' }); return { ok: true, ended: true }; }
  return { ok: true, ended: false };
}

/* ── 도우미 ── */
async function profile(c, uid) { const r = await get(c, `cf_trip_profile?user_id=eq.${uid}&select=nick,age_ok`); return r && r[0] ? r[0] : null; }
async function roomOf(c, code) { const k = String(code || '').toUpperCase(); if (!/^[A-Z0-9]{6}$/.test(k)) return null; const r = await get(c, `cf_wlive_rooms?code=eq.${k}&select=*`); return r && r[0] ? r[0] : null; }
function newCode() { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', r = new Uint8Array(6); crypto.getRandomValues(r); return Array.from(r, (x) => A[x % A.length]).join(''); }
function iso(sec) { return new Date(Date.now() + sec * 1000).toISOString(); }
async function get(c, path) { const r = await fetch(`${c.url}/rest/v1/${path}`, { headers: hdr(c) }); if (!r.ok) throw new Error('db ' + r.status + ' ' + (await r.text()).slice(0, 120)); return r.json(); }
async function ins(c, table, row) { const r = await fetch(`${c.url}/rest/v1/${table}`, { method: 'POST', headers: hdr(c, { Prefer: 'return=representation' }), body: JSON.stringify(row) }); if (!r.ok) throw new Error('db ' + r.status + ' ' + (await r.text()).slice(0, 120)); const j = await r.json(); return Array.isArray(j) ? j[0] : j; }
async function patch(c, path, body) { const r = await fetch(`${c.url}/rest/v1/${path}`, { method: 'PATCH', headers: hdr(c, { Prefer: 'return=minimal' }), body: JSON.stringify(body) }); if (!r.ok) throw new Error('db ' + r.status); }
async function del(c, path) { const r = await fetch(`${c.url}/rest/v1/${path}`, { method: 'DELETE', headers: hdr(c, { Prefer: 'return=minimal' }) }); if (!r.ok) throw new Error('db ' + r.status); }
function out(data, status) { return new Response(JSON.stringify(data), { status: status || (data && data.error ? (data.needCredit ? 402 : 400) : 200), headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } }); }

/* 연결 도우미(STUN · TURN) — 포도랑 vcall.js 와 같은 방식 */
async function iceServers(env) {
  const base = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }];
  if (!env.TURN_KEY_ID || !env.TURN_KEY_TOKEN) return base;
  try {
    const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(env.TURN_KEY_ID)}/credentials/generate-ice-servers`, {
      method: 'POST', headers: { Authorization: `Bearer ${env.TURN_KEY_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ ttl: 4 * 3600 }),
    });
    if (!r.ok) return base;
    const d = await r.json();
    const list = Array.isArray(d.iceServers) ? d.iceServers : (d.iceServers ? [d.iceServers] : []);
    const outl = list.map((s) => Object.assign({}, s, { urls: [].concat(s.urls || []).filter((u) => !/:53(\?|$)/.test(u)) })).filter((s) => s.urls.length);
    return outl.length ? outl : base;
  } catch { return base; }
}
