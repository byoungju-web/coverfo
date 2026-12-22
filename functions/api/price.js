/* coverfo 💰 가격 비교 표 — GET /api/price?q=상품이름&all=1   (v800 · 2026-12-22)
   © 2026 coverfo All Rights Reserved
   · 네이버 쇼핑 검색 API + 쿠팡 파트너스 상품 검색 API 결과를 한 표로 (shop-find.js 와 같은 키 · 같은 서명 방식)
       NAVER_CLIENT_ID + NAVER_CLIENT_SECRET · COUPANG_ACCESS_KEY + COUPANG_SECRET_KEY (Cloudflare Secret)
   · 상품 이름에 검색어 낱말이 '모두' 들어 있는 것만 (all=1 이면 그 조건을 풀어 비슷한 상품도)
   · 네이버는 쇼핑몰의 실제 상품 페이지(productType 2·3)만 · 가격비교 묶음·중고·단종은 뺌 (shop-find.js 와 같음)
   · "최저가"라고 하지 않는다 — 검색된 일부 결과를 가격 낮은 순으로 보여 줄 뿐 (배송비·쿠폰 미포함일 수 있음)
   · 쿠팡 링크는 파트너스 링크(수수료) → 화면에 대가성 문구를 꼭 보여 준다
   · AI 를 쓰지 않고 크레딧도 쓰지 않는다 · 검색어·결과를 저장하지 않는다 · coverfo 는 판매·결제를 하지 않는다 */

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}
const plain = (s) => String(s || '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
const norm = (s) => plain(s).replace(/[\s\-_/.()[\],+]/g, '').toLowerCase();
/* 검색어에서 부탁하는 말을 뺌: "에어팟 프로 2 가격 비교해 줘" → "에어팟 프로 2" */
function cleanQ(t) {
  return String(t || '').replace(/(가격\s*비교|가격비교|최저가|가격|비교|얼마(야|예요|에요)?|찾아\s*줘|찾아|알려\s*줘|알려|보여\s*줘|보여|해\s*줘|해\s*주세요|좀|어디가\s*싸|싼\s*곳|제일|가장)/g, ' ')
    .replace(/[?!.~]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
}
function words(q) { return String(q).split(/\s+/).map(norm).filter((w) => w.length >= 1); }
function hit(title, ws) { const t = norm(title); return ws.every((w) => t.indexOf(w) >= 0); }
function img(u) { u = String(u || ''); return /^https:\/\//.test(u) ? u : ''; }

async function naver(env, q, ws, all) {
  const r = await fetch('https://openapi.naver.com/v1/search/shop.json?display=40&sort=sim&query=' + encodeURIComponent(q), {
    headers: { 'X-Naver-Client-Id': env.NAVER_CLIENT_ID, 'X-Naver-Client-Secret': env.NAVER_CLIENT_SECRET },
  });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j || !Array.isArray(j.items)) throw new Error('naver ' + r.status);
  return j.items.filter((it) => {
    const t = String(it.productType || '');
    if (!(t === '2' || t === '3')) return false;
    if (!/^https:\/\//i.test(String(it.link || ''))) return false;
    let host = ''; try { host = new URL(it.link).hostname; } catch (e) {}
    if (/(^|\.)search\.shopping\.naver\.com$/i.test(host)) return false;   /* 로그인 화면으로 가는 주소는 뺌 */
    return all || hit(it.title, ws);
  }).map((it) => ({ src: 'naver', mall: plain(it.mallName) || '네이버 쇼핑', title: plain(it.title).slice(0, 120), price: parseInt(it.lprice, 10) || 0, url: it.link, img: img(it.image), aff: false }));
}
function signedDate() {
  const d = new Date(), p = (n) => String(n).padStart(2, '0');
  return String(d.getUTCFullYear()).slice(2) + p(d.getUTCMonth() + 1) + p(d.getUTCDate()) + 'T' + p(d.getUTCHours()) + p(d.getUTCMinutes()) + p(d.getUTCSeconds()) + 'Z';
}
async function hmacHex(secret, msg) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
async function coupang(env, q, ws, all) {
  const path = '/v2/providers/affiliate_open_api/apis/openapi/products/search';
  const query = 'keyword=' + encodeURIComponent(q) + '&limit=20';
  const date = signedDate();
  const signature = await hmacHex(env.COUPANG_SECRET_KEY, date + 'GET' + path + query);
  const auth = `CEA algorithm=HmacSHA256, access-key=${env.COUPANG_ACCESS_KEY}, signed-date=${date}, signature=${signature}`;
  const r = await fetch('https://api-gateway.coupang.com' + path + '?' + query, { headers: { Authorization: auth, 'Content-Type': 'application/json;charset=UTF-8' } });
  const j = await r.json().catch(() => null);
  const arr = j && j.data && Array.isArray(j.data.productData) ? j.data.productData : null;
  if (!r.ok || !arr) throw new Error('coupang ' + r.status);
  return arr.filter((p) => /^https:\/\/([a-z0-9-]+\.)*coupang\.com\//i.test(String(p.productUrl || '')) && (all || hit(p.productName, ws)))
    .map((p) => ({ src: 'coupang', mall: p.isRocket ? '쿠팡 로켓배송' : '쿠팡', title: plain(p.productName).slice(0, 120), price: parseInt(p.productPrice, 10) || 0, url: p.productUrl, img: img(p.productImage), aff: true }));
}

export async function onRequestGet({ request, env }) {
  /* coverfo 화면에서 온 요청만 (shop-find.js · shop-link.js 와 같은 규칙) */
  const origin = request.headers.get('Origin') || request.headers.get('Referer') || '';
  if (origin) {
    let oh = '';
    try { oh = new URL(origin).hostname; } catch (e) {}
    if (!(oh === 'coverfo.com' || oh.endsWith('.coverfo.com') || oh.endsWith('.pages.dev') || oh === 'localhost' || oh === '127.0.0.1')) return json({ ok: false, why: 'origin' }, 403);
  }
  const sp = new URL(request.url).searchParams;
  const q = cleanQ(sp.get('q'));
  const all = sp.get('all') === '1';
  if (q.length < 2) return json({ ok: false, why: 'q', error: '상품 이름을 적어 주세요' }, 400);
  const hasN = !!(env.NAVER_CLIENT_ID && env.NAVER_CLIENT_SECRET), hasC = !!(env.COUPANG_ACCESS_KEY && env.COUPANG_SECRET_KEY);
  if (!hasN && !hasC) return json({ ok: false, why: 'nokey', error: '가격 검색 설정이 아직 없어요' });
  const ws = words(q);
  const [nv, cp] = await Promise.all([hasN ? naver(env, q, ws, all).then((x) => ({ ok: true, x }), () => ({ ok: false, x: [] })) : { ok: false, x: [], off: true },
    hasC ? coupang(env, q, ws, all).then((x) => ({ ok: true, x }), () => ({ ok: false, x: [] })) : { ok: false, x: [], off: true }]);
  const seen = new Set(), rows = [];
  nv.x.concat(cp.x).filter((r) => r.price > 0 && r.title).sort((a, b) => a.price - b.price).forEach((r) => {
    const k = r.mall + '|' + r.price + '|' + norm(r.title).slice(0, 30);
    if (seen.has(k) || rows.length >= 30) return; seen.add(k); rows.push(r);
  });
  const src = [];
  if (nv.ok) src.push('네이버 쇼핑'); if (cp.ok) src.push('쿠팡');
  const miss = [];
  if (hasN && !nv.ok) miss.push('네이버 쇼핑'); if (hasC && !cp.ok) miss.push('쿠팡');
  return json({ ok: true, q, all, at: Date.now(), rows, src, miss });
}
