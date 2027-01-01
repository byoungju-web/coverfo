// functions/_middleware.js — coverfo 🌍 지역 제한 (v807 · 글로벌 1차)
// © 2026 coverfo All Rights Reserved
//
// 로그인키(Authorization: Bearer …)가 붙은 /api 요청이 로그인 기능을 쓸 수 없는 지역(api/geo-policy.js 의 목록)에서 오면
// 451 과 안내 글을 돌려준다. 그 밖의 요청(화면, 로그인 없이 보는 정보, 결제사·텔레그램 서버의 알림, 알림 깨우기 워커)은 그대로 보낸다.
// v821 해외 가벼운 모드: 준비 중인 지역에서는 coverfo 화면(같은 사이트)이 보내는 로그인 없는 /api 요청도 451 로 막는다.
//   → 그 지역 이용자의 글·사진·말을 서버가 받지 않는다. 열어 두는 것은 나라 코드만 돌려주는 /api/geo-policy · /api/where 뿐.
//   결제사·텔레그램 서버의 알림, 알림 깨우기 워커처럼 서버끼리 오는 요청(Sec-Fetch-Site·Origin 없음)은 지금처럼 통과.
// v822 🛡️ 개인정보 보호 센터: 준비 중인 지역에서도 📥 내 데이터 다운로드(/api/my-data)와 🚪 계정 탈퇴(/api/account-delete)는 열어 둔다 (열람·삭제 권리).
// 이 파일에서 오류가 나도 사이트가 멈추지 않게, 모든 오류는 그냥 통과시킨다.
// v890 🔗 커넥션 허브 새 앱 연결 막기 (geo-config.js HUB_CONNECT)
// v910 📱🔌 로컬·연결 모드: 화면마다 연결 문(cf-gate.js)을 맨 앞에 넣음 (아래 GATE_TAG)
// v885 🚫 열려 있지만 커뮤니티만 끈 나라(geo-registry.js LIMIT — 파키스탄·네팔·라오스·이라크):
//   게시판·여행 커뮤니티·라이브·세계 배틀·친구방·포도야 친구·채팅·통역톡 방의 /api 요청을 451 로 막고, 커뮤니티만 있는 화면은 안내 화면으로 바꾼다.
//   지우기·나가기·차단·신고는 열어 둔다 (이용자 권리). 한 마디 번역·전화통역, 결제·크레딧은 그대로 (통역톡의 이 기능들은 막지 않음).
import { geoStatus, countryOf, GEO_MSG, COMM_MSG, BOARD_MSG } from './api/geo-policy.js';
import { isOff } from './api/geo-registry.js';
import { HUB_CONNECT, HUB_MSG } from './api/geo-config.js';   // v890
import { aiStopped, STOP_MSG } from './api/guard.js';   // v906 🛑 긴급 멈춤
import { costPlan, costStop, costCopy, costCount } from './api/cost-guard.js';   // v926 💰 비용 한도
import { stopOf, stopTag } from './api/switch-stop.js';   // v937 🔗 예약 연결 · 🔞 나이 다시 확인
import { swLoad, swStop, swLocOff } from './api/switch.js';   // v936 🛑 안전 스위치

const OPEN = new Set(['/api/geo-policy', '/api/where', '/api/country', '/api/my-data', '/api/account-delete', '/api/india', '/api/switch', '/api/guard', '/api/cost-guard']);   /* v936 뒤의 셋은 운영자 화면(이메일 + 인증번호 확인) — 나라를 꺼도 운영자가 다시 켤 수 있게 */   /* v901 🇮🇳 대신할 사람의 권리 요청은 어느 나라에서나 */   // v821 나라 코드만 돌려주는 주소 · v822 📥 내 데이터 다운로드·🚪 계정 탈퇴(이용자 권리)는 어디서나
function fromOurPage(req) {   // v821 브라우저에서 coverfo 화면이 보낸 요청인가
  if ((req.headers.get('Sec-Fetch-Site') || '') === 'same-origin') return true;
  const o = req.headers.get('Origin') || '';
  if (!o) return false;
  try { const h = new URL(o).hostname; return h === 'coverfo.com' || h.endsWith('.coverfo.com') || h.endsWith('.pages.dev'); } catch { return false; }
}

/* v885 커뮤니티 */
const COMM_API = new Set(['/api/chatroom', '/api/ticket', '/api/trip', '/api/world-live', '/api/world-friend', '/api/world-battle', '/api/pal']);
const COMM_KEEP = new Set(['del', 'delete', 'comment_del', 'tmap_del', 'plan_del', 'leave', 'unfriend', 'end', 'report', 'block', 'blocks', 'unblock', 'unblock_all', 'notify', 'notify_set']);
const TRANS_ROOM = new Set(['rooms', 'create', 'join', 'lang', 'msgs', 'send']);   // 통역톡은 '방'만 끔
const COMM_PAGE = new Set(['/world/live', '/world/friend', '/world/battle', '/world-battle', '/trip', '/tripc', '/pal']);   // 커뮤니티가 전부인 화면
const COMM_PART = new Set(['/brag', '/cheer', '/due', '/duet', '/fan', '/home1', '/kortrip', '/meme', '/ootd', '/playlist', '/room', '/roulette', '/short', '/shorts', '/taste', '/ticket', '/world/learn', '/world/memory', '/world/shop', '/world/task']);   // 게시판이 함께 있는 화면 → 아래쪽 안내 띠
/* v899 게시판만 끈 나라(LIMIT 'board' — 인도): 친구방·라이브·채팅·통역톡 방은 그대로. 방 화면이 쓰는 닉네임·나이 확인(/api/trip me·profile)은 열어 둔다 */
const BOARD_API = new Set(['/api/ticket', '/api/trip', '/api/world-battle', '/api/pal']);
const BOARD_PAGE = new Set(['/world/battle', '/world-battle', '/trip', '/tripc', '/pal']);
async function commBlocked(req, p, only) {   // 막을 요청이면 true (only = 게시판만)
  if (only && !BOARD_API.has(p)) return false;
  const trans = p === '/api/trans';
  if (!trans && !COMM_API.has(p)) return false;
  let op = '';
  if (req.method === 'GET') op = new URL(req.url).searchParams.get('op') || '';
  else if (req.method === 'POST') { try { op = String((await req.clone().json()).op || ''); } catch {} }
  if (only && p === '/api/trip' && (op === 'me' || op === 'profile')) return false;
  return trans ? TRANS_ROOM.has(op) : !COMM_KEEP.has(op);
}
/* v890 🔗 커넥션 허브: 새 앱 연결만 막는다 (geo-config.js HUB_CONNECT). 앱 목록에는 new_off 를 붙여 화면이 '연결' 단추를 감추게 한다. 끊기·실행·레시피·브리핑은 그대로 */
async function hubOp(req) {
  try { return String((await req.clone().json()).op || '').trim().toLowerCase(); } catch { return ''; }
}
const COMM_HTML = '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>이 지역에서 쓸 수 없는 기능 — coverfo</title><style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f6f3ff;font-family:system-ui,-apple-system,"Noto Sans KR",sans-serif;color:#1c1440}main{max-width:420px;margin:20px;padding:28px 24px;background:#fff;border-radius:24px;box-shadow:0 8px 30px rgba(91,61,245,.12);text-align:center;line-height:1.65}h1{font-size:20px;margin:10px 0}p{margin:8px 0;color:#5b5478}a{display:block;margin-top:12px;padding:14px;border-radius:16px;font-weight:700;text-decoration:none;background:#5b3df5;color:#fff}a.s{background:#f1edff;color:#4a2fd0}</style></head><body><main><div style="font-size:42px">🌏</div><h1>이 지역에서는 쓸 수 없는 기능이에요</h1><p>' + COMM_MSG + '</p><p>예전에 쓴 글은 개인정보 보호 센터에서 내려받거나 계정과 함께 지울 수 있어요.</p><p lang="en">Community features (boards, live, friend rooms and chat) are not available in your current region. Other features work as usual.</p><a href="/">홈으로 · Home</a><a class="s" href="/privacy-center/">🛡️ 개인정보 보호 센터 · Privacy Center</a></main></body></html>';
const COMM_BAR = '<div id="cf-nocomm" role="status" style="position:fixed;left:12px;right:12px;bottom:12px;z-index:2147482000;background:#1c1440;color:#fff;border-radius:16px;padding:12px 14px;font:600 14px/1.5 system-ui,sans-serif;display:flex;gap:10px;align-items:center"><span style="flex:1">🌏 지금 계신 지역에서는 이 화면의 게시판을 쓸 수 없어요. 다른 기능은 그대로 쓸 수 있어요.</span><button type="button" aria-label="닫기" onclick="this.parentNode.remove()" style="border:0;background:rgba(255,255,255,.16);color:#fff;border-radius:12px;min-width:40px;height:40px;font-size:16px">✕</button></div>';

/* v906 🛑 긴급 멈춤 — 운영자가 켰을 때만 화면에서 온 AI 요청을 막음. 결제·로그인·내 데이터·탈퇴, 지우기·불러오기·신고·끝내기는 그대로 */
const AI_API = new Set(['abroad', 'apps', 'claim', 'day', 'doc', 'gen', 'haggle', 'kortrip', 'lens-ask', 'listen', 'music', 'news', 'pa-route', 'pal', 'plan', 'podcast', 'podoya', 'relay-ai', 'research', 'step', 'stt', 'talk-live', 'trans', 'tts', 'vnote', 'voice', 'world',
  'chat', 'lens', 'lens-snap', 'llmcall', 'enhancer', 'quick-intent', 'stage1-fable', 'stage2-astra', 'stage3-gemini', 'stage4-gptimage', 'stage5-veo', 'stage5-veo-extend', 'stage6-meshy', 'stage6-tripo', 'stage6-veo3d', 'stage7-opus'].map((x) => '/api/' + x));
const AI_KEEP = /^(admin_.*|.*(get|list|save|set|balance)|me|del|delete|leave|unfriend|block|unblock_all|report|end|tick|seen|rooms|msgs|join|open|download|home_devices)$/;
async function aiBlocked(req, p, env) {
  if (req.method !== 'POST' || !AI_API.has(p) || !(await aiStopped(env))) return false;
  let op = ''; try { op = String((await req.clone().json()).op || ''); } catch {}
  return !(op && AI_KEEP.test(op));
}

/* v910 🔌 연결 문(public/cf-gate.js)을 화면의 <head> 맨 앞에 넣는다 — 로컬 모드에서 이용자가 쓴 내용이 동의 전에 나가지 않게, 화면의 다른 코드보다 먼저 있어야 해서.
   · 채팅·스튜디오·릴레이(React 화면)는 넣지 않는다 — cf-ui-lang.js 가 부름 (로그인해야 쓰는 화면이라 이미 동의한 상태)
   · 약관·개인정보·결제·운영자·텔레그램·SOS·건강 카드, 이용자가 만든 앱·공유 화면에는 넣지 않는다
   · 저장해 둔 옛 화면(304)이 문 없이 나오지 않게 ETag 끝에 표시를 붙인다. 여기서 오류가 나면 원래 화면을 그대로 보낸다 */
const GATE_TAG = '<script src="/cf-gate.js?v=910"></script>', GATE_MARK = '-g910';
const NO_GATE = /^\/(api|local|chat|studio|engine|relay|git|webcontainer|media|s|app|apps|view|buy|subscribe|pricing|refund|terms|privacy|privacy-center|manage|admin|tg|india|health|world\/help)(\/|$)/;
function wantsGate(req) {
  if (req.method !== 'GET' || typeof HTMLRewriter === 'undefined') return false;
  const d = req.headers.get('Sec-Fetch-Dest') || '', p = new URL(req.url).pathname;
  if (d ? d !== 'document' && d !== 'iframe' : !/text\/html/i.test(req.headers.get('Accept') || '')) return false;
  return !NO_GATE.test(p) && !/\.[a-z0-9]+$/i.test(p);
}
function gateReq(req) {   // 표시가 붙은 ETag 만 원래 모양으로 돌려서 묻는다
  const n = req.headers.get('If-None-Match') || '';
  if (!n && !req.headers.get('If-Modified-Since')) return null;
  const h = new Headers(req.headers), t = n.split(',').map((x) => x.trim()).filter((x) => x.endsWith(GATE_MARK + '"')).map((x) => x.slice(0, -GATE_MARK.length - 1) + '"');
  h.delete('If-Modified-Since'); if (t.length) h.set('If-None-Match', t.join(', ')); else h.delete('If-None-Match');
  return new Request(req, { headers: h });
}
function gateRes(r) {
  const e = r.headers.get('ETag'), tag = e && e.endsWith('"') ? e.slice(0, -1) + GATE_MARK + '"' : '';
  if (r.status === 304) { if (!tag) return r; const h = new Headers(r.headers); h.set('ETag', tag); return new Response(null, { status: 304, headers: h }); }
  if (r.status !== 200 || !/text\/html/i.test(r.headers.get('Content-Type') || '')) return r;
  const h = new Headers(r.headers); h.delete('Content-Length'); if (tag) h.set('ETag', tag);
  let done = false;
  return new HTMLRewriter().on('head', { element(el) { if (!done) { done = true; el.prepend(GATE_TAG, { html: true }); } } }).transform(new Response(r.body, { status: 200, headers: h }));
}
export async function onRequest(context) {
  let on = false, q = null;
  try { on = wantsGate(context.request); if (on) q = gateReq(context.request); } catch { on = false; }
  const ng = await geoOff(context.request, context.env || {}); if (ng) { q = new Request(on && q ? q : context.request); q.headers.delete('If-None-Match'); q.headers.delete('If-Modified-Since'); }   // v936 📍
  if (!on && !ng) return handle(context);
  const r = await handle(q ? { request: context.request, env: context.env, next: (x) => context.next(x || q) } : context);
  try { const z = on ? gateRes(r) : r; return ng ? swPage(z, ng) : z; } catch { return r; }
}
/* v936 📍 위치를 꺼 둔 나라: 화면 전체에서 브라우저가 현재 위치를 내주지 않게 함 (SOS 와 건강 카드는 그대로 — 위치를 회사로 보내지 않는 화면).
   저장해 둔 화면에 이 표시가 남지 않게, 꺼 둔 동안에는 새로 받고 저장하지 않음 */
const NO_STOP = /^\/(api|local|git|webcontainer|media|s|app|apps|view|manage|admin|tg|health|world\/help)(\/|$)/;   /* 이용자가 만든 앱·공유 화면, 운영자 화면, SOS */
async function geoOff(q, env) {
  try {
    const d = q.headers.get('Sec-Fetch-Dest') || '', p = new URL(q.url).pathname;
    if (q.method !== 'GET' || (d !== 'document' && d !== 'iframe') || /^\/(api|health|world\/help)(\/|$)/.test(p)) return null;
    await swLoad(env); const cc = countryOf(q), loc = swLocOff(cc), stop = NO_STOP.test(p) || typeof HTMLRewriter === 'undefined' ? null : stopOf(cc);
    return loc || stop ? { loc, stop } : null;
  } catch { return null; }
}
/* v937 🔗🔞 예약 연결을 껐거나 나이 다시 확인을 켠 나라: 화면 맨 앞에 cf-stop.js 를 넣음. 이것도 꺼 둔 동안에만, 저장하지 않게 */
function swPage(r, g) {
  let z = g.loc ? noGeo(r) : r;
  if (g.stop && z.status === 200 && /text\/html/i.test(z.headers.get('Content-Type') || '')) {
    const h = new Headers(z.headers); ['Content-Length', 'ETag', 'Last-Modified'].forEach((k) => h.delete(k)); h.set('Cache-Control', 'no-store'); let done = false;
    z = new HTMLRewriter().on('head', { element(el) { if (!done) { done = true; el.prepend(stopTag(g.stop), { html: true }); } } }).transform(new Response(z.body, { status: 200, headers: h }));
  }
  return z;
}
function noGeo(r) {
  const h = new Headers(r.headers), e = h.get('Permissions-Policy') || ''; if (!/geolocation/.test(e)) h.set('Permissions-Policy', (e ? e + ', ' : '') + 'geolocation=()');
  h.delete('ETag'); h.delete('Last-Modified'); h.set('Cache-Control', 'no-store'); return new Response(r.body, { status: r.status, headers: h });
}
async function handle(context) {
  let plan = null;   // v926 💰 세어야 할 AI 요청
  try {
    const req = context.request;
    const p = new URL(req.url).pathname;
    if (p.startsWith('/api/')) {   // v936 🛑 안전 스위치: 나라·소리·위치·업체·충전 (크레딧을 빼기 전에)
      await swLoad(context.env || {});
      const w = await swStop(req, p.replace(/\/+$/, ''), countryOf(req), context.env || {}, (x) => context.next(x), /^Bearer\s+\S/i.test(req.headers.get('Authorization') || '') || fromOurPage(req));
      if (w) return w;
    }
    const only = isOff(countryOf(req), 'board');   // v899
    if (only || isOff(countryOf(req), 'community')) {   // v885
      if (await commBlocked(req, p, only)) return new Response(JSON.stringify({ ok: false, geo: only ? 'board' : 'community', error: only ? BOARD_MSG : COMM_MSG }), { status: 451, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
      const page = p.replace(/\/(index\.html)?$/, '');
      if (req.method === 'GET' && (only ? BOARD_PAGE : COMM_PAGE).has(page)) return new Response(only ? COMM_HTML.replace(COMM_MSG, BOARD_MSG).replace('Community features (boards, live, friend rooms and chat) are', 'Boards, the travel community, World Battle and Podoya friends are') : COMM_HTML, { status: 451, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
      if (req.method === 'GET' && (COMM_PART.has(page) || (only && page === '/world/live'))) {   /* v899 라이브 화면의 쇼츠 올리기는 게시판 */
        const r = await context.next();
        if (r.status !== 200 || !/text\/html/i.test(r.headers.get('Content-Type') || '')) return r;
        const h = new Headers(r.headers); h.delete('ETag'); h.delete('Content-Length'); h.set('Cache-Control', 'no-store');
        const t = await r.text(), i = t.lastIndexOf('</body>');
        return new Response(i < 0 ? t + COMM_BAR : t.slice(0, i) + COMM_BAR + t.slice(i), { status: 200, headers: h });
      }
    }
    if (p.startsWith('/api/') && !OPEN.has(p) && (/^Bearer\s+\S/i.test(req.headers.get('Authorization') || '') || fromOurPage(req))) {   // v821 로그인 없는 화면 요청도
      const st = geoStatus(countryOf(req));
      if (st !== 'ok') {
        return new Response(JSON.stringify({ ok: false, geo: st, error: GEO_MSG }), {
          status: 451,
          headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
        });
      }
    }
    if (await aiBlocked(req, p.replace(/\/+$/, ''), context.env || {})) return new Response(JSON.stringify({ ok: false, stopped: true, error: STOP_MSG }), { status: 503, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });   // v906
    if (!HUB_CONNECT && req.method === 'POST' && p.replace(/\/+$/, '') === '/api/hub') {   // v890
      const op = await hubOp(req);
      if (op === 'connect') return new Response(JSON.stringify({ ok: false, new_off: true, error: HUB_MSG }), { status: 403, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
      if (op === 'apps') {
        const r = await context.next();
        if (r.status !== 200) return r;
        const t = await r.text(); let b = t;
        try { const j = JSON.parse(t); j.new_off = true; j.new_msg = HUB_MSG; b = JSON.stringify(j); } catch {}
        const h = new Headers(r.headers); h.delete('ETag'); h.delete('Content-Length');
        return new Response(b, { status: 200, headers: h });
      }
    }
    plan = await costPlan(req, p.replace(/\/+$/, ''), countryOf(req));   // v926 💰 한도에 닿았으면 크레딧을 빼기 전에 멈춤
    const stop = plan && (await costStop(context.env || {}, plan));
    if (stop) return stop;
  } catch {}
  const res = await context.next();
  if (plan) { try { const copy = costCopy(plan, res); if (copy && context.waitUntil) context.waitUntil(costCount(context.env || {}, plan, copy).catch(() => {})); } catch {} }
  return res;
}
