// functions/api/near-world.js — coverfo 📍 내주변 (해외) · v723 (2026-12-14)
// © 2026 coverfo All Rights Reserved
//
//   POST /api/near-world  { kind, x?, y?, lang? }   (로그인 필요 — 장소 검색 비용 때문에)
//     kind: food 맛집 · cafe 카페 · spot 가볼 만한 곳 · pharm 약국 · hosp 병원 · mart 마트·편의점 · atm ATM·은행 · gas 주유소 · park 주차장
//     x·y: 휴대폰 위치(경도·위도). 없으면 접속 위치(Cloudflare 가 알려 주는 도시 좌표 · approx:true)
//   → { ok, kind, approx, area:{ country, countryName, city, label }, items:[…], links:[{t,u,k}], src:'google' }
//      items: { name, cat, addr, lat, lng, dist(m), rating, count, open(true/false/null), phone, url(구글 지도), pid }
//   → 한국 안 좌표면 { ok:false, korea:true } (화면이 한국 내주변(한국관광공사 · 카카오 · 오피넷)을 연다)
//
//   · 장소: Google Places API (New) searchNearby — 이미 쓰는 비밀값 GOOGLE_PLACES_KEY 그대로 (talk-live.js 해외 장소 검색과 같은 키)
//     구글 약관대로 결과는 저장하지 않고(캐시 없음) 화면에 '장소 정보: Google 지도'를 밝히고 구글 지도 주소로 연결한다
//   · 공식 안내: 나라·도시마다 정부·공식 관광청 사이트 링크만 (내용을 가져오지 않음 · 주소는 2026-12-14 확인)
//   · 중국 본토는 구글 지도가 잘 안 열려서 가오더(Amap) 지도 검색 링크를 함께 준다
//   · 결제 · 충전 코드는 건드리지 않는다 (크레딧을 쓰지 않음)

const KINDS = {
  food:  { t: ['restaurant'], rad: 2500, rank: 'POPULARITY', w: 'restaurants', zh: '美食' },
  cafe:  { t: ['cafe', 'coffee_shop'], rad: 2000, rank: 'POPULARITY', w: 'cafes', zh: '咖啡' },
  spot:  { t: ['tourist_attraction'], rad: 15000, rank: 'POPULARITY', w: 'tourist attractions', zh: '景点' },
  pharm: { t: ['pharmacy', 'drugstore'], rad: 5000, rank: 'DISTANCE', w: 'pharmacy', zh: '药店' },
  hosp:  { t: ['hospital'], rad: 10000, rank: 'DISTANCE', w: 'hospital', zh: '医院' },
  mart:  { t: ['convenience_store', 'supermarket'], rad: 3000, rank: 'DISTANCE', w: 'convenience store', zh: '便利店' },
  atm:   { t: ['atm', 'bank'], rad: 3000, rank: 'DISTANCE', w: 'ATM', zh: 'ATM' },
  gas:   { t: ['gas_station'], rad: 8000, rank: 'DISTANCE', w: 'gas station', zh: '加油站' },
  park:  { t: ['parking'], rad: 3000, rank: 'DISTANCE', w: 'parking', zh: '停车场' },
};
const LANGS = { ko: 'ko', en: 'en', ja: 'ja', zh: 'zh-CN', 'zh-TW': 'zh-TW', th: 'th', vi: 'vi', id: 'id', ms: 'ms', tl: 'fil', es: 'es', fr: 'fr', de: 'de', it: 'it', pt: 'pt', ru: 'ru', ar: 'ar', tr: 'tr', hi: 'hi' };

/* 나라 공식 관광 안내 (정부 · 공식 관광청) — [이름, 주소, 행사·축제 주소(없으면 '')] */
const OFFICIAL = {
  US: ['미국 공식 관광 (Brand USA)', 'https://www.visittheusa.com/', ''],
  CA: ['캐나다 공식 관광 (Destination Canada)', 'https://travel.destinationcanada.com/', ''],
  JP: ['일본정부관광국 JNTO', 'https://www.japan.travel/ko/', 'https://www.japan.travel/en/see-and-do/events/'],
  CN: ['', '', ''],
  TW: ['대만 관광청', 'https://www.taiwan.net.tw/', ''],
  HK: ['홍콩관광청', 'https://www.discoverhongkong.com/', 'https://www.discoverhongkong.com/eng/what-s-new/events.html'],
  MO: ['마카오 관광청', 'https://www.macaotourism.gov.mo/', ''],
  TH: ['태국관광청 TAT', 'https://www.tourismthailand.org/', 'https://www.tourismthailand.org/Events-and-Festivals'],
  VN: ['베트남 관광청', 'https://vietnam.travel/', ''],
  PH: ['필리핀 관광부', 'https://philippines.travel/', ''],
  SG: ['싱가포르관광청', 'https://www.visitsingapore.com/', 'https://www.visitsingapore.com/whats-happening/major-events/'],
  MY: ['말레이시아관광청', 'https://www.malaysia.travel/', ''],
  ID: ['인도네시아 관광부', 'https://www.indonesia.travel/', ''],
  AU: ['호주정부관광청', 'https://www.australia.com/', ''],
  NZ: ['뉴질랜드관광청', 'https://www.newzealand.com/', ''],
  GB: ['영국관광청 VisitBritain', 'https://www.visitbritain.com/', ''],
  FR: ['프랑스관광청', 'https://www.france.fr/', ''],
  IT: ['이탈리아관광청', 'https://www.italia.it/', ''],
  ES: ['스페인관광청', 'https://www.spain.info/', ''],
  DE: ['독일관광청', 'https://www.germany.travel/', ''],
  GU: ['괌정부관광청', 'https://www.visitguam.com/', ''],
};
/* 도시 공식 관광 안내 — 구글 주소의 도시 이름(영어)으로 찾는다 */
const CITY = [   /* 이름은 화면 언어로 오므로 영어 · 한국어 · 일본어 · 중국어로 맞춘다 */
  [/^(los angeles|로스앤젤레스|ロサンゼルス|洛杉矶|洛杉磯)$/i, 'US', '로스앤젤레스 관광청', 'https://www.discoverlosangeles.com/', 'https://www.discoverlosangeles.com/events'],
  [/^(new york|뉴욕|ニューヨーク|纽约|紐約)$/i, 'US', '뉴욕 관광청 NYC Tourism', 'https://www.nycgo.com/', ''],
  [/^(san francisco|샌프란시스코|サンフランシスコ|旧金山|舊金山)$/i, 'US', '샌프란시스코 관광청', 'https://www.sftravel.com/', ''],
  [/^(las vegas|라스베이거스|ラスベガス|拉斯维加斯|拉斯維加斯)$/i, 'US', '라스베이거스 관광청', 'https://www.visitlasvegas.com/', ''],
  [/^(honolulu|호놀룰루|ホノルル|檀香山)$/i, 'US', '하와이 관광청', 'https://www.gohawaii.com/', ''],
  [/^(tokyo|도쿄|東京|东京)(都)?$/i, 'JP', '도쿄 관광 (GO TOKYO)', 'https://www.gotokyo.org/', ''],
  [/^(osaka|오사카|大阪)(市|府)?$/i, 'JP', '오사카 관광국', 'https://osaka-info.jp/', ''],
  [/^(paris|파리|パリ|巴黎)$/i, 'FR', '파리 관광안내소', 'https://parisjetaime.com/', ''],
  [/^(london|런던|ロンドン|伦敦|倫敦)$/i, 'GB', '런던 관광 (Visit London)', 'https://www.visitlondon.com/', ''],
  [/^(sydney|시드니|シドニー|悉尼)$/i, 'AU', '시드니 관광청', 'https://www.sydney.com/', ''],
];
const CNAME = { US: '미국', CA: '캐나다', JP: '일본', CN: '중국', TW: '대만', HK: '홍콩', MO: '마카오', TH: '태국', VN: '베트남', PH: '필리핀', SG: '싱가포르', MY: '말레이시아', ID: '인도네시아', AU: '호주', NZ: '뉴질랜드', GB: '영국', FR: '프랑스', IT: '이탈리아', ES: '스페인', DE: '독일', GU: '괌', KR: '한국', MN: '몽골', KH: '캄보디아', LA: '라오스', MM: '미얀마', IN: '인도', NP: '네팔', UZ: '우즈베키스탄', RU: '러시아', TR: '튀르키예', AE: '아랍에미리트', MX: '멕시코', BR: '브라질' };

export async function onRequestPost(context) {
  const { request, env } = context;
  let b = {};
  try { b = await request.json(); } catch { return json({ error: '잘못된 요청입니다' }, 400); }
  const uid = await userId(request, env);
  if (!uid) return json({ error: '로그인이 필요합니다', login: true }, 401);
  const gk = String(env.GOOGLE_PLACES_KEY || '').trim();
  if (!gk) return json({ error: '해외 장소 검색 설정이 아직 없어요 (GOOGLE_PLACES_KEY)', setup: true }, 500);
  const kind = KINDS[b.kind] ? String(b.kind) : 'food';
  const K = KINDS[kind];
  let x = Number(b.x), y = Number(b.y), approx = false;
  if (!(isFinite(x) && isFinite(y) && Math.abs(x) <= 180 && Math.abs(y) <= 90 && (x || y))) {
    const cf = request.cf || {};
    x = Number(cf.longitude); y = Number(cf.latitude); approx = true;
    if (!(isFinite(x) && isFinite(y) && (x || y))) return json({ ok: false, need: 'pos', note: '위치를 알 수 없어요. 휴대폰 위치를 허용해 주세요.' });
  }
  if (inKorea(x, y)) return json({ ok: false, korea: true });
  const lg = String(b.lang || 'ko'), lang = LANGS[lg] || LANGS[lg.split('-')[0]] || (lg === 'tw' ? 'zh-TW' : 'en');
  try {
    const r = await fetch('https://places.googleapis.com/v1/places:searchNearby', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json', 'X-Goog-Api-Key': gk,
        'X-Goog-FieldMask': 'places.id,places.displayName,places.shortFormattedAddress,places.formattedAddress,places.location,places.googleMapsUri,places.primaryTypeDisplayName,places.rating,places.userRatingCount,places.currentOpeningHours.openNow,places.internationalPhoneNumber,places.addressComponents',
      },
      body: JSON.stringify({
        includedTypes: K.t, maxResultCount: 20, rankPreference: K.rank, languageCode: lang,
        locationRestriction: { circle: { center: { latitude: y, longitude: x }, radius: approx ? Math.max(K.rad, 15000) : K.rad } },
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) return json({ ok: false, error: '장소를 찾지 못했어요 (구글 ' + r.status + ')' });
    const d = await r.json().catch(() => ({}));
    const rows = Array.isArray(d.places) ? d.places : [];
    let items = rows.map((p) => {
      const lat = Number(p.location && p.location.latitude), lng = Number(p.location && p.location.longitude);
      const oh = p.currentOpeningHours;
      return {
        name: str(p.displayName && p.displayName.text, 80),
        cat: str(p.primaryTypeDisplayName && p.primaryTypeDisplayName.text, 40),
        addr: str(p.shortFormattedAddress || p.formattedAddress, 120),
        lat, lng, dist: isFinite(lat) && isFinite(lng) ? Math.round(km(y, x, lat, lng) * 1000) : null,
        rating: typeof p.rating === 'number' ? Math.round(p.rating * 10) / 10 : null,
        count: typeof p.userRatingCount === 'number' ? p.userRatingCount : null,
        open: oh && typeof oh.openNow === 'boolean' ? oh.openNow : null,
        phone: String(p.internationalPhoneNumber || '').replace(/[^0-9+\- ]/g, '').slice(0, 24),
        url: /^https:\/\/(maps\.google\.com|www\.google\.com\/maps)/.test(String(p.googleMapsUri || '')) ? String(p.googleMapsUri) : '',
        pid: /^[\w-]{10,300}$/.test(String(p.id || '')) ? String(p.id) : '',
      };
    }).filter((it) => it.name && it.url);
    if (K.rank === 'DISTANCE') items.sort((a, c) => (a.dist == null ? 9e9 : a.dist) - (c.dist == null ? 9e9 : c.dist));
    const area = areaOf(rows[0], request);
    return json({ ok: true, kind, approx, area, items, links: linksOf(area, kind, x, y), src: 'google' });
  } catch (e) {
    return json({ ok: false, error: '장소를 찾지 못했어요' });
  }
}

/* 주소에서 나라 · 도시 (없으면 접속 나라) */
function areaOf(p, request) {
  let country = '', city = '', admin = '';
  const ac = p && Array.isArray(p.addressComponents) ? p.addressComponents : [];
  for (const c of ac) {
    const t = Array.isArray(c.types) ? c.types : [];
    if (t.includes('country')) country = String(c.shortText || '').toUpperCase();
    else if (t.includes('locality') && !city) city = str(c.longText, 40);
    else if (t.includes('administrative_area_level_1')) admin = str(c.longText, 40);
  }
  if (!/^[A-Z]{2}$/.test(country)) { const cc = String((request.cf && request.cf.country) || '').toUpperCase(); country = /^[A-Z]{2}$/.test(cc) ? cc : ''; }
  if (!city) city = admin;
  const countryName = CNAME[country] || country;
  return { country, countryName, city, admin, label: [city, countryName].filter(Boolean).join(', ') };
}
/* 공식 안내 링크 */
function linksOf(area, kind, x, y) {
  const out = [];
  const K = KINDS[kind];
  out.push({ k: 'google', t: 'Google 지도에서 더 보기', u: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(K.w + ' near ' + y.toFixed(5) + ',' + x.toFixed(5)) });
  if (area.country === 'CN') out.push({ k: 'amap', t: '가오더 지도(高德地图)에서 보기 — 중국 본토', u: 'https://uri.amap.com/search?keyword=' + encodeURIComponent(K.zh) + '&center=' + x.toFixed(6) + ',' + y.toFixed(6) + '&view=map&src=coverfo&callnative=1' });
  const cc = CITY.find((c) => c[1] === area.country && (c[0].test(String(area.city || '').trim()) || c[0].test(String(area.admin || '').trim())));
  if (cc) { out.push({ k: 'city', t: cc[2], u: cc[3] }); if (cc[4]) out.push({ k: 'event', t: cc[2] + ' · 행사·축제', u: cc[4] }); }
  const o = OFFICIAL[area.country];
  if (o && o[1]) { out.push({ k: 'country', t: o[0], u: o[1] }); if (o[2] && !(cc && cc[4])) out.push({ k: 'event', t: o[0] + ' · 행사·축제', u: o[2] }); }
  return out;
}
function inKorea(x, y) { return x > 124 && x < 132 && y > 33 && y < 39.5 && !(x < 126 && y > 38); }
function km(a, b, c, d) { const R = 6371, r = Math.PI / 180, dl = (c - a) * r, dg = (d - b) * r; const h = Math.sin(dl / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(dg / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }
function str(v, n) { return String(v || '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); }
function json(data, status = 200) { return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } }); }
async function userId(request, env) {
  const url = String(env.SUPABASE_URL || '').replace(/\/+$/, ''), svc = env.SUPABASE_SERVICE_ROLE_KEY || '';
  const token = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!url || !svc || !token) return '';
  try {
    const r = await fetch(url + '/auth/v1/user', { headers: { apikey: svc, Authorization: 'Bearer ' + token } });
    if (!r.ok) return '';
    const u = await r.json();
    return u && u.id ? String(u.id) : '';
  } catch { return ''; }
}
