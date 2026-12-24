// functions/api/world-friend.js — coverfo 💌 World Friend 친구방 (coverfo.com/world/friend) · v708 (2026-12-13)
// © 2026 coverfo All Rights Reserved
//
//   POST /api/world-friend  { op, ... }   (로그인 필요 · 게시판 닉네임 + 만 14세 이상)
//     list                               → { rooms:[{code,title,members:[{nick,lang}],last,at,blocked}] }   내가 들어간 친구방
//     create {title, lang}               → { code }                     친구방 만들기 (초대 링크 = /world/friend/?j=코드)
//     join   {code, lang}                → { code }                     초대 링크로 들어가기 (한 방 최대 MAX_MEM 명)
//     msgs   {code, after}               → { room, members, me, msgs:[…] }   새 대화 (화면이 3초마다)
//     say    {code, text}                → { ok, msg, cost }            글 — 방 사람들의 언어로 번역 (번역이 필요할 때만 0.1 크레딧)
//     photo  {code, img, text?}          → { ok, msg, cost }            사진 — 자동 검사(성적 · 미성년자 · 잔혹)를 통과해야 올라감 (검사 무료)
//     img    {code, id}                  → 사진 파일 (이 방 사람만 받을 수 있음 · 공개 주소 없음)
//     ai     {code, friend, q?}          → { ok, msg, cost }            🤖 AI 도우미 — 방의 최근 사진 · 대화를 보고 짧게, 방 사람 모두의 언어로
//                                                                          (글 0.5 · 최근 사진을 볼 때 1 크레딧 — 부른 사람이 냄)
//     lang   {code, lang}                → { ok }                       내 대화 언어 바꾸기
//     leave  {code}                      → { ok }                       나가기 (아무도 없으면 방 · 대화 · 사진 모두 지움)
//     report {code, reason}              → { ok, blocked }              신고 — 신고한 사람은 방에서 나감 · '불법 · 성적' 1번 또는 신고 2번이면 방을 멈춤
//
//   · 사실과 같게: 친구방의 사람은 초대 링크로 들어온 실제 사람이고, 🤖 표시가 붙은 답만 AI 다 (화면 · 답 모두 그렇게 밝힘)
//   · 안전: 방 목록을 공개하지 않음(초대 링크로만) · 글에 욕설 · 연락처 · 링크 · 성적 · 불법촬영 낱말 막기 (ticket.js 와 같은 목록)
//           사진은 장면 자동 검사(world.js frameVerdict) — 검사를 못 하면 올리지 않음 (안전한 쪽으로)
//   · 저장 · 삭제: 사진은 R2 tk/<보낸 사람 id>/wf-….jpg · 대화 줄이 지워지면 SQL 규칙이 지울 목록(cf_media_trash)에 적고 서버가 자동으로 지움
//           모두 나간 방 · 90일 동안 아무도 안 쓴 방은 자동 삭제 · 탈퇴하면 auth.users 규칙으로 자동 삭제 (sql/cf_wfriend_v1.sql)
//   · 결제 · 충전 코드는 건드리지 않음 (크레딧은 world.js 의 charge 그대로)
import { charge, ai, rpc, getUser, sb, hdr, clean, frameVerdict, VLANG, FRIENDS } from './world.js';
import { screenText, SCREEN_WHY, sexText, sweepMediaTrash } from './ticket.js';

const MAX_MEM = 6;            // 한 방 최대 인원
const MAX_ROOMS = 20;         // 한 사람이 들어갈 수 있는 방
const SAY_TENTHS = 1;         // 번역 한 마디 0.1 크레딧
const AI_TENTHS = 5;          // AI 도우미 0.5 크레딧
const AI_IMG_TENTHS = 10;     // AI 도우미가 사진까지 볼 때 1 크레딧
const IDLE_DAYS = 90;         // 이만큼 아무도 안 쓴 방은 지움
const MSG_DAYS = 30;          // v825 대화 줄(글 · 사진 · 번역 · AI 답)은 30일이 지나면 지움 — 사진 파일은 SQL 규칙(cf_media_trash)이 함께 지움
const IMG_MAX = 700000;
const IMG_RE = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/;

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
    const prof = await profile(c, user.id);
    if (!prof) return out({ error: '게시판 닉네임을 먼저 정해 주세요', profile: true }, 403);
    if (!prof.age_ok) return out({ error: '만 14세 미만은 친구방을 쓸 수 없어요', age: true }, 403);
    if (op === 'list') { wait(context, sweep(env, c)); return out(await list(c, user)); }
    if (op === 'create') return out(await create(c, user, prof, b));
    const room = await roomOf(c, b.code);
    if (!room) return out({ gone: true, error: '없거나 지워진 친구방이에요' }, 404);
    if (op === 'join') return out(await join(c, room, user, prof, b));
    const me = await memberOf(c, room.id, user.id);
    if (!me) return out({ gone: true, error: '이 친구방에 들어와 있지 않아요 — 초대 링크로 들어와 주세요' }, 403);
    if (op === 'leave') return out(await leave(c, room, me));
    if (room.status !== 'open') return out({ blocked: true, error: room.reason || '신고가 들어와 멈춘 친구방이에요' }, 410);
    if (op === 'msgs') return out(await msgs(c, room, me, b));
    if (op === 'say') return out(await say(env, c, room, me, b));
    if (op === 'photo') return out(await photo(env, c, room, me, b));
    if (op === 'img') return await imgOut(env, c, room, b);
    if (op === 'ai') return out(await askAi(env, c, room, me, b));
    if (op === 'lang') { const l = VLANG[b.lang] ? b.lang : me.lang; await patch(c, `cf_wf_members?room_id=eq.${room.id}&user_id=eq.${me.user_id}`, { lang: l }); return out({ ok: true, lang: l }); }
    if (op === 'report') return out(await report(c, room, me, b));
    return out({ error: '모르는 요청입니다' }, 400);
  } catch (e) {
    return out({ error: '잠시 뒤 다시 해 주세요 (' + String(e && e.message || e).slice(0, 80) + ')' }, 500);
  }
}

/* ── 방 ── */
async function list(c, user) {
  const mine = (await get(c, `cf_wf_members?user_id=eq.${user.id}&select=room_id&limit=${MAX_ROOMS}`)) || [];
  if (!mine.length) return { ok: true, rooms: [] };
  const ids = mine.map((m) => m.room_id).join(',');
  const rs = (await get(c, `cf_wf_rooms?id=in.(${ids})&select=id,code,title,status,seen_at&order=seen_at.desc`)) || [];
  const ms = (await get(c, `cf_wf_members?room_id=in.(${ids})&select=room_id,nick,lang`)) || [];
  return { ok: true, rooms: rs.map((r) => ({ code: r.code, title: r.title, blocked: r.status !== 'open', at: r.seen_at, members: ms.filter((m) => m.room_id === r.id).map((m) => ({ nick: m.nick, lang: m.lang })) })) };
}
async function create(c, user, prof, b) {
  const title = clean(b.title, 30) || (prof.nick + '의 친구방');
  if (sexText(title)) return { error: '방 이름에 쓸 수 없는 말이 있어요' };
  const sc = screenText(title); if (sc) return { error: SCREEN_WHY[sc] || '방 이름에 쓸 수 없는 말이 있어요' };
  const n = ((await get(c, `cf_wf_members?user_id=eq.${user.id}&select=room_id`)) || []).length;
  if (n >= MAX_ROOMS) return { error: `친구방은 ${MAX_ROOMS}개까지예요 — 안 쓰는 방에서 나가 주세요` };
  let room = null;
  for (let i = 0; i < 4 && !room; i++) { try { room = await ins(c, 'cf_wf_rooms', { code: newCode(), owner: user.id, title }); } catch (e) { if (!/23505|duplicate/.test(String(e.message))) throw e; } }
  if (!room) throw new Error('code');
  await ins(c, 'cf_wf_members', { room_id: room.id, user_id: user.id, nick: prof.nick, lang: VLANG[b.lang] ? b.lang : 'KO' });
  return { ok: true, code: room.code };
}
async function join(c, room, user, prof, b) {
  if (room.status !== 'open') return { blocked: true, error: room.reason || '신고가 들어와 멈춘 친구방이에요' };
  if (await memberOf(c, room.id, user.id)) return { ok: true, code: room.code };
  const rep = ((await get(c, `cf_wf_reports?room_id=eq.${room.id}&user_id=eq.${user.id}&select=user_id`)) || []).length;
  if (rep) return { error: '신고하고 나온 친구방에는 다시 들어갈 수 없어요' };
  const ms = (await get(c, `cf_wf_members?room_id=eq.${room.id}&select=user_id`)) || [];
  if (ms.length >= MAX_MEM) return { error: `친구방은 ${MAX_MEM}명까지예요 — 이미 꽉 찼어요` };
  const n = ((await get(c, `cf_wf_members?user_id=eq.${user.id}&select=room_id`)) || []).length;
  if (n >= MAX_ROOMS) return { error: `친구방은 ${MAX_ROOMS}개까지예요 — 안 쓰는 방에서 나가 주세요` };
  await ins(c, 'cf_wf_members', { room_id: room.id, user_id: user.id, nick: prof.nick, lang: VLANG[b.lang] ? b.lang : 'KO' });
  await ins(c, 'cf_wf_msgs', { room_id: room.id, user_id: null, nick: '', lang: 'KO', kind: 'sys', body: 'join:' + prof.nick });
  await patch(c, `cf_wf_rooms?id=eq.${room.id}`, { seen_at: iso(0) });
  return { ok: true, code: room.code };
}
async function leave(c, room, me) {
  await del(c, `cf_wf_members?room_id=eq.${room.id}&user_id=eq.${me.user_id}`);
  const left = (await get(c, `cf_wf_members?room_id=eq.${room.id}&select=user_id&limit=1`)) || [];
  if (!left.length) { await del(c, `cf_wf_rooms?id=eq.${room.id}`); return { ok: true, deleted: true }; }   // 대화 · 사진도 함께 지워짐 (SQL 규칙)
  await ins(c, 'cf_wf_msgs', { room_id: room.id, user_id: null, nick: '', lang: 'KO', kind: 'sys', body: 'leave:' + me.nick });
  return { ok: true };
}
async function report(c, room, me, b) {
  const reason = clean(b.reason, 40) || '기타';
  await fetch(`${c.url}/rest/v1/cf_wf_reports`, { method: 'POST', headers: hdr(c, { Prefer: 'resolution=ignore-duplicates,return=minimal' }), body: JSON.stringify({ room_id: room.id, user_id: me.user_id, reason }) });
  const n = ((await get(c, `cf_wf_reports?room_id=eq.${room.id}&select=user_id`)) || []).length;
  const urgent = /불법|성적/.test(reason);
  let blocked = false;
  if (urgent || n >= 2) { await patch(c, `cf_wf_rooms?id=eq.${room.id}`, { status: 'blocked', reason: '신고가 들어와 멈춘 친구방이에요' }); blocked = true; }
  await leave(c, room, me);
  return { ok: true, blocked };
}

/* ── 대화 ── */
async function msgs(c, room, me, b) {
  const after = parseInt(b.after, 10) || 0;
  const q = after ? `cf_wf_msgs?room_id=eq.${room.id}&id=gt.${after}&order=id.asc&limit=80` : `cf_wf_msgs?room_id=eq.${room.id}&order=id.desc&limit=60`;
  let rs = (await get(c, q + '&select=id,user_id,nick,lang,kind,body,tr,img,ai,created_at')) || [];
  if (!after) rs = rs.reverse();
  if (Date.now() - Date.parse(me.seen_at) > 60e3) {
    await patch(c, `cf_wf_members?room_id=eq.${room.id}&user_id=eq.${me.user_id}`, { seen_at: iso(0) });
    await patch(c, `cf_wf_rooms?id=eq.${room.id}`, { seen_at: iso(0) });
  }
  const ms = (await get(c, `cf_wf_members?room_id=eq.${room.id}&select=nick,lang,user_id&order=joined_at.asc`)) || [];
  return {
    ok: true,
    room: { code: room.code, title: room.title, owner: room.owner === me.user_id },
    me: { nick: me.nick, lang: me.lang },
    members: ms.map((m) => ({ nick: m.nick, lang: m.lang, me: m.user_id === me.user_id })),
    msgs: rs.map((m) => ({ id: m.id, nick: m.nick, lang: m.lang, kind: m.kind, body: m.body, tr: m.tr || {}, photo: !!m.img, ai: m.ai || '', mine: m.user_id === me.user_id, at: m.created_at })),
  };
}
async function translate(env, c, room, me, text, label) {
  const ms = (await get(c, `cf_wf_members?room_id=eq.${room.id}&select=lang`)) || [];
  const want = [...new Set(ms.map((m) => m.lang))].filter((l) => VLANG[l] && l !== me.lang).slice(0, 8);
  const tr = {}; tr[me.lang] = text;
  if (!want.length) return { tr, cost: 0 };
  const paid = await charge(env, me.user_id, SAY_TENTHS, label).catch(() => ({ ok: false }));
  if (!paid.ok) return { error: '크레딧이 부족해요 (번역 한 마디 0.1크레딧)', needCredit: true };
  try {
    const sys = [
      `Translate this chat message between friends from ${VLANG[me.lang]} into: ${want.map((k) => k + '=' + VLANG[k]).join(', ')}.`,
      'Keep meaning, names, numbers and emoji exactly. Short, natural, friendly. Do not add anything.',
      'Answer with one JSON object only, keys are the language codes.',
    ].join('\n');
    const o = await ai(env, sys, [], text, '');
    want.forEach((k) => { const v = clean(o && o[k], 600); if (v) tr[k] = v; });
    return { tr, cost: SAY_TENTHS / 10 };
  } catch (e) {
    await rpc(c, 'cf_tr_add', { p_user: me.user_id, p_add: SAY_TENTHS }).catch(() => {});
    return { error: '번역하지 못했어요 · 크레딧은 돌려드렸어요' };
  }
}
function badText(text) {
  if (sexText(text)) return '성적인 내용 · 불법촬영 · 성매매와 관련된 말은 쓸 수 없어요';
  const sc = screenText(text); if (sc) return SCREEN_WHY[sc] || '쓸 수 없는 말이 있어요';
  return '';
}
async function tooFast(c, room, me) {
  const r = (await get(c, `cf_wf_msgs?room_id=eq.${room.id}&user_id=eq.${me.user_id}&created_at=gte.${iso(-60)}&select=id&limit=30`)) || [];
  return r.length >= 30;
}
async function say(env, c, room, me, b) {
  const text = clean(b.text, 300);
  if (!text) return { error: '할 말을 적어 주세요' };
  const bad = badText(text); if (bad) return { error: bad };
  if (await tooFast(c, room, me)) return { error: '너무 빨리 보내고 있어요 — 잠깐 뒤에 보내 주세요' };
  const t = await translate(env, c, room, me, text, '[World Friend] 친구방 번역');
  if (t.error) return t;
  const row = await ins(c, 'cf_wf_msgs', { room_id: room.id, user_id: me.user_id, nick: me.nick, lang: me.lang, kind: 'chat', body: text, tr: t.tr });
  await patch(c, `cf_wf_rooms?id=eq.${room.id}`, { seen_at: iso(0) });
  return { ok: true, cost: t.cost, msg: { id: row.id, nick: me.nick, lang: me.lang, kind: 'chat', body: text, tr: t.tr, photo: false, ai: '', mine: true, at: row.created_at } };
}
async function photo(env, c, room, me, b) {
  const img = typeof b.img === 'string' && b.img.length <= IMG_MAX && IMG_RE.test(b.img) ? b.img : '';
  if (!img) return { error: '사진이 너무 크거나 읽을 수 없어요 — 다시 골라 주세요' };
  if (!env.MEDIA) return { error: '파일 저장소(R2)가 연결돼 있지 않습니다' };
  const text = clean(b.text, 200);
  if (text) { const bad = badText(text); if (bad) return { error: bad }; }
  if (await tooFast(c, room, me)) return { error: '너무 빨리 보내고 있어요 — 잠깐 뒤에 보내 주세요' };
  let verdict = '';
  try { verdict = await frameVerdict(env, [img]); } catch (e) { return { error: '지금은 사진 자동 검사를 할 수 없어서 보내지 않았어요 — 잠시 뒤 다시 보내 주세요' }; }
  if (verdict) return { error: verdict.replace('올리지 않았어요', '보내지 않았어요'), blockedPhoto: true };
  let t = { tr: {}, cost: 0 };
  if (text) { t = await translate(env, c, room, me, text, '[World Friend] 친구방 사진 설명 번역'); if (t.error) return t; }
  const a = new Uint8Array(10); crypto.getRandomValues(a);
  const key = `tk/${me.user_id}/wf-${Date.now().toString(36)}-${Array.from(a, (x) => (x % 36).toString(36)).join('')}.jpg`;
  const bin = Uint8Array.from(atob(img.slice(img.indexOf(',') + 1)), (ch) => ch.charCodeAt(0));
  await env.MEDIA.put(key, bin, { httpMetadata: { contentType: 'image/jpeg' } });
  let row;
  try { row = await ins(c, 'cf_wf_msgs', { room_id: room.id, user_id: me.user_id, nick: me.nick, lang: me.lang, kind: 'photo', body: text, tr: t.tr, img: key }); }
  catch (e) { try { await env.MEDIA.delete(key); } catch { } throw e; }
  await patch(c, `cf_wf_rooms?id=eq.${room.id}`, { seen_at: iso(0) });
  return { ok: true, cost: t.cost, msg: { id: row.id, nick: me.nick, lang: me.lang, kind: 'photo', body: text, tr: t.tr, photo: true, ai: '', mine: true, at: row.created_at } };
}
async function imgOut(env, c, room, b) {
  const id = parseInt(b.id, 10);
  if (!(id > 0) || !env.MEDIA) return out({ error: '사진이 없어요' }, 404);
  const r = ((await get(c, `cf_wf_msgs?id=eq.${id}&room_id=eq.${room.id}&select=img`)) || [])[0];
  if (!r || !r.img) return out({ error: '사진이 없어요' }, 404);
  const o = await env.MEDIA.get(r.img);
  if (!o) return out({ error: '사진이 없어요' }, 404);
  return new Response(o.body, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=86400' } });
}

/* ── 🤖 AI 도우미 ── */
async function askAi(env, c, room, me, b) {
  const fk = FRIENDS[b.friend] ? b.friend : 'us_friend';
  const f = FRIENDS[fk];
  const q = clean(b.q, 200);
  if (q) { const bad = badText(q); if (bad) return { error: bad }; }
  const rs = ((await get(c, `cf_wf_msgs?room_id=eq.${room.id}&kind=neq.sys&order=id.desc&limit=10&select=id,nick,lang,kind,body,tr,img,ai`)) || []).reverse();
  const last = rs.filter((m) => m.img).pop();
  let img = '';
  if (last && env.MEDIA) {
    const o = await env.MEDIA.get(last.img);
    if (o) { const u8 = new Uint8Array(await o.arrayBuffer()); let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); img = 'data:image/jpeg;base64,' + btoa(s); }
  }
  if (!q && !img && !rs.length) return { error: 'AI 에게 물을 것을 적거나 사진을 먼저 보내 주세요' };
  const ms = (await get(c, `cf_wf_members?room_id=eq.${room.id}&select=lang`)) || [];
  const langs = [...new Set([me.lang].concat(ms.map((m) => m.lang)))].filter((l) => VLANG[l]).slice(0, 8);
  const tenths = img ? AI_IMG_TENTHS : AI_TENTHS;
  const paid = await charge(env, me.user_id, tenths, '[World Friend] 친구방 AI 도우미 ' + f.n + (img ? ' · 사진' : '')).catch(() => ({ ok: false }));
  if (!paid.ok) return { error: `크레딧이 부족해요 (AI 도우미 ${tenths / 10}크레딧)`, needCredit: true };
  try {
    const ctx = rs.map((m) => (m.ai ? '🤖 ' + (FRIENDS[m.ai] ? FRIENDS[m.ai].n : 'AI') : m.nick) + (m.img ? ' [사진]' : '') + ': ' + clean((m.tr && (m.tr.KO || m.tr[me.lang])) || m.body, 200)).join('\n');
    const sys = [
      `너는 coverfo "💌 World Friend" 친구방에 불려 온 AI 도우미 '${f.n}' 이다. 역할 설명: ${f.who}.`,
      '친구방에는 실제 사람들(친구들)이 있고, 너는 실제 사람이 아니라 AI 다. 실제 사람인 척하지 않는다.',
      '친구들의 최근 대화와 (있으면) 가장 최근 사진을 보고, 부른 사람의 질문에 역할의 눈으로 답한다.',
      '- 짧게: 2~3문장으로 꼭 필요한 것만. 목록 · 긴 설명 · 인사말은 쓰지 않는다.',
      '- 모르거나 사진만으로 확실하지 않으면 "확실하지 않아요"라고 말한다. 가격 · 영업시간처럼 바뀌는 것은 단정하지 않는다.',
      '- 약 · 먹어도 되는지(버섯 · 열매) · 건강은 단정하지 않고 약사 · 의사에게 확인하라고 한다.',
      '- 사람의 몸매 · 외모를 평가하지 않는다. 개인정보(주소 · 전화 · 카드번호)는 묻지도 받지도 않는다.',
      `같은 답을 다음 언어마다 자연스럽게 써서 JSON 하나로만 답한다 (키 = 언어 코드): ${langs.map((k) => k + '=' + VLANG[k]).join(', ')}`,
    ].join('\n');
    const o = await ai(env, sys, [], '최근 대화:\n' + (ctx || '(없음)') + '\n\n' + me.nick + '의 질문: ' + (q || (img ? '이 사진에 대해 짧게 알려 주세요' : '지금 대화에 도움이 될 한마디')), img);
    const tr = {};
    langs.forEach((k) => { const v = clean(o && o[k], 700); if (v) tr[k] = v; });
    if (!tr[me.lang]) throw new Error('empty');
    const row = await ins(c, 'cf_wf_msgs', { room_id: room.id, user_id: me.user_id, nick: me.nick, lang: me.lang, kind: 'ai', body: q, tr, ai: fk });
    await patch(c, `cf_wf_rooms?id=eq.${room.id}`, { seen_at: iso(0) });
    return { ok: true, cost: tenths / 10, msg: { id: row.id, nick: me.nick, lang: me.lang, kind: 'ai', body: q, tr, photo: false, ai: fk, mine: true, at: row.created_at } };
  } catch (e) {
    await rpc(c, 'cf_tr_add', { p_user: me.user_id, p_add: tenths }).catch(() => {});
    return { error: 'AI 가 답하지 못했어요 · 크레딧은 돌려드렸어요' };
  }
}

/* ── 오래된 방 지우기 (대화 · 사진도 SQL 규칙으로 함께) ── */
let SWEEP_AT = 0;
async function sweep(env, c) {
  try {
    if (Date.now() - SWEEP_AT < 10 * 60e3) return;
    SWEEP_AT = Date.now();
    await del(c, `cf_wf_rooms?seen_at=lt.${iso(-IDLE_DAYS * 86400)}`);
  } catch { }
  try { await del(c, `cf_wf_msgs?created_at=lt.${iso(-MSG_DAYS * 86400)}`); } catch { }   /* v825 */
  try { await sweepMediaTrash(env); } catch { }
}

/* ── 도우미 ── */
function wait(ctx, p) { try { ctx.waitUntil(p); } catch { } }
async function profile(c, uid) { const r = await get(c, `cf_trip_profile?user_id=eq.${uid}&select=nick,age_ok`); return r && r[0] && r[0].nick ? r[0] : null; }
async function roomOf(c, code) { const k = String(code || '').toUpperCase(); if (!/^[A-Z0-9]{8}$/.test(k)) return null; const r = await get(c, `cf_wf_rooms?code=eq.${k}&select=*`); return r && r[0] ? r[0] : null; }
async function memberOf(c, rid, uid) { const r = await get(c, `cf_wf_members?room_id=eq.${rid}&user_id=eq.${uid}&select=*`); return r && r[0] ? r[0] : null; }
function newCode() { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', r = new Uint8Array(8); crypto.getRandomValues(r); return Array.from(r, (x) => A[x % A.length]).join(''); }
function iso(sec) { return new Date(Date.now() + sec * 1000).toISOString(); }
async function get(c, path) { const r = await fetch(`${c.url}/rest/v1/${path}`, { headers: hdr(c) }); if (!r.ok) throw new Error('db ' + r.status + ' ' + (await r.text()).slice(0, 120)); return r.json(); }
async function ins(c, table, row) { const r = await fetch(`${c.url}/rest/v1/${table}`, { method: 'POST', headers: hdr(c, { Prefer: 'return=representation' }), body: JSON.stringify(row) }); if (!r.ok) throw new Error('db ' + r.status + ' ' + (await r.text()).slice(0, 120)); const j = await r.json(); return Array.isArray(j) ? j[0] : j; }
async function patch(c, path, body) { const r = await fetch(`${c.url}/rest/v1/${path}`, { method: 'PATCH', headers: hdr(c, { Prefer: 'return=minimal' }), body: JSON.stringify(body) }); if (!r.ok) throw new Error('db ' + r.status); }
async function del(c, path) { const r = await fetch(`${c.url}/rest/v1/${path}`, { method: 'DELETE', headers: hdr(c, { Prefer: 'return=minimal' }) }); if (!r.ok) throw new Error('db ' + r.status); }
function out(data, status) { return new Response(JSON.stringify(data), { status: status || (data && data.error ? (data.needCredit ? 402 : 400) : 200), headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } }); }
