// functions/api/near-world.js — coverfo 📍 내주변 (해외) · v723 → v724 (2026-12-14: 공식 안내 나라·도시 늘림 · 제재 대상 나라 제외)
// © 2026 coverfo All Rights Reserved
//
//   POST /api/near-world  { kind, x?, y?, lang?, cc?, city? }   (로그인 필요 — 장소 검색 비용 때문에)
//     v725 kind 'event': 🎪 행사·축제 — Ticketmaster(비밀값 TICKETMASTER_KEY) + 공식 관광청 행사 안내 · cc·city 는 화면이 방금 받은 나라·도시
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
//   · v922 크레딧: 장소 찾기 1번 1 · 사진·영업시간 1곳 0.7 (구글 비용이 들어서 · 실패하면 돌려줌) · 행사·축제는 무료 · 결제·충전 코드는 건드리지 않는다

import { SANCTION } from './country.js';   // v907
import { noLoc, NOLOC_MSG } from './geo-registry.js';   // v897 📍 위치 기능을 끈 나라
import { pay } from './cost.js';   // v922 💸 1번 1크레딧 · 사진·영업시간 0.7 · 행사·축제는 무료
const KINDS = {
  food:  { t: ['restaurant'], rad: 2500, rank: 'POPULARITY', w: 'restaurants', zh: '美食' },
  cafe:  { t: ['cafe', 'coffee_shop'], rad: 2000, rank: 'POPULARITY', w: 'cafes', zh: '咖啡' },
  spot:  { t: ['tourist_attraction'], rad: 15000, rank: 'POPULARITY', w: 'tourist attractions', zh: '景点' },
  pharm: { t: ['pharmacy', 'drugstore'], rad: 5000, rank: 'DISTANCE', w: 'pharmacy', zh: '药店' },
  hosp:  { t: ['hospital'], rad: 10000, rank: 'DISTANCE', w: 'hospital', zh: '医院' },
  mart:  { t: ['convenience_store', 'supermarket'], rad: 3000, rank: 'DISTANCE', w: 'convenience store', zh: '便利店' },
  atm:   { t: ['atm', 'bank'], rad: 3000, rank: 'DISTANCE', w: 'ATM', zh: 'ATM' },
  gas:   { t: ['gas_station'], rad: 8000, rank: 'DISTANCE', w: 'gas station', zh: '加油站' },
  stay:  { t: ['lodging'], rad: 5000, rank: 'POPULARITY', w: 'hotels', zh: '酒店' },   /* v870 chat 해외 숙소 */
  park:  { t: ['parking'], rad: 3000, rank: 'DISTANCE', w: 'parking', zh: '停车场' },
  /* v731 🎟 여행 비서 · Visit Korea 의 체험하기 탭 — 구글 장소 종류(Places API (New) Table A · 2026-12-15 확인) */
  exp:   { t: ['art_studio', 'cultural_center', 'farm', 'ranch', 'planetarium', 'botanical_garden', 'observation_deck'], rad: 20000, rank: 'POPULARITY', w: 'experiences things to do', zh: '体验' },
  play:  { t: ['amusement_park', 'amusement_center', 'water_park', 'aquarium', 'zoo', 'wildlife_park', 'bowling_alley', 'video_arcade', 'go_karting_venue', 'adventure_sports_center', 'ferris_wheel'], rad: 20000, rank: 'POPULARITY', w: 'amusement parks', zh: '游乐' },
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
  /* v724 2단계 — 아시아 · 중동 */
  MP: ['마리아나관광청 (사이판)', 'https://www.mymarianas.com/', ''],
  KH: ['캄보디아 관광부', 'https://tourism.gov.kh/', ''],
  LA: ['라오스 관광청', 'https://www.tourismlaos.org/', ''],
  MN: ['몽골 관광 (Go Mongolia)', 'https://gomongolia.gov.mn/', ''],
  IN: ['인도 관광부 (Incredible India)', 'https://www.incredibleindia.gov.in/', ''],
  NP: ['네팔관광청', 'https://ntb.gov.np/', ''],
  LK: ['스리랑카 관광청', 'https://www.srilanka.travel/', ''],
  MV: ['몰디브 관광청', 'https://visitmaldives.com/', ''],
  UZ: ['우즈베키스탄 공식 관광', 'https://uzbekistan.travel/', ''],
  KZ: ['카자흐스탄 관광청', 'https://kazakhstan.travel/', ''],
  TR: ['튀르키예 공식 관광 (GoTürkiye)', 'https://goturkiye.com/', ''],
  AE: ['두바이 관광청', 'https://www.visitdubai.com/', ''],
  SA: ['사우디 관광청', 'https://www.visitsaudi.com/', ''],
  QA: ['카타르 관광청', 'https://www.visitqatar.com/', ''],
  /* 유럽 */
  NL: ['네덜란드관광청', 'https://www.holland.com/', ''],
  CH: ['스위스관광청', 'https://www.myswitzerland.com/', ''],
  AT: ['오스트리아관광청', 'https://www.austria.info/', ''],
  PT: ['포르투갈관광청', 'https://www.visitportugal.com/', ''],
  GR: ['그리스관광청', 'https://www.visitgreece.gr/', ''],
  CZ: ['체코관광청', 'https://www.visitczechia.com/', ''],
  HR: ['크로아티아관광청', 'https://croatia.hr/', ''],
  HU: ['헝가리관광청', 'https://visithungary.com/', ''],
  IE: ['아일랜드관광청', 'https://www.ireland.com/', ''],
  DK: ['덴마크관광청', 'https://www.visitdenmark.com/', ''],
  SE: ['스웨덴관광청', 'https://visitsweden.com/', ''],
  NO: ['노르웨이관광청', 'https://www.visitnorway.com/', ''],
  FI: ['핀란드관광청', 'https://www.visitfinland.com/', ''],
  IS: ['아이슬란드관광청', 'https://www.visiticeland.com/', ''],
  /* 아메리카 · 오세아니아 · 아프리카 */
  MX: ['멕시코 관광 (Visit México)', 'https://www.visitmexico.com/', ''],
  BR: ['브라질 관광청 (Visit Brasil)', 'https://visitbrasil.com/', ''],
  PE: ['페루 관광청', 'https://www.peru.travel/', ''],
  CL: ['칠레 관광청', 'https://chile.travel/', ''],
  AR: ['아르헨티나 관광청', 'https://www.argentina.travel/', ''],
  FJ: ['피지 관광청', 'https://www.fiji.travel/', ''],
  ZA: ['남아프리카공화국 관광청', 'https://www.southafrica.net/', ''],
};
/* v724 제재 대상 나라 — 장소 · 공식 안내를 보여 주지 않는다. v907 목록은 나라 설정표(geo-config.js) 한 곳에서 읽음 (베네수엘라가 여기에만 빠져 있었음) */
const BLOCK = SANCTION;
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
  /* v724 2단계 도시 */
  [/^(seattle|시애틀|シアトル|西雅图|西雅圖)$/i, 'US', '시애틀 관광청', 'https://visitseattle.org/', ''],
  [/^(chicago|시카고|シカゴ|芝加哥)$/i, 'US', '시카고 관광청', 'https://www.choosechicago.com/', ''],
  [/^(washington|워싱턴|ワシントン|华盛顿|華盛頓)$/i, 'US', '워싱턴 DC 관광청', 'https://washington.org/', ''],
  [/^(boston|보스턴|ボストン|波士顿|波士頓)$/i, 'US', '보스턴 관광청', 'https://www.meetboston.com/', ''],
  [/^(san diego|샌디에이고|サンディエゴ|圣地亚哥|聖地牙哥)$/i, 'US', '샌디에이고 관광청', 'https://www.sandiego.org/', ''],
  [/^(orlando|올랜도|オーランド|奥兰多|奧蘭多)$/i, 'US', '올랜도 관광청', 'https://www.visitorlando.com/', ''],
  [/^(miami|miami beach|마이애미|マイアミ|迈阿密|邁阿密)$/i, 'US', '마이애미 관광청', 'https://www.miamiandbeaches.com/', ''],
  [/^(vancouver|밴쿠버|バンクーバー|温哥华|溫哥華)$/i, 'CA', '밴쿠버 관광청', 'https://www.destinationvancouver.com/', ''],
  [/^(toronto|토론토|トロント|多伦多|多倫多)$/i, 'CA', '토론토 관광청', 'https://www.destinationtoronto.com/', ''],
  [/^(kyoto|교토|京都)(市|府)?$/i, 'JP', '교토시 공식 관광', 'https://kyoto.travel/', 'https://kyoto.travel/en/events/'],
  [/^(okinawa|오키나와|沖縄|冲绳)(県|县)?$/i, 'JP', '오키나와 관광 (OCVB)', 'https://visitokinawajapan.com/', ''],
  [/^(hokkaido|홋카이도|北海道)$/i, 'JP', '홋카이도 관광', 'https://www.visit-hokkaido.jp/', ''],
  [/^(da nang|đà nẵng|danang|다낭|ダナン|岘港|峴港)$/i, 'VN', '다낭시 관광', 'https://danangfantasticity.com/', ''],
  [/^(berlin|베를린|ベルリン|柏林)$/i, 'DE', '베를린 관광청', 'https://www.visitberlin.de/', ''],
  [/^(rome|roma|로마|ローマ|罗马|羅馬)$/i, 'IT', '로마시 관광', 'https://www.turismoroma.it/', ''],
  [/^(barcelona|바르셀로나|バルセロナ|巴塞罗那|巴塞隆納)$/i, 'ES', '바르셀로나 관광청', 'https://www.barcelonaturisme.com/', ''],
  [/^(madrid|마드리드|マドリード|马德里|馬德里)$/i, 'ES', '마드리드 관광', 'https://www.esmadrid.com/', ''],
  [/^(amsterdam|암스테르담|アムステルダム|阿姆斯特丹)$/i, 'NL', '암스테르담 관광 (I amsterdam)', 'https://www.iamsterdam.com/', ''],
  [/^(vienna|wien|빈|비엔나|ウィーン|维也纳|維也納)$/i, 'AT', '빈 관광청', 'https://www.wien.info/', ''],
  [/^(prague|praha|프라하|プラハ|布拉格)$/i, 'CZ', '프라하 관광', 'https://prague.eu/', ''],
  [/^(abu dhabi|아부다비|アブダビ|阿布扎比|阿布達比)$/i, 'AE', '아부다비 관광청', 'https://visitabudhabi.ae/', ''],
  [/^(melbourne|멜버른|メルボルン|墨尔本|墨爾本)$/i, 'AU', '멜버른 관광 (Visit Melbourne)', 'https://www.visitmelbourne.com/', ''],
];
const CNAME = { US: '미국', CA: '캐나다', JP: '일본', CN: '중국', TW: '대만', HK: '홍콩', MO: '마카오', TH: '태국', VN: '베트남', PH: '필리핀', SG: '싱가포르', MY: '말레이시아', ID: '인도네시아', AU: '호주', NZ: '뉴질랜드', GB: '영국', FR: '프랑스', IT: '이탈리아', ES: '스페인', DE: '독일', GU: '괌', KR: '한국', MN: '몽골', KH: '캄보디아', LA: '라오스', MM: '미얀마', IN: '인도', NP: '네팔', UZ: '우즈베키스탄', KP: '북한', IR: '이란', SY: '시리아', CU: '쿠바', BY: '벨라루스', RU: '러시아', TR: '튀르키예', MP: '사이판(북마리아나)', LK: '스리랑카', MV: '몰디브', KZ: '카자흐스탄', SA: '사우디아라비아', QA: '카타르', NL: '네덜란드', CH: '스위스', AT: '오스트리아', PT: '포르투갈', GR: '그리스', CZ: '체코', HR: '크로아티아', HU: '헝가리', IE: '아일랜드', DK: '덴마크', SE: '스웨덴', NO: '노르웨이', FI: '핀란드', IS: '아이슬란드', PE: '페루', CL: '칠레', AR: '아르헨티나', FJ: '피지', ZA: '남아프리카공화국', AE: '아랍에미리트', MX: '멕시코', BR: '브라질' };

export async function onRequestPost(context) {
  const { request, env } = context;
  let b = {};
  try { b = await request.json(); } catch { return json({ error: '잘못된 요청입니다' }, 400); }
  const uid = await userId(request, env);
  if (!uid) return json({ error: '로그인이 필요합니다', login: true }, 401);
  const gk = String(env.GOOGLE_PLACES_KEY || '').trim();
  if (!gk) return json({ error: '해외 장소 검색 설정이 아직 없어요 (GOOGLE_PLACES_KEY)', setup: true }, 500);
  if (b.op === 'more') return json(await more(gk, b, env, uid));   /* v870 📷 한 곳의 사진·영업시간 */
  if (noLoc(request)) return json({ ok: false, need: 'pos', no_loc: true, note: NOLOC_MSG });   /* v897 */
  const kind = KINDS[b.kind] ? String(b.kind) : 'food';
  const K = KINDS[kind];
  let x = Number(b.x), y = Number(b.y), approx = false;
  if (!(isFinite(x) && isFinite(y) && Math.abs(x) <= 180 && Math.abs(y) <= 90 && (x || y))) {
    const cf = request.cf || {};
    x = Number(cf.longitude); y = Number(cf.latitude); approx = true;
    if (!(isFinite(x) && isFinite(y) && (x || y))) return json({ ok: false, need: 'pos', note: '위치를 알 수 없어요. 휴대폰 위치를 허용해 주세요.' });
  }
  if (inKorea(x, y)) return json({ ok: false, korea: true });
  const ipc = String((request.cf && request.cf.country) || '').toUpperCase();
  if (approx && BLOCK.has(ipc)) return json(blocked(ipc));
  const lg = String(b.lang || 'ko'), lang = LANGS[lg] || LANGS[lg.split('-')[0]] || (lg === 'tw' ? 'zh-TW' : 'en');
  if (b.kind === 'event') return json(await events(env, b, request, x, y, approx));   /* v725 🎪 행사·축제 */
  const paid = await pay(env, uid, 'near');   /* v922 */
  if (!paid.ok) return json(paid.out);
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
    if (!r.ok) { await paid.undo(); return json({ ok: false, error: '장소를 찾지 못했어요 (구글 ' + r.status + ') · 크레딧은 돌려드렸어요' }); }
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
    if (BLOCK.has(area.country)) { await paid.undo(); return json(blocked(area.country)); }
    return json({ ok: true, cost: paid.cost, kind, approx, area, items, links: linksOf(area, kind, x, y), src: 'google' });
  } catch (e) {
    await paid.undo();
    return json({ ok: false, error: '장소를 찾지 못했어요 · 크레딧은 돌려드렸어요' });
  }
}

/* ── v870 📷 chat 해외 카드의 '사진·영업시간' — 이용자가 누를 때만 한 곳씩 { op:'more', q:'가게 이름 도시' | pid, lang }
   · q 는 장소 번호만 찾는 검색(무료 등급) → 상세 1번 + 사진 1장. 결과는 저장·캐시하지 않고 사진은 이 응답에 담아 준다(주소를 따로 열지 않음)
   · 사진 찍은 이를 함께 준다 (구글 지도 약관) · 한국 · 제재 대상 나라면 주지 않는다 */
const PRICE = { PRICE_LEVEL_INEXPENSIVE: '저렴한 편', PRICE_LEVEL_MODERATE: '보통 가격', PRICE_LEVEL_EXPENSIVE: '비싼 편', PRICE_LEVEL_VERY_EXPENSIVE: '아주 비싼 편' };
async function more(gk, b, env, uid) {
  const lg = String(b.lang || 'ko'), lang = LANGS[lg] || LANGS[lg.split('-')[0]] || 'en';
  const none = { ok: false, note: '구글 지도에서 찾지 못했어요' };
  let paid = null, id = /^[\w-]{10,300}$/.test(String(b.pid || '')) ? String(b.pid) : '';
  try {
    if (!id) {
      const q = str(b.q, 100);
      if (q.length < 2) return none;
      const r = await fetch('https://places.googleapis.com/v1/places:searchText', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': gk, 'X-Goog-FieldMask': 'places.id' },
        body: JSON.stringify({ textQuery: q, languageCode: lang, pageSize: 1 }), signal: AbortSignal.timeout(8000),
      });
      const d = r.ok ? await r.json().catch(() => ({})) : {};
      id = String((d.places && d.places[0] && d.places[0].id) || '');
      if (!/^[\w-]{10,300}$/.test(id)) return none;
    }
    paid = await pay(env, uid, 'more');   /* v922 장소 번호 찾기까지는 구글이 무료 → 그다음부터 */
    if (!paid.ok) return paid.out;
    const r = await fetch('https://places.googleapis.com/v1/places/' + id + '?languageCode=' + lang, {
      headers: { 'X-Goog-Api-Key': gk, 'X-Goog-FieldMask': 'id,displayName,formattedAddress,addressComponents,location,googleMapsUri,primaryTypeDisplayName,rating,userRatingCount,priceLevel,currentOpeningHours.openNow,regularOpeningHours.weekdayDescriptions,photos' },
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) { await paid.undo(); return none; }
    const p = await r.json().catch(() => ({}));
    const cc = (Array.isArray(p.addressComponents) ? p.addressComponents : []).find((c) => Array.isArray(c.types) && c.types.includes('country'));
    const country = String((cc && cc.shortText) || '').toUpperCase();
    if (BLOCK.has(country)) { await paid.undo(); return blocked(country); }
    if (country === 'KR') { await paid.undo(); return none; }
    const ph = Array.isArray(p.photos) && p.photos[0] && /^places\/[\w-]+\/photos\/[\w-]+$/.test(String(p.photos[0].name || '')) ? p.photos[0] : null;
    const au = (ph && Array.isArray(ph.authorAttributions) && ph.authorAttributions[0]) || {};
    const by = String(au.uri || '').replace(/^\/\//, 'https://');
    const oh = p.currentOpeningHours, wd = p.regularOpeningHours && p.regularOpeningHours.weekdayDescriptions;
    return { ok: true, cost: paid.cost, item: {
      name: str(p.displayName && p.displayName.text, 80), cat: str(p.primaryTypeDisplayName && p.primaryTypeDisplayName.text, 40), addr: str(p.formattedAddress, 160),
      lat: Number(p.location && p.location.latitude) || 0, lng: Number(p.location && p.location.longitude) || 0,
      rating: typeof p.rating === 'number' ? Math.round(p.rating * 10) / 10 : null, count: typeof p.userRatingCount === 'number' ? p.userRatingCount : null,
      open: oh && typeof oh.openNow === 'boolean' ? oh.openNow : null, hours: (Array.isArray(wd) ? wd : []).slice(0, 7).map((h) => str(h, 100)), price: PRICE[p.priceLevel] || '',
      url: /^https:\/\/(maps\.google\.com|www\.google\.com\/maps)/.test(String(p.googleMapsUri || '')) ? String(p.googleMapsUri) : '',
      img: ph ? await photoData(gk, ph.name) : '', by: str(au.displayName, 60), byUrl: /^https:\/\/(maps|www)\.google\.com\//.test(by) ? by : '',
    } };
  } catch { if (paid && paid.undo) await paid.undo(); return none; }
}
async function photoData(gk, name) {
  try {
    const r = await fetch('https://places.googleapis.com/v1/' + name + '/media?maxWidthPx=640&key=' + encodeURIComponent(gk), { signal: AbortSignal.timeout(8000) });
    const type = String(r.headers.get('Content-Type') || '').split(';')[0];
    if (!r.ok || !/^image\/(jpeg|png|webp)$/.test(type)) return '';
    const u = new Uint8Array(await r.arrayBuffer());
    if (!u.length || u.length > 600000) return '';
    let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192));
    return 'data:' + type + ';base64,' + btoa(s);
  } catch { return ''; }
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
  if (false && area.country === 'CN') out.push({ k: 'amap',   /* v736 구글 장소 목록 옆에 구글이 아닌 지도 링크를 두지 않음 (구글 지도 약관 3.2.3(e)) */ t: '가오더 지도(高德地图)에서 보기 — 중국 본토', u: 'https://uri.amap.com/search?keyword=' + encodeURIComponent(K.zh) + '&center=' + x.toFixed(6) + ',' + y.toFixed(6) + '&view=map&src=coverfo&callnative=1' });
  const cc = CITY.find((c) => c[1] === area.country && (c[0].test(String(area.city || '').trim()) || c[0].test(String(area.admin || '').trim())));
  if (cc) { out.push({ k: 'city', t: cc[2], u: cc[3] }); if (cc[4]) out.push({ k: 'event', t: cc[2] + ' · 행사·축제', u: cc[4] }); }
  const o = OFFICIAL[area.country];
  if (o && o[1]) { out.push({ k: 'country', t: o[0], u: o[1] }); if (o[2] && !(cc && cc[4])) out.push({ k: 'event', t: o[0] + ' · 행사·축제', u: o[2] }); }
  return out;
}
/* ── v725 🎪 행사·축제 (3단계) ──
   · 비밀값 TICKETMASTER_KEY 가 있으면 Ticketmaster Discovery API(무료 키 · 하루 5,000번)로 내 주변 30일 안 행사를 날짜 순으로
     (사용자가 누를 때만 부르고 저장하지 않음 · 취소된 행사는 뺌 · 출처 Ticketmaster 표시 · 표 사기는 Ticketmaster 화면으로)
   · 키가 없거나 그 나라 행사가 없으면: 나라·도시 공식 관광청 행사 안내 + Google 검색 링크만 (지어낸 행사 없음) */
async function events(env, b, request, x, y, approx) {
  let cc = String(b.cc || '').toUpperCase();
  if (!/^[A-Z]{2}$/.test(cc)) cc = String((request.cf && request.cf.country) || '').toUpperCase();
  if (!/^[A-Z]{2}$/.test(cc)) cc = '';
  if (BLOCK.has(cc)) return blocked(cc);
  const city = str(b.city, 40), countryName = CNAME[cc] || cc;
  const area = { country: cc, countryName, city, admin: str(b.admin, 40), label: [city, countryName].filter(Boolean).join(', ') };
  const links = eventLinks(area);
  const tk = String(env.TICKETMASTER_KEY || '').trim();
  let items = [];
  if (tk) {
    const fmt = (d) => d.toISOString().slice(0, 19) + 'Z';
    const u = 'https://app.ticketmaster.com/discovery/v2/events.json?apikey=' + encodeURIComponent(tk) + '&geoPoint=' + geohash(y, x, 6) +
      '&radius=' + (approx ? 50 : 30) + '&unit=km&size=40&sort=date,asc&startDateTime=' + fmt(new Date()) + '&endDateTime=' + fmt(new Date(Date.now() + 30 * 864e5)) + '&locale=*';
    try {
      const r = await fetch(u, { signal: AbortSignal.timeout(10000) });
      const d = r.ok ? await r.json().catch(() => ({})) : {};
      const evs = d && d._embedded && Array.isArray(d._embedded.events) ? d._embedded.events : [];
      const seen = new Set();
      for (const e of evs) {
        const st = String((e.dates && e.dates.status && e.dates.status.code) || '');
        if (st === 'canceled' || st === 'cancelled') continue;
        const url = String(e.url || '');
        let host = ''; try { host = new URL(url).hostname; } catch {}
        if (!/^https:/.test(url) || !/(^|\.)(ticketmaster|livenation|universe|frontgatetickets)\.[a-z.]+$/.test(host)) continue;
        const s0 = (e.dates && e.dates.start) || {}, v = (e._embedded && Array.isArray(e._embedded.venues) && e._embedded.venues[0]) || {};
        const lat = Number(v.location && v.location.latitude), lng = Number(v.location && v.location.longitude);
        const lt = typeof s0.localTime === 'string' ? s0.localTime.slice(0, 5) : (s0.localTime && isFinite(s0.localTime.hourOfDay) ? String(s0.localTime.hourOfDay).padStart(2, '0') + ':' + String(s0.localTime.minuteOfHour || 0).padStart(2, '0') : '');
        const seg = str(e.classifications && e.classifications[0] && e.classifications[0].segment && e.classifications[0].segment.name, 30);
        const it = {
          name: str(e.name, 100), date: /^\d{4}-\d{2}-\d{2}$/.test(s0.localDate || '') ? s0.localDate : '',
          time: s0.timeTBA || s0.noSpecificTime ? '' : /^\d{2}:\d{2}$/.test(lt) ? lt : '',
          status: st === 'postponed' || st === 'rescheduled' ? st : '',
          cat: seg === 'Undefined' ? '' : seg, venue: str(v.name, 80), addr: str([v.address && v.address.line1, v.city && v.city.name].filter(Boolean).join(', '), 120),
          lat: isFinite(lat) ? lat : null, lng: isFinite(lng) ? lng : null, url,
        };
        it.dist = it.lat != null && it.lng != null ? Math.round(km(y, x, it.lat, it.lng) * 1000) : null;
        const key = it.name + '|' + it.date;
        if (!it.name || seen.has(key)) continue;
        seen.add(key); items.push(it);
        if (items.length >= 20) break;
      }
    } catch { items = []; }
  }
  return { ok: true, kind: 'event', approx, area, items, links, src: tk ? 'ticketmaster' : '', setup: !tk };
}
function eventLinks(area) {
  const out = [];
  const cc = CITY.find((c) => c[1] === area.country && (c[0].test(String(area.city || '').trim()) || c[0].test(String(area.admin || '').trim())));
  const o = OFFICIAL[area.country];
  if (cc && cc[4]) out.push({ k: 'event', t: cc[2] + ' · 행사·축제', u: cc[4] });
  if (o && o[2]) out.push({ k: 'event', t: o[0] + ' · 행사·축제', u: o[2] });
  if (cc) out.push({ k: 'city', t: cc[2], u: cc[3] });
  if (o && o[1]) out.push({ k: 'country', t: o[0], u: o[1] });
  const where = area.city || area.countryName || '';
  out.push({ k: 'google', t: 'Google에서 ' + (where ? where + ' ' : '') + '이번 주 행사 찾기', u: 'https://www.google.com/search?q=' + encodeURIComponent((where ? where + ' ' : '') + 'events this week') });
  return out;
}
function geohash(lat, lng, n) {
  const B = '0123456789bcdefghjkmnpqrstuvwxyz'; let la = [-90, 90], lo = [-180, 180], h = '', bit = 0, ch = 0, even = true;
  while (h.length < n) {
    const r = even ? lo : la, v = even ? lng : lat, mid = (r[0] + r[1]) / 2;
    if (v >= mid) { ch = (ch << 1) | 1; r[0] = mid; } else { ch = ch << 1; r[1] = mid; }
    even = !even;
    if (++bit === 5) { h += B[ch]; bit = 0; ch = 0; }
  }
  return h;
}
function blocked(cc) { return { ok: false, blocked: true, area: { country: cc, countryName: CNAME[cc] || cc, city: '', label: CNAME[cc] || cc }, note: '이 나라에서는 내주변 장소 안내를 제공하지 않아요 (제재 대상 나라)' }; }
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

/* v797 🗺 한 번에 준비(plan.js)의 해외 여행 일정이 같은 공식 관광청 목록 · 제재 대상 나라를 쓰도록 내보냄 (이 파일의 동작은 그대로) */
export { OFFICIAL as nwOfficial, CITY as nwCity, BLOCK as nwBlock, CNAME as nwCname };
