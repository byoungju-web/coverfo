// functions/api/gplay.js — coverfo 🛒 구글 플레이 결제 (소리 앱 플레이판 · 크레딧 충전 + 월 구독) v940
// © 2026 coverfo All Rights Reserved
//
// 토스 결제(pay.js · billing.js)와 따로 도는 파일입니다. 지갑(cf_credits)과 내역(cf_orders · cf_subs · cf_refunds)만 같이 씁니다.
// 필요한 Secret: GPLAY_SA_JSON  (Google Cloud 서비스 계정 키 JSON 파일 내용 전체) — 없으면 충전 화면에 '준비 중'만 보입니다
// 선택: GPLAY_PACKAGE (기본 com.coverfo.sori) · GPLAY_ONCE=on (앱에서 '한 번 충전'도 팔기 — 기본은 꺼짐: 앱은 월 구독만. 앱을 다시 올리지 않아도 켜고 끌 수 있음)
// 필요한 표: sql/v940_gplay.sql 1회 실행 (5분마다 도는 예약도 그 안에 있음)
//
//   GET  /api/gplay?config=1            → { enabled, once:[상품], subs:[상품], pkg }   (가격은 보내지 않음 — 화면은 구글이 준 값만 보여 줌)
//   POST {op:'me'}                      → 잔액 · 내 구독 · 구글 결제 내역 · acct(구매에 붙일 내 표시)
//   POST {op:'ready', product}          → 사도 되는지 (이미 구독 중이면 막음)
//   POST {op:'verify', kind, product, token} → 구글에 영수증을 직접 물어본 뒤 충전
//   POST {op:'refund', order}           → 7일 안 · 하나도 안 쓴 결제만 자동 전액 환불
//   POST {op:'cron'} (헤더 X-Cf-Tick)    → 구독 갱신 · 해지 보내기 · 구글에서 환불된 것 회수
//
// 지키는 것
//   · 앱이 보낸 말은 믿지 않는다: 상품 · 결제 상태 · 주문번호를 모두 구글 서버에서 받아 쓴다. 크레딧 수는 아래 표로만 정한다.
//   · 구매에 붙인 표시(acct)가 로그인한 사람과 다르면 충전하지 않는다. 같은 주문은 한 번만 충전한다(데이터베이스가 막음).
//   · 충전을 먼저 하고 나서 구글에 '처리 끝'을 알린다 → 중간에 끊겨도 돈만 나가는 일이 없다 (3일 안에 알리지 못하면 구글이 자동 환불).

const API = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications/';
const ONCE = { credit_100: [100, 9900], credit_300: [300, 29000], credit_550: [550, 49000], credit_1200: [1200, 99000] };   // [크레딧, 웹 가격] — 웹 가격은 구글이 금액을 안 줄 때 기록용
const SUBS = { sub_60: ['라이트', 60, 5900], sub_100: ['sub100', 100, 9900], sub_300: ['sub300', 300, 29000], sub_550: ['sub550', 550, 49000] };   // [요금제, 매달 크레딧, 등급 기준 금액] · 라이트는 앱에만 있는 상품 (혜택은 베이직과 같음)
const FULL_DAYS = 7;
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const enc = encodeURIComponent;

const json = (d, s) => new Response(JSON.stringify(d), { status: s || 200, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
function cfg(env) {
  return { sb: String(env.SUPABASE_URL || '').replace(/\/+$/, ''), service: env.SUPABASE_SERVICE_ROLE_KEY || '', pkg: String(env.GPLAY_PACKAGE || 'com.coverfo.sori').trim(), sa: String(env.GPLAY_SA_JSON || ''), once: String(env.GPLAY_ONCE || '').trim().toLowerCase() === 'on' };
}
const hdr = (c, x) => Object.assign({ apikey: c.service, Authorization: 'Bearer ' + c.service, 'Content-Type': 'application/json' }, x || {});
async function get(c, path) {
  const r = await fetch(c.sb + '/rest/v1/' + path, { headers: hdr(c) });
  if (!r.ok) throw new Error('DB ' + r.status + ': ' + (await r.text()).slice(0, 160));
  return r.json();
}
async function rpc(c, name, args) {
  const r = await fetch(c.sb + '/rest/v1/rpc/' + name, { method: 'POST', headers: hdr(c), body: JSON.stringify(args || {}) });
  const t = await r.text();
  if (!r.ok) throw new Error(name + ' ' + r.status + ': ' + t.slice(0, 200));
  return JSON.parse(t);
}
async function patch(c, path, d) {
  const r = await fetch(c.sb + '/rest/v1/' + path, { method: 'PATCH', headers: hdr(c, { Prefer: 'return=minimal' }), body: JSON.stringify(d) });
  return r.ok;
}
async function getUser(c, request) {
  const t = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!t) return null;
  const r = await fetch(c.sb + '/auth/v1/user', { headers: { apikey: c.service, Authorization: 'Bearer ' + t } });
  const u = r.ok ? await r.json() : null;
  return u && u.id ? u : null;
}
function safeEq(a, b) {
  a = String(a || ''); b = String(b || '');
  if (!a || !b || a.length !== b.length) return false;
  let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return x === 0;
}
/* 구매에 붙이는 내 표시 — 계정 번호를 그대로 보내지 않고 되돌릴 수 없는 값으로 */
export async function acctOf(id) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('coverfo-gplay:' + id));
  return Array.from(new Uint8Array(h), (b) => b.toString(16).padStart(2, '0')).join('');
}

/* ── 구글 서버 로그인 (서비스 계정) ── */
let TOK = { v: '', until: 0, who: '' };
const b64 = (b) => btoa(typeof b === 'string' ? unescape(encodeURIComponent(b)) : String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function gToken(c) {
  let sa; try { sa = JSON.parse(c.sa); } catch { throw new Error('GPLAY_SA_JSON 이 올바른 JSON 이 아닙니다'); }
  if (!sa.client_email || !sa.private_key) throw new Error('GPLAY_SA_JSON 에 client_email · private_key 가 없습니다');
  if (TOK.v && TOK.who === sa.client_email && Date.now() < TOK.until) return TOK.v;
  const der = Uint8Array.from(atob(String(sa.private_key).replace(/\\n/g, '\n').replace(/-----[^-]+-----/g, '').replace(/\s+/g, '')), (x) => x.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const now = Math.floor(Date.now() / 1000);
  const head = b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + b64(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/androidpublisher', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const sig = b64(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(head)));
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=' + enc('urn:ietf:params:oauth:grant-type:jwt-bearer') + '&assertion=' + head + '.' + sig, signal: AbortSignal.timeout(15000) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.access_token) throw new Error('구글 서버 로그인 실패: ' + String(d.error_description || d.error || r.status).slice(0, 160));
  TOK = { v: d.access_token, until: Date.now() + 50 * 60e3, who: sa.client_email };
  return TOK.v;
}
/* 구글 호출 — { ok, status, d }. status 0 = 응답을 못 받음 */
async function g(c, method, path, body) {
  const t = await gToken(c);
  try {
    const r = await fetch(API + enc(c.pkg) + path, { method, headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: method === 'GET' ? undefined : body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(20000) });
    const d = await r.json().catch(() => ({}));
    return { ok: r.ok, status: r.status, d: d || {} };
  } catch { return { ok: false, status: 0, d: {} }; }
}
const gErr = (r) => String((r.d && r.d.error && r.d.error.message) || '구글 응답 ' + r.status).slice(0, 160);
/* 실제 결제 금액(원). 원화가 아니거나 못 읽으면 웹 가격으로 기록 · 테스트 결제는 0원(매출에 안 잡힘) */
async function wonOf(c, order, test, fallback) {
  if (test) return 0;
  const r = await g(c, 'GET', '/orders/' + enc(order));
  const t = r.ok && r.d.total;
  return t && t.currencyCode === 'KRW' && Number(t.units) > 0 ? Number(t.units) : fallback;
}
class Stop extends Error {}   // 이용자에게 그대로 보여 줄 까닭

/* ── 한 번 충전 1건 ── */
async function doOnce(c, user, product, token) {
  if (!own(ONCE, product)) throw new Stop('없는 상품이에요');
  const base = '/purchases/products/' + enc(product) + '/tokens/' + enc(token);
  const r = await g(c, 'GET', base);
  if (!r.ok) throw new Stop(r.status === 400 || r.status === 404 || r.status === 410 ? '구글에서 이 결제를 찾지 못했어요' : '구글 확인이 늦어지고 있어요. 잠시 뒤 이 화면을 다시 열면 이어서 처리돼요 (' + gErr(r) + ')');
  const p = r.d;
  if (p.purchaseState === 2) return { ok: true, pending: true };
  if (p.purchaseState !== 0) throw new Stop('취소된 결제예요');
  if (p.obfuscatedExternalAccountId && p.obfuscatedExternalAccountId !== (await acctOf(user.id))) throw new Stop('이 결제는 다른 coverfo 계정으로 산 것이에요. 살 때 쓴 계정으로 로그인해 주세요');
  if (!p.orderId) throw new Stop('주문번호가 없는 구매라 충전할 수 없어요');
  const seen = (await get(c, 'cf_orders?select=order_id&order_id=eq.' + enc('gp_' + p.orderId)))[0];
  if (p.consumptionState === 1 && !seen) throw new Stop('이미 처리된 결제예요');
  const q = Math.max(1, parseInt(p.quantity, 10) || 1), test = p.purchaseType === 0, promo = p.purchaseType === 1 || p.purchaseType === 2;
  const res = await rpc(c, 'cf_gplay_grant', { p_user: user.id, p_email: user.email || null, p_token: token, p_kind: 'once', p_product: product, p_order: p.orderId, p_credits: ONCE[product][0] * q, p_amount: seen ? 0 : promo ? 0 : await wonOf(c, p.orderId, test, ONCE[product][1] * q), p_state: 'PURCHASED', p_test: test });
  if (!res.ok) throw new Stop(res.reason === 'other' ? '다른 계정에서 이미 충전한 결제예요' : '충전하지 못했어요');
  if (p.consumptionState !== 1) await g(c, 'POST', base + ':consume');   // 실패하면 다음에 열 때 다시 (충전은 한 번만)
  await patch(c, 'cf_gplay?token=eq.' + enc(token), { ended: true });
  return { ok: true, credits: res.credits, again: !res.new };
}

/* ── 구독 1건: 처음 · 매달 갱신 · 해지 · 만료를 모두 여기서 ── */
async function doSub(c, user, token, product) {
  const r = await g(c, 'GET', '/purchases/subscriptionsv2/tokens/' + enc(token));
  if (r.status === 404 || r.status === 410) { await rpc(c, 'cf_gplay_state', { p_token: token, p_state: 'GONE', p_expires: null, p_auto: false, p_ended: true }); throw new Stop('끝난 구독이에요'); }
  if (!r.ok) throw new Stop('구글 확인이 늦어지고 있어요. 잠시 뒤 이 화면을 다시 열면 이어서 처리돼요 (' + gErr(r) + ')');
  const s = r.d, li = (s.lineItems || [])[0] || {}, id = String(li.productId || ''), st = String(s.subscriptionState || '').replace('SUBSCRIPTION_STATE_', '');
  if (st === 'PENDING') return { ok: true, pending: true };
  if (!own(SUBS, id) || (product && product !== id)) throw new Stop('없는 구독 상품이에요');
  const acct = (s.externalAccountIdentifiers || {}).obfuscatedExternalAccountId;
  if (acct && acct !== (await acctOf(user.id))) throw new Stop('이 구독은 다른 coverfo 계정으로 산 것이에요. 살 때 쓴 계정으로 로그인해 주세요');
  const order = String(li.latestSuccessfulOrderId || ''), exp = li.expiryTime || null, auto = !!(li.autoRenewingPlan && li.autoRenewingPlan.autoRenewEnabled);
  const alive = !!exp && Date.parse(exp) > Date.now() && ['ACTIVE', 'CANCELED', 'IN_GRACE_PERIOD'].includes(st);
  if (!alive || !order) {   // 만료 · 일시정지 · 결제 보류: 크레딧을 새로 주지 않음
    await rpc(c, 'cf_gplay_state', { p_token: token, p_state: st, p_expires: exp, p_auto: false, p_ended: st === 'EXPIRED' || st === 'PENDING_PURCHASE_CANCELED' });
    if (st === 'ON_HOLD' || st === 'PAUSED') return { ok: true, hold: true };
    throw new Stop('끝난 구독이에요');
  }
  const [plan, credits, tier] = SUBS[id], test = !!s.testPurchase;
  const seen = (await get(c, 'cf_orders?select=order_id&order_id=eq.' + enc('gp_' + order)))[0];
  const res = await rpc(c, 'cf_gplay_grant', { p_user: user.id, p_email: user.email || null, p_token: token, p_kind: 'sub', p_product: id, p_order: order, p_credits: credits, p_amount: seen ? 0 : await wonOf(c, order, test, tier), p_plan: plan, p_tier: tier, p_expires: exp, p_auto: auto, p_state: st, p_test: test });
  if (!res.ok) throw new Stop(res.reason === 'other' ? '다른 계정에서 이미 쓰는 구독이에요' : '구독을 처리하지 못했어요');
  if (s.acknowledgementState === 'ACKNOWLEDGEMENT_STATE_PENDING') await g(c, 'POST', '/purchases/subscriptions/' + enc(id) + '/tokens/' + enc(token) + ':acknowledge');
  return { ok: true, sub: true, credits: res.credits, again: !res.new };
}

/* ── 환불: 최근 결제부터 거꾸로 맞춰, 하나도 안 쓴 결제만 (웹 환불 화면과 같은 계산) ── */
async function unused(c, uid) {
  const [cr, orders, refs] = await Promise.all([
    get(c, 'cf_credits?select=balance,sub_left&user_id=eq.' + enc(uid)),
    get(c, 'cf_orders?select=order_id,package,credits,amount,paid_at&user_id=eq.' + enc(uid) + '&status=eq.paid&order=paid_at.desc&limit=100'),
    get(c, 'cf_refunds?select=order_id,credits,status&user_id=eq.' + enc(uid) + '&status=in.(pending,done)'),
  ]);
  const back = {}; refs.forEach((x) => { back[x.order_id] = (back[x.order_id] || 0) + Number(x.credits || 0); });
  const row = cr[0] || {}, sub = Number(row.sub_left || 0);
  let once = Number(row.balance || 0) - sub, lastSub = true;
  return orders.map((o) => {
    const gp = o.order_id.startsWith('gp_'), isSub = o.order_id.startsWith('cfsub_') || (gp && String(o.package).startsWith('sub_'));
    const left = Number(o.credits) - (back[o.order_id] || 0), fresh = o.paid_at && Date.now() - Date.parse(o.paid_at) <= FULL_DAYS * 864e5;
    let free = false;
    if (left <= 0) return gp ? { order: o.order_id.slice(3), product: o.package, credits: o.credits, amount: o.amount, at: o.paid_at, refunded: true, can: false } : null;
    if (isSub) { free = lastSub && sub >= left; lastSub = false; }
    else { free = once >= left; once = Math.max(0, once - left); }
    return gp ? { order: o.order_id.slice(3), product: o.package, credits: o.credits, amount: o.amount, at: o.paid_at, refunded: false, can: !!(free && fresh && left === Number(o.credits)) } : null;
  }).filter(Boolean);
}
/* 구글에 환불을 보내고 결과에 맞춰 마무리. true 환불됨 · false 안 됨(되돌림) · null 아직 모름(5분 뒤 다시) */
async function settle(c, order) {
  const r = await g(c, 'POST', '/orders/' + enc(order) + ':refund?revoke=true');
  if (!r.ok) {
    const o = await g(c, 'GET', '/orders/' + enc(order)), st = o.ok && o.d.state;
    if (st !== 'REFUNDED' && st !== 'PENDING_REFUND') {
      if (r.status === 0 || r.status === 429 || r.status >= 500 || !o.ok) return null;
      await rpc(c, 'cf_gplay_unvoid', { p_order: order });
      return false;
    }
  }
  await rpc(c, 'cf_gplay_void', { p_order: order, p_reason: 'user', p_status: 'done' });
  return true;
}
async function gCancel(c, token, product) {
  const a = await g(c, 'POST', '/purchases/subscriptionsv2/tokens/' + enc(token) + ':cancel', { cancellationContext: { cancellationType: 'USER_REQUESTED_STOP_RENEWALS' } });
  if (a.ok || a.status === 410) return true;
  const b = await g(c, 'POST', '/purchases/subscriptions/' + enc(product) + '/tokens/' + enc(token) + ':cancel');
  return b.ok || b.status === 410;
}

/* ── 5분마다 ── */
async function cron(c) {
  const out = { ok: true, synced: 0, canceled: 0, voided: 0, refunds: 0, errors: 0 };
  const safe = async (f) => { try { await f(); } catch (e) { if (!(e instanceof Stop)) { out.errors++; out.last = String((e && e.message) || e).slice(0, 140); } } };
  await gToken(c);   // 열쇠가 잘못됐으면 여기서 멈춤
  const now = Date.now(), iso = (t) => enc(new Date(t).toISOString());
  /* ① coverfo 에서 해지한 구독 → 구글에도 해지 */
  for (const s of await get(c, 'cf_gplay?select=token,product&kind=eq.sub&cancel_want=is.true&cancel_done=is.null&ended=is.false&limit=20')) await safe(async () => {
    if (await gCancel(c, s.token, s.product)) { await patch(c, 'cf_gplay?token=eq.' + enc(s.token), { cancel_done: new Date().toISOString() }); out.canceled++; } else { out.errors++; out.last = '구글 해지 실패'; }
  });
  /* ② 이용 기간이 지났거나 12시간 동안 확인하지 않은 구독 → 갱신 · 해지 · 만료 맞추기 */
  for (const s of await get(c, 'cf_gplay?select=token,user_id,email&kind=eq.sub&ended=is.false&or=(expires_at.lte.' + iso(now) + ',checked_at.lte.' + iso(now - 12 * 3600e3) + ')&order=checked_at.asc&limit=20')) await safe(async () => { await doSub(c, { id: s.user_id, email: s.email }, s.token, ''); out.synced++; });
  /* ③ 결과를 못 받은 환불 마무리 */
  for (const x of await get(c, 'cf_refunds?select=order_id&status=eq.pending&order_id=like.gp_*&created_at=lte.' + iso(now - 4 * 60e3) + '&limit=10')) await safe(async () => { if ((await settle(c, x.order_id.slice(3))) !== null) out.refunds++; });
  /* ④ 1시간에 한 번: 이용자가 구글에서 직접 받은 환불 · 카드 취소 → 크레딧 회수 */
  if (new Date(now).getUTCMinutes() < 5) await safe(async () => {
    let page = '';
    for (let i = 0; i < 5; i++) {
      const r = await g(c, 'GET', '/purchases/voidedpurchases?type=1&startTime=' + (now - 7 * 864e5) + (page ? '&token=' + enc(page) : ''));
      if (!r.ok) throw new Error(gErr(r));
      for (const v of r.d.voidedPurchases || []) await safe(async () => {
        if (!v.orderId) return;
        const res = await rpc(c, 'cf_gplay_void', { p_order: v.orderId, p_reason: 'google', p_status: 'done' });
        if (res.ok && !res.already) out.voided++;
      });
      page = (r.d.tokenPagination || {}).nextPageToken || ''; if (!page) break;
    }
  });
  return out;
}

async function liveSub(c, uid) {
  const s = (await get(c, 'cf_subs?select=plan,credits,amount,status,card,paid_until,customer_key&user_id=eq.' + enc(uid) + '&status=in.(active,canceled)&order=created_at.desc&limit=1'))[0];
  if (!s || (s.status === 'canceled' && !(s.paid_until && Date.parse(s.paid_until) > Date.now()))) return null;
  return { plan: s.plan, product: Object.keys(SUBS).find((k) => SUBS[k][0] === s.plan) || '', credits: s.credits, status: s.status, paid_until: s.paid_until, google: String(s.customer_key || '').startsWith('gplay_') };
}

export async function onRequestGet({ env }) {
  const c = cfg(env);
  return json({ enabled: !!(c.sa && c.sb && c.service), pkg: c.pkg, once: (c.once ? Object.keys(ONCE) : []).map((id) => ({ id, credits: ONCE[id][0] })), subs: Object.keys(SUBS).map((id) => ({ id, credits: SUBS[id][1], tier: SUBS[id][2] })) });
}

export async function onRequestPost({ request, env }) {
  const c = cfg(env);
  if (!c.sb || !c.service) return json({ error: '서버 설정이 없어요' }, 500);
  let b = {}; try { b = (await request.json()) || {}; } catch {}
  try {
    if (b.op === 'cron') {
      const k = (await get(c, 'cf_cron_key?select=token&id=eq.1'))[0];
      if (!k || !safeEq(request.headers.get('X-Cf-Tick'), k.token)) return json({ error: '권한이 없어요' }, 401);
      return json(c.sa ? await cron(c) : { ok: true, skipped: 'GPLAY_SA_JSON 없음' });
    }
    const user = await getUser(c, request);
    if (!user) return json({ error: 'login' }, 401);
    if (b.op === 'me') {
      const [cr, sub, orders] = await Promise.all([get(c, 'cf_credits?select=balance,free_balance,sub_left&user_id=eq.' + enc(user.id)), liveSub(c, user.id), unused(c, user.id)]);
      const w = cr[0] || {};
      return json({ acct: await acctOf(user.id), free: Number(w.free_balance || 0), paid: Number(w.balance || 0), sub_left: Number(w.sub_left || 0), sub, orders: orders.slice(0, 20) });
    }
    if (!c.sa) return json({ error: '구글 결제를 준비하고 있어요. 잠시 뒤 다시 해 주세요' }, 503);
    if (b.op === 'ready') {
      const p = String(b.product || '');
      if (!(c.once && own(ONCE, p)) && !own(SUBS, p)) return json({ error: '없는 상품이에요' }, 400);
      if (own(SUBS, p)) { const s = await liveSub(c, user.id); if (s) return json({ error: s.status === 'active' ? '이미 구독 중이에요. 요금제를 바꾸려면 해지한 뒤 이용 기간이 끝나고 새로 구독해 주세요' : '해지한 구독을 ' + String(s.paid_until).slice(0, 10) + '까지 쓸 수 있어요. 그 뒤에 새로 구독해 주세요' }, 409); }
      return json({ ok: true, acct: await acctOf(user.id) });
    }
    if (b.op === 'verify') {
      const token = String(b.token || ''), product = String(b.product || '');
      if (!/^[\w.\-:]{10,1500}$/.test(token)) return json({ error: '영수증이 올바르지 않아요' }, 400);
      return json(b.kind === 'sub' ? await doSub(c, user, token, product) : await doOnce(c, user, product, token));
    }
    if (b.op === 'refund') {
      const order = String(b.order || '');
      if (!/^[\w.\-]{5,80}$/.test(order)) return json({ error: '주문번호가 올바르지 않아요' }, 400);
      const o = (await unused(c, user.id)).find((x) => x.order === order);
      if (!o) return json({ error: '내 결제가 아니에요' }, 404);
      if (o.refunded) return json({ error: '이미 환불한 결제예요' }, 409);
      if (!o.can) return json({ error: '7일 안이고 크레딧을 하나도 쓰지 않은 결제만 바로 환불돼요' }, 409);
      const v = await rpc(c, 'cf_gplay_void', { p_order: order, p_reason: 'user', p_status: 'pending' });
      if (!v.ok || v.already) return json({ error: '이미 처리 중이에요' }, 409);
      if (v.short > 0) { await rpc(c, 'cf_gplay_unvoid', { p_order: order }); return json({ error: '방금 크레딧을 써서 바로 환불할 수 없어요' }, 409); }
      const ok = await settle(c, order);
      if (ok === false) return json({ error: '구글이 이 환불을 받아 주지 않았어요. 크레딧은 되돌려 놓았어요' }, 502);
      if (o.product.startsWith('sub_')) {   // 구독 환불 = 그 자리에서 끝 (구글도 revoke=true 로 다음 결제를 멈춤)
        const s = (await get(c, 'cf_gplay?select=token&user_id=eq.' + enc(user.id) + '&kind=eq.sub&ended=is.false&order=created_at.desc&limit=1'))[0];
        if (s && ok) await rpc(c, 'cf_gplay_state', { p_token: s.token, p_state: 'REFUNDED', p_expires: new Date().toISOString(), p_auto: false, p_ended: true });
      }
      return json({ ok: true, waiting: ok === null });
    }
    return json({ error: 'unknown op' }, 400);
  } catch (e) {
    if (e instanceof Stop) return json({ error: e.message }, 409);
    return json({ error: '처리하지 못했어요. 잠시 뒤 다시 해 주세요 (' + String((e && e.message) || e).slice(0, 160) + ')' }, 500);
  }
}
