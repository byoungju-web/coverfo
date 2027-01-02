// functions/api/my-data.js — coverfo 🛡️ 개인정보 보호 센터 · 📥 내 데이터 다운로드 (v822)
// © 2026 coverfo All Rights Reserved
//
// POST /api/my-data   (Authorization: Bearer coverfo 로그인키)
//   { op:"parts" }            → { parts: N }  나눠 받을 횟수 (Cloudflare 요청 한 번에 부를 수 있는 수 제한 때문에 나눔)
//   { op:"export", part:i }   → { part, account?, tables:{표이름:[줄…]}, vnote?:[…] }
//   { op:"consents" }         → { consents:[{kind,pack,country,ver,created_at}], boardAge: true|false|null, locLogs:[{service,source,created_at}] }   (v831 📝 내가 한 동의 · v838 📍 위치 이용 기록 — 읽기만)
//   { op:"counts", part:i }   → { part, parts, counts:{표이름: 줄 수 | null} }   v915 🛡️ 내 정보 한눈에 — 내용은 읽지 않고 줄 수만. 표가 없으면 0, 세지 못했으면 null
//   { op:"vnote_clear" }      → { deleted, more }   v915 🎙 음성 메모 글 모두 지우기 (more 면 이어서 다시 부름)
//
// · 이용자 본인 것만: 각 표에서 "내가 쓴 사람" 칸(user_id·owner·host 등)이 내 id 인 줄만 읽는다. 다른 사람이 나를 신고·팔로우한 줄은 넣지 않는다.
// · 비밀 값은 빼고 보낸다: 열쇠·토큰·비밀번호·결제 키·알림 주소처럼 이름에 token·secret·key·password·endpoint 가 들어간 칸.
// · vnote_clear 말고는 읽기만 한다 (고치거나 지우지 않음) · 저장·기록하지 않는다 · 결제 코드는 건드리지 않는다 (결제 기록 표는 읽기만).
// · 준비 중인 나라에서도 열려 있다 (functions/_middleware.js OPEN) — 열람 권리는 어디서나 쓸 수 있게.

const J = (o, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

/* [표, 내 id 가 들어 있는 칸] — sql/ 폴더의 표 정의에서 이용자 칸을 그대로 옮김. 표가 아직 없으면 조용히 건너뜀 */
export const TABLES = [
  ['profiles', 'id'], ['cf_credits', 'user_id'], ['cf_orders', 'user_id'], ['cf_refunds', 'user_id'], ['cf_subs', 'user_id'], ['cf_sub_expire', 'user_id'], ['cf_gplay', 'user_id'] /* v940 구글 결제 */, ['cf_free_month', 'user_id'],
  ['cf_earnings', 'user_id'], ['cf_wallet_log', 'user_id'], ['cf_consent', 'user_id'], ['cf_access_log', 'user_id'] /* v837 접속 기록(3개월) */, ['cf_loc_log', 'user_id'] /* v838 위치 이용 기록(1년) */, ['cf_me', 'user_id'],
  ['cf_chats', 'user_id'], ['cf_memory', 'user_id'], ['cf_memory_set', 'user_id'], ['cf_trail', 'user_id'], ['cf_trail_set', 'user_id'],
  ['cf_remind', 'user_id'], ['cf_mroutine', 'user_id'], ['cf_parcel', 'user_id'], ['cf_deliver', 'user_id'], ['cf_kakao_memo', 'user_id'],
  ['cf_lens', 'user_id'], ['cf_ai_reports', 'user_id'], ['cf_engine_history', 'user_id'], ['cf_quick_pack', 'user_id'], ['cf_relay_made', 'user_id'],
  ['cf_app_buys', 'user_id'], ['cf_recipes', 'owner'], ['cf_recipe_owned', 'user_id'], ['cf_recipe_reports', 'by_user'],
  ['cf_pdy_day', 'user_id'], ['cf_pdy_set', 'user_id'], ['cf_tg', 'user_id'], ['cf_tg_q', 'user_id'],
  ['cf_share', 'user_id'], ['cf_share_vote', 'voter'], ['cf_teams', 'owner'], ['cf_team_members', 'user_id'],
  ['cf_partners', 'user_id'], ['cf_partner_refs', 'user_id'],
  ['cf_chat_rooms', 'owner'], ['cf_chat_members', 'user_id'], ['cf_chat_msgs', 'user_id'], ['cf_chat_blocks', 'user_id'], ['cf_chat_reports', 'reporter'], ['cf_chat_pack', 'user_id'], ['cf_chat_usage', 'user_id'],
  ['cf_tr_rooms', 'owner'], ['cf_tr_members', 'user_id'], ['cf_tr_msgs', 'user_id'], ['cf_tr_pack', 'user_id'],
  ['cf_wf_rooms', 'owner'], ['cf_wf_members', 'user_id'], ['cf_wf_msgs', 'user_id'], ['cf_wf_reports', 'user_id'],
  ['cf_wlive_rooms', 'host'], ['cf_wlive_peers', 'user_id'], ['cf_wlive_msgs', 'user_id'], ['cf_wlive_reports', 'user_id'],
  ['cf_wbattle', 'user_id'], ['cf_wbattle_votes', 'user_id'], ['cf_wbattle_reports', 'user_id'],
  ['cf_pal_profile', 'user_id'], ['cf_pal_invite', 'user_id'], ['cf_pal_friend', 'user_id'],
  ['cf_ticket_comments', 'user_id'], ['cf_ticket_likes', 'user_id'], ['cf_ticket_reports', 'user_id'],
  ['cf_trip_profile', 'user_id'], ['cf_trip_posts', 'user_id'], ['cf_trip_comments', 'user_id'], ['cf_trip_likes', 'user_id'], ['cf_trip_saves', 'user_id'],
  ['cf_trip_reports', 'user_id'], ['cf_trip_blocks', 'user_id'], ['cf_trip_follows', 'user_id'], ['cf_trip_maps', 'user_id'], ['cf_trip_plans', 'user_id'],
  ['hub_briefs', 'user_id'], ['hub_brief_items', 'user_id'], ['hub_recipes', 'user_id'], ['hub_runs', 'user_id'],
  ['cf_in_nominee', 'user_id'],   /* v901 👤 대신할 사람 코드(해시) */
  ['cf_in_hold', 'user_id'],   /* v900 🇮🇳 인도에서 가입한 사람의 1년 보관 (sql/v900_india_hold.sql) */
];
export const PER = 25;   /* 한 번에 읽는 표 수 (로그인 확인 1번 + 25번 = Cloudflare 무료 요금제 한도 50번 안) */
const VNOTE_MAX = 40;
const SECRET = /(token|secret|password|passwd|payment_key|billing|_key$|^key$|endpoint|p256dh|^auth$)/i;

export function clean(rows) {
  if (!Array.isArray(rows)) return [];
  return rows.map((r) => {
    const o = {};
    for (const k of Object.keys(r || {})) if (!SECRET.test(k)) o[k] = r[k];
    return o;
  });
}
export function partsOf() { return Math.ceil(TABLES.length / PER) + 1; }   /* 마지막 한 번은 🎙 음성 메모 글 */

export async function onRequestPost({ request, env }) {
  const url = String((env && env.SUPABASE_URL) || '').replace(/\/+$/, ''), svc = (env && env.SUPABASE_SERVICE_ROLE_KEY) || '';
  if (!url || !svc) return J({ error: '서버 설정이 아직 없어요' }, 500);
  let b = {};
  try { b = await request.json(); } catch { return J({ error: '잘못된 요청입니다' }, 400); }
  const tok = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!tok) return J({ error: '로그인이 필요합니다', login: true }, 401);
  let u = null;
  try { const r = await fetch(url + '/auth/v1/user', { headers: { apikey: svc, Authorization: 'Bearer ' + tok } }); if (r.ok) u = await r.json(); } catch {}
  const uid = u && /^[0-9a-f-]{36}$/i.test(u.id || '') ? u.id : '';
  if (!uid) return J({ error: '로그인이 필요합니다', login: true }, 401);

  const op = String(b.op || '');
  const parts = partsOf();
  if (op === 'parts') return J({ ok: true, parts });
  if (op === 'consents') {   /* v831 📝 내가 한 동의 — 이미 남아 있는 동의 기록과 게시판 나이 확인만 읽음 (새로 저장하지 않음) */
    const H0 = { apikey: svc, Authorization: 'Bearer ' + svc }, me = encodeURIComponent(uid);
    const rd = (q) => fetch(url + '/rest/v1/' + q, { headers: H0 }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    const [cs, pf, ll] = await Promise.all([
      rd('cf_consent?select=kind,pack,country,ver,created_at&user_id=eq.' + me + '&order=created_at.desc&limit=50'),
      rd('cf_trip_profile?select=age_ok&user_id=eq.' + me + '&limit=1'),
      rd('cf_loc_log?select=service,source,created_at&user_id=eq.' + me + '&order=created_at.desc&limit=20'),   /* v838 📍 최근 위치 이용 기록 */
    ]);
    const consents = (Array.isArray(cs) ? cs : []).map((x) => ({ kind: String(x.kind || ''), pack: String(x.pack || ''), country: String(x.country || ''), ver: String(x.ver || ''), created_at: String(x.created_at || '') }));
    const boardAge = Array.isArray(pf) && pf[0] ? (pf[0].age_ok === true ? true : pf[0].age_ok === false ? false : null) : null;
    const locLogs = (Array.isArray(ll) ? ll : []).map((x) => ({ service: String(x.service || ''), source: String(x.source || ''), created_at: String(x.created_at || '') }));
    return J({ ok: true, consents, boardAge, locLogs });
  }
  if (op === 'counts') return counts(env, url, svc, uid, Math.floor(+b.part), parts);
  if (op === 'vnote_clear') return vnoteClear(env, url, svc, uid);
  if (op !== 'export') return J({ error: '알 수 없는 요청입니다' }, 400);
  const part = Math.floor(+b.part);
  if (!(part >= 0 && part < parts)) return J({ error: '잘못된 요청입니다' }, 400);

  const out = { ok: true, part, parts };
  if (part === 0) {
    const md = (u && u.app_metadata) || {};
    out.account = { id: uid, email: u.email || '', created_at: u.created_at || '', last_sign_in_at: u.last_sign_in_at || '', login: md.provider || '', logins: Array.isArray(md.providers) ? md.providers : [] };
  }
  if (part === parts - 1) {
    /* 🎙 음성 메모: 받아쓴 글과 정리만 저장돼 있음 (소리 파일은 저장하지 않음) */
    const m = env && env.MEDIA && typeof env.MEDIA.list === 'function' ? env.MEDIA : null;
    out.vnote = [];
    if (m) {
      try {
        const l = await m.list({ prefix: 'vnote/' + uid + '/', limit: VNOTE_MAX });
        for (const o of (l.objects || []).slice(0, VNOTE_MAX)) {
          try { const g = await m.get(o.key); if (g) out.vnote.push(JSON.parse(await g.text())); } catch {}
        }
        out.vnoteMore = !!l.truncated;
      } catch {}
    }
    return J(out);
  }
  const H = { apikey: svc, Authorization: 'Bearer ' + svc };
  const list = TABLES.slice(part * PER, part * PER + PER);
  const res = await Promise.all(list.map(async ([t, col]) => {
    try {
      const r = await fetch(url + '/rest/v1/' + t + '?select=*&' + col + '=eq.' + encodeURIComponent(uid) + '&limit=1000', { headers: H });
      if (!r.ok) return null;   /* 표가 없거나 칸 이름이 다름 → 건너뜀 */
      const rows = await r.json();
      return Array.isArray(rows) && rows.length ? [t, clean(rows)] : null;
    } catch { return null; }
  }));
  out.tables = {};
  for (const x of res) if (x) out.tables[x[0]] = x[1];
  return J(out);
}

/* v915 🛡️ 줄 수만 세기 — HEAD 요청이라 내용은 오지 않음 */
async function counts(env, url, svc, uid, part, parts) {
  if (!(part >= 0 && part < parts)) return J({ error: '잘못된 요청입니다' }, 400);
  const out = {}, me = encodeURIComponent(uid);
  if (part === parts - 1) {
    const m = env && env.MEDIA && typeof env.MEDIA.list === 'function' ? env.MEDIA : null;
    out.vnote = null;
    if (m) try { let n = 0, cursor; for (let i = 0; i < 5; i++) { const l = await m.list({ prefix: 'vnote/' + uid + '/', limit: 1000, cursor }); n += (l.objects || []).length; if (!l.truncated) break; cursor = l.cursor; } out.vnote = n; } catch {}
  }
  const L = TABLES.slice(part * PER, part * PER + PER).map(([t, c]) => [t, c + '=eq.' + me, c]);
  if (part === parts - 1) L.push(['cf_pal_talk', 'or=(a.eq.' + me + ',b.eq.' + me + ')', 'id']);   /* 내려받기 목록에는 없는 표 (친구와 함께 쓰는 대화) */
  await Promise.all(L.map(async ([t, q, c]) => {
    try {
      const r = await fetch(url + '/rest/v1/' + t + '?select=' + c + '&' + q, { method: 'HEAD', headers: { apikey: svc, Authorization: 'Bearer ' + svc, Prefer: 'count=exact', Range: '0-0' } });
      const k = /\/(\d+)$/.exec(r.headers.get('Content-Range') || '');
      out[t] = r.status === 404 ? 0 : (r.ok || r.status === 416) && k ? +k[1] : null;
    } catch { out[t] = null; }
  }));
  return J({ ok: true, part, parts, counts: out });
}

/* v915 🎙 음성 메모 글 모두 지우기 — 내 폴더(vnote/내 번호/)만. 인도에서 가입한 사람 것은 하나씩 1년 보관 표로 옮긴 뒤 지움 (vnote.js del 과 같은 규칙) */
async function vnoteClear(env, url, svc, uid) {
  const m = env && env.MEDIA && typeof env.MEDIA.list === 'function' ? env.MEDIA : null;
  if (!m) return J({ error: '음성 메모 저장소를 찾지 못했어요' }, 503);
  const H = { apikey: svc, Authorization: 'Bearer ' + svc, 'Content-Type': 'application/json' };
  const rpc = (n, a) => fetch(url + '/rest/v1/rpc/' + n, { method: 'POST', headers: H, body: JSON.stringify(a) });
  let india = false, deleted = 0;
  try {
    const r = await rpc('cf_in_is', { p_user: uid });
    if (r.ok) india = (await r.json()) === true; else if (r.status !== 404) return J({ error: '지우지 못했어요. 잠시 뒤 다시 해 주세요.' }, 502);
    const l = await m.list({ prefix: 'vnote/' + uid + '/', limit: india ? 12 : 1000 }), keys = (l.objects || []).map((o) => o.key);
    if (!india) { if (keys.length) await m.delete(keys); deleted = keys.length; }
    else for (const k of keys) {
      const g = await m.get(k); let d = null; try { d = g ? JSON.parse(await g.text()) : null; } catch {}
      const w = await rpc('cf_in_note', { p_user: uid, p_data: d });
      if (!w.ok) return J({ error: '지우지 못했어요. 잠시 뒤 다시 해 주세요.' }, 502);
      await m.delete(k); deleted++;
    }
    return J({ ok: true, deleted, more: !!l.truncated });
  } catch { return J({ error: '지우지 못했어요. 잠시 뒤 다시 해 주세요.' }, 502); }
}
