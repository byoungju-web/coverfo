/* coverfo 💱 환율 — GET /api/fx?from=JPY  →  { ok, from, to:'KRW', rate, date, src }
   · v627 💱 해외 결제 비서(/pay/)용. 무료 · 로그인 없이 · 크레딧 들지 않음.
   · 환율은 Frankfurter(frankfurter.dev · 오픈소스 · 키 없음)가 내려주는 유럽중앙은행(ECB) 기준환율을 그대로 쓴다.
     ECB 기준환율은 영업일마다 한 번(중부유럽 16시 무렵) 갱신되고, 은행·카드사가 실제로 적용하는 환율과는 다르다 → 화면에 그렇게 적는다.
   · 받는 것은 통화 코드 하나뿐. 저장·기록하지 않는다. 같은 통화는 1시간 동안 Cloudflare 캐시를 쓴다. */
const OK = ['JPY', 'USD', 'EUR', 'CNY', 'HKD', 'THB', 'SGD', 'PHP', 'AUD', 'GBP', 'CAD', 'MYR', 'IDR', 'NZD', 'CHF', 'INR', 'TRY', 'MXN', 'BRL'];   /* v653 홈 AI 여행 파트너 💱 환율 줄: 인도·튀르키예·멕시코·브라질 더함 (모두 ECB 기준환율에 있는 돈) */

function json(body, status = 200, cache = 'no-store') {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': cache } });
}

export async function onRequestGet({ request, waitUntil }) {
  const from = String(new URL(request.url).searchParams.get('from') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3);
  if (OK.indexOf(from) < 0) return json({ ok: false, reason: 'currency' }, 400);

  const cache = caches.default, key = new Request('https://coverfo-fx.cache/' + from + '-KRW');
  try { const hit = await cache.match(key); if (hit) return hit; } catch (e) {}

  let rate = 0, date = '';
  try {   /* v1: { amount, base, date, rates:{ KRW } } */
    const r = await fetch('https://api.frankfurter.dev/v1/latest?base=' + from + '&symbols=KRW', { headers: { Accept: 'application/json' } });
    if (r.ok) { const j = await r.json(); rate = Number(j && j.rates && j.rates.KRW) || 0; date = String(j && j.date || ''); }
  } catch (e) {}
  if (!(rate > 0)) {
    try {   /* 예비: v2 /rate/{base}/{quote} → { rate, date } */
      const r = await fetch('https://api.frankfurter.dev/v2/rate/' + from + '/KRW', { headers: { Accept: 'application/json' } });
      if (r.ok) { const j = await r.json(); rate = Number(j && j.rate) || 0; date = String(j && j.date || ''); }
    } catch (e) {}
  }
  if (!(rate > 0)) return json({ ok: false, reason: 'unavailable' }, 502);

  const res = json({ ok: true, from, to: 'KRW', rate, date: date.slice(0, 10), src: '유럽중앙은행(ECB) 기준환율 · Frankfurter' }, 200, 'public, max-age=3600');
  try { waitUntil(cache.put(key, res.clone())); } catch (e) {}
  return res;
}
