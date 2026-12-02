// functions/api/apps.js — coverfo 📱 실용앱 판매대 (v540)
// © 2026 coverfo All Rights Reserved
//   coverfo 가 한 번 만든 앱 → 필요한 사람이 크레딧을 1번 내고 받기 → ▶ 바로 쓰기 · ⬇ 다운로드는 계속 무료 · 새 버전도 무료
//   표: cf_apps · cf_app_buys (sql/cf_apps.sql)   파일: R2(MEDIA) apps/<id>/<ver>/index.html · apps/<id>/shot-<n>
//   크레딧 차감은 기존 cf_spend 를 그대로 부름 (결제·충전 코드는 건드리지 않음)
//
//   POST /api/apps (Authorization: Bearer <로그인 토큰>)
//     {op:'list'}                         → { login, admin, apps:[…] }
//     {op:'buy', id}                      → 1번만 차감하고 받기 (이미 받았으면 그대로 ok)
//     {op:'open', id}                     → { html, ver } — 바로 쓰기 (산 사람 · 관리자만)
//     {op:'download', id}                 → { html, file } — 구매자 정보 줄을 넣은 HTML
//     {op:'ai', id, prompt, system?}      → { text, cost } — 바로 쓰기 안 AI 기능 (앱의 ai_cost 만큼, 실패하면 환불)
//     {op:'pexels', id, q}                → { videos:[…] } — 배경 영상 찾기 (Secret PIXABAY_API_KEY 먼저, 없으면 PEXELS_API_KEY)
//     관리자: admin_list · admin_save · admin_upload · admin_shot
//   GET /api/apps?shot=<id>&n=<1..3>      → 미리보기 그림 (누구나)

const ID_RE = /^[a-z0-9][a-z0-9-]{1,30}$/;
const AI_MODEL = 'claude-haiku-5-5'; // relay-ai.js 와 같은 모델

function json(d, s = 200) { return new Response(JSON.stringify(d), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } }); }
function sb(env) { const u = String(env.SUPABASE_URL || '').replace(/\/+$/, ''); const k = env.SUPABASE_SERVICE_ROLE_KEY || ''; return u && k ? { url: u, svc: k } : null; }
function hdr(c, extra) { return Object.assign({ apikey: c.svc, Authorization: 'Bearer ' + c.svc, 'Content-Type': 'application/json' }, extra || {}); }
function clean(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, max); }
function int(v, min, max, def) { const n = parseInt(v, 10); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def; }

async function getUser(request, c) {
  const token = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return null;
  try {
    const r = await fetch(c.url + '/auth/v1/user', { headers: { apikey: c.svc, Authorization: 'Bearer ' + token } });
    if (!r.ok) return null;
    const u = await r.json();
    return u && u.id ? u : null;
  } catch { return null; }
}
/* 관리자: 기존 /api/admin 이 열리면 관리자 (trip.js 와 같은 방식 · 같은 운영자 규칙) */
async function isAdmin(request) {
  const a = request.headers.get('Authorization') || ''; if (!a) return false;
  try { const r = await fetch(new URL('/api/admin?summary=1', request.url).toString(), { headers: { Authorization: a } }); return r.ok; } catch { return false; }
}

async function sel(c, path) {
  const r = await fetch(c.url + '/rest/v1/' + path, { headers: hdr(c) });
  if (!r.ok) throw httpErr(500, '저장소 읽기 실패 (' + r.status + ') — sql/cf_apps.sql 을 Supabase 에서 Run 했는지 확인해 주세요');
  return r.json();
}
function httpErr(status, msg) { const e = new Error(msg); e.status = status; return e; }

const COLS = 'id,name,icon,summary,features,price,ai_cost,ver,ver_note,shots,published,sort,updated_at';
async function getApp(c, id) {
  if (!ID_RE.test(String(id || ''))) throw httpErr(400, '앱 이름이 이상해요');
  const rows = await sel(c, 'cf_apps?select=' + COLS + '&id=eq.' + encodeURIComponent(id) + '&limit=1');
  return rows[0] || null;
}
async function getBuy(c, uid, id) {
  const rows = await sel(c, 'cf_app_buys?select=user_id,app_id,price,status,job,got_ver,created_at&user_id=eq.' + uid + '&app_id=eq.' + encodeURIComponent(id) + '&limit=1');
  return rows[0] || null;
}
async function delBuy(c, uid, id) {
  await fetch(c.url + '/rest/v1/cf_app_buys?user_id=eq.' + uid + '&app_id=eq.' + encodeURIComponent(id), { method: 'DELETE', headers: hdr(c) }).catch(() => {});
}
async function patchBuy(c, uid, id, body) {
  const r = await fetch(c.url + '/rest/v1/cf_app_buys?user_id=eq.' + uid + '&app_id=eq.' + encodeURIComponent(id), { method: 'PATCH', headers: hdr(c, { Prefer: 'return=minimal' }), body: JSON.stringify(body) });
  return r.ok;
}

/* 크레딧 — relay-ai.js 와 같은 방식: cf_spend(p_user, p_cost, p_kind, p_prompt) → { ok, job_id }
   kind 허용 목록에 없으면 다음 kind 로 한 번 더. 반환: job_id(성공) · false(크레딧 부족) · null(차감 못 함) */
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

/* 산 사람 · 관리자만 */
async function mustOwn(c, request, user, id) {
  const app = await getApp(c, id);
  if (!app) throw httpErr(404, '없는 앱이에요');
  const admin = await isAdmin(request);
  if (!admin) {
    if (!app.published) throw httpErr(404, '없는 앱이에요');
    const b = await getBuy(c, user.id, id);
    if (!b || b.status !== 'paid') throw httpErr(403, '먼저 받기(' + app.price + '크레딧)를 해 주세요');
  }
  return { app, admin };
}
async function readHtml(env, app) {
  if (!env.MEDIA) throw httpErr(500, '파일 저장소(MEDIA)가 연결되지 않았어요');
  if (!app.ver) throw httpErr(404, '아직 앱 파일이 올라가지 않았어요');
  const o = await env.MEDIA.get('apps/' + app.id + '/' + app.ver + '/index.html');
  if (!o) throw httpErr(404, '앱 파일을 찾지 못했어요 (v' + app.ver + ')');
  return o.text();
}

/* 다운로드용: 파일 맨 위에 구매자 정보 줄 + window.CF_LICENSE (앱이 "구매자 줄이 있으면 정상"으로 확인) */
function licensed(html, app, user, buy) {
  const day = new Date(buy && buy.created_at ? buy.created_at : Date.now()).toISOString().slice(0, 10);
  const lic = 'CF-APP-' + app.id.toUpperCase() + '-' + String(user.id).replace(/-/g, '').slice(0, 8).toUpperCase() + '-V' + app.ver;
  const who = String(user.email || user.id);
  const info = { app: app.id, name: app.name, ver: app.ver, buyer: who, date: day, license: lic, site: 'https://coverfo.com/apps/' + app.id };
  const safe = (s) => String(s).replace(/--/g, '- -').replace(/[<>]/g, '');
  const head = '<!--\n  coverfo 실용앱 · ' + safe(app.name) + ' v' + app.ver + '\n  Licensed to: ' + safe(who) + ' · 구매일 ' + day + ' · LICENSE ' + lic
    + '\n  © coverfo.com — 산 사람 본인만 쓸 수 있어요. 다시 나눠 주거나 팔 수 없어요.\n-->\n';
  const tag = '<meta name="cf-license" content="' + lic + '">\n<script>window.CF_LICENSE=' + JSON.stringify(info).replace(/</g, '\\u003c') + ';</script>\n';
  let out = html;
  const m = /<head[^>]*>/i.exec(out);
  if (m) out = out.slice(0, m.index + m[0].length) + '\n' + tag + out.slice(m.index + m[0].length);
  else out = tag + out;
  const dt = /^\s*<!doctype[^>]*>/i.exec(out);
  if (dt) return out.slice(0, dt[0].length) + '\n' + head + out.slice(dt[0].length);
  return head + out;
}

/* Anthropic — relay-ai.js 와 같은 길 (Supabase Edge Function 경유) */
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

/* Pixabay 영상 찾기 — 같은 검색은 24시간 R2 에 보관 (Pixabay 이용 규칙: 결과를 24시간 캐시) */
async function pixabay(env, q) {
  const key = 'sys/pixabay/' + Array.from(new Uint8Array(await crypto.subtle.digest('SHA-1', new TextEncoder().encode(q.toLowerCase())))).map((x) => x.toString(16).padStart(2, '0')).join('') + '.json';
  if (env.MEDIA) {
    try { const o = await env.MEDIA.get(key); if (o) { const j = JSON.parse(await o.text()); if (Date.now() - j.at < 24 * 3600e3) return j.videos; } } catch {}
  }
  const ko = /[가-힣]/.test(q);
  const r = await fetch('https://pixabay.com/api/videos/?key=' + encodeURIComponent(env.PIXABAY_API_KEY) + '&q=' + encodeURIComponent(q.slice(0, 100)) + '&per_page=12&safesearch=true' + (ko ? '&lang=ko' : ''));
  if (!r.ok) throw httpErr(502, '배경 영상 찾기 실패 (' + r.status + ')');
  const j = await r.json();
  const videos = (j.hits || []).map((h) => {
    const v = h.videos || {}, pick = [v.small, v.tiny, v.medium].find((x) => x && x.url);
    if (!pick) return null;
    return { id: h.id, link: pick.url, w: pick.width, h: pick.height, image: (v.tiny && v.tiny.thumbnail) || pick.thumbnail || '', by: h.user, url: h.pageURL, sec: h.duration, src: 'Pixabay' };
  }).filter(Boolean).slice(0, 12);
  if (env.MEDIA) { try { await env.MEDIA.put(key, JSON.stringify({ at: Date.now(), videos }), { httpMetadata: { contentType: 'application/json' } }); } catch {} }
  return videos;
}

async function handlePost(context) {
  const { request, env } = context;
  const c = sb(env);
  if (!c) return json({ error: 'Supabase 설정이 없어요' }, 500);
  let b = {};
  try { b = await request.json(); } catch { b = {}; }
  const op = String(b.op || '');
  const user = await getUser(request, c);

  if (op === 'list') {
    const admin = user ? await isAdmin(request) : false;
    const apps = await sel(c, 'cf_apps?select=' + COLS + (admin ? '' : '&published=is.true') + '&order=sort.asc,created_at.asc');
    let buys = [];
    if (user && apps.length) buys = await sel(c, 'cf_app_buys?select=app_id,status,got_ver&user_id=eq.' + user.id);
    const bm = {}; buys.forEach((x) => { bm[x.app_id] = x; });
    return json({
      login: !!user, admin,
      apps: apps.map((a) => {
        const by = bm[a.id];
        const owned = admin || !!(by && by.status === 'paid');
        return Object.assign({}, a, { owned, bought: !!(by && by.status === 'paid'), got_ver: by ? by.got_ver : 0, update: !!(by && by.status === 'paid' && by.got_ver > 0 && by.got_ver < a.ver) });
      }),
    });
  }

  if (!user) return json({ error: '로그인이 필요해요', login: false }, 401);

  if (op === 'buy') {
    const app = await getApp(c, b.id);
    if (!app || !app.published) return json({ error: '없는 앱이에요' }, 404);
    if (!app.ver) return json({ error: '아직 준비 중인 앱이에요' }, 409);
    let cur = await getBuy(c, user.id, app.id);
    if (cur && cur.status === 'paid') return json({ ok: true, owned: true, already: true });
    if (cur && Date.now() - new Date(cur.created_at).getTime() > 120e3) { await delBuy(c, user.id, app.id); cur = null; } // 2분 넘게 멈춘 "처리 중"은 지움
    if (cur) return json({ error: '받기 처리 중이에요. 잠시 뒤 다시 눌러 주세요' }, 409);
    // ① 먼저 "처리 중" 줄을 만들어 두 번 눌러도 1번만 차감되게
    const ins = await fetch(c.url + '/rest/v1/cf_app_buys', { method: 'POST', headers: hdr(c, { Prefer: 'return=minimal' }), body: JSON.stringify({ user_id: user.id, app_id: app.id, price: app.price, status: 'pending' }) });
    if (!ins.ok) return json({ error: ins.status === 409 ? '받기 처리 중이에요. 잠시 뒤 다시 눌러 주세요' : '받기 기록 실패 (' + ins.status + ')' }, ins.status === 409 ? 409 : 500);
    // ② 크레딧 1번 차감
    const job = app.price > 0 ? await spend(c, user.id, app.price, 'app-buy-' + app.id) : 'ok';
    if (job === false) { await delBuy(c, user.id, app.id); return json({ error: '크레딧이 부족해요 (' + app.price + '크레딧 필요)', need: app.price, short: true }, 402); }
    if (job == null) { await delBuy(c, user.id, app.id); return json({ error: '크레딧 차감을 못 했어요. 잠시 뒤 다시 해 주세요' }, 500); }
    // ③ 받기 완료 표시 — 실패하면 환불
    const ok = await patchBuy(c, user.id, app.id, { status: 'paid', job: job === 'ok' ? null : job });
    if (!ok) { await refund(c, job); await delBuy(c, user.id, app.id); return json({ error: '받기 기록 실패 — 크레딧은 돌려드렸어요' }, 500); }
    await done(c, job);
    return json({ ok: true, owned: true, price: app.price });
  }

  if (op === 'open' || op === 'download') {
    const { app, admin } = await mustOwn(c, request, user, b.id);
    const html = await readHtml(env, app);
    const buy = admin ? null : await getBuy(c, user.id, app.id);
    if (buy && buy.got_ver !== app.ver) await patchBuy(c, user.id, app.id, { got_ver: app.ver });
    if (op === 'open') return json({ html, ver: app.ver, name: app.name, ai_cost: app.ai_cost });
    return json({ html: licensed(html, app, user, buy), ver: app.ver, file: 'coverfo-' + app.id + '-v' + app.ver + '.html' });
  }

  if (op === 'ai') {
    const { app } = await mustOwn(c, request, user, b.id);
    const prompt = clean(b.prompt, 6000);
    if (!prompt) return json({ error: 'AI 에게 보낼 말이 없어요' }, 400);
    if (!env.ANTHROPIC_API_KEY) return json({ error: 'AI 설정이 없어요' }, 500);
    const cost = Math.max(0, app.ai_cost | 0);
    const job = cost > 0 ? await spend(c, user.id, cost, 'app-ai-' + app.id) : 'ok';
    if (job === false) return json({ error: '크레딧이 부족해요 (' + cost + '크레딧 필요)', need: cost, short: true }, 402);
    if (job == null) return json({ error: '크레딧 차감을 못 했어요. 잠시 뒤 다시 해 주세요' }, 500);
    try {
      const body = { model: AI_MODEL, max_tokens: int(b.max, 256, 8000, 4000), messages: [{ role: 'user', content: prompt }] };
      const sys = clean(b.system, 2000); if (sys) body.system = sys;
      const r = await anthropic(env, body);
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { await refund(c, job); return json({ error: 'AI 오류 (' + r.status + ')' + (j && j.error && j.error.message ? ': ' + String(j.error.message).slice(0, 200) : '') + ' — 크레딧은 돌려드렸어요' }, 502); }
      const text = (j.content || []).filter((x) => x.type === 'text').map((x) => x.text).join('');
      if (!text) { await refund(c, job); return json({ error: 'AI 답이 비었어요 — 크레딧은 돌려드렸어요' }, 502); }
      await done(c, job);
      return json({ text, cost });
    } catch (e) { await refund(c, job); return json({ error: 'AI 오류: ' + String((e && e.message) || e).slice(0, 200) + ' — 크레딧은 돌려드렸어요' }, 500); }
  }

  if (op === 'pexels') {
    await mustOwn(c, request, user, b.id);
    const q = clean(b.q, 80); if (!q) return json({ error: '찾을 말을 적어 주세요' }, 400);
    /* v542 Pexels 는 새 키 발급이 멈춰서 Pixabay 를 먼저 씀 (Secret PIXABAY_API_KEY) · Pexels 키가 있으면 그다음 */
    if (env.PIXABAY_API_KEY) return json({ videos: await pixabay(env, q) });
    if (!env.PEXELS_API_KEY) return json({ error: '배경 영상 찾기가 아직 준비되지 않았어요' }, 501);
    const r = await fetch('https://api.pexels.com/videos/search?orientation=portrait&per_page=8&query=' + encodeURIComponent(q), { headers: { Authorization: env.PEXELS_API_KEY } });
    if (!r.ok) return json({ error: '배경 영상 찾기 실패 (' + r.status + ')' }, 502);
    const j = await r.json();
    const videos = (j.videos || []).map((v) => {
      const f = (v.video_files || []).filter((x) => x.link && /mp4/.test(x.file_type || '')).sort((a, z) => (a.width || 0) - (z.width || 0));
      const pick = f.find((x) => (x.width || 0) >= 540) || f[f.length - 1];
      return pick ? { id: v.id, link: pick.link, w: pick.width, h: pick.height, image: v.image, by: v.user && v.user.name, url: v.url, sec: v.duration, src: 'Pexels' } : null;
    }).filter(Boolean);
    return json({ videos });
  }

  /* ── 관리자 ── */
  if (op.startsWith('admin_')) {
    if (!(await isAdmin(request))) return json({ error: '관리자만 할 수 있어요' }, 403);

    if (op === 'admin_list') {
      const apps = await sel(c, 'cf_apps?select=' + COLS + '&order=sort.asc,created_at.asc');
      const buys = await sel(c, 'cf_app_buys?select=app_id,price,created_at&status=eq.paid&order=created_at.desc&limit=5000');
      const st = {}; buys.forEach((x) => { const s = st[x.app_id] || (st[x.app_id] = { n: 0, credits: 0, last: null }); s.n++; s.credits += Number(x.price || 0); if (!s.last) s.last = x.created_at; });
      return json({ apps: apps.map((a) => Object.assign({}, a, { sales: st[a.id] || { n: 0, credits: 0, last: null } })) });
    }

    if (op === 'admin_save') {
      const id = String(b.id || '').toLowerCase().trim();
      if (!ID_RE.test(id)) return json({ error: '주소 이름은 영어 소문자 · 숫자 · - 로 2~31자 (예: shorts)' }, 400);
      const name = clean(b.name, 60); if (!name) return json({ error: '앱 이름을 적어 주세요' }, 400);
      const feats = (Array.isArray(b.features) ? b.features : String(b.features || '').split('\n')).map((x) => clean(x, 80)).filter(Boolean).slice(0, 12);
      const row = { id, name, icon: clean(b.icon, 8) || '📱', summary: clean(b.summary, 160), features: feats, price: int(b.price, 0, 100000, 30), ai_cost: int(b.ai_cost, 0, 1000, 3), published: !!b.published, sort: int(b.sort, 0, 9999, 100), updated_at: new Date().toISOString() };
      const r = await fetch(c.url + '/rest/v1/cf_apps?on_conflict=id', { method: 'POST', headers: hdr(c, { Prefer: 'resolution=merge-duplicates,return=representation' }), body: JSON.stringify(row) });
      const t = await r.text();
      if (!r.ok) return json({ error: '저장 실패 (' + r.status + '): ' + t.slice(0, 200) }, 500);
      return json({ ok: true, app: (JSON.parse(t) || [])[0] || row });
    }

    if (op === 'admin_upload') {
      const app = await getApp(c, b.id);
      if (!app) return json({ error: '먼저 앱 정보를 저장해 주세요' }, 404);
      const html = String(b.html || '');
      if (html.length < 50 || !/<(html|body|script|div)/i.test(html)) return json({ error: 'HTML 파일이 아닌 것 같아요' }, 400);
      if (html.length > 5e6) return json({ error: '파일이 너무 커요 (5MB 까지)' }, 400);
      if (!env.MEDIA) return json({ error: '파일 저장소(MEDIA)가 연결되지 않았어요' }, 500);
      const ver = (app.ver | 0) + 1;
      await env.MEDIA.put('apps/' + app.id + '/' + ver + '/index.html', html, { httpMetadata: { contentType: 'text/html; charset=utf-8' } });
      const r = await fetch(c.url + '/rest/v1/cf_apps?id=eq.' + encodeURIComponent(app.id), { method: 'PATCH', headers: hdr(c, { Prefer: 'return=minimal' }), body: JSON.stringify({ ver, ver_note: clean(b.note, 300), updated_at: new Date().toISOString() }) });
      if (!r.ok) return json({ error: '버전 기록 실패 (' + r.status + ')' }, 500);
      return json({ ok: true, ver });
    }

    if (op === 'admin_shot') {
      const app = await getApp(c, b.id);
      if (!app) return json({ error: '먼저 앱 정보를 저장해 주세요' }, 404);
      if (!env.MEDIA) return json({ error: '파일 저장소(MEDIA)가 연결되지 않았어요' }, 500);
      const n = int(b.n, 1, 3, 1);
      if (b.remove) {
        await env.MEDIA.delete('apps/' + app.id + '/shot-' + n).catch(() => {});
      } else {
        const m = /^data:(image\/(png|jpeg|webp|gif));base64,(.+)$/.exec(String(b.data || ''));
        if (!m) return json({ error: '그림 파일(png · jpg · webp)을 골라 주세요' }, 400);
        const bin = Uint8Array.from(atob(m[3]), (ch) => ch.charCodeAt(0));
        if (bin.length > 2e6) return json({ error: '그림이 너무 커요 (2MB 까지)' }, 400);
        await env.MEDIA.put('apps/' + app.id + '/shot-' + n, bin, { httpMetadata: { contentType: m[1] } });
      }
      let shots = 0; for (let i = 1; i <= 3; i++) { if (await env.MEDIA.head('apps/' + app.id + '/shot-' + i)) shots = i; }
      await fetch(c.url + '/rest/v1/cf_apps?id=eq.' + encodeURIComponent(app.id), { method: 'PATCH', headers: hdr(c, { Prefer: 'return=minimal' }), body: JSON.stringify({ shots }) });
      return json({ ok: true, shots });
    }
  }

  return json({ error: 'unknown op' }, 400);
}

async function handleGet(context) {
  const { request, env } = context;
  const u = new URL(request.url);
  const id = String(u.searchParams.get('shot') || ''), n = int(u.searchParams.get('n'), 1, 3, 1);
  if (!ID_RE.test(id) || !env.MEDIA) return new Response('not found', { status: 404 });
  const o = await env.MEDIA.get('apps/' + id + '/shot-' + n);
  if (!o) return new Response('not found', { status: 404 });
  return new Response(o.body, { headers: { 'Content-Type': (o.httpMetadata && o.httpMetadata.contentType) || 'image/png', 'Cache-Control': 'public, max-age=300' } });
}

function safe(fn) {
  return async function (context) {
    try { return await fn(context); } catch (e) { return json({ error: String((e && e.message) || e).slice(0, 300) }, (e && e.status) || 500); }
  };
}
export const onRequestPost = safe(handlePost);
export const onRequestGet = safe(handleGet);
