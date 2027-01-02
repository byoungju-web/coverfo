// functions/api/switch.js — coverfo 🛑 안전 스위치 (v936 · v937 예약 연결 · 나이 다시 확인 · 사고별 단추) · 앱 업데이트 없이 서버 설정으로 바로 끄기
// © 2026 coverfo All Rights Reserved
//   운영자(이메일 + 6자리 인증번호 — admin-gate.js)만:
//   GET                                          → 꺼 둔 것 · 나라 목록 · 업체 목록
//   POST { op:'many', keys:[…], name, reason, hours } → 사고별 단추: 여러 개를 한 번에 끄기 · { op:'clear' } → 모두 다시 켜기 (v937)
//   POST { op:'set', k, on, reason, hours }      → on:false 끄기 (이유 꼭 · hours 0 이면 직접 켤 때까지) · on:true 다시 켜기
//     k = cc:JP 나라 · loc:* / loc:JP 위치 · voice:* / voice:JP 소리 · ven:openai 업체 · pay 새 충전과 새 구독
//         link:taxi:* / link:taxi:JP 예약 연결(taxi food stay train shop) · age:* / age:JP 나이 다시 확인 → 화면에서 함 (switch-stop.js · public/cf-stop.js)
//   · 끄기만 된다: 법 확인 전이라 닫힌 나라(geo-config.js TODO)를 여기서 열 수는 없음
//   · 적는 곳은 데이터베이스 cf_switch (sql/v936_switch.sql), 빨리 읽는 곳은 R2 sys/switch.json (밖에서 못 여는 칸)
//     → _middleware.js 가 요청마다 읽음(서버마다 15초 기억). 못 읽으면 마지막으로 읽은 값을 그대로 씀. 5분마다 둘을 맞춤(guard.js tick)
//   · 항상 열어 둠: 긴급번호 · SOS · 내 데이터 받기 · 탈퇴 · 지우기 · 신고 · 구독 해지 · 이미 한 결제 확인(웹훅) · 환불
import { otpNeed, OTP_MSG } from './admin-gate.js';
import { OPEN } from './geo-config.js';

const FILE = 'sys/switch.json';
export const SW_MSG = {
  cc: '지금 계신 지역에서는 서비스를 잠시 쉬고 있어요. 크레딧은 빠지지 않았어요. 긴급번호, 내 데이터 받기, 탈퇴는 그대로 쓸 수 있어요. (Service is paused in your region for now. No credits were used.)',
  voice: '지금은 소리 기능을 잠시 쉬어요. 크레딧은 빠지지 않았어요. 글로는 그대로 쓸 수 있어요. (Voice features are paused for now. No credits were used.)',
  loc: '지금은 현재 위치를 쓰지 않아요. 도시나 동네 이름을 적어 주세요. (Your location is not used for now. Please type a city or area.)',
  ven: '지금은 이 기능을 잠시 쉬어요. 크레딧은 빠지지 않았어요. 조금 뒤 다시 해 주세요. (This feature is paused for now. No credits were used.)',
  pay: '지금은 충전과 새 구독을 잠시 쉬어요. 이미 결제하신 것은 그대로 처리돼요. (New payments are paused for now. Completed payments are still processed.)',
};
/* 업체: [이름, 멈추는 것, 주소] — 주소가 맞으면 그 회사로 아무것도 보내지 않음 */
export const VEN = {
  anthropic: ['Anthropic (Claude)', '앱 만들기, 비서, 문서, 사진 질문, AI 일정', /^https:\/\/api\.anthropic\.com\/|\/functions\/v1\/anthropic-relay(\/|$)/],
  openai: ['OpenAI', '채팅 답, 번역, 받아쓰기, 음성 메모, 이미지, 말로 대화', /^https:\/\/api\.openai\.com\//],
  google: ['Google AI (Gemini)', '영상, 음악, 글 읽어 주기, 아침 브리핑 소리, 말로 대화', /^https:\/\/generativelanguage\.googleapis\.com\/|\/functions\/v1\/google-proxy(\/|$)/],
  gmaps: ['Google 지도', '해외 장소 목록, 해외 내주변, 해외 일정', /^https:\/\/(places|maps)\.googleapis\.com\//],
  brave: ['Brave 검색', '웹 검색, 최신 정보 답, 브리핑 뉴스', /^https:\/\/api\.search\.brave\.com\//],
  kakao: ['카카오', '한국 장소 목록, 근처 주차장, 카톡 나에게 보내기', /^https:\/\/(dapi|kapi|kauth)\.kakao\.com\//],
  naver: ['네이버', '상품 가격 비교, 뉴스, 블로그 후기, 오타 고치기', /^https:\/\/(openapi\.naver\.com|naverapihub\.apigw\.ntruss\.com)\//],
  data: ['공공데이터포털', '한국 날씨, 관광지, 축제, 기차·버스 시간표, 약국', /^https:\/\/apis\.data\.go\.kr\//],
  met: ['노르웨이 기상청', '해외 날씨', /^https:\/\/api\.met\.no\//],
  youtube: ['YouTube 자료', '유튜브 인기 영상 찾기', /^https:\/\/www\.googleapis\.com\/youtube\//],
  meshy: ['Meshy', '3D 만들기', /^https:\/\/api\.meshy\.ai\//],
  tripo: ['Tripo', '3D 만들기', /^https:\/\/api\.tripo3d\.ai\//],
  composio: ['Composio', '커넥션 허브 (캘린더·메일·드라이브)', /^https:\/\/backend\.composio\.dev\//],
  parcel: ['스마트택배', '배송 조회, 배송완료 알림', /^https:\/\/info\.sweettracker\.co\.kr\//],
};
const KEY = /^(cc:[A-Z]{2}|(loc|voice|age):(\*|[A-Z]{2})|link:(taxi|food|stay|train|shop):(\*|[A-Z]{2})|ven:[a-z]{2,20}|pay)$/;
const okKey = (k) => KEY.test(k) && (!k.startsWith('ven:') || Object.prototype.hasOwnProperty.call(VEN, k.slice(4))) && (!/:[A-Z]{2}$/.test(k) || OPEN.includes(k.slice(-2)));

/* ── 읽기: 지금 꺼져 있는 것 ──  globalThis 에 두어 같은 서버 안의 다른 묶음(채팅·엔진 화면)에서도 같은 값을 봄 */
const G = globalThis;
let SEEN = 0, LIST = null;
const live = (L) => (L || []).filter((x) => x && okKey(x.k) && !(x.until && Date.parse(x.until) <= Date.now()));
function apply() { const s = { cc: {}, loc: {}, voice: {}, ven: {}, link: {}, age: {}, pay: false, n: 0 }; live(LIST).forEach((x) => { const [a, b, d] = x.k.split(':'); if (a === 'link') { (s.link[b] = s.link[b] || {})[d] = true; return; } if (a === 'age') { s.age[b] = x.at || '2027-01-01'; return; } s.n++; if (a === 'pay') s.pay = true; else s[a][b] = true; });   /* n = 서버에서 막을 것의 수 */ G.__cfSw = s; for (const k in s.ven) { guardFetch(); break; } return s; }
async function rows(c) { const r = await fetch(c.url + '/rest/v1/cf_switch?select=k,reason,until,at&order=at.desc', { headers: hdr(c), signal: AbortSignal.timeout(6000) }); if (!r.ok) { const e = new Error('db ' + r.status); e.status = r.status; throw e; } return r.json(); }
let WAIT = null;
export async function swLoad(env) {
  if (Date.now() - SEEN < 15e3) { if (!LIST && WAIT) await WAIT; return apply(); }
  SEEN = Date.now(); WAIT = read(env); await WAIT; return apply();
}
async function read(env) {
  try { const o = env.MEDIA && (await env.MEDIA.get(FILE)); LIST = o ? JSON.parse(await o.text()).list || [] : LIST || []; }
  catch { if (!LIST) { try { LIST = await rows(cfg(env)); } catch { SEEN = 0; } } }   /* R2 를 못 읽으면 마지막 값 · 처음이면 데이터베이스 */
}
export const swLocOff = (cc) => on(G.__cfSw && G.__cfSw.loc, cc);
const on = (o, cc) => !!(o && (o['*'] || o[String(cc || '').slice(0, 2).toUpperCase()]));

/* ── 업체 끊기: 그 회사 주소로 나가는 요청을 여기서 멈춤 (연결 지우기 DELETE 는 보냄 — 탈퇴·연결 끊기 때문에) ── */
function guardFetch() {
  if (G.__cfFetch) return; const F = G.fetch.bind(G); G.__cfFetch = F;
  G.fetch = function (i, o) {
    try {
      const v = G.__cfSw && G.__cfSw.ven; let any = false; if (v) for (const k in v) { any = true; break; }
      if (any) { const u = typeof i === 'string' ? i : i instanceof URL ? i.href : i && i.url, m = String((o && o.method) || (i && i.method) || 'GET').toUpperCase();
        if (m !== 'DELETE') for (const k in v) if (VEN[k] && VEN[k][2].test(u)) return Promise.resolve(new Response(JSON.stringify({ error: { type: 'paused', message: '이 회사 연결을 잠시 쉬고 있어요' } }), { status: 503, headers: { 'Content-Type': 'application/json' } })); }
    } catch {}
    return F(i, o);
  };
}

/* ── 막기 (_middleware.js 가 부름). 막을 것이면 답을, 아니면 null 을 돌려줌 ── */
const RIGHTS = /^(.*_)?(del|delete|leave|unfriend|end|report|block|unblock|unblock_all|cancel|disconnect|unwatch|unsub|unlink|blocks|notify|notify_set)$/;   // 지우기·나가기·신고·해지
const LOOK = /^(admin_.*|.*(get|list|save|set|balance|status)|me|apps|carriers|watches|recipes|runs|seen|rooms|msgs|join|open|download|prices|todo|voice_get|engine)$/;   // 이미 있는 것 보기
/* 크레딧을 빼기 전에 막을 기능 → 꼭 있어야 하는 회사. 'a|b' 는 둘 다 꺼져야 막음(한쪽이 대신함). 여기 없는 기능은 그 회사로 못 가고 실패 → 원래 있던 '크레딧 돌려주기'가 돌아감 */
const ANY = 'anthropic|openai|google';
const NEED = {
  'quick-intent': ['anthropic'], enhancer: ['anthropic'], 'lens-snap': ['anthropic'], 'relay-ai': ['anthropic'], day: ['anthropic'], research: ['anthropic', 'google'],
  doc: [ANY], 'pa-route': [ANY], step: [ANY], claim: ['openai'], haggle: ['openai'], news: ['openai', 'naver'], naver: ['naver'],
  gen: ['google'], music: ['google'], podcast: ['google|openai'], tts: ['google|openai'], voice: ['google|openai'], stt: ['openai'], vnote: ['openai'],
  'near-world': ['gmaps'], 'brave-search': ['brave'], 'yt-top': ['youtube'], parcel: ['parcel'], price: ['naver'], 'shop-find': ['naver'], 'call-find': ['kakao'], course: ['data'], food: ['data'],
};
const GETS = new Set(['price', 'shop-find', 'call-find', 'brave-search']);   // GET 으로 찾는 기능 (나머지 GET 은 이미 만든 것 보기)
const E4 = ['openai'], TD = 'meshy|tripo';
const ENG = { app: ['anthropic'], '3d': [...E4, TD], edit: ['anthropic'], edit_img: ['anthropic', ...E4], edit_video: ['anthropic', 'google'], edit_3d: ['anthropic', TD], edit_both: ['anthropic', 'google', TD], extend: ['google'], toapp: ['anthropic'], chat_build: ['anthropic'] };
const PROV = { openai: 'openai', anthropic: 'anthropic', google: 'google' };
const CHAT = (env, m) => PROV[String((m === 'discuss' ? env.CHAT_DISCUSS_PROVIDER || 'OpenAI' : env.CHAT_BUILD_PROVIDER || 'Anthropic')).toLowerCase()] || '';
const off = (v, L) => !!L && L.some((g) => g.split('|').every((k) => v[k]));
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const no = (w, s, x) => J(Object.assign({ ok: false, stopped: true, sw: w, error: SW_MSG[w] }, x || {}), s);
async function body(req) { if (req.method !== 'POST' || !/json|text\/plain/i.test(req.headers.get('Content-Type') || 'json') || Number(req.headers.get('Content-Length') || 0) > 12e6) return null; try { return (await req.clone().json()) || {}; } catch { return null; } }
export function swCountry(cc) { const s = G.__cfSw; return !!(s && s.cc[String(cc || '').slice(0, 2).toUpperCase()]); }
/* 나라를 껐을 때도 열어 둘 요청: 지우기·신고·나가기·구독 해지, 내 결제 기록 보기 */
/* 언제나 여는 주소: 권리·나라 안내·운영자 화면 */
const SELF = new Set(['geo-policy', 'where', 'country', 'my-data', 'account-delete', 'india', 'switch', 'guard', 'cost-guard', 'admin']);   // admin = 환불 처리 (운영자 확인은 그 파일이 함)
async function swRights(req, p) {
  if (req.method === 'DELETE') return true;
  if (req.method === 'GET') return p === '/api/pay' || p === '/api/billing';   /* 결제창에서 돌아오는 확인 · 내 결제 기록 */
  const b = await body(req); if (!b) return false; const op = String(b.op || '');
  return RIGHTS.test(op) || (p === '/api/billing' && op === 'me') || (p === '/api/gplay' && /^(me|verify|refund)$/.test(op));   /* v940 이미 한 구글 결제의 충전 · 환불 */
}
/* user: 로그인했거나 coverfo 화면에서 온 요청인가 — 결제사 웹훅·정해진 시간에 도는 일은 나라로 막지 않음 */
export async function swStop(req, p, cc, env, next, user) {
  const s = G.__cfSw; if (!s || !s.n || !p.startsWith('/api/')) return null;
  cc = String(cc || '').slice(0, 2).toUpperCase();
  const a = p.slice(5), post = req.method === 'POST', b = await body(req), op = String((b && b.op) || '');
  if (s.pay && post && ((a === 'pay' && op === 'create') || (a === 'billing' && op === 'start') || (a === 'gplay' && op === 'ready'))) return no('pay', 503);
  if (RIGHTS.test(op) && a !== 'talk-live') return null;
  const live = a === 'talk-live';
  /* 이미 하고 있는 말로 대화: 다음 1분을 받지 않고 끊음 */
  const cut = async (w) => { if (b && b.call && next) { try { const h = new Headers(req.headers); h.delete('Content-Length'); await next(new Request(req.url, { method: 'POST', headers: h, body: JSON.stringify({ op: 'end', call: b.call }) })); } catch {} } return no(w || (on(s.voice, cc) ? 'voice' : 'ven'), 402); };
  if (s.cc[cc] && user) return live && op === 'tick' ? cut('cc') : (await swRights(req, p)) || SELF.has(a) ? null : J({ ok: false, stopped: true, sw: 'cc', geo: 'pause', error: SW_MSG.cc }, 451);
  if (on(s.voice, cc)) {
    if (live && op === 'tick') return cut();
    if (live && ['start', 'app_start', 'token', 'gem_token'].includes(op)) return no('voice', 503);
    if (post && (a === 'stt' || ((a === 'listen' || a === 'vnote') && !b) || (a === 'trans' && op === 'call_ticket'))) return no('voice', 503);
  }
  if (on(s.loc, cc)) {
    if (a === 'pdy' && b && b.ll) return no('loc', 451, { no_loc: true });
    if (a === 'trip' && req.method === 'GET' && new URL(req.url).searchParams.get('sort') === 'near') return no('loc', 451, { no_loc: true });
  }
  const v = s.ven; let any = false; for (const k in v) { any = true; break; } if (!any) return null;
  const eng = String(env.SORI_ENGINE || '').trim().toLowerCase() === 'gemini' && env.GEMINI_API_KEY ? 'google' : 'openai';
  if (live && op === 'tick') return v[eng] ? cut() : null;
  if (live && ((op === 'gem_token' && v.google) || (['start', 'app_start', 'token'].includes(op) && v[String(b.gem || '') === '1' ? eng : 'openai']))) return no('ven', 503);
  if (a === 'engine-credit' && op === 'spend') { return off(v, ENG[String((b && b.kind) || '').replace(/^engine_/, '')]) ? no('ven', 503) : null; }
  if (a === 'chat' && post && b) return v[CHAT(env, b.chatMode)] ? J({ error: true, message: SW_MSG.ven, statusCode: 503, isRetryable: false, stopped: true }, 503) : null;
  if (a === 'trans' && op === 'call_ticket' && v.openai) return no('ven', 503);
  if ((post || GETS.has(a)) && off(v, Object.prototype.hasOwnProperty.call(NEED, a) ? NEED[a] : null) && !(op && LOOK.test(op))) return no('ven', 503);
  return null;
}

/* ── 5분마다(guard.js tick): 시간이 다 된 것을 지우고 데이터베이스와 R2 를 맞춤 ── */
export async function swTick(env) {
  const c = cfg(env); let L; try { L = await rows(c); } catch { return; }   /* 표가 아직 없거나 데이터베이스가 멈췄으면 지금 값을 그대로 둠 */
  const old = L.filter((x) => x.until && Date.parse(x.until) <= Date.now());
  for (const x of old) { await fetch(c.url + '/rest/v1/cf_switch?k=eq.' + encodeURIComponent(x.k) + '&until=lte.' + encodeURIComponent(new Date().toISOString()), { method: 'DELETE', headers: hdr(c) }).catch(() => {}); await note(c, '🟢 정한 시간이 되어 다시 켜졌어요: ' + nameOf(x.k), '껐던 이유: ' + (x.reason || '없음')); }
  const now = live(L), cur = await (async () => { try { const o = await env.MEDIA.get(FILE); return o ? JSON.parse(await o.text()).list || [] : []; } catch { return null; } })();
  if (!cur || JSON.stringify(cur) !== JSON.stringify(now)) await put(env, now);
}
async function put(env, list) { try { await env.MEDIA.put(FILE, JSON.stringify({ list, at: Date.now() }), { httpMetadata: { contentType: 'application/json' } }); return true; } catch { return false; } }

/* ── 운영자 ── */
const cfg = (env) => ({ url: String(env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').replace(/\/+$/, ''), svc: env.SUPABASE_SERVICE_ROLE_KEY || '', admins: String(env.ADMIN_EMAILS || '').toLowerCase().split(/[,\s]+/).filter(Boolean) });
function hdr(c, x) { return Object.assign({ apikey: c.svc, Authorization: 'Bearer ' + c.svc, 'Content-Type': 'application/json' }, x || {}); }
const cname = (c) => { try { return new Intl.DisplayNames(['ko'], { type: 'region' }).of(c) || c; } catch { return c; } };
const LNAME = { taxi: '택시', food: '배달', stay: '숙소·항공·렌터카', train: '기차·버스 예매', shop: '쇼핑' };
export function nameOf(k) { const [a, b, d] = String(k).split(':'); if (a === 'link') return '🔗 ' + LNAME[b] + ' 연결 (' + (d === '*' ? '모든 나라' : cname(d)) + ')'; const w = b === '*' ? '모든 나라' : b ? cname(b) : ''; return a === 'pay' ? '💳 충전과 새 구독' : a === 'cc' ? '🌍 ' + w + ' 전체' : a === 'loc' ? '📍 위치 (' + w + ')' : a === 'age' ? '🔞 나이 다시 확인 (' + w + ')' : a === 'voice' ? '🎙 소리 (' + w + ')' : '🔌 ' + ((VEN[b] || [b])[0]); }
async function note(c, title, text) { try { await fetch(c.url + '/rest/v1/cf_guard_log', { method: 'POST', headers: hdr(c, { Prefer: 'return=minimal' }), body: JSON.stringify({ k: 'sw:' + Date.now() + ':' + Math.random().toString(36).slice(2, 7), kind: 'stop', title, body: text }), signal: AbortSignal.timeout(6000) }); } catch {} }
async function operator(c, request) {
  const a = request.headers.get('Authorization') || ''; if (!/^Bearer\s+\S/i.test(a)) return J({ error: '로그인이 필요해요' }, 401);
  const r = await fetch(c.url + '/auth/v1/user', { headers: { apikey: c.svc, Authorization: a } }), u = r.ok ? await r.json() : null;
  if (!u || !u.id) return J({ error: '로그인이 필요해요' }, 401);
  if (!u.email || !c.admins.includes(String(u.email).toLowerCase())) return J({ error: '운영자만 쓸 수 있어요' }, 403);
  const need = otpNeed(request, u); return need ? J({ error: OTP_MSG[need], need }, 403) : null;
}
async function view(env, c) {
  let L = null; try { L = live(await rows(c)); } catch (e) { if (e.status !== 404) throw e; }
  return { ok: true, here: '', ready: !!L && !!env.MEDIA, sql: !!L, list: (L || []).map((x) => ({ ...x, name: nameOf(x.k) })), cc: [...OPEN], ven: Object.keys(VEN).map((k) => ({ k, n: VEN[k][0], w: VEN[k][1] })) };
}
/* v937 사고별 단추: 여러 개를 한 번에 끄기(모두 되거나 모두 안 됨) · 모두 다시 켜기 */
async function many(env, c, b, request) {
  const off = b.op === 'many', K = [...new Set((Array.isArray(b.keys) ? b.keys : []).map(String))].slice(0, 40), h = Number(b.hours) || 0;
  const reason = String(b.reason || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 200), name = ['개인정보 사고', '업체 장애', '법 개정'].includes(b.name) ? b.name : '여러 개';
  let r;
  if (off) {
    if (!K.length || !K.every(okKey)) return J({ error: '무엇을 끌지 골라 주세요' }, 400);
    if (reason.length < 2) return J({ error: '왜 끄는지 짧게 적어 주세요' }, 400);
    if (![0, 1, 6, 24, 72, 168].includes(h)) return J({ error: '시간을 다시 골라 주세요' }, 400);
    const at = new Date().toISOString(), until = h ? new Date(Date.now() + h * 36e5).toISOString() : null;
    r = await fetch(c.url + '/rest/v1/cf_switch?on_conflict=k', { method: 'POST', headers: hdr(c, { Prefer: 'resolution=merge-duplicates,return=minimal' }), body: JSON.stringify(K.map((k) => ({ k, reason, until, at }))) });
  } else r = await fetch(c.url + '/rest/v1/cf_switch?k=neq.-', { method: 'DELETE', headers: hdr(c) });
  if (!r.ok) return J({ error: r.status === 404 ? 'sql/v936_switch.sql 을 먼저 실행해 주세요' : r.status === 400 ? 'sql/v937_switch.sql 을 먼저 실행해 주세요' : '저장하지 못했어요. 다시 눌러 주세요.' }, 500);
  const v = await view(env, c), done = await put(env, v.list.map(({ name: _, ...x }) => x)); SEEN = 0;
  await note(c, off ? '🛑 ' + name + ': ' + K.length + '개를 껐어요' : '🟢 모두 다시 켰어요', (off ? K.map(nameOf).join(', ') + '\n이유: ' + reason + '\n' + (h ? h + '시간 뒤 저절로 켜져요' : '직접 켤 때까지 꺼 둬요') + '\n' : '') + '본인이 한 일이 아니면 구글 비밀번호를 바로 바꾸세요.');
  v.here = (request.cf && request.cf.country) || ''; return J(Object.assign(v, done ? {} : { late: true }));
}
export async function onRequestGet({ request, env }) {
  try { const c = cfg(env); if (!c.url || !c.svc) return J({ error: '서버 설정이 없어요' }, 500); return (await operator(c, request)) || J({ ...(await view(env, c)), here: (request.cf && request.cf.country) || '' }); } catch { return J({ error: '불러오지 못했어요. 잠시 뒤 다시 해 주세요.' }, 500); }
}
export async function onRequestPost({ request, env }) {
  try {
    const c = cfg(env); if (!c.url || !c.svc) return J({ error: '서버 설정이 없어요' }, 500);
    const bad = await operator(c, request); if (bad) return bad; let b = {}; try { b = (await request.json()) || {}; } catch {}
    if (b.op === 'many' || b.op === 'clear') return await many(env, c, b, request);   /* v937 */
    const k = String(b.k || ''); if (b.op !== 'set' || typeof b.on !== 'boolean' || !okKey(k)) return J({ error: '모르는 스위치예요' }, 400);
    const reason = String(b.reason || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 200), h = Number(b.hours) || 0;
    let r;
    if (b.on) r = await fetch(c.url + '/rest/v1/cf_switch?k=eq.' + encodeURIComponent(k), { method: 'DELETE', headers: hdr(c) });
    else {
      if (reason.length < 2) return J({ error: '왜 끄는지 짧게 적어 주세요' }, 400);
      if (![0, 1, 6, 24, 72, 168].includes(h)) return J({ error: '시간을 다시 골라 주세요' }, 400);
      r = await fetch(c.url + '/rest/v1/cf_switch?on_conflict=k', { method: 'POST', headers: hdr(c, { Prefer: 'resolution=merge-duplicates,return=minimal' }), body: JSON.stringify({ k, reason, until: h ? new Date(Date.now() + h * 36e5).toISOString() : null, at: new Date().toISOString() }) });
    }
    if (!r.ok) return J({ error: r.status === 400 ? 'sql/v937_switch.sql 을 먼저 실행해 주세요' : r.status === 404 ? 'sql/v936_switch.sql 을 먼저 실행해 주세요' : '저장하지 못했어요. 다시 눌러 주세요.' }, 500);
    const v = await view(env, c), done = await put(env, v.list.map(({ name, ...x }) => x)); SEEN = 0;
    await note(c, (b.on ? '🟢 다시 켰어요: ' : '🛑 껐어요: ') + nameOf(k), (b.on ? '' : '이유: ' + reason + '\n' + (h ? h + '시간 뒤 저절로 켜져요' : '직접 켤 때까지 꺼 둬요') + '\n') + '본인이 한 일이 아니면 구글 비밀번호를 바로 바꾸세요.');
    v.here = (request.cf && request.cf.country) || ''; return J(Object.assign(v, done ? {} : { late: true }));
  } catch { return J({ error: '처리하지 못했어요. 잠시 뒤 다시 해 주세요.' }, 500); }
}
