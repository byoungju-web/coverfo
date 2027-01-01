/* coverfo 빠른 실행 — "앱·지도·쇼핑·송금·숙소로 갈 요청이면 채팅 대신 그 화면을 바로 연다" (나라별)
   · 무엇을 하려는지: 포도톡 ai.html 의 규칙(placeMapIntent·vansIsNavi·vansIsMusic·shoppingDetect·callIntent·smsIntent·
     taxiIntent·trainIntent·deliveryIntent·tossIntent·bookingInfo)을 그대로 + 같은 뜻의 영어 규칙
   · 어느 나라인지: cf-ui-lang.js 의 시간대 → 나라 (관리자 시험용 덮어쓰기: ?cf_country=US 또는 localStorage cf_country)
   · 여는 곳: 각 회사가 공개한 주소 형식만 (Google Maps URLs, Google 쇼핑 검색, YouTube 검색, Uber 딥링크(개발자 문서), Booking.com·Airbnb 검색,
     PayPal.me / UPI(NPCI 규격) / supertoss 송금 링크, tel:/sms:). 확인 안 된 형식(Venmo·Cash App·Zelle)은 쓰지 않는다.
   · 배달(v13): 한국·미국·캐나다·호주는 홈 화면의 배달 화면(cf-dlv)에서 배달 앱을 고른다. 제휴 링크는 Secret 에 넣었을 때만.
   · 길안내(v12): 한국은 홈 화면의 길안내 화면(cf-navi)이 카카오맵·네이버지도를 보여 준다(카카오 키가 있으면 현재 위치에서 바로 안내). 해외는 Google Maps 를 바로 연다.
   · 맛집(v10): 음식점·맛집이면 홈 화면의 맛집 화면(cf-food)이 네이버지도·카카오맵·Google Maps(·Yelp) 공개 검색 주소를 보여 준다.
   · 숙소(v9): 판별되면 홈 화면의 숙소 화면(cf-stay)이 여기어때·야놀자·Booking.com·Airbnb 공개 검색 주소를 보여 준다.
   · 쇼핑(v7·v8): 판별되면 홈 화면의 쇼핑 화면(cf-shop)이 쇼핑몰별 공개 검색 주소를 보여 준다. 제재국·개인정보는 shop() 에서 먼저 막는다.
     비공식 스킴·자동 결제 없음 — 송금·예약은 앱이 채워진 채 열리고 비밀번호/결제는 본인이 누른다.
   · 규칙에 안 걸리면 /api/quick-intent (Claude Haiku 5.5, 1회 0.1크레딧 · 같은 말은 이 폰에 7일 저장해 다시 묻지 않음 v922) 에게 한 번 물어보고, 그래도 아니면 채팅으로.
   · 🧳 한 번에 준비(v43): "내일 제주 1박 출장 준비해줘" 처럼 여행·출장 + 준비·계획이거나 항공·숙소·렌터카 중 2가지 이상이면 kind "plan".
     /api/plan 이 계획(어디서·어디로·날짜·인원·단계·준비물)만 세우고, 단계마다 이 파일의 build()(항공권·숙소·렌터카·날씨 …)를 그대로 부른다 (홈 cf-plan-js).
   홈(landing-html.ts)과 시험 페이지(quick-test.html)가 같이 쓴다. */
(function () {
  if (window.cfQuick) return;
  var E = encodeURIComponent;
  var KO = /[가-힣]/;

  /* ── 나라 ── */
  /* 관리자 시험용: ?cf_country=US 로 한 번 열면 이 기기에 저장 (AUTO 면 지움). 로드 즉시 처리 */
  try { var _u = new URL(location.href).searchParams.get("cf_country"); if (_u) { _u = _u.toUpperCase(); if (_u === "AUTO") localStorage.removeItem("cf_country"); else localStorage.setItem("cf_country", _u); } } catch (e) {}
  function country() {
    var o = null; try { o = window.cfUiLang && window.cfUiLang.pin ? window.cfUiLang.pin() : localStorage.getItem("cf_country"); } catch (e) {}   /* v856 직접 고른 나라는 12시간만 → 늘 지금 위치 */
    if (o === "AUTO" || o === "") { try { localStorage.removeItem("cf_country"); } catch (e) {} o = null; }
    if (o) return o;
    try { if (window.cfUiLang && window.cfUiLang.country) return window.cfUiLang.country() || "KR"; } catch (e) {}
    return "KR";
  }
  function isOverride() { try { return window.cfUiLang && window.cfUiLang.pin ? !!window.cfUiLang.pin() : !!localStorage.getItem("cf_country"); } catch (e) { return false; } }
  function setCountry(c) { try { if (!c || c === "AUTO") localStorage.removeItem("cf_country"); else localStorage.setItem("cf_country", String(c).toUpperCase()); } catch (e) {} }
  function isIOS() { return /iPhone|iPad|iPod/i.test(navigator.userAgent); }
  function isAndroid() { return /Android/i.test(navigator.userAgent); }
  /* v845: 홈의 다른 단추에 카카오T 앱 주소(비공개)가 남아 있어도, 누르는 순간 공식 스토어 주소로 바꿔 연다 */
  try {
    document.addEventListener("click", function (e) {
      var l = e.target && e.target.closest && e.target.closest('a[href^="intent:"],a[href^="kakaot:"]');
      if (!l || !/scheme=kakaot|^kakaot:/i.test(l.getAttribute("href") || "")) return;
      l.setAttribute("href", isIOS() ? "https://apps.apple.com/kr/app/id981110422" : "https://play.google.com/store/apps/details?id=com.kakao.taxi");
      l.setAttribute("target", "_blank"); l.setAttribute("rel", "noopener");
    }, true);
  } catch (e) {}

  /* ── 검색어 정리 (포도톡 그대로 + 영어) ── */
  function clean(q) {
    return String(q || "")
      .replace(/알려\s*줘?|추천\s*해?\s*줘?|좀|해\s*줘|(^|\s)해(?=\s|$)|찾아\s*줘?|보여\s*줘?|어디(야|있어|에|있나|있을까)?|쫙|배고파|배고픈데|뭐\s*먹(지|을까|을지)|있나요?|있을까요?|있어요?|알려주세요|주세요|부탁(해|해요|합니다)?/g, "")
      .replace(/(^|\s)(please|find|show|me|recommend|tell|search|for|some|good|best|any|a|the|near\s*me|nearby|around\s*here|where\s*(is|are|can\s*i)|can\s*you|i\s*want|i'd\s*like|looking\s*for)(?=\s|$)/gi, "$1")
      .replace(/\s+/g, " ").trim() || q;
  }
  /* ── 판별 규칙: 포도톡(한국어) + 영어 ── */
  var R = {
    place: [/(맛집|맛짐|맛집추천|먹을\s*(곳|데|만한)|먹거리|음식점|식당|밥집|맛있는\s*(곳|집|데)|뭐\s*먹(지|을까)|배고파|카페\s*추천|술집|호프|포차|디저트\s*(집|카페)|브런치|점심\s*(추천|뭐)|저녁\s*(추천|뭐))/,
      /(가\s*볼\s*만\s*한|가볼만한|볼\s*만\s*한\s*(곳|데)|관광지|관광|명소|여행지|놀\s*(거리|데|곳)|갈\s*(만\s*한|데|곳)|볼\s*거리|구경\s*(거리|할|갈)|핫플|유명한\s*(곳|데)|데이트\s*(코스|장소)|나들이|놀러\s*(갈|가)|산책\s*(길|코스)|야경|전망대|포토\s*(존|스팟)|액티비티|체험)/,
      /(restaurants?|food|eat|dinner|lunch|brunch|cafe|coffee|bar|pizza|sushi|things\s*to\s*do|attractions|sightseeing|places\s*to\s*(visit|see|go)|tourist|landmarks?|must[- ]see)/i],
    placeNear: [/(근처|주변|가까운|가까이|여기|이\s*근방|근방|옆에|앞에|부근)/, /(near|nearby|around|closest|nearest)/i],
    placeKinds: [/(카페|식당|병원|의원|응급실|약국|편의점|주유소|충전소|주차장|은행|atm|현금\s*인출기|마트|슈퍼|시장|숙소|호텔|모텔|펜션|미용실|이발소|세탁소|헬스장|공원|화장실|우체국|주민센터|경찰서|소방서|도서관|학교|유치원|어린이집|키즈카페|동물병원|정비소|세차장|노래방|피시방|pc방|영화관|극장|목욕탕|찜질방|사우나|빨래방|문구점|서점|꽃집|빵집|베이커리|치킨집|피자집|분식|국밥|고기집|횟집|초밥|중국집|일식|한식|양식|지하철역|버스\s*정류장|터미널|기차역|공항|백화점|아울렛|쇼핑몰)/i, /(pharmacy|drugstore|hospital|clinic|gas\s*station|parking|bank|atm|grocery|supermarket|mall|gym|park|restroom|laundry|barber|salon|hotel|coffee)/i],
    navi: [/길\s*안내|길\s*좀|내비게이션|내비|네비게이션|네비|나비게이션|길\s*찾기|길찾기|길\s*찾아|가는\s*길|가는\s*법|가는\s*방법|어떻게\s*가|찾아\s*가|까지\s*가|로\s*가\s*(줘|자)|에\s*가\s*(줘|자)|데려다|목적지|경로|안내\s*해|출발|도착\s*(까지|하는)/, /(directions?\s*to|navigate\s*to|how\s*(do\s*i|to)\s*get\s*to|route\s*to|take\s*me\s*to|drive\s*to|way\s*to)/i],
    music: [/(틀어|틀러|들려|재생|플레이|듣고\s*싶|듣자|노래\s*(해|찾아|불러)|음악\s*(틀|켜|찾)|뮤비|뮤직비디오|노래\s*좀|음악\s*좀|한\s*곡)/, /(유튜브|유툽|유투브|유튜부|유투부|youtube|you\s*tube)/i, /\b(play|listen\s*to)\b.*\b(song|music|video|mv|playlist|album)\b|\b(youtube|yt)\b/i, /^\s*play\s+(?!.*\b(games?|store|station)\b)\S/i],
    shopWord: [/(쇼핑몰|쇼핑|최저가|가성비|판매처|구매|사고\s*싶|사\s*줘|살래|살\s*건데|어디서\s*(사|팔)|파는\s*(곳|데)|가격\s*(비교|좀|알려|얼마)|얼마|싸게|제일\s*싼|가장\s*싼|저렴|판매량|리뷰\s*많|할인|세일|특가|주문\s*하고\s*싶)/, /\b(buy|purchase|cheapest|best\s*price|price\s*of|how\s*much\s*(is|does)|deal|shop\s*for|shopping|order\s*online|amazon)\b/i],
    /* v42: "결제(결재) 화면 보여줘 · 구매 화면 · 주문 화면 · 바로 구매 · 결제까지" = 쇼핑 (결제는 쇼핑몰에서 본인이) */
    shopPay: [/(결[제재]\s*(화면|창|페이지|단계|까지|하게|할\s*수)|구매\s*(화면|창|페이지|하기\s*화면|까지)|주문\s*(화면|창|페이지|까지)|바로\s*(구매|결[제재]|주문)|장바구니\s*(에\s*)?(담아|넣어))/, /\b(checkout|check\s*out|buy\s*now)\b/i],
    shopAsk: [/(추천|알려|골라|비교|어떤|뭐가\s*좋|뭐\s*살|살까)/, /\b(recommend|which|compare|best)\b/i],
    shopBuy: [/(가성비|최저가|리뷰|구매|판매량|베스트|제품|상품|모델|브랜드|저렴|쇼핑|얼마|만원|원대)/, /\b(product|brand|model|review|cheap|budget|under\s*\$?\d+)\b/i],
    call: [/(전화|통화|콜)/, /\b(call|phone|dial|ring)\b/i],
    sms: [/(문자|메시지|메세지|sms)/i, /\b(text|sms|message)\b/i],
    taxi: [/택시|탁시|카카오\s*t|카카오티|카카오\s*택시|우버|그랩/i, /\b(taxi|cab|uber|lyft|grab|ride)\b/i],
    train: [/(srt|ktx|기차|열차|코레일|고속철|무궁화|새마을|itx)/i, /\b(train|amtrak|rail(way)?|eurostar|shinkansen)\b/i],
    delivery: [/배민|배달의민족|요기요|쿠팡이츠|배달|배달\s*시켜|시켜\s*먹|시켜먹/, /\b(doordash|uber\s*eats|grubhub|deliver(y|ed)?|order\s*(food|pizza|takeout))\b/i],
    pay: [/토스|송금|이체|카카오\s*페이|네이버\s*페이/, /\b(send|pay|transfer|venmo|paypal|cash\s*app|zelle|upi|wire)\b/i],
    stay: [/(예약|숙박|묵을|묵고|\d+\s*박|체크인|빈\s*방|객실|방\s*잡)/, /\b(hotel|hostel|airbnb|book(ing)?\s*(a\s*)?(room|hotel|stay)|stay|nights?|check[- ]?in|accommodation|lodging|resort|motel)\b/i],
    flight: [/(항공권|비행기\s*(표|티켓|편|예약|예매|값|요금|최저가)|항공편|비행편|항공\s*(예약|예매)|비행기.*(예약|예매|끊어|알아봐|찾아|최저가)|비행기\s*타고)/, /\b(flights?|airfare|plane\s*tickets?|air\s*tickets?|fly\s+(to|from))\b/i],
    weather: [/(날씨|기온|일기\s*예보|강수|미세\s*먼지|초미세\s*먼지|자외선|체감\s*온도|비\s*(와|올까|오나|올래|소식)|눈\s*(와|올까|오나|소식)|우산\s*(챙|필요|가져))/, /\b(weather|forecast|temperature|will\s+it\s+rain|is\s+it\s+raining)\b/i],
    used: [/(중고(?!\s*등|생|교|\s*속(버스|도로|철|열차))|당근\s*마켓|당근\s*(에서|에|으로)|번개\s*장터|번장|중고\s*나라|리퍼\s*(제품|폰|상품)?)/, /\b(used|second[- ]?hand|pre[- ]?owned|refurbished)\b/i],
    rental: [/(렌터카|렌트카|랜터카|랜트카|렌트\s*카|차\s*렌트|차량\s*(렌트|대여)|자동차\s*대여|쏘카|그린카|카\s*셰어링)/, /\b(car\s*rental|rental\s*car|rent\s*a\s*car|car\s*hire|hire\s*a\s*car)\b/i],
    stayWord: [/(콘도|리조트|펜션|호텔|모텔|민박|게스트하우스|글램핑|캠핑|숙소|풀빌라|롯지|료칸|트립\s*닷컴)/, /\b(hotel|hostel|airbnb|resort|motel|inn|lodge|guesthouse|villa|cabin|apartment|trip\s*\.\s*com|tripcom)\b/i]   /* v36: "○○ 2박 2명 트립닷컴(trip.com) 예약" 도 숙소로 */
  };
  function any(list, q) { var qn = String(q || "").replace(/\s+/g, ""); for (var i = 0; i < list.length; i++) if (list[i].test(q) || list[i].test(qn)) return true; return false; }
  function notQuestion(q) { return !/(방법|사용법|어떻게\s*(해|하는)|고장|수리|원리|뜻|의미|증상|차이점|뭐야|what\s*is|how\s*does|meaning|why)/i.test(q); }

  /* ── 금액·숫자 (포도톡 tossAmount + 달러) ── */
  function koToNum(s) { var d = { 영: 0, 공: 0, 일: 1, 이: 2, 삼: 3, 사: 4, 오: 5, 육: 6, 칠: 7, 팔: 8, 구: 9, 한: 1, 두: 2, 세: 3, 네: 4 }, u = { 십: 10, 백: 100, 천: 1000, 만: 10000 }; var n = 0, cur = 0, big = 0; for (var i = 0; i < s.length; i++) { var c = s[i]; if (d[c] != null) cur = d[c]; else if (u[c] === 10000) { big = (big + cur) * 10000; cur = 0; n = 0; } else if (u[c]) { n += (cur || 1) * u[c]; cur = 0; } } return big + n + cur; }
  function amountOf(s) {
    s = String(s || "").replace(/,/g, "");
    var m = s.match(/\$\s*(\d+(?:\.\d+)?)/) || s.match(/(\d+(?:\.\d+)?)\s*(dollars?|bucks|usd|eur|euros?|gbp|pounds?|inr|rupees?|yen|¥|€|£)/i);
    if (m) return parseFloat(m[1]);
    m = s.match(/(\d+)\s*만\s*(?:(\d+)\s*천)?/); if (m) { var v = parseInt(m[1], 10) * 10000; if (m[2]) v += parseInt(m[2], 10) * 1000; return v; }
    m = s.match(/(\d{3,})\s*원/); if (m) return parseInt(m[1], 10);
    m = s.match(/([영공일이삼사오육칠팔구십백천만한두세네]+)\s*원/); if (m) { var n = koToNum(m[1]); if (n) return n; }
    if (/만\s*원/.test(s)) return 10000;
    m = s.match(/\b(\d{2,6})\b/); if (m && /(보내|송금|이체|send|pay|transfer)/i.test(s)) return parseInt(m[1], 10);
    return 0;
  }
  function numIn(q) { var m = (q || "").match(/(\+?\d[\d\-\s]{6,}\d)/); return m ? m[1].replace(/[^0-9+]/g, "") : ""; }
  /* 📒 내 연락처(v34): "김씨한테 …" 의 이름을 이 기기 수첩(window.cfBook, 랜딩 cf-book-js)에서 찾는다.
     수첩은 이 브라우저 안에만 있고 서버로 보내지 않는다. 여기서도 번호를 어디로 보내지 않고, 전화·문자·토스 앱 주소에만 넣는다. */
  function whoIn(q) {
    var m = String(q || "").match(/^\s*(.+?)\s*(?:에게|한테|께)(?=\s|$)/);
    if (!m) return "";
    var pre = m[1].trim(), w = pre.split(/\s+/);
    return (w.length <= 2 && !/(으로|로)$/.test(w[0])) ? pre : w[w.length - 1];
  }
  function bookFind(q) {
    var name = whoIn(q); if (!name) return { name: "" };
    var e = null;
    try { if (window.cfBook) e = window.cfBook.find(name) || window.cfBook.find(name.split(/\s+/).pop()); } catch (x) {}
    return { name: name, e: e };
  }

  /* ── 여는 곳: 나라별 ── */
  /* ── 나라별 서비스 표 (30개 주요 경제국) — 각 회사가 공개한 주소 형식·공개 페이지만 ──
     지도: Google Maps URLs (KR 네이버지도, CN 高德 URI API — 구글이 막혀 있음)
     택시: Uber 운영국은 Uber 유니버설 링크, 그 외는 Google Maps 길찾기(택시 앱 공개 링크가 없는 나라: 동남아 Grab·중국 DiDi·브라질 99 등)
     기차: 각국 국영/대표 철도 예매 사이트 홈, 없으면 안내 또는 (도착지가 있을 때) Google Maps 대중교통
     배달: Uber Eats 운영국은 Uber Eats 검색, 미국·캐나다·호주 DoorDash, 동남아 GrabFood 나라 페이지, 그 외 Google Maps "배달" 검색 */
  var UBER = { GR:1, HU:1, SK:1, HR:1, US:1, CA:1, GB:1, IE:1, FR:1, DE:1, ES:1, IT:1, NL:1, BE:1, CH:1, AT:1, PL:1, SE:1, TR:1, AU:1, NZ:1, JP:1, HK:1, TW:1, IN:1, SA:1, AE:1, MX:1, BR:1, AR:1, ZA:1,
    /* v841: Uber 공식 도시 목록(uber.com/…/r/cities)에 있는 나라 17곳 추가 — 나라 안에서도 일부 도시만 될 수 있음 */
    GT:1, SV:1, HN:1, CR:1, PA:1, DO:1, CO:1, EC:1, PE:1, BO:1, CL:1, UY:1, PY:1, NP:1, QA:1, KW:1, UA:1, PR:1 /* v844 푸에르토리코: uber.com 산후안 도시·공항 페이지 */ };
  /* v908 Uber Eats 음식 배달이 끝난 홍콩(2021-12-31) · 브라질(2022-03-07) · 사우디 · 아랍에미리트(2020)를 뺌 → 지도로 */
  var UBEREATS = { US:1, CA:1, GB:1, IE:1, FR:1, DE:1, ES:1, IT:1, NL:1, BE:1, CH:1, SE:1, PL:1, AU:1, NZ:1, JP:1, TW:1, MX:1, ZA:1, /* v909 */ CL:1, CR:1, DO:1, SV:1, GT:1, PA:1, PR:1, AR:1 };
  var DOORDASH = { US:1, CA:1, AU:1 };
  var FOOD_SITE = { IN:["https://www.zomato.com/","Zomato"], TR:["https://www.yemeksepeti.com/","Yemeksepeti"], AR:["https://www.pedidosya.com.ar/","PedidosYa"] };
  var STAY_OFF = {}, SHOP_OFF = {};
  var GRABFOOD = { SG:"sg", TH:"th", VN:"vn", ID:"id", MY:"my", PH:"ph" };
  var WOLT = { GR:"grc", HU:"hun", SK:"svk", HR:"hrv", RS:"srb", SI:"svn" };   /* wolt.com/en/<ISO3> 나라 페이지(확인됨) */
  var GLOVO = { BG:"bg", MD:"md" };                                            /* glovoapp.com/<cc>/ (확인됨) */
  var TRAIN = { US:["https://www.amtrak.com/","Amtrak"], CA:["https://www.viarail.ca/","VIA Rail"], JP:["https://smart-ex.jp/","신칸센 EX"], GB:["https://www.thetrainline.com/","Trainline"],
    DE:["https://www.bahn.de/","DB"], FR:["https://www.sncf-connect.com/","SNCF"], ES:["https://www.renfe.com/","Renfe"], IT:["https://www.trenitalia.com/","Trenitalia"], NL:["https://www.ns.nl/","NS"],
    BE:["https://www.belgiantrain.be/","SNCB"], CH:["https://www.sbb.ch/","SBB"], AT:["https://www.oebb.at/","ÖBB"], SE:["https://www.sj.se/","SJ"], PL:["https://www.intercity.pl/","PKP Intercity"],
    TR:["https://ebilet.tcddtasimacilik.gov.tr/","TCDD"], IN:["https://www.irctc.co.in/","IRCTC"], CN:["https://www.12306.cn/","12306"], TW:["https://www.thsrc.com.tw/","台灣高鐵"], HK:["https://www.highspeed.mtr.com.hk/en/ticket/ticket-purchase-channels.html","홍콩 고속철 예매 안내"],   /* v847 MTR 자체 온라인 예매 종료 → 12306. 그 안내·연결이 있는 공식 화면 */
   
    GR:["https://www.hellenictrain.gr/","Hellenic Train"], HU:["https://jegy.mav.hu/","MÁV"], SK:["https://www.zssk.sk/","ZSSK"], BG:["https://www.bdz.bg/","БДЖ"], HR:["https://www.hzpp.hr/","HŽPP"], RS:["https://srbvoz.rs/","Srbijavoz"], SI:["https://potniski.sz.si/","SŽ"], MD:["https://www.cfm.md/","CFM"], BY:["https://pass.rw.by/","БЧ"],
    ID:["https://www.kai.id/","KAI"], MY:["https://www.ktmb.com.my/","KTMB"], TH:["https://www.dticket.railway.co.th/","SRT 태국철도"], VN:["https://dsvn.vn/","베트남철도"], SA:["https://www.sar.com.sa/","SAR"] };
  function gmapsOk(c) { return c !== "CN"; }   /* 중국 본토는 구글 서비스가 막혀 있음 */
  function mapsSearch(q, c) {
    if (c === "KR") return { u: "https://map.kakao.com/?q=" + E(q), w: "📍 카카오맵" };   /* v794 네이버지도 → 카카오맵 */
    if (c === "CN") return { u: "https://uri.amap.com/search?keyword=" + E(q) + "&view=map&src=coverfo", w: "📍 高德地图" };   /* 高德 URI API(공식) */
    /* 아이폰도 Google Maps 우선(공식 Maps URLs). 앱이 없으면 웹 지도가 열린다 */
    return { u: "https://www.google.com/maps/search/?api=1&query=" + E(q), w: "📍 Google Maps" };
  }
  function mapsDir(dest, c) {
    if (c === "KR") return { u: "https://map.kakao.com/?q=" + E(dest), w: "🧭 카카오맵 길찾기" };   /* v794 */
    if (c === "CN") return { u: "https://uri.amap.com/search?keyword=" + E(dest) + "&view=map&src=coverfo", w: "🧭 高德地图", note: "중국은 구글 지도가 막혀 있어 高德 검색으로 엽니다. 길안내는 지도 안에서 눌러 주세요." };
    /* 기본은 자동차(2026-10-06 결정). dir_action=navigate = Google 공개 Maps URLs 의 '바로 길안내 시작' 값 */
    var web = "https://www.google.com/maps/dir/?api=1&destination=" + E(dest) + "&travelmode=driving&dir_action=navigate";
    /* v41: 안드로이드는 Google 공식 내비 인텐트(google.navigation:q=목적지)로 Google Maps 앱의 길안내를 바로 시작한다 —
       웹 주소는 목적지 이름이 여러 곳에 맞으면(예: 힐튼) 앱이 검색 목록부터 보여 줘서. 앱이 없으면 위 웹 길찾기로. */
    if (isAndroid()) return { u: "intent:q=" + E(dest) + "#Intent;scheme=google.navigation;package=com.google.android.apps.maps;S.browser_fallback_url=" + E(web) + ";end", w: "🧭 Google Maps 내비" };
    return { u: web, w: "🧭 Google Maps 내비" };
  }
  /* ── 쇼핑 법적 안전 (2026-10 v7) ──
     · 제재 대상국(RU IR KP SY CU VE BY): 검색어 낱말이 아니라 '나라 값'으로만 막는다 ("노트북이란" 같은 문장이 걸리지 않게)
     · 개인정보: 카드번호·주민번호·전화·이메일·여권·주소의 '실제 형식'이 보이면 검색하지 않는다 ("phone", "이름" 같은 낱말로는 안 막음)
     · 검색어는 서버로 보내지 않는다 — 링크는 브라우저(홈 화면 cf-shop)에서 만든다 */
  var SANCTIONED = { RU: 1, IR: 1, KP: 1, SY: 1, CU: 1, VE: 1, BY: 1 };
  function luhn(d) { var s = 0, alt = false; for (var i = d.length - 1; i >= 0; i--) { var n = d.charCodeAt(i) - 48; if (alt) { n *= 2; if (n > 9) n -= 9; } s += n; alt = !alt; } return s % 10 === 0; }
  function piiKind(t, forStay) {
    t = String(t || "");
    if (/[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/.test(t)) return "이메일";
    var cm = t.match(/(?:\d[ \-]?){14,18}\d/g) || [];
    for (var i = 0; i < cm.length; i++) { var d = cm[i].replace(/\D/g, ""); if ((d.length === 15 || d.length === 16) && luhn(d)) return "카드번호"; }
    /* 주민번호: 앞 6자리(생년월일)-뒤 7자리. 붙여 쓴 13자리는 상품 바코드(880…)와 같아 '-' 나 띄어쓰기가 있을 때만 */
    if (/(^|[^\d])\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])[ \-][1-8]\d{6}([^\d]|$)/.test(t)) return "주민등록번호";
    if (/(^|[^\d])01[016789][ \-.]?\d{3,4}[ \-.]?\d{4}([^\d]|$)/.test(t) || /(^|[^\d])0\d{1,2}-\d{3,4}-\d{4}([^\d]|$)/.test(t) || /\+\d{1,3}[ \-]?\d[\d \-]{6,}\d/.test(t)) return "전화번호";
    if (/(^|[^A-Za-z0-9])[MSRGD]\d{8}([^A-Za-z0-9]|$)/.test(t) || /(^|[^A-Za-z0-9])[MSRGD]\d{3}[A-Z]\d{4}([^A-Za-z0-9]|$)/.test(t) || /(여권|passport)\s*(번호|no\.?|number)?\s*[:：]?\s*[A-Za-z0-9]{7,9}/i.test(t)) return "여권번호";
    if (forStay && (/\d+\s*동\s*\d+\s*호/.test(t) || /주소\s*[:：]/.test(t))) return "주소";
    if (forStay) return "";   /* 숙소: 호텔·지역의 도로명 주소는 찾으려는 장소이지 개인정보가 아님 */
    if (/(구|군)\s+[가-힣0-9]+(로|길)\s*\d+/.test(t) || /\d+\s*동\s*\d+\s*호/.test(t) || /주소\s*[:：]/.test(t) || /\b\d{1,5}\s+[A-Za-z0-9.' ]{2,30}\s(street|st\.?|avenue|ave\.?|road|rd\.?|boulevard|blvd\.?|lane|ln\.?|drive|dr\.?)(\s|,|$)/i.test(t)) return "주소";
    return "";
  }
  function shop(q, c, raw) {
    if (SANCTIONED[c]) return { u: "", w: "쇼핑", none: "이 지역에서는 쇼핑 연결을 제공하지 않습니다 (국제 제재 대상 지역)." };
    if (SHOP_OFF[c]) return { u: "", w: "쇼핑", none: "이 나라에서는 쇼핑 연결을 제공하지 않아요." };   /* v909 */
    var pk = piiKind(raw || q) || piiKind(q);
    if (pk) return { u: "", w: "쇼핑", none: pk + " 같은 개인정보가 들어 있어 검색하지 않았어요. 상품 이름만 적어 주세요. (coverfo는 개인정보를 저장하지 않습니다)" };
    /* 네이버쇼핑(search.shopping.naver.com)은 로그인하지 않으면 로그인·보안확인 화면으로 돌려보냄이 실측으로 확인돼(2026-10-05) 쓰지 않는다. 막힌 곳을 우회하지 않는다. v855: 한국은 쿠팡 검색(판매량순 — 홈 쇼핑 화면이 이미 쓰는 주소) */
    if (c === "KR") return { u: "https://www.coupang.com/np/search?q=" + E(q) + "&sorter=saleCountDesc", w: "🛒 쿠팡", shop: { q: q, c: c } };
    if (c === "CN") return { u: "", w: "쇼핑", none: "중국 본토에서는 구글 쇼핑을 열 수 없어요. 타오바오·징둥 앱에서 직접 검색해 주세요." };
    /* 한국 밖: Google 쇼핑 탭 (구글 자체 검색 주소). 쇼핑 화면(cf-shop)이 있으면 그 화면에서 여러 곳을 고르게 한다 */
    return { u: "https://www.google.com/search?tbm=shop&q=" + E(q), w: "🛒 Google 쇼핑", shop: { q: q, c: c } };
  }
  /* ── 택시(v15): 한국·Uber 나라·동남아 Grab 나라는 택시 화면(cf-taxi)에서 앱을 고른다. 그 밖은 지금처럼 바로 연다 ──
     · 크롤링 없음: 각 회사가 공개한 앱 링크만 연다. 호출·결제는 각 앱에서 이용자가 직접(coverfo 는 요금을 받지 않음).
     · coverfo 는 이용자 위치를 받지 않는다. 출발지는 각 앱이 잡고, 도착지 이름만 링크에 넣는다(Uber 공식 유니버설 링크).
     · 제휴(나중에): Secret UBER_AFF_LINK·GRAB_AFF_LINK 를 넣으면 그 링크로 연다(배달과 같은 규칙, /api/shop-ids).
     · 제재국은 나라 값으로, 개인정보(전화·이메일·카드·"○동 ○호" 등)는 실제 형식으로 막는다. 도착지 도로명·장소 이름은 막지 않는다. */
  var GRAB_RIDE = { SG:1, MY:1, TH:1, VN:1, ID:1, PH:1, KH:1, MM:1 };
  /* v842 현지 택시 앱: 공개 호출 링크가 없어 공식 스토어 화면(iOS App Store · Google Play)만 연다. PC 는 공식 사이트.
     설치돼 있으면 스토어의 '열기'로 앱이 열린다. 도착지는 앱에서 직접 입력. 한 나라에 앱 하나(비교 화면 없음).
     주소 확인(2026-12-25): Dart·Stroll·Avas Ride 는 각 회사 공식 사이트의 Google Play 링크, DrukRide 는 공식 사이트. 
     v844 추가 10곳(푸에르토리코는 위 UBER 표). 안드로이드 앱 주소를 확인하지 못한 곳은 Google Play 이름 검색(GS)이나 공식 사이트를 연다. 이스라엘 Gett 은 좌표 링크 대신 스토어·공식 사이트만
     지도로 남긴 13곳: 튀니지(호출 앱 정지·규제 불명확) · 니카라과(기사 단속 보도) · 트리니다드토바고·바하마·피지·파푸아뉴기니(근거 부족) · VI·AS·MP·BZ·TL·PW·DM(확인된 앱 없음) */
  var GP = "https://play.google.com/store/apps/details?id=", AS = "https://apps.apple.com/app/id", GS = function (n) { return "https://play.google.com/store/search?c=apps&q=" + E(n); };
  var LOCAL_TAXI = {
    LA: { n: "LOCA", ios: AS + "1374380531", and: GP + "com.loca.passenger", web: GP + "com.loca.passenger" },
    BN: { n: "Dart", ios: AS + "1351551803", and: GP + "com.dartbrunei.darttaxi.rider", web: "https://www.dartbrunei.com/" },
    MV: { n: "Avas Ride", ios: AS + "1447876849", and: GP + "avas.ride.taxi.maldives.passenger", web: "https://avasride.com/", area: "말레·훌루말레에서 쓸 수 있어요. " },
    BT: { n: "DrukRide", ios: AS + "1276150974", and: "https://www.drukride.com/", web: "https://www.drukride.com/" },
    GU: { n: "Stroll", ios: AS + "1571713681", and: GP + "stroll.guam.customer", web: "https://www.stroll.international/" },
    PK: { n: "inDrive", ios: AS + "780125801", and: GP + "sinet.startup.inDriver", web: GP + "sinet.startup.inDriver" },
    /* v844 */
    ZM: { n: "inDrive", ios: AS + "780125801", and: GP + "sinet.startup.inDriver", web: GP + "sinet.startup.inDriver", area: "루사카에서 쓸 수 있어요. " },
    IQ: { n: "Baly", ios: AS + "1590560595", and: GP + "app.baly.passenger", web: GP + "app.baly.passenger", area: "이동 전에 외교부 여행경보를 꼭 확인해 주세요. " },
    MN: { n: "UBCab", ios: AS + "863109199", and: GS("UBCab"), web: GS("UBCab") },
    AM: { n: "gg", ios: AS + "852874923", and: GS("gg Transportation Service"), web: GS("gg Transportation Service") },
    IL: { n: "Gett", ios: AS + "412802326", and: "https://gett.com/il/", web: "https://gett.com/il/" },
    NA: { n: "LEFA", ios: AS + "1327371047", and: GS("LEFA Namibia"), web: GS("LEFA Namibia"), area: "빈트후크와 그 주변에서 쓸 수 있어요. " },
    GY: { n: "GuyWay", ios: "https://www.guyway.gy/get-app?store=ios", and: "https://www.guyway.gy/get-app?store=android", web: "https://guyway.gy/", area: "조지타운에서 쓸 수 있어요. " },
    SR: { n: "Ulstrel Taxi", ios: AS + "6449247967", and: GS("Ulstrel Taxi"), web: GS("Ulstrel Taxi") },
    SC: { n: "KOEK", ios: "https://koek.sc/seychelles-taxi-app", and: "https://koek.sc/seychelles-taxi-app", web: "https://koek.sc/seychelles-taxi-app" }
  };
  /* ── v908 🌐 나라별 택시·배달·숙소·쇼핑·기차·버스 표는 국가 설정 엔진이 원본 (functions/api/geo-config.js 11) LINK · 12) RIDE — v909) ──
     · 화면이 열릴 때 /api/country?go=1 을 한 번 읽어 위 표들을 통째로 바꾼다. 나라·회사를 더하거나 뺄 때는 geo-config.js 만 고친다.
     · 위에 적힌 표(UBER · UBEREATS · LOCAL_TAXI · TRAIN · BUS_AB …)는 읽지 못했을 때만 쓰는 비상용이라 고쳐도 평소에는 반영되지 않는다.
     · 제재 대상 나라는 더해지기만 한다 — 엔진에서 빠져도 이 파일의 목록은 그대로 막는다. 한국·중국은 이 파일의 규칙 그대로. */
  function applyEngine(d) {
    var own = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); }, ok = function (u) { return /^https:\/\/[a-z0-9.-]+\//i.test(String(u || "")); };
    if (!d || !d.ok || !d.taxi || !d.food || !d.apps || !d.apps.taxi || !d.apps.food || Object.keys(d.taxi).length < 20) return false;
    var ub = {}, gr = {}, lo = {}, ue = {}, dd = {}, gf = {}, wo = {}, gl = {}, fs = {}, so = {}, c;
    for (c in d.taxi) if (own(d.taxi, c)) {
      var t = String(d.taxi[c]), a = own(d.apps.taxi, t) ? d.apps.taxi[t] : null;
      if (t === "uber") ub[c] = 1; else if (t === "grab") gr[c] = 1;
      else if (a && ok(a.ios) && ok(a.and) && ok(a.web)) lo[c] = { n: String(a.n), ios: a.ios, and: a.and, web: a.web, area: d.note && d.note[c] ? String(d.note[c]) : "" };
    }
    for (c in d.food) if (own(d.food, c)) [].concat(d.food[c]).forEach(function (v) {
      var p = String(v).split(":"), k = p[0], x = p[1] || "", f = own(d.apps.food, k) ? d.apps.food[k] : null;
      if (k === "ubereats") ue[c] = 1; else if (k === "doordash") dd[c] = 1;
      else if (k === "grabfood") { if (/^[a-z]{2}$/.test(x)) gf[c] = x; } else if (k === "wolt") { if (/^[a-z]{3}$/.test(x)) wo[c] = x; } else if (k === "glovo") { if (/^[a-z]{2}$/.test(x)) gl[c] = x; }
      else if (f && ok(f.web)) fs[c] = [f.web, String(f.n)];
    });
    (d.stayOff || []).forEach(function (k) { so[k] = 1; });
    UBER = ub; GRAB_RIDE = gr; LOCAL_TAXI = lo; UBEREATS = ue; DOORDASH = dd; GRABFOOD = gf; WOLT = wo; GLOVO = gl; FOOD_SITE = fs; STAY_OFF = so;
    (d.sanction || []).forEach(function (k) { SANCTIONED[k] = 1; });
    so = {}; (d.shopOff || []).forEach(function (k) { so[k] = 1; }); SHOP_OFF = so;
    applyRide(d, own);
    try { if (d.names && window.cfUiLang && window.cfUiLang.setNames) window.cfUiLang.setNames(d.names); } catch (e) {}
    return true;
  }
  /* v909 🚄🚌 기차·버스 — 기기에 맞는 주소만 고른다. 줄이 너무 적거나 없으면 아래 비상용 표를 그대로 쓴다 */
  function applyRide(d, own) {
    if (!d.ride || Object.keys(d.ride).length < 20) return;
    var app = isIOS() || isAndroid(), web = function (u) { return /^https?:\/\/[a-z0-9.-]+\//i.test(String(u || "")); };
    var url = function (u) { if (u && typeof u === "object") u = isIOS() ? u.ios : isAndroid() ? u.and : u.web; return web(u) ? String(u) : ""; }, name = function (n) { return String(n && typeof n === "object" ? (app ? n.app : n.web) : n || ""); };
    var t = {}, nt = {}, inf = {}, no = {}, eu = {}, sea = {}, b = {}, c, v, u;
    for (c in d.ride) if (own(d.ride, c) && c !== "KR" && (v = d.ride[c])) {
      if (v.train && (u = url(v.train[0]))) { t[c] = [u, name(v.train[1])]; if (v.train[2] != null) nt[c] = String(v.train[2]); }
      if (v.trainMore === "eu") eu[c] = 1; else if (v.trainMore === "sea") sea[c] = 1;
      if (v.trainInfo && (u = url(v.trainInfo[0]))) inf[c] = [u, name(v.trainInfo[1]), String(v.trainInfo[2] || "")];
      if (v.trainNone) no[c] = v.trainNone === true ? String(d.noTrain || NO_TRAIN) : String(v.trainNone);
      if (v.bus && ((u = url(v.bus[0])) || (!v.bus[0] && v.bus[2]))) b[c] = [u, name(v.bus[1]), String(v.bus[2] || "")];
    }
    TRAIN = t; TRAIN_NOTE = nt; TRAIN_INFO = inf; TRAIN_NONE = no; TRAIN_EU = eu; TRAIN_SEA = sea; BUS_AB = b;
  }
  var ENGINE = false;
  if (!window.__cfLocal) try { fetch("/api/country?go=1").then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { ENGINE = applyEngine(d); })["catch"](function () {}); } catch (e) {}
  function taxi(dest, c, raw) {
    if (SANCTIONED[c]) return { u: "", w: "택시", none: "이 지역에서는 택시 연결을 제공하지 않습니다 (국제 제재 대상 지역)." };
    var pk = piiKind(raw || dest, true);
    if (pk) return { u: "", w: "택시", none: pk + " 같은 개인정보가 들어 있어 열지 않았어요. 도착지(장소 이름)만 적어 주세요. 출발지·연락처는 택시 앱에서 직접 입력해 주세요. (coverfo는 개인정보를 저장하지 않습니다)" };
    dest = String(dest || "").replace(/^\s*(to|for)\s+/i, "").trim();   /* "taxi to Tokyo Tower" → "Tokyo Tower" */
    var res;
    if (c === "KR") { res = isIOS() ? { u: "https://apps.apple.com/kr/app/id981110422", w: "🚕 카카오T (앱스토어)", note: "아이폰은 카카오T 공개 링크가 없어 앱 설치/열기 화면으로 갑니다." } : { u: "https://play.google.com/store/apps/details?id=com.kakao.taxi", w: isAndroid() ? "🚕 카카오T (구글 플레이)" : "🚕 카카오T" }; /* v845: 카카오가 공개한 카카오T 여는 주소를 찾지 못해, 앱 바로 열기 대신 공식 스토어 화면을 연다(아이폰과 같게) */ /* 휴대폰이면 택시 화면 없이 카카오T 스토어 화면을 바로 연다. 카카오T 는 도착지를 채우는 공개 링크가 없어 앱의 "어디로 갈까요?"에서 입력. PC 는 앱이 없으므로 화면을 보여 준다 */ if (isAndroid() || isIOS()) { res.note = "스토어에서 '열기'를 누른 뒤 " + (dest ? "앱의 '어디로 갈까요?'에 도착지(" + dest + ")를 입력해 주세요" : "앱에서 도착지를 입력해 주세요"); return res; } res.taxi = { dest: dest, c: c }; return res; }
    if (UBER[c]) {
      /* Uber 공식 유니버설 링크 (목적지만 채워짐 · 호출 확인은 본인이) */
      var u = "https://m.uber.com/ul/?action=setPickup&pickup=my_location" + (dest ? "&dropoff[formatted_address]=" + E(dest) : "");
      /* v24: 휴대폰이면 화면 없이 Uber 를 바로 연다(도착지 채움). 단 제휴 링크(UBER_AFF_LINK)가 켜져 있으면 제휴 표시가 필요하므로 화면을 보여 준다 */
      if ((isAndroid() || isIOS()) && !affOn("uber")) return { u: u, w: "🚕 Uber", note: dest ? "도착지(" + dest + ")가 채워져 열려요. 확인 후 호출해 주세요" : "앱에서 도착지를 입력해 주세요" };
      return { u: u, w: "🚕 Uber", /* v841: Lyft 보조 단추 삭제 — Uber 개발자 약관이 경쟁사와 한 화면에 묶어 보여 주는 것을 금지 */ taxi: { dest: dest, c: c } };
    }
    if (c === "CN") return { u: "", w: "택시", none: "중국은 디디(滴滴) 공개 링크가 없어 앱에서 직접 불러 주세요." };
    /* Grab(동남아): 공개 호출 링크가 없어 앱을 연다(안드로이드 com.grabtaxi.passenger · 아이폰 App Store id647268330). 도착지는 앱에서 */
    if (GRAB_RIDE[c]) return { u: isIOS() ? "https://apps.apple.com/app/id647268330" : isAndroid() ? "intent:#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;package=com.grabtaxi.passenger;S.browser_fallback_url=https%3A%2F%2Fplay.google.com%2Fstore%2Fapps%2Fdetails%3Fid%3Dcom.grabtaxi.passenger;end" : "https://www.grab.com/", w: "🚕 Grab", note: dest ? "앱에서 도착지(" + dest + ")를 입력해 주세요" : "앱에서 도착지를 입력해 주세요", taxi: (isAndroid() || isIOS()) && !affOn("grab") ? undefined : { dest: dest, c: c, grab: 1 } };   /* v24: 휴대폰이면 Grab 앱 바로 열기(제휴가 켜져 있으면 표시를 위해 화면) */
    if (Object.prototype.hasOwnProperty.call(LOCAL_TAXI, c)) {   /* v842 */
      var lt = LOCAL_TAXI[c];
      return { u: isIOS() ? lt.ios : isAndroid() ? lt.and : lt.web, w: "🚕 " + lt.n, note: (lt.area || "") + (dest ? "앱에서 도착지(" + dest + ")를 입력해 주세요" : "앱에서 도착지를 입력해 주세요") };
    }
    /* 99(브라질) 등 그 밖은 공개 호출 링크가 없음 → 목적지까지 길찾기만 */
    return dest ? { u: "https://www.google.com/maps/dir/?api=1&destination=" + E(dest), w: "🧭 Google Maps 길찾기", note: "이 나라는 확인된 택시 앱 연결이 없어 길찾기로 엽니다. 택시는 현지에서 직접 불러 주세요." } : { u: "", w: "택시", none: "이 나라는 확인된 택시 앱 연결이 없어요. 도착지를 같이 말하면 길찾기를 열어 드려요." };
  }
  /* ── 버스·전철(v841): 한국 밖에서 "버스로 ○○ 가는 법 · 지하철로 ○○ 가줘 · by subway to ○○" → Google Maps 대중교통 길찾기 ──
     · Google 공개 Maps URLs(travelmode=transit)만 쓴다. API 키·크레딧 없음. 노선·시간은 Google Maps 가 보여 준다.
     · 한국은 지금처럼 길안내(카카오맵). 정류장·역 찾기, 예매·요금 질문은 건드리지 않는다.
     · 판별 결과는 기차(kind "train")에 transit 표시를 붙인 것 — 화면 없이 바로 연다. */
  var TR_STOP = /(버스|지하철|전철|트램)\s*(정류장|정류소|터미널|투어|킹|역|카드|표)/g;
  var TR_KO = "(대중\\s*교통|지하철|전철|버스|트램|메트로)";
  var TR_KO_BY = new RegExp(TR_KO + "\\s*(으로|로|을?\\s*타고|를\\s*타고)(?=\\s|$)"), TR_KO_GO = new RegExp("(가는|가려면|갈)\\s*" + TR_KO);
  var TR_KO_MOVE = /(가는|가려|가자|가줘|가\s*(자|줘|고)|갈래|갈게|어떻게\s*가|까지|길\s*찾|길\s*안내|안내\s*해|(^|\s)가(?=\s|$))/;
  var TR_EN = /\b(by|via|on|using|take|taking)\s+(the\s+|a\s+)?(bus|subway|metro|tube|tram|mrt|lrt|public\s*transport(ation)?|transit)\b/i;
  var TR_EN2 = /\b(bus|subway|metro|tube|tram|transit|public\s*transport(ation)?)\s+(directions?\s+|route\s+)?to\s+\S/i;
  var TR_NOT = /(예약|예매|요금|얼마|막차|첫차|시간표|파업|분실|택시|기차|열차|고장|맛집|근처|주변|투어|\b(tickets?|book|fare|price|how\s*much|tour|near(by)?|schedule|taxi|train)\b)/i;
  function isTransit(q) {
    q = String(q || ""); if (TR_NOT.test(q)) return false;
    var s = q.replace(TR_STOP, " ");
    if (TR_KO_GO.test(s) || (TR_KO_BY.test(s) && TR_KO_MOVE.test(s))) return true;
    return TR_EN2.test(q) || (TR_EN.test(q) && /\bto\s+\S/i.test(q));
  }
  function transitWhere(q) {
    var s = String(q || "").replace(new RegExp(TR_KO + "\\s*(으로|로|을?\\s*타고|를\\s*타고)(?=\\s|$)", "g"), " ").replace(new RegExp("(가는|가려면|갈)\\s*" + TR_KO + "(\\s*(노선|편))?", "g"), " ")
      .replace(/\b(by|via|on|using|take|taking)\s+(the\s+|a\s+)?(bus|subway|metro|tube|tram|mrt|lrt|public\s*transport(ation)?|transit)\b/gi, " ")
      .replace(/^\s*(the\s+)?(bus|subway|metro|tube|tram|transit|public\s*transport(ation)?)\s+(directions?\s+|route\s+)?(?=to\s)/i, " ")
      .replace(/(^|\s)어떻게\s*가(는|요|야|줘)?(\s*(돼|되|해)요?)?(?=\s|[.!?]|$)/g, " ").replace(/(^|\s)(가려면|갈래|갈게|갈\s*수\s*있어|가고\s*싶어|가\s*(자|줘|고)?|타고)(요)?(?=\s|[.!?]|$)/g, " ").replace(/\s+/g, " ").trim();
    var tidy = function (t) { return String(t || "").replace(/^\s*(go|get|going|how\s+do\s+i\s+(go|get)|to)\s+/i, "").replace(/^\s*to\s+/i, "").replace(/(까지|으로|로|에)\s*$/, "").trim(); };
    if (!s) return { from: "", to: "" };
    var ft = naviFromTo(s), to = tidy(ft.to);
    if (/^(가는\s*(길|법|방법)|길\s*(찾기|안내)|알려\s*줘?|노선|go|get|to)?$/i.test(to)) to = "";
    return { from: tidy(ft.from), to: to };
  }
  function transit(q, c, wh) {
    if (SANCTIONED[c]) return { u: "", w: "대중교통", none: "이 지역에서는 길안내 연결을 제공하지 않습니다 (국제 제재 대상 지역)." };
    var pk = piiKind(q, true);
    if (pk) return { u: "", w: "대중교통", none: pk + " 같은 개인정보가 들어 있어 길안내를 열지 않았어요. 출발지·도착지 이름만 적어 주세요. (coverfo는 개인정보를 저장하지 않습니다)" };
    wh = wh || transitWhere(q);
    if (!wh.to) return { u: "", w: "대중교통", none: "도착지를 같이 말해 주세요 (예: 지하철로 시부야역 가는 법)" };
    if (c === "KR") return navi(wh.to, wh.from, c, q);
    if (c === "CN") return mapsDir(wh.to, c);
    return { u: "https://www.google.com/maps/dir/?api=1" + (wh.from ? "&origin=" + E(wh.from) : "") + "&destination=" + E(wh.to) + "&travelmode=transit", w: "🚌 Google Maps 대중교통" };
  }
  /* ── 기차(v17): 한국·유럽·동남아는 기차 화면(cf-train)에서 예매 사이트를 고른다. 그 밖은 지금처럼 그 나라 공식 사이트(또는 지도)를 바로 연다 ──
     · 한국: KTX·SRT 통합(2026-09-01) — 코레일+ 앱(com.korail.talk · iOS id1000558562) + korail.com 예매 화면. 구간을 채우는 공개 링크가 없어 앱·사이트에서 선택. 도착역 길안내.
     · 유럽·영국: 그 나라 공식 철도 사이트 + Trainline + Google Maps 대중교통. 동남아: 공식 철도 사이트 + 12Go + Google Maps 대중교통.
     · 제휴(나중에): Secret TRAINLINE_AFF_LINK·TWELVEGO_AFF_LINK 를 넣으면 그 링크로 연다(배달·택시와 같은 규칙, /api/shop-ids).
     · 예매·결제·승객 정보 입력은 각 사이트에서 이용자가 직접. 제재국·개인정보(전화·이메일·카드·여권 등)는 먼저 막는다. */
  var TRAIN_EU = { GB:1, IE:1, DE:1, FR:1, ES:1, IT:1, NL:1, BE:1, CH:1, AT:1, SE:1, PL:1, PT:1, CZ:1, DK:1, NO:1 };
  var TRAIN_SEA = { TH:1, VN:1, MY:1, ID:1, KH:1, LA:1, SG:1, MM:1 };   /* v848 필리핀 뺌: PNR 은 온라인 예매가 없음 → TRAIN_NONE */
  /* ── v847 🚄 공식 예매 화면이 확인된 10개 나라 — 화면만 연다(역·날짜를 채우는 공개 링크 없음 · 입력·결제는 이용자가 직접) ──
     AE Etihad Rail · UA 우크라이나철도 새 예매 사이트 · AU NSW TrainLink(지역 열차) · NZ Great Journeys(관광열차) · MX 마야 열차(정부 주소 gob.mx 만)
     CL EFE 가 거는 예매 주소 · AR 정부 화면이 거는 예매 주소 · TN SNCFT · PK RABTA(파키스탄철도 승인 앱) · LA LCR Ticket(라오스-중국철도 공식 앱, 12Go 도 그대로)
     아르메니아·몽골은 러시아철도 계열이라 넣지 않음 */
  TRAIN.AE = ["https://www.etihadrail.ae/", "Etihad Rail"];
  TRAIN.UA = ["https://booking.uz.gov.ua/", "우크라이나철도 (UZ)"];
  TRAIN.AU = ["https://transportnsw.info/regional-bookings/", "NSW TrainLink"];
  TRAIN.NZ = ["https://www.greatjourneysnz.com/scenic-trains/", "Great Journeys NZ"];
  TRAIN.MX = ["https://www.trenmaya.gob.mx/", "Tren Maya"];
  TRAIN.CL = ["https://ventaonline.trencentral.cl/", "EFE 칠레철도"];
  TRAIN.AR = ["https://webventas.sofse.gob.ar/", "Trenes Argentinos"];
  TRAIN.TN = ["http://www.sncft.com.tn/", "튀니지철도 (SNCFT)"];
  TRAIN.PK = [isIOS() ? AS + "6446243993" : isAndroid() ? GS("RABTA Pakistan Railways") : "https://www.pakrail.gov.pk/", isIOS() || isAndroid() ? "RABTA (파키스탄철도 앱)" : "파키스탄철도"];
  TRAIN.LA = [isAndroid() ? GS("LCR Ticket") : AS + "6444795307", "LCR Ticket (라오스-중국철도 앱)"];
  /* v849 3단계: 페루·콜롬비아·싱가포르 (볼리비아·나미비아는 온라인 예매가 없어 아래 TRAIN_NONE) */
  TRAIN.PE = ["https://www.perurail.com/", "PeruRail"];
  TRAIN.CO = ["https://turistren.com.co/", "Turistren (관광열차)"];
  TRAIN.SG = ["https://online.ktmb.com.my/Home/Shuttle", "KTMB 셔틀 (조호르바루행)"];
  var TRAIN_NOTE = {
    PE: "마추픽추·쿠스코·티티카카 열차예요. 마추픽추 입장권은 따로 사야 해요. 같은 구간에 Inca Rail(incarail.com)도 있어요. ",
    CO: "보고타–시파키라 관광열차예요. 주말과 공휴일에 다니고, 온라인 표는 Tuboleta에서 팔아요. ",
    SG: "우드랜즈에서 말레이시아 조호르바루로 가는 셔틀이에요. RTS 새 노선이 열리면 6개월 안에 끝날 예정이에요. ",
    AE: "", NZ: "장거리 관광열차예요. ",
    UA: "전쟁 중이에요. 우리나라 외교부 여행경보를 먼저 확인해 주세요. ",
    AU: "시드니가 있는 뉴사우스웨일스 중심의 지역 열차예요. 다른 주는 노선이 적어요. ",
    MX: "남동부 마야 열차만 예매돼요. 'Compra Tus Boletos'를 눌러 주세요. ",
    CL: "산티아고–치얀 등 EFE 중부 열차예요. ",
    AR: "회원 가입을 해야 살 수 있어요. ",
    TN: "회원 가입을 해야 살 수 있어요. 'Billets en ligne'을 찾아 눌러 주세요. ",
    PK: "", LA: "라오스 전화번호가 있어야 가입된다는 후기가 있어요. 안 되면 12Go나 역 창구를 이용해 주세요. ",
    HK: "중국 본토로 가는 고속철은 중국철도 12306에서 예매해요. 이 화면에 12306 연결이 있어요. "
  };
  /* v848 예매는 안 되지만 시간표·문의를 볼 수 있는 공식 화면 */
  var TRAIN_INFO = {
    IL: ["https://www.rail.co.il/", "이스라엘철도", "시간표를 볼 수 있어요. 대부분 예약 없이 표를 사서 타요."],
    ZM: ["https://tazarasite.com/reservations-and-related-passenger-train-enquiries", "TAZARA 열차 문의", "온라인 판매가 없어 역에 문의해야 해요. 이 화면에 역 연락처가 있어요."],
    CR: [isAndroid() ? GS("Incofer CR") : AS + "1632487842", "Incofer (코스타리카철도 앱)", "산호세 주변 통근 열차예요. 앱에서 시간표와 요금을 볼 수 있어요."]
  };
  /* v848 온라인 예매로 이어 줄 기차가 없는 나라 — 2026-12 확인한 내용만 적는다 (운행이 바뀌면 여기만 고침) */
  var NO_TRAIN = "이 나라에서는 예매할 수 있는 기차를 찾지 못했어요.";
  var TRAIN_NONE = {
    PH: "필리핀 국철(PNR)은 온라인 예매가 없고 역 창구에서 표를 사요.",
    IQ: "이라크 기차는 온라인 예매가 없어 역에서 표를 사요. 운행이 자주 바뀌니 먼저 확인해 주세요.",
    ZA: "남아공 장거리 열차는 지금 운행을 멈춘 상태예요 (2027년 일부 재개 계획).",
    NP: "네팔은 남부의 짧은 노선만 있고, 확인된 온라인 예매 화면이 없어요.",
    AM: "아르메니아 기차 예매는 연결하지 않아요. 역에서 확인해 주세요.",
    MN: "몽골 기차 예매는 연결하지 않아요. 역에서 확인해 주세요.",
    PA: "파나마는 파나마시티–콜론 열차와 시내 지하철이 있지만, 확인된 온라인 예매 화면이 없어요.",
    PY: "파라과이는 엔카르나시온과 아르헨티나 포사다스를 오가는 국경 열차만 있고, 확인된 온라인 예매 화면이 없어요.",
    EC: "에콰도르는 알라우시의 관광열차(나리스 델 디아블로)만 있고 자주 멈춰요. 현지에서 운행을 확인해 주세요.",
    BO: "볼리비아는 산타크루스–푸에르토키하로 열차가 있지만, 철도 회사 사이트에서 승객 온라인 예매를 찾지 못했어요. 산타크루스 비모달 터미널에서 확인해 주세요.",
    NA: "나미비아 승객 열차는 2021년부터 멈춘 상태로 확인돼요.",
    QA: "카타르는 지하철 같은 시내 철도만 있어 예매할 기차가 없어요."
  };
  "KW BT TL BN MV GT SV HN NI BZ DO GY SR TT BS DM GU PR VI AS MP PG FJ PW SC".split(" ").forEach(function (k) { TRAIN_NONE[k] = NO_TRAIN; });
  /* 도착지만 남긴다 — "기차 예매"·"제일 빠른 기차표 예약해 주세요"처럼 도착지가 없으면 "" */
  var TD_KO = /^(고속|야간|침대|직행|왕복|편도|특실|일반실|제일|가장|빠른|싼|저렴한|첫차?|막차|차|오전|오후|아침|저녁|이번|다음|주|주말|지금|온라인(으로)?|어디서|자리|좌석|요금|가격|시간|검색|조회|구매|확인|사|사요|사나요|사고|싶어요?|하고|부탁(해|해요|드려요|합니다)?|해|주세요|세요|해요|할래요?|있(어|나|어요|나요)|찾아|에서|까지|으로|로|을|를|가는|행|타고|\d+)[?!.,]*$/;
  var TD_EN = /^(cheap(est)?|fast(est)?|next|first|last|today|tomorrow|tonight|online|please|me|my|for|time|times|schedule|timetable|price|fare|reserve|reservation|seats?|find|get|i|want|to|need|now|a|the)[?!.,]*$/i;
  function trainDest(s) {
    var t = String(s || "").split(/\s+/).filter(function (w) { return w && !TD_KO.test(w) && !TD_EN.test(w); }).join(" ");
    return t.replace(/[?!.,]+$/, "").replace(/(까지|으로|로|행|에)$/, "").trim();
  }
  function trainNote(c, rt) {
    if (TRAIN_NOTE[c] == null) return "";
    return TRAIN_NOTE[c] + (rt.from && rt.to ? "출발역(" + rt.from + ")과 도착역(" + rt.to + "), 날짜" : "출발역·도착역·날짜") + "는 열린 화면에서 직접 골라 주세요.";
  }
  /* 날짜(오늘·내일·모레·글피·N월 N일·N일)와 인원(N명·N인·어른 N) — 예매 사이트 주소에 채울 수 있는 곳(SRT)만 쓴다 */
  function trainWhen(q) {
    var s = String(q || ""), d = new Date(), y, m, dd, people = 0, w;
    d.setHours(0, 0, 0, 0);
    if (/글피/.test(s)) d.setDate(d.getDate() + 3); else if (/모레/.test(s)) d.setDate(d.getDate() + 2); else if (/내일/.test(s)) d.setDate(d.getDate() + 1);
    if ((w = s.match(/(\d{1,2})\s*월\s*(\d{1,2})\s*일/))) { m = +w[1] - 1; dd = +w[2]; y = d.getFullYear(); var t1 = new Date(y, m, dd); if (t1 < new Date(new Date().setHours(0, 0, 0, 0))) t1 = new Date(y + 1, m, dd); d = t1; }
    else if ((w = s.match(/(^|\s)(\d{1,2})\s*일(?=\s|$|에|날)/))) { var t2 = new Date(d.getFullYear(), new Date().getMonth(), +w[2]); if (t2 < new Date(new Date().setHours(0, 0, 0, 0))) t2.setMonth(t2.getMonth() + 1); d = t2; }
    if ((w = s.match(/(어른|성인|adults?)?\s*(\d{1,2})\s*(명|인|사람|adults?|people|persons?|pax)/i))) people = +w[2];
    var p2 = function (n) { return (n < 10 ? "0" : "") + n; };
    return { date: d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()), people: people > 0 && people <= 9 ? people : 1, dated: /(오늘|내일|모레|글피|\d\s*일)/.test(s) };
  }
  function trainRoute(q) {
    var t = String(q || "").replace(/(오늘|내일|모레|글피|\d{1,2}\s*월\s*\d{1,2}\s*일|(^|\s)\d{1,2}\s*일(?=\s|$)|(어른|성인)?\s*\d{1,2}\s*(명|인|사람)|\d{1,2}\s*(adults?|people|persons?|pax))/gi, " ").replace(/(srt|ktx|itx|기차|열차|코레일|고속철도?|무궁화호?|새마을호?|예매|예약|승차권|기차표|표|끊어\s*줘?|타고\s*가(자|고|줘)?|알려\s*줘?|해\s*줘?|줘|좀|시간표|편도|왕복)/gi, " ")
      .replace(/\b(train|trains|amtrak|rail(way)?|eurostar|shinkansen|tickets?|book(ing)?|buy|a|the|please|one[- ]way|return)\b/gi, " ").replace(/\s+/g, " ").trim();
    var m = t.match(/^(.*?\S)\s*에서\s+(.+?)(까지|행|가는|으로|로)?$/) || t.match(/\bfrom\s+(.+?)\s+to\s+(.+)$/i) || t.match(/^(.+?)\s+to\s+(.+)$/i) || t.match(/^(\S+)\s*(?:→|->|-|~)\s*(\S+)$/);
    if (m) return { from: m[1].trim(), to: String(m[2]).replace(/(까지|행|가는|으로|로)$/, "").trim() };
    var d = t.replace(/(까지|행|가는|으로|로)$/, "").replace(/^(to|for)\s+/i, "").trim();
    return { from: "", to: d.length >= 2 ? d : "" };
  }
  function train(q, c, raw) {
    if (SANCTIONED[c]) return { u: "", w: "기차", none: "이 지역에서는 기차 예매 연결을 제공하지 않습니다 (국제 제재 대상 지역)." };
    var pk = piiKind(raw || q, true);
    if (pk) return { u: "", w: "기차", none: pk + " 같은 개인정보가 들어 있어 열지 않았어요. 출발역·도착역만 적어 주세요. 이름·연락처·결제 정보는 예매 사이트에서 직접 입력해 주세요. (coverfo는 개인정보를 저장하지 않습니다)" };
    var rt = trainRoute(q), wh = trainWhen(q), res;
    if (c === "KR") { res = { u: "https://www.korail.com/ticket/search/general", w: "🚄 기차 예매" };   /* 2026-09-01 KTX·SRT 통합: SRT 홈페이지·앱 종료, 예매는 코레일+ 앱·korail.com */ res.train = { from: rt.from, to: rt.to, c: c, srt: /srt|수서/i.test(q), date: wh.date, people: wh.people }; return res; }
    if (TRAIN_EU[c] || TRAIN_SEA[c]) return { u: TRAIN[c] ? TRAIN[c][0] : (TRAIN_EU[c] ? "https://www.thetrainline.com/" : "https://12go.asia/en"), w: "🚄 " + (TRAIN[c] ? TRAIN[c][1] : TRAIN_EU[c] ? "Trainline" : "12Go"), train: { from: rt.from, to: rt.to, c: c, eu: !!TRAIN_EU[c], sea: !!TRAIN_SEA[c], off: TRAIN[c] || null, date: wh.date, people: wh.people }, note: trainNote(c, rt) || undefined };
    /* v28: 해외는 앱을 열지 않고 공식 사이트만 연다(입력·예매·결제는 이용자가 그 사이트에서 직접) */
    if (TRAIN[c]) { res = { u: TRAIN[c][0], w: "🚄 " + TRAIN[c][1] }; if (TRAIN_NOTE[c] != null) res.note = trainNote(c, rt); return res; }
    if (!gmapsOk(c)) return { u: "", w: "기차", none: "이 나라의 기차 예매 사이트가 등록돼 있지 않아요." };
    /* v848 도착지 칸에 "기차 예매" 같은 말이 들어가지 않게 — 도착지가 있으면 지도 대중교통, 없으면 안내만 */
    var inf = TRAIN_INFO[c], why = TRAIN_NONE[c] || "이 나라는 아직 확인된 공식 기차 예매 화면이 없어요.", to = trainDest(rt.to), fr = trainDest(rt.from);
    if (inf) return { u: inf[0], w: "🚄 " + inf[1], note: inf[2] };
    if (!to) return { u: "", w: "기차", none: why + " 가려는 곳을 함께 말하면(예: 공항까지 기차표) 구글 지도 대중교통 길찾기를 열어 드려요." };
    return { u: "https://www.google.com/maps/dir/?api=1" + (fr ? "&origin=" + E(fr) : "") + "&destination=" + E(to) + "&travelmode=transit", w: "🚌 Google Maps 대중교통", note: why + " 대신 대중교통 길찾기를 열어요." };
  }
  /* ── v850 🚌 버스 예매 1단계 — 한국 고속·시외·공항버스의 공식 화면을 연다 ──
     · 화면을 여는 것까지만: 요금·시간표를 가져오거나 예매를 대신하지 않는다 (입력·결제는 이용자가 직접)
     · 고속버스 kobus.co.kr · 시외버스 txbus.t-money.co.kr · 공항버스와 그냥 "버스"는 티머니GO(고속·시외·공항 통합 앱)
     · 판별 결과는 대중교통처럼 kind "train" 에 bus 표시를 붙인 것 — 화면 없이 바로 연다
     · 해외는 다음 단계. 지금은 영어 "bus ticket from A to B" 를 기차가 아니라 지도 대중교통으로 연다 */
  var BUS_KO = /버스(?!커|킹)/, BUS_KO_DO = /(예매|예약|끊어|끊을|끊자|(버스|승차)\s*(표|권|티켓)|티켓)/;
  var BUS_EN = /\b(bus|coach|express\s*bus|intercity\s*bus)\s+(tickets?|reservations?|booking)\b|\btickets?\s+(for|on)\s+(a\s+|the\s+)?(bus|coach)\b|\b(book|reserve)\s+(me\s+)?(a\s+|an\s+|the\s+)?((express|intercity|airport|night)\s+)?(bus|coach)\b/i;
  var BUS_NOT = /(콘서트|공연|뮤지컬|영화|호텔|숙소|펜션|모텔|리조트|맛집|식당|카페|항공|비행기|기차|열차|ktx|srt|택시|렌터카|렌트카|투어|관광\s*버스|전세|대절|대여|임대|통근|통학|버스\s*(카드|정류장|정류소|기사|요금|노선도|게임)|취소|환불|변경|분실|후기|사고|파업|보고서|메일|문자|\b(hotels?|flights?|train|taxi|tours?|charter|rent(al)?|bus\s*(stop|driver|pass|card|fare)|refund|cancel(l?ed|lation)?|reviews?)\b)/i;
  /* v851: "고속버스 알아봐 줘 · 시간표 · 자리 있어 · 서울에서 부산 고속버스" 도 공식 화면으로 (전에는 '예매·예약·표' 만 알아들어 단계 비서로 넘어갔다)
     · 고속·시외·공항·우등·프리미엄·직행·리무진 버스만. 그냥 "버스" 는 시내버스일 수 있어 날짜와 출발·도착지가 다 있을 때만 */
  var BUS_BIG = /(고속|시외|공항|우등|프리미엄|직행|리무진)\s*버스(?!\s*(터미널|정류장|정류소|커|킹))/;
  var BUS_ASK = /(알아\s*봐|알아\s*보|찾아|검색|조회|보여|확인|시간표|배차|첫\s*차|막\s*차|좌석|자리|남(았|은)|있(어|나|을까|는지)|알려|몇\s*시|요금|얼마|타고\s*(갈|가)|타려|열어)/;
  var BUS_TRIP = /(코스|일정|동선|여행\s*계획|준비물|역사(?!\s*에서)|이유|왜\s|사고|뉴스|기사|파업|창업|회사|노선도|후기|추천|비교|환불|취소|분실|두고\s*(왔|내렸)|수하물|짐\s)/;
  /* 🚌 v852 해외 22개국 버스 예매 — 공식 예매 화면을 여는 것까지만 (요금·시간표를 가져오거나 예매를 대신하지 않음)
     [주소, 이름, 한 줄 안내] · 버스 회사 공식 사이트 또는 여러 회사 표를 파는 redBus 의 그 나라 사이트 (2026-12-26 주소 확인) */
  var BUS_AB = {
    US: ["https://www.greyhound.com/", "Greyhound", "그레이하운드와 FlixBus 노선을 함께 예매해요."],
    CA: ["https://www.flixbus.ca/", "FlixBus", "캐나다와 미국을 오가는 노선이 있어요."],
    MX: ["https://www.ado.com.mx/", "ADO", "멕시코시티와 남부·동남부(칸쿤·메리다·오악사카 쪽) 노선이 중심이에요. 북부·서부는 다른 회사 버스일 수 있어요."],
    CL: ["https://www.flixbus.cl/", "FlixBus", ""],
    PE: ["https://www.redbus.pe/", "redBus", "여러 버스 회사 표를 함께 파는 예매 사이트예요."],
    CO: ["https://www.redbus.co/", "redBus", "여러 버스 회사 표를 함께 파는 예매 사이트예요."],
    JP: ["https://willer-travel.com/ko/", "WILLER", "일본 고속버스·야간버스를 한국어 화면으로 예매해요."],
    IN: ["https://www.redbus.in/", "redBus", "여러 버스 회사 표를 함께 파는 예매 사이트예요."],
    MY: ["https://www.redbus.my/", "redBus", "여러 버스 회사 표를 함께 파는 예매 사이트예요."],
    SG: ["https://www.redbus.sg/", "redBus", "싱가포르에서 말레이시아 등으로 가는 국제 버스예요. 시내버스는 예매 없이 타요."],
    ID: ["https://www.redbus.id/", "redBus", "여러 버스 회사 표를 함께 파는 예매 사이트예요."],
    KH: ["https://www.redbus.com.kh/", "redBus", "여러 버스 회사 표를 함께 파는 예매 사이트예요."],
    PH: ["https://www.victoryliner.com/", "Victory Liner", "마닐라와 루손섬 북부(바기오 쪽) 노선이에요. 인터넷에서는 일부 편만 팔아요."],
    PK: ["https://daewoo.com.pk/", "Daewoo Express", ""],
    AU: ["https://transportnsw.info/regional-bookings/", "NSW TrainLink", "뉴사우스웨일스주(시드니)와 그 주변의 장거리 버스·기차예요. 다른 주는 다른 회사 버스일 수 있어요."],
    NZ: ["https://www.intercity.co.nz/", "InterCity", ""],
    ZA: ["https://www.intercape.co.za/", "Intercape", ""],
    NA: ["https://www.intercape.co.za/", "Intercape", "나미비아 안과 남아공 등 이웃 나라로 가는 노선이에요."],
    ZM: ["https://www.intercape.co.za/", "Intercape", "리빙스턴에서 나미비아 쪽으로 가는 국제 노선이에요. 잠비아 안에서만 다니는 버스는 여기에 없을 수 있어요."],
    IL: ["https://www.egged.co.il/en/information-for-passengers/tickets-information", "Egged", "에일라트 등 좌석을 예약하는 노선 안내 화면이에요. 목록에 없는 노선은 여기서 예약할 수 없어요."],
    AE: ["https://bus.rta.ae/opentickets.html", "RTA (두바이)", "두바이와 아부다비·알아인을 잇는 시외버스예요. 다른 구간은 여기에 없을 수 있어요."],
    UA: ["https://www.flixbus.ua/", "FlixBus", "우크라이나 안과 이웃 나라로 가는 노선이에요. 운행이 자주 바뀔 수 있으니 출발 전에 꼭 다시 확인해 주세요."],
    /* v853 18개국 조사 → 17개국 연결 · 튀니지는 인터넷 예매 화면을 확인하지 못해 안내만 (2026-12-26 확인) */
    GT: ["https://ticabus.com/", "Tica Bus", "중앙아메리카 나라 사이를 오가는 국제 버스예요. 열린 화면에서 'Comprar Boleto'를 눌러 주세요. 한 나라 안에서만 다니는 버스는 여기에 없을 수 있어요."],
    SV: ["https://ticabus.com/", "Tica Bus", "중앙아메리카 나라 사이를 오가는 국제 버스예요. 열린 화면에서 'Comprar Boleto'를 눌러 주세요. 한 나라 안에서만 다니는 버스는 여기에 없을 수 있어요."],
    HN: ["https://ticabus.com/", "Tica Bus", "중앙아메리카 나라 사이를 오가는 국제 버스예요. 열린 화면에서 'Comprar Boleto'를 눌러 주세요. 한 나라 안에서만 다니는 버스는 여기에 없을 수 있어요."],
    NI: ["https://ticabus.com/", "Tica Bus", "중앙아메리카 나라 사이를 오가는 국제 버스예요. 열린 화면에서 'Comprar Boleto'를 눌러 주세요. 한 나라 안에서만 다니는 버스는 여기에 없을 수 있어요."],
    CR: ["https://ticabus.com/", "Tica Bus", "중앙아메리카 나라 사이를 오가는 국제 버스예요. 열린 화면에서 'Comprar Boleto'를 눌러 주세요. 한 나라 안에서만 다니는 버스는 여기에 없을 수 있어요."],
    PA: ["https://ticabus.com/", "Tica Bus", "중앙아메리카 나라 사이를 오가는 국제 버스예요. 열린 화면에서 'Comprar Boleto'를 눌러 주세요. 한 나라 안에서만 다니는 버스는 여기에 없을 수 있어요."],
    TW: ["https://booking.ubus.com.tw/", "統聯客運 (UBus)", "대만 고속버스 회사 한 곳(유버스)의 중국어 예매 화면이에요. 다른 회사 노선은 여기에 없을 수 있어요."],
    HK: ["https://i.hzmbus.com/", "HZMBus (강주아오 대교 버스)", "홍콩에서 마카오·주하이로 가는 버스예요. 위쪽에서 English를 고를 수 있어요. 홍콩 시내버스는 예매 없이 타요."],
    MN: ["https://eticket.transdep.mn/?language=en", "몽골 도로교통센터", "몽골 시외·장거리 버스를 영어 화면에서 예매해요."],
    NP: ["https://bussewa.com.np/", "BusSewa", "네팔 여러 버스 회사 표를 함께 파는 예매 사이트예요."],
    LA: ["https://12go.asia/en/travel/laos", "12Go", "라오스 버스·기차 표를 파는 예매 사이트예요. 버스(Bus)인지 확인하고 골라 주세요."],
    AR: ["https://www.centraldepasajes.com.ar/", "Central de Pasajes", "여러 버스 회사의 장거리 표를 함께 파는 예매 사이트예요."],
    UY: ["https://www.urubus.com.uy/es/", "URUBUS", "여러 버스 회사 표를 함께 파는 예매 사이트예요."],
    PY: ["https://www.nsa.com.py/", "NSA", "파라과이 버스 회사 한 곳(NSA)의 예매 화면이에요. 다른 회사 노선은 여기에 없을 수 있어요."],
    BO: ["https://www.ticketsbolivia.com/", "Tickets Bolivia", "여러 버스 회사 표를 함께 파는 예매 사이트예요."],
    EC: ["https://www.vamospasajes.com/", "Vamos", "에콰도르 시외버스 예매 사이트예요. 결제는 WhatsApp으로 이어질 수 있어요."],
    DO: ["https://caribetours.com.do/", "Caribe Tours", "도미니카공화국 버스 회사 한 곳의 화면이에요. 조금 내려가면 'Reservas tu viaje' 칸이 있어요."],
    TN: ["", "", "튀니지 시외버스(SNTRI)는 인터넷 예매 화면을 확인하지 못해 연결하지 않았어요. 표는 버스 터미널 매표소에서 사 주세요."]
  };
  /* 그 나라 말로 쓴 버스표 (위 나라에서만 본다 — 다른 나라는 전과 같음) */
  var BUS_L = /((boletos?|pasajes?|billetes?|tiquetes?|reserv\w*)\s+(de|en|para)\s+(el\s+|un\s+)?((auto|[oó]mni)?b[uú]s(es)?|cami[oó]n(es)?|micro|colectivo|guagua)(?![a-zà-ÿ])|\b(tiket|karcis)\s+(bus|bis|bas)\b|(高速|夜行|長距離)?バス(の)?.{0,8}(予約|チケット|切符|乗車券)|\bbillets?\s+(de\s+|d')?(auto)?(bus|car)\b|(巴士|大巴|客運|客运).{0,6}(訂票|订票|預訂|预订)|(巴士|大巴|长途车|長途車|客运|客運)\s*(票|车票|車票)|(预订|預訂|订|訂|买|買).{0,6}(巴士|大巴)|(квит|білет|билет)\S*\s+(на\s+)?автобус|автобус\S*\s+(квит|білет|билет|тасалбар)|כרטיס\S*\s+(ל)?אוטובוס|(تذكرة|تذاكر)\s+(ال)?(حافلة|حافلات|باص)|बस\s*(की\s*)?टिकट|بس\s*(کا|کی|کے)?\s*ٹکٹ|ປີ້\s*ລົດ\s*(ເມ|ໂດຍສານ)|សំបុត្រ\s*(ឡានក្រុង|រថយន្តក្រុង))/i;
  var BUS_L_NOT = /(hotel|concierto|avi[oó]n|vuelo|tren\b|kereta|pesawat|reembols|cancel|devoluci|refund|キャンセル|払い戻し|バスケ|バスツアー|観光バス|バスタオル|退票|取消|возврат|поверн|скасув)/i;
  var BUS_EN2 = /\b(bus|coach)(es)?\s+(tickets?\s+)?from\s+\S.*\s+to\s+\S|\b(intercity|long[- ]distance|express|night|overnight)\s+(bus|coach)(es)?\b/i;
  var BUS_EN2_NOT = /(\b(how\s+(long|far)|duration|driver|jobs?|crash|accident|news|history|station|terminal|stop)\b)/i;
  var BUS_AIR = /공항\s*버스|\bairport\s+(bus|coach)/i;
  function isBusAbroad(q, c) {   /* 위 나라에서만 넓게 알아듣는다 */
    if (!BUS_AB[c]) return false;
    if (BUS_AIR.test(q) && c !== "JP") return false;   /* 공항버스는 장거리 버스 회사가 아닌 곳이 많다 → 전과 같게 */
    if (isBus(q)) return true;
    if (BUS_L.test(q)) return !BUS_L_NOT.test(q);
    return BUS_EN2.test(q) && !BUS_EN2_NOT.test(q) && !BUS_NOT.test(q);
  }
  function isBus(q) {
    q = String(q || ""); if (BUS_EN.test(q)) return !BUS_NOT.test(q);
    if (!BUS_KO.test(q)) return false;
    if (BUS_NOT.test(BUS_BIG.test(q) ? q.replace(/버스\s*요금/g, "버스") : q)) return false;
    if (BUS_KO_DO.test(q)) return true;
    if (BUS_TRIP.test(q)) return false;
    var big = BUS_BIG.test(q), wh = busWhere(q);
    if (big) return BUS_ASK.test(q) || !!(wh.from && wh.to) || /^\s*\S*\s*버스\s*[.!?]*\s*$/.test(q);
    return BUS_ASK.test(q) && !!(wh.from && wh.to) && /(오늘|내일|모레|주말|\d{1,2}\s*월|\d{1,2}\s*일)/.test(q);
  }
  /* 말한 날짜·시각을 그대로 보여 준다 (주소에 채우는 공개 방법은 없음) */
  function busWhen(q) {
    var m = String(q || "").match(/(오늘|내일|모레|글피|\d{1,2}\s*월\s*\d{1,2}\s*일|(^|\s)\d{1,2}\s*일(?=\s|$))/), t = String(q || "").match(/((오전|오후|아침|저녁|밤|새벽)\s*)?\d{1,2}\s*시(\s*반|\s*\d{1,2}\s*분)?/);
    return [m ? m[0].trim() : "", t ? t[0].trim() : ""].filter(Boolean).join(" ");
  }
  /* 영어 "ticket" 은 독일어 기차 낱말이기도 해서 공연·배·버스표까지 기차로 열렸다 → 기차가 아닌 표면 기차로 보지 않는다 */
  var TICKET_OTHER = /\b(bus(es)?|coach|ferry|ferries|boat|ship|cruise|concerts?|movies?|cinema|theat(er|re)|musical|museum|zoo|aquarium|festival|shows?|events?|games?|match(es)?|football|soccer|baseball|basketball|theme\s*park|amusement\s*park|disney(land)?|lottery|parking|speeding)\b/i;
  function notTrainTicket(q) { return /\btickets?\b/i.test(q) && TICKET_OTHER.test(q) && !/\b(train|rail(way)?|amtrak|eurostar|shinkansen|zug|bahn|ice|fahrkarte)\b/i.test(q); }
  function busWhere(q) {
    var t = String(q || "").replace(/(고속|시외|공항|직행|심야|우등|프리미엄|리무진)?\s*버스\s*(표|티켓|승차권)?/g, " ").replace(/(티켓|승차권)/g, " ").replace(/\b(express|intercity|airport|night)?\s*(bus|coach)(es)?\b/gi, " ").replace(/\b(reservations?|reserve|an)\b/gi, " ")
      .replace(/((오전|오후|아침|저녁|밤|새벽)\s*)?\d{1,2}\s*시(\s*반|\s*\d{1,2}\s*분)?(에|쯤|경|출발)?(?=\s|$)/g, " ").replace(/(알아\s*봐|알아\s*보|찾아\s*봐?|검색|조회|보여|확인|시간표|배차|첫\s*차|막\s*차|좌석|자리|남(았|은)\S*|있(어|나|을까|는지)\S*|몇\s*시\S*|요금|얼마\S*|열어|주세요|싶어요?)/g, " ").replace(/\s+/g, " ").trim();
    var rt = trainRoute(t); return { from: trainDest(rt.from), to: trainDest(rt.to) };
  }
  function bus(q, c, wh) {
    if (SANCTIONED[c]) return { u: "", w: "버스", none: "이 지역에서는 버스 예매 연결을 제공하지 않습니다 (국제 제재 대상 지역)." };
    var pk = piiKind(q, true);
    if (pk) return { u: "", w: "버스", none: pk + " 같은 개인정보가 들어 있어 열지 않았어요. 출발지·도착지만 적어 주세요. 이름·연락처·결제 정보는 예매 화면에서 직접 입력해 주세요. (coverfo는 개인정보를 저장하지 않습니다)" };
    wh = wh || busWhere(q);
    if (BUS_AB[c] && (c === "JP" || !BUS_AIR.test(q))) {
      if (!BUS_AB[c][0]) return wh.to && !BUS_L.test(q) ? { u: "https://www.google.com/maps/dir/?api=1" + (wh.from ? "&origin=" + E(wh.from) : "") + "&destination=" + E(wh.to) + "&travelmode=transit", w: "🚌 Google Maps 대중교통", note: BUS_AB[c][2] } : { u: "", w: "버스", none: BUS_AB[c][2] + " '버스로 ○○ 가는 길'이라고 말하면 지도로 찾아 드려요." };
      var ab = BUS_AB[c], ko = KO.test(q), lt = /[a-z]/i.test(q) && !BUS_L.test(q), aw = busWhen(q);
      return { u: ab[0], w: "🚌 " + ab[1] + " 버스 예매", note: (ab[2] ? ab[2] + " " : "") + ((ko || lt) && wh.from && wh.to ? "출발지(" + wh.from + ")와 도착지(" + wh.to + "), 날짜" : "출발지·도착지·날짜") + (aw ? "(" + aw + ")" : "") + "는 열린 화면에서 직접 골라 주세요. 찾는 노선이 없을 수 있어요 — 그때는 '버스로 ○○ 가는 길'이라고 말하면 지도로 찾아 드려요." };
    }
    if (c !== "KR") return { u: "https://www.google.com/maps/dir/?api=1" + (wh.from ? "&origin=" + E(wh.from) : "") + "&destination=" + E(wh.to) + "&travelmode=transit", w: "🚌 Google Maps 대중교통", note: BUS_AB[c] ? "공항버스는 예매 연결이 없어 대중교통 길찾기를 열어요." : "이 나라는 버스 예매 연결이 없어 대중교통 길찾기를 열어요." };
    var when = busWhen(q), pickIt = (wh.from && wh.to ? "출발지(" + wh.from + ")와 도착지(" + wh.to + "), 날짜" : "출발지·도착지·날짜") + (when ? "(" + when + ")" : "") + "는 열린 화면에서 직접 골라 주세요.";
    if (/(시외|직행)/.test(q) || /\bintercity\b/i.test(q)) return { u: "https://txbus.t-money.co.kr/", w: "🚌 시외버스 예매 (티머니)", note: pickIt + " 찾는 노선이 없으면 버스타고(bustago.or.kr)에 있을 수 있어요." };
    if (/(고속|우등|프리미엄)/.test(q) || /\bexpress\b/i.test(q)) return { u: "https://www.kobus.co.kr/", w: "🚌 고속버스 예매 (코버스)", note: pickIt + " 찾는 노선이 없으면 시외버스일 수 있어요 — '시외버스 예매'라고 말해 주세요." };
    if (isIOS() || isAndroid()) return { u: isIOS() ? "https://apps.apple.com/kr/app/id1483433931" : GS("티머니GO"), w: "🚌 티머니GO", note: "고속·시외·공항버스를 함께 예매하는 앱이에요. 스토어에서 '열기'를 눌러 주세요. " + pickIt };
    return { u: "https://www.kobus.co.kr/", w: "🚌 고속버스 예매 (코버스)", note: pickIt + " 시외버스는 '시외버스 예매'라고 말해 주세요. 공항버스는 티머니GO 앱에서 예약해요." };
  }
  /* ── 항공권(v18): 항공권 화면(cf-flight)에서 검색 사이트를 고른다 (전에는 규칙이 없어 채팅으로 넘어갔음) ──
     · 네이버 항공권(한국): flight.naver.com/flights/{international|domestic}/출발-도착-YYYYMMDD[/도착-출발-YYYYMMDD]?adult=N&fareType=Y|YC (네이버가 쓰는 공개 주소 형식)
     · Expedia: /go/flight/search/{oneway|roundtrip}/시작일/종료일?load=1&FromAirport&ToAirport&NumAdult (Expedia Group 공식 deeplink 문서)
     · Skyscanner: /transport/flights/출발/도착/YYMMDD[/YYMMDD]/?adultsv2=N · Google 항공편: travel/flights?q=문장 — 널리 쓰이는 공개 형식(폰 확인 필요)
     · 제휴(나중에): Secret SKYSCANNER_AFF_LINK·EXPEDIA_AFF_LINK ({url} 규칙). 예약·결제·여권·생년월일·카드 입력은 각 사이트에서 직접(coverfo 는 예약 정보 PNR 포함 아무것도 저장 안 함).
     · 제재국·개인정보(여권·전화·이메일·카드 등)는 번역기로 보내기 전에 막는다. */
  var IATA = { "서울": "SEL", "인천": "ICN", "김포": "GMP", "제주": "CJU", "제주도": "CJU", "부산": "PUS", "김해": "PUS", "대구": "TAE", "광주": "KWJ", "청주": "CJJ", "여수": "RSU", "울산": "USN", "포항": "KPO", "양양": "YNY", "무안": "MWX", "군산": "KUV", "원주": "WJU", "사천": "HIN", "진주": "HIN",
    "도쿄": "TYO", "동경": "TYO", "나리타": "NRT", "하네다": "HND", "오사카": "OSA", "간사이": "KIX", "후쿠오카": "FUK", "삿포로": "CTS", "오키나와": "OKA", "나고야": "NGO", "교토": "OSA", "마쓰야마": "MYJ", "구마모토": "KMJ",
    "베이징": "BJS", "북경": "BJS", "상하이": "SHA", "상해": "SHA", "칭다오": "TAO", "청도": "TAO", "홍콩": "HKG", "마카오": "MFM", "타이베이": "TPE", "대만": "TPE", "가오슝": "KHH",
    "방콕": "BKK", "치앙마이": "CNX", "푸켓": "HKT", "다낭": "DAD", "하노이": "HAN", "호치민": "SGN", "나트랑": "CXR", "냐짱": "CXR", "푸꾸옥": "PQC", "달랏": "DLI", "세부": "CEB", "마닐라": "MNL", "보라카이": "KLO", "보홀": "TAG", "클락": "CRK",
    "싱가포르": "SIN", "쿠알라룸푸르": "KUL", "코타키나발루": "BKI", "발리": "DPS", "자카르타": "JKT", "비엔티안": "VTE", "프놈펜": "PNH", "씨엠립": "SAI", "울란바토르": "UBN",
    "뉴욕": "NYC", "로스앤젤레스": "LAX", "엘에이": "LAX", "샌프란시스코": "SFO", "시애틀": "SEA", "하와이": "HNL", "호놀룰루": "HNL", "괌": "GUM", "사이판": "SPN", "라스베이거스": "LAS", "시카고": "CHI", "워싱턴": "WAS", "보스턴": "BOS", "애틀랜타": "ATL", "댈러스": "DFW", "밴쿠버": "YVR", "토론토": "YTO",
    "런던": "LON", "파리": "PAR", "로마": "ROM", "프랑크푸르트": "FRA", "바르셀로나": "BCN", "마드리드": "MAD", "이스탄불": "IST", "암스테르담": "AMS", "프라하": "PRG", "취리히": "ZRH", "뮌헨": "MUC", "베를린": "BER", "밀라노": "MIL", "비엔나": "VIE", "빈": "VIE",
    "시드니": "SYD", "멜버른": "MEL", "브리즈번": "BNE", "오클랜드": "AKL", "두바이": "DXB", "델리": "DEL", "뭄바이": "BOM",
    "seoul": "SEL", "incheon": "ICN", "gimpo": "GMP", "jeju": "CJU", "busan": "PUS", "tokyo": "TYO", "osaka": "OSA", "fukuoka": "FUK", "sapporo": "CTS", "okinawa": "OKA", "beijing": "BJS", "shanghai": "SHA", "hong kong": "HKG", "taipei": "TPE",
    "bangkok": "BKK", "chiang mai": "CNX", "phuket": "HKT", "da nang": "DAD", "danang": "DAD", "hanoi": "HAN", "ho chi minh": "SGN", "saigon": "SGN", "cebu": "CEB", "manila": "MNL", "singapore": "SIN", "kuala lumpur": "KUL", "bali": "DPS", "jakarta": "JKT",
    "new york": "NYC", "nyc": "NYC", "los angeles": "LAX", "la": "LAX", "san francisco": "SFO", "seattle": "SEA", "honolulu": "HNL", "hawaii": "HNL", "guam": "GUM", "las vegas": "LAS", "chicago": "CHI", "washington": "WAS", "boston": "BOS", "atlanta": "ATL", "dallas": "DFW", "miami": "MIA", "orlando": "MCO", "vancouver": "YVR", "toronto": "YTO",
    "london": "LON", "paris": "PAR", "rome": "ROM", "frankfurt": "FRA", "barcelona": "BCN", "madrid": "MAD", "istanbul": "IST", "amsterdam": "AMS", "prague": "PRG", "zurich": "ZRH", "munich": "MUC", "berlin": "BER", "milan": "MIL", "vienna": "VIE",
    "sydney": "SYD", "melbourne": "MEL", "brisbane": "BNE", "auckland": "AKL", "dubai": "DXB", "delhi": "DEL", "mumbai": "BOM" };
  var KR_AIR = { SEL: 1, ICN: 1, GMP: 1, CJU: 1, PUS: 1, TAE: 1, KWJ: 1, CJJ: 1, RSU: 1, USN: 1, KPO: 1, YNY: 1, MWX: 1, KUV: 1, WJU: 1, HIN: 1 };
  function iata(name) {
    var n = String(name || "").trim(), l = n.toLowerCase().replace(/\s+/g, " ");
    if (/^[A-Z]{3}$/.test(n)) return n;
    if (IATA[l]) return IATA[l];
    var k = l.replace(/(국제)?공항$|\s*airport$|도$|시$/, "").trim();
    if (IATA[k]) return IATA[k];
    /* v422 말로 할 때 받아쓰기가 낱말을 더 붙이면("오사카 운영") 도시를 못 찾아 빈 검색 → 익스피디아 앱이 예전 검색(런던)을 보여 줬음.
       → 낱말마다 다시 찾아 처음 맞는 도시를 쓴다 (예: "오사카 운영" → OSA) */
    var ws = l.split(" ");
    for (var i = 0; i < ws.length; i++) {
      var w = ws[i].replace(/(국제)?공항$|airport$|(으로|로|까지|행|에서|에)$/, ""), w2 = w.replace(/도$|시$/, "");
      if (IATA[w]) return IATA[w]; if (IATA[w2]) return IATA[w2];
    }
    return "";
  }
  function flightDates(q) {
    var s = String(q || ""), out = [], now = new Date(); now.setHours(0, 0, 0, 0);
    var p2 = function (n) { return (n < 10 ? "0" : "") + n; }, fmt = function (d) { return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()); };
    var add = function (n) { var d = new Date(now); d.setDate(d.getDate() + n); out.push(fmt(d)); };
    var MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
    s = s.replace(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*(\d{1,2})\b/gi, function (x, mo, d) { return MON[mo.toLowerCase()] + "/" + d; });
    var re = /(오늘|내일|모레|글피|(\d{1,2})\s*월\s*(\d{1,2})\s*일|(\d{1,2})\s*\/\s*(\d{1,2}))/g, m;
    while ((m = re.exec(s)) && out.length < 2) {
      if (m[1] === "오늘") add(0); else if (m[1] === "내일") add(1); else if (m[1] === "모레") add(2); else if (m[1] === "글피") add(3);
      else { var mo = +(m[2] || m[4]) - 1, da = +(m[3] || m[5]), d = new Date(now.getFullYear(), mo, da); if (d < now) d.setFullYear(d.getFullYear() + 1); if (d.getMonth() === mo) out.push(fmt(d)); }
    }
    var nights = s.match(/(\d{1,2})\s*박/);
    if (out.length === 1 && nights) { var r = new Date(out[0] + "T00:00:00"); r.setDate(r.getDate() + +nights[1]); out.push(fmt(r)); }
    var guessed = false;
    if (!out.length) { add(7); guessed = true; }   /* "다음주" 등 날짜가 정확하지 않으면 일주일 뒤로 채우고 화면에 "날짜는 사이트에서 확인" 표시 */
    if (out.length === 2 && out[1] < out[0]) out.pop();
    var ppl = s.match(/(어른|성인|adults?)?\s*(\d{1,2})\s*(명|인|사람|adults?|people|persons?|pax)/i);
    return { dep: out[0], ret: out[1] || "", guessed: guessed, adults: ppl && +ppl[2] > 0 && +ppl[2] <= 9 ? +ppl[2] : 1, round: !!out[1] || /왕복|round\s*trip|return/i.test(s) };
  }
  function flightRoute(q) {
    var t = String(q || "").replace(TRIP_RE, " ").replace(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*\d{1,2}\b/gi, " ").replace(/(다음\s*주(말)?|이번\s*주(말)?|다음\s*달|주말|오늘|내일|모레|글피|\d{1,2}\s*월\s*\d{1,2}\s*일|\d{1,2}\s*\/\s*\d{1,2}|\d{1,2}\s*박(\s*\d{1,2}\s*일)?|(어른|성인)?\s*\d{1,2}\s*(명|인|사람)|\d{1,2}\s*(adults?|people|persons?|pax))/gi, " ")
      .replace(/(항공권|비행기\s*(표|티켓|편)?|항공편|비행편|항공|예약|예매|최저가|가장\s*싼|싼|저렴한|편도|왕복|끊어\s*줘?|알아\s*봐\s*줘?|찾아\s*줘?|알려\s*줘?|해\s*줘?|줘|좀|타고|가는|가고\s*싶어|값|요금)/g, " ")
      .replace(/\b(cheap(est)?|flights?|airfare|plane|air|tickets?|book(ing)?|a|the|please|one[- ]way|round[- ]?trip|return|find|me|search|for|fly)\b/gi, " ").replace(/(^|\s)(부터|까지|에|에서부터)(?=\s|$)/g, " ").replace(/\s+/g, " ").trim();
    var m = t.match(/^(.*?\S)\s*에서\s+(.+?)(까지|행|으로|로)?$/) || t.match(/^from\s+(.+?)\s+to\s+(.+)$/i) || t.match(/^(.+?)\s+to\s+(.+)$/i) || t.match(/^(\S+)\s*(?:→|->|-|~)\s*(\S+)$/);
    if (m) return { from: m[1].trim(), to: String(m[2]).replace(/(까지|행|으로|로)$/, "").trim() };
    var d = t.replace(/(까지|행|으로|로)$/, "").replace(/^(to|from)\s+/i, "").trim();
    return { from: "", to: d };
  }
  function flight(q, c, raw) {
    if (SANCTIONED[c]) return { u: "", w: "항공권", none: "이 지역에서는 항공권 연결을 제공하지 않습니다 (국제 제재 대상 지역)." };
    var pk = piiKind(raw || q, true);
    if (pk) return { u: "", w: "항공권", none: pk + " 같은 개인정보가 들어 있어 열지 않았어요. 출발·도착 도시만 적어 주세요. 여권·연락처·결제 정보는 예약 사이트에서 직접 입력해 주세요. (coverfo는 개인정보를 저장하지 않습니다)" };
    var rt = flightRoute(q), dt = flightDates(q), to = iata(rt.to), fr = iata(rt.from);
    if (!fr && c === "KR") fr = KR_AIR[to] ? "GMP" : "ICN";   /* 출발지를 안 말하면 한국은 국내선=김포, 국제선=인천 */
    if (fr === "SEL" && to && !KR_AIR[to]) fr = "ICN"; if (to === "SEL" && fr && !KR_AIR[fr]) to = "ICN";
    if (fr === "SEL" && KR_AIR[to]) fr = "GMP"; if (to === "SEL" && KR_AIR[fr]) to = "GMP";
    var info = { from: rt.from, to: rt.to, fc: fr, tc: to, dep: dt.dep, ret: dt.round ? dt.ret : "", guessed: dt.guessed, adults: dt.adults, c: c, dom: !!(KR_AIR[fr] && KR_AIR[to]) };
    return { u: tripFlight(info), w: "✈️ 익스피디아 항공권", flight: info };   /* v36: 항공권은 Trip.com 한 곳만 */
  }
  /* ── 날씨(v19): 한국은 날씨 화면(cf-weather: 기상청 날씨누리·Google — v855 네이버 날씨 뺌), 그 밖의 나라는 Google 날씨 검색을 바로 연다 ──
     · 공개 검색 주소만 연다(크롤링 없음). 지역 이름만 검색어로 쓰고 저장하지 않는다. 위치(GPS)는 받지 않는다 — 지역을 안 말하면 각 서비스가 직접 판단.
     · 제재국·개인정보는 다른 기능과 같이 먼저 막는다. */
  function weatherInfo(q) {
    var s = String(q || ""), when = /모레/.test(s) ? "모레" : /내일|tomorrow/i.test(s) ? "내일" : /주말|weekend/i.test(s) ? "주말" : /이번\s*주|this\s*week|주간/i.test(s) ? "이번 주" : "";
    var place = s.replace(/(날씨|기온|일기\s*예보|강수(량|확률)?|초?미세\s*먼지|자외선|체감\s*온도|비|눈|우산|와\?*|올까\?*|오나\?*|올래\?*|소식|챙겨야\s*(해|돼|할까)\?*|필요해\?*|가져가야\s*(해|돼|할까)?\?*|어때\?*|어떄|알려\s*줘?|좀|해\s*줘?|오늘|내일|모레|주말|이번\s*주|주간|지금|현재|\?)/g, " ")
      .replace(/\b(weather|forecast|temperature|will|it|rain|raining|is|in|for|the|today|tomorrow|weekend|this|week|what's|whats|how's|hows|what|how|now)\b/gi, " ")
      .replace(/(^|\s)(의|에|은|는|도)(?=\s|$)/g, " ").replace(/(\S{2,})(의|에서|에)(?=\s|$)/g, "$1").replace(/\s+/g, " ").trim();
    return { place: place, when: when, dust: /미세\s*먼지/.test(s) };
  }
  /* 기상청 날씨누리 예보 화면. 시·도를 말하면 그 지역 예보(화면의 지역 칸이 쓰는 번호) · 동네는 화면의 돋보기에서 고른다 (2026-12-26 주소 확인) */
  function hereArea() { try { return (window.cfHere && window.cfHere.area && window.cfHere.area()) || ""; } catch (e) { return ""; } }
  function kma(place) {
    var p = String(place || ""), M = [[/제주|서귀포/, 184], [/부산|울산|경남|경상남도|창원|김해|거제|통영|진주/, 159], [/대구|경북|경상북도|경주|포항|안동|구미/, 143], [/전남|전라남도|여수|순천|목포|광주(?!시)/, 156], [/전북|전라북도|전주|군산|익산/, 146], [/대전|세종|충남|충청남도|천안|아산|공주/, 133], [/충북|충청북도|청주|충주|제천/, 131], [/강원|강릉|속초|춘천|원주|동해|평창/, 105], [/서울|인천|경기|수원|성남|고양|용인|부천/, 109]], id = "";
    for (var i = 0; i < M.length; i++) if (M[i][0].test(p)) { id = M[i][1]; break; }
    /* v856 지역을 말하지 않았으면 지금 위치(동의한 경우 · 폰 안에서만 계산)의 지역 예보 */
    if (!id && !p.replace(/현재\s*위치|내\s*위치|지금|여기|이곳|오늘|내일|모레|글피|이번\s*주|다음\s*주|주말|아침|저녁|밤|오전|오후|날씨|예보|기온|[\s·,.]/g, "")) id = hereArea();
    return "https://www.weather.go.kr/w/forecast/overall/short-term.do" + (id ? "?stnId=" + id : "");
  }
  function weather(q, c, raw) {
    if (SANCTIONED[c]) return { u: "", w: "날씨", none: "이 지역에서는 날씨 연결을 제공하지 않습니다 (국제 제재 대상 지역)." };
    var pk = piiKind(raw || q, true);
    if (pk) return { u: "", w: "날씨", none: pk + " 같은 개인정보가 들어 있어 열지 않았어요. 지역 이름만 적어 주세요. (coverfo는 개인정보를 저장하지 않습니다)" };
    var wi = weatherInfo(q);
    if (c === "KR") return { u: wi.dust ? "https://www.airkorea.or.kr/" : kma(wi.place), w: wi.dust ? "😷 에어코리아 (미세먼지)" : "🌤 기상청 날씨", weather: { place: wi.place, when: wi.when, dust: wi.dust, c: c } };   /* v855 네이버 날씨 → 기상청 날씨누리 */
    if (c === "CN") return { u: "", w: "날씨", none: "중국은 구글이 막혀 있어 휴대폰 날씨 앱을 써 주세요." };
    return { u: "https://www.google.com/search?q=" + E("weather " + (wi.place || "") + (wi.when === "내일" ? " tomorrow" : wi.when === "주말" ? " weekend" : "")), w: "🌤 Google 날씨" };
  }
  /* ── 중고거래(v20): 중고 화면(cf-used)에서 여러 중고 앱을 같은 검색어로 비교 ──
     · 한국: 당근(daangn.com/kr/buy-sell/?search=) · 번개장터(m.bunjang.co.kr/search/products?q=) · 중고나라(web.joongna.com/search/검색어) — 각 사이트가 쓰는 공개 검색 주소.
     · 해외: eBay 검색(_nkw). 제휴는 Secret EBAY_AFF_LINK({url} 규칙, eBay Partner Network)을 넣었을 때만.
     · 거래·채팅·결제는 각 앱에서 직접(coverfo 는 중개하지 않음). 전화·계좌·주소 등 개인정보와 제재국은 먼저 막는다. */
  var EBAY = { US: "www.ebay.com", GB: "www.ebay.co.uk", DE: "www.ebay.de", FR: "www.ebay.fr", IT: "www.ebay.it", ES: "www.ebay.es", CA: "www.ebay.ca", AU: "www.ebay.com.au", AT: "www.ebay.at", CH: "www.ebay.ch", BE: "www.befr.ebay.be", NL: "www.ebay.nl", IE: "www.ebay.ie", PL: "www.ebay.pl", SG: "www.ebay.com.sg", MY: "www.ebay.com.my", PH: "www.ebay.ph", HK: "www.ebay.com.hk" };
  function usedItem(q) {
    return String(q || "").replace(/(중고\s*나라|중고\s*거래|중고\s*(로|를|를로)?|당근\s*마켓|당근\s*(에서|에|으로)|번개\s*장터(에서)?|번장(에서)?|리퍼\s*(제품|폰|상품)?|매물|싸게|저렴하게|사고\s*싶어|살래|찾아\s*줘?|알아\s*봐\s*줘?|있어\??|있나\??|구해\s*줘?|검색\s*해?\s*줘?|보여\s*줘?|알려\s*줘?|좀|해\s*줘?|줘)/g, " ")
      .replace(/\b(used|second[- ]?hand|pre[- ]?owned|refurbished|buy|find|search|for|a|an|the|cheap|me|please|on|ebay)\b/gi, " ").replace(/\s+/g, " ").trim();
  }
  function used(q, c, raw) {
    if (SANCTIONED[c]) return { u: "", w: "중고", none: "이 지역에서는 중고거래 연결을 제공하지 않습니다 (국제 제재 대상 지역)." };
    var pk = piiKind(raw || q);
    if (pk) return { u: "", w: "중고", none: pk + " 같은 개인정보가 들어 있어 열지 않았어요. 물건 이름만 적어 주세요. 연락처·계좌·주소는 거래 앱에서 직접 주고받으세요. (coverfo는 개인정보를 저장하지 않습니다)" };
    var it = usedItem(q);
    if (c === "KR") return { u: "https://www.daangn.com/kr/buy-sell/?search=" + E(it), w: "🥕 중고거래", used: { item: it, c: c } };
    if (EBAY[c]) return { u: "https://" + EBAY[c] + "/sch/i.html?_nkw=" + E(it), w: "🛒 eBay", used: { item: it, c: c, ebay: EBAY[c] } };
    if (c === "CN") return { u: "", w: "중고", none: "중국은 이 기능의 공개 연결 주소가 없어요. 현지 중고 앱에서 직접 찾아 주세요." };
    return { u: "https://www.google.com/search?q=" + E("used " + it), w: "🔎 Google 중고 검색" };
  }
  /* ── 렌터카(v21): 렌터카 화면(cf-rental) ──
     · 한국: 쏘카 앱(안드로이드 socar.Socar · 아이폰 App Store id515173864) · 네이버 '지역 렌터카' 검색 · Expedia 렌터카.
     · 해외: Expedia 렌터카(/go/car/search/Airport/시작일/종료일?PickUpLoc=공항코드 — Expedia Group 공식 deeplink 문서) · Google 검색.
     · 제휴: Expedia 는 항공권과 같은 Secret EXPEDIA_AFF_LINK({url} 규칙). 예약·결제·면허·여권 입력은 각 사이트에서 직접. 제재국·개인정보는 먼저 막는다. */
  function rental(q, c, raw) {
    if (SANCTIONED[c]) return { u: "", w: "렌터카", none: "이 지역에서는 렌터카 연결을 제공하지 않습니다 (국제 제재 대상 지역)." };
    var pk = piiKind(raw || q, true);
    if (pk) return { u: "", w: "렌터카", none: pk + " 같은 개인정보가 들어 있어 열지 않았어요. 지역·날짜만 적어 주세요. 면허·연락처·결제 정보는 예약 사이트에서 직접 입력해 주세요. (coverfo는 개인정보를 저장하지 않습니다)" };
    var s = String(q || ""), dt = flightDates(s), guessRet = false;
    var days = s.match(/부터\s*(\d{1,2})\s*일(간|동안)?/) || s.match(/(\d{1,2})\s*일\s*(간|동안)/) || s.match(/\bfor\s+(\d{1,2})\s+days?\b/i);
    var dep = dt.dep, ret = dt.ret;
    if (!ret) { var r0 = new Date(dep + "T00:00:00"); r0.setDate(r0.getDate() + (days ? +days[1] : 3)); var p2 = function (n) { return (n < 10 ? "0" : "") + n; }; ret = r0.getFullYear() + "-" + p2(r0.getMonth() + 1) + "-" + p2(r0.getDate()); guessRet = !days; }
    var place = s.replace(TRIP_RE, " ").replace(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*\d{1,2}\b/gi, " ")
      .replace(/(렌터카|렌트카|랜터카|랜트카|렌트\s*카|차\s*렌트|차량\s*(렌트|대여)|자동차\s*대여|쏘카|그린카|카\s*셰어링|다음\s*주(말)?|이번\s*주(말)?|주말|오늘|내일|모레|글피|\d{1,2}\s*월\s*\d{1,2}\s*일|\d{1,2}\s*\/\s*\d{1,2}|부터|까지|\d{1,2}\s*일\s*(간|동안)?|\d{1,2}\s*박|예약|빌려\s*줘?|빌리고\s*싶어|찾아\s*줘?|알아\s*봐\s*줘?|알려\s*줘?|싼|저렴한|최저가|해\s*줘?|줘|좀)/g, " ")
      .replace(/\b(car|rental|rent|hire|a|in|at|for|from|to|the|cheap|please|find|me|days?|\d+)\b/gi, " ").replace(/(\S{2,})(에서|에)(?=\s|$)/g, "$1").replace(/\s+/g, " ").trim();
    var code = iata(place);
    var info = { place: place, code: code, dep: dep, ret: ret, guessed: dt.guessed, guessRet: guessRet, c: c };
    return { u: tripCar(info), w: "🚗 익스피디아 렌터카", rental: info };   /* v36: 렌터카는 Trip.com 한 곳만 */
  }
  /* ── 배달(v13) ──
     · 한국: 배민·쿠팡이츠·요기요·네이버지도 '근처 ○○ 배달' 화면(cf-dlv). 한국 배달 앱은 검색어를 받는 공개 주소가 없어 앱을 열고 메뉴 이름을 복사해 둔다.
       (2026-10-06 폰 실측: 요기요 웹=메뉴 목록 / 배민·쿠팡이츠 웹=앱 설치 안내 / 네이버지도=근처 가게 목록)
     · 미국·캐나다·호주: DoorDash 검색(목록 실측)·Uber Eats 검색 화면(cf-dlv). 그 밖의 나라는 지금처럼 그 나라 앱 하나를 바로 연다.
     · 제휴(나중에): Secret DOORDASH_AFF_LINK·UBEREATS_AFF_LINK·GRAB_AFF_LINK 에 받은 제휴 링크를 넣으면 그 링크로 연다. 링크 안 {url} 자리에 실제 주소가 들어간다.
     · 제재국은 나라 값으로, 개인정보(집 주소·전화 등)는 실제 형식으로 막는다. 주문·결제는 각 앱에서 이용자가 직접. */
  function deliveryFood(q) {
    var t = String(q || "").replace(/(배달의\s*민족|배민|쿠팡\s*이츠|요기요)\s*(에서|으로|로)?/g, " ").replace(/(doordash|door\s*dash|uber\s*eats|grubhub|grab\s*food|order|deliver(y|ed)?|from|배달|시켜\s*먹(자|을까|어|고\s*싶어)?|시켜|시키|주문\s*해?|에서|으로|줘)/gi, " ");
    return clean(t).replace(/\s+/g, " ").trim();
  }
  function affOn(kind) { try { return !!(window.cfShopIds && window.cfShopIds.dl && window.cfShopIds.dl[kind]); } catch (e) { return false; } }
  function affWrap(kind, url) {
    var t = ""; try { t = (window.cfShopIds && window.cfShopIds.dl && window.cfShopIds.dl[kind]) || ""; } catch (e) {}
    if (!t) return url;
    return t.indexOf("{url}") >= 0 ? t.split("{url}").join(E(url)) : t;
  }
  function delivery(q, c, raw) {
    if (SANCTIONED[c]) return { u: "", w: "배달", none: "이 지역에서는 배달 연결을 제공하지 않습니다 (국제 제재 대상 지역)." };
    var pk = piiKind(raw || q);
    if (pk) return { u: "", w: "배달", none: pk + " 같은 개인정보가 들어 있어 열지 않았어요. 메뉴 이름만 적어 주세요. 배달 주소는 배달 앱에서 직접 입력해 주세요. (coverfo는 개인정보를 저장하지 않습니다)" };
    var app = /배민|배달의\s*민족/.test(q) ? "baemin" : /쿠팡\s*이츠|이츠/.test(q) ? "coupangeats" : /요기요/.test(q) ? "yogiyo" : /uber\s*eats/i.test(q) ? "ubereats" : /doordash|door\s*dash/i.test(q) ? "doordash" : "";
    if (c === "KR") return { u: app === "baemin" ? "https://www.baemin.com/" : app === "coupangeats" ? "https://www.coupangeats.com/" : "https://www.yogiyo.co.kr/", w: "🛵 배달", dlv: { food: deliveryFood(q), app: app, c: c } };
    var food = clean(q.replace(/(doordash|uber\s*eats|grubhub|order|deliver(y|ed)?|from|배달|시켜|주문|줘)/gi, ""));
    if (/uber\s*eats/i.test(q) && UBEREATS[c]) return { u: affWrap("ubereats", "https://www.ubereats.com/search?q=" + E(food)), w: "🛵 Uber Eats", dlv: (c === "US" || c === "CA" || c === "AU") ? { food: food, app: app, c: c } : undefined };
    if (DOORDASH[c]) return { u: affWrap("doordash", "https://www.doordash.com/search/store/" + E(food) + "/"), w: "🛵 DoorDash", dlv: (c === "US" || c === "CA" || c === "AU") ? { food: food, app: app, c: c } : undefined };
    if (GRABFOOD[c]) return { u: affWrap("grab", "https://food.grab.com/" + GRABFOOD[c] + "/en/"), w: "🛵 GrabFood", note: "GrabFood 는 검색어를 받는 공개 주소가 없어 나라 첫 화면으로 엽니다." };
    if (WOLT[c]) return { u: "https://wolt.com/en/" + WOLT[c], w: "🛵 Wolt", note: "Wolt 는 나라 첫 화면으로 엽니다. 도시를 고르면 가게가 나와요." };
    if (GLOVO[c]) return { u: "https://glovoapp.com/" + GLOVO[c] + "/", w: "🛵 Glovo", note: "Glovo 나라 첫 화면으로 엽니다." };
    if (UBEREATS[c] && !Object.prototype.hasOwnProperty.call(FOOD_SITE, c)) return { u: affWrap("ubereats", "https://www.ubereats.com/search?q=" + E(food)), w: "🛵 Uber Eats" };
    if (Object.prototype.hasOwnProperty.call(FOOD_SITE, c)) return { u: FOOD_SITE[c][0], w: "🛵 " + FOOD_SITE[c][1] };
    if (c === "CN") return { u: "", w: "배달", none: "중국은 메이퇀(美团) 공개 링크가 없어 앱에서 직접 주문해 주세요." };
    return { u: "https://www.google.com/maps/search/?api=1&query=" + E(food + " delivery"), w: "📍 Google Maps (배달 가능한 곳)" };
  }
  /* ── 음악(v16): 음악 화면(cf-music)에서 고른다. 중국은 지금처럼 bilibili 검색을 바로 연다 ──
     · ▶ 바로 재생: YouTube 공식 Data API(서버 /api/yt-top, Secret YOUTUBE_API_KEY)로 첫 영상을 찾아 YouTube 에서 연다 — 로그인 + 크레딧 차감(무료 없음, 실패 시 환불).
     · 무료 버튼: YouTube·YouTube Music·Spotify 공개 검색 주소. 크롤링 없음. 영상은 각 서비스에서 재생(coverfo 는 내려받거나 저장하지 않음).
     · 제재국·개인정보 확인은 쇼핑·숙소·맛집과 같다. */
  function music(q, c, raw) {
    if (SANCTIONED[c]) return { u: "", w: "음악", none: "이 지역에서는 음악 연결을 제공하지 않습니다 (국제 제재 대상 지역)." };
    var pk = piiKind(raw || q, true);
    if (pk) return { u: "", w: "음악", none: pk + " 같은 개인정보가 들어 있어 열지 않았어요. 노래 제목·가수 이름만 적어 주세요. (coverfo는 개인정보를 저장하지 않습니다)" };
    var t = String(q || "").replace(/(on\s+)?(유튜브|유툽|유투브|youtube)\s*(에서|으로|로)?/gi, " ").replace(/틀어\s*줘?|들려\s*줘?|재생\s*해?\s*줘?|재생|플레이\s*해?\s*줘?|\bplay\b|listen\s*to|좀|해\s*줘?|켜\s*줘?|찾아\s*줘?|\b(the|a|some)\s*(song|music|video)\b/gi, "").replace(/\s+/g, " ").trim();
    /* 곡·가수 이름이 없으면("유튜브 켜줘"·"노래 틀어줘") 바로 재생(크레딧)은 숨기고 검색 버튼만 */
    var generic = !t || /^(노래|음악|뮤직|곡|가요|songs?|music|videos?)$/i.test(t);
    t = t || q;
    if (c === "CN") return { u: "https://search.bilibili.com/all?keyword=" + E(t), w: "▶ bilibili", note: "중국은 유튜브가 막혀 있어 bilibili 검색으로 엽니다." };
    return { u: "https://www.youtube.com/results?search_query=" + E(t), w: "▶ YouTube", music: { q: t, c: c, generic: generic } };
  }
  /* 카톡(v35): 카카오톡 앱 첫 화면을 웹에서 여는 공개 주소는 없다(kakaotalk:// 만으로는 크롬이 구글 플레이로 보냄 — 실제 폰에서 확인).
     대신 휴대폰 '공유하기'(Web Share, 브라우저 표준)로 보낼 말을 넘긴다 → 공유 창에서 카카오톡을 고르면
     카톡의 '친구 고르기' 화면이 내용이 채워진 채 열린다. 받는 사람 고르기·보내기는 본인. 공유하기가 없는 기기(PC 등)는 복사만. */
  function kakao(q) {
    var s = String(q || ""), m = s.match(/(?:에게|한테|께)\s*(.+?)\s*(?:이?라고|라구)?\s*(?:카톡|카카오톡)/) || s.match(/^(.+?(?:다고|이?라고|라구))\s*(?:카톡|카카오톡)/);
    var body = m ? m[1].replace(/^["'“‘\s]+|["'”’\s]+$/g, "").trim() : "";
    body = body.replace(/(이?라고|라구)$/, "").replace(/다고$/, "다").trim();   /* "늦는다고" → "늦는다", "안녕이라고" → "안녕" */
    if (!body) return { u: "", w: "카톡", none: "보낼 말도 같이 말해 주세요 (예: ○○에게 안녕이라고 카톡)" };
    return { u: "", w: "💛 카톡", share: body, copy: body };
  }
  /* 송금·페이: 앱이 받는 사람·금액을 채운 채 열린다. 비밀번호·확인은 본인이 (각 회사 공개 링크 형식) */
  function pay(q, c) {
    var amt = amountOf(q), s = String(q);
    var handle = (s.match(/@([A-Za-z0-9_.\-]{2,})/) || [])[1] || "";
    var upi = (s.match(/([A-Za-z0-9.\-_]{2,}@[A-Za-z]{2,})/) || [])[1] || "";
    var note = "coverfo";
    /* 문장에 서비스 이름이 있으면 나라 기본값보다 그 서비스 (예: 한국에서 "venmo 로 보내줘") */
    if (/토스|toss/i.test(s)) c = "KR"; else if (/\bupi\b/i.test(s) || upi) c = "IN"; else if (/paypal/i.test(s)) c = "US";
    /* Venmo·Cash App·Zelle: 공개(공식) 송금 링크 형식이 확인되지 않아 열지 않는다 — 안내만 */
    if (/venmo|cash\s*app|zelle/i.test(s)) return { u: "", w: "송금", none: "Venmo·Cash App·Zelle 은 확인된 공개 송금 링크가 없어 앱에서 직접 보내 주세요. (PayPal 은 '@아이디' 로 가능)" };
    if (c === "KR") {
      var acc = numIn(s.replace(/\d+\s*(만|천|원)/g, " ")), bank = (s.match(/(국민|KB|신한|우리|하나|농협|NH|기업|IBK|카카오뱅크|카뱅|토스뱅크|토뱅|케이뱅크|케뱅|새마을금고|새마을|우체국|부산|대구|아이엠뱅크|경남|광주|전북|수협|신협|산업|SC제일|SC|씨티)/) || [])[1] || "";
      if (acc && acc.length < 9) acc = "";
      if (!acc) { var bp = bookFind(s); if (bp.e && bp.e.acc) { acc = bp.e.acc; bank = bank || bp.e.bank || ""; } }   /* v880 저장된 계좌가 없어도 계좌를 저장하라고 묻지 않는다 (계좌 추가 삭제) → 토스에서 직접 고른다 */
      var qs = "send?bank=" + E(bank) + "&accountNo=" + E(acc) + (amt ? "&amount=" + amt : "");
      var web = "https://toss.im/";
      var u = isAndroid() ? "intent://" + qs + "#Intent;scheme=supertoss;package=viva.republica.toss;S.browser_fallback_url=" + E("https://play.google.com/store/apps/details?id=viva.republica.toss") + ";end" : "supertoss://" + qs;
      return { u: u, w: "💸 토스 송금" + (acc ? "" : " (계좌 직접 입력)"), fallback: web, note: acc ? "은행·계좌·금액이 채워진 채 열려요. 비밀번호는 본인이." : "문장에 은행·계좌번호를 넣으면 채워진 채 열려요." };
    }
    if (c === "IN") { if (upi) return { u: "upi://pay?pa=" + E(upi) + (amt ? "&am=" + amt : "") + "&cu=INR&tn=" + E(note), w: "💸 UPI" }; return { u: "upi://pay" + (amt ? "?am=" + amt + "&cu=INR" : ""), w: "💸 UPI", note: "문장에 받는 UPI 주소(name@bank)를 넣으면 채워진 채 열려요." }; }
    /* 한국·인도 밖 기본: PayPal.me (공식: paypal.me/아이디/금액 → 받는 사람·금액이 채워진 채 열리고 확인은 본인이) */
    if (handle) return { u: "https://paypal.me/" + E(handle) + (amt ? "/" + amt : ""), w: "💸 PayPal.me" };
    return { u: "https://www.paypal.com/myaccount/transfer/homepage/pay", w: "💸 PayPal 보내기", note: "문장에 @아이디를 넣으면 받는 사람·금액이 채워진 채 열려요." };
  }
  /* ── v36 Trip.com (숙소 · 항공권 · 렌터카 모두 Trip.com 한 곳만) ──
     · 숙소: /hotels/list?city=도시번호&checkIn&checkOut&adult&children&crn (Trip.com 목록 주소 형식). 도시번호를 모르면 searchWord(검색어)로.
       도시번호는 Trip.com 공개 목록 주소(…-hotels-list-번호)에서 확인한 것만 넣음.
     · 항공권: /flights/showfarefirst?dcity&acity&ddate&rdate&triptype&class&quantity (Trip.com 검색 결과 주소 형식, 도시 코드)
     · 렌터카: 장소·날짜를 주소로 넘기는 공개 형식이 없어 렌터카 첫 화면(/carhire/)을 연다 — 화면에 장소·날짜를 보여 줌.
     · 한국은 kr.trip.com, 그 밖은 www.trip.com. 예약·결제는 Trip.com 에서 이용자가 직접. */
  var TRIP_CITY = { "제주": 737, "제주도": 737, "제주시": 737, "jeju": 737, "서울": 274, "seoul": 274, "부산": 253, "busan": 253, "강릉": 61325, "gangneung": 61325,
    "오사카": 219, "osaka": 219, "도쿄": 228, "동경": 228, "tokyo": 228, "홍콩": 58, "hong kong": 58, "하노이": 286, "hanoi": 286, "방콕": 359, "bangkok": 359,
    "타이베이": 617, "대만": 617, "taipei": 617, "싱가포르": 73, "singapore": 73,
    /* v40: 해외 주요 도시 — Trip.com 공개 주소(…/hotels-c번호…, …-hotels-list-번호)에서 확인한 도시 번호만 */
    "뉴욕": 633, "new york": 633, "로스앤젤레스": 347, "엘에이": 347, "los angeles": 347, "라스베이거스": 26282, "라스베가스": 26282, "las vegas": 26282,
    "샌프란시스코": 313, "san francisco": 313, "시카고": 549, "chicago": 549, "호놀룰루": 757, "하와이": 757, "honolulu": 757, "hawaii": 757,
    "괌": 753, "guam": 753, "사이판": 4081, "saipan": 4081, "런던": 338, "london": 338, "파리": 192, "paris": 192, "로마": 343, "rome": 343,
    "바르셀로나": 40795, "barcelona": 40795, "시드니": 501, "sydney": 501, "후쿠오카": 248, "fukuoka": 248, "삿포로": 641, "sapporo": 641,
    "교토": 734, "kyoto": 734, "오키나와": 207, "okinawa": 207, "다낭": 1356, "da nang": 1356, "danang": 1356, "나트랑": 1777, "냐짱": 1777, "nha trang": 1777,
    "호치민": 301, "ho chi minh": 301, "세부": 1239, "cebu": 1239, "발리": 723, "bali": 723, "푸켓": 725, "phuket": 725,
    "상하이": 2, "상해": 2, "shanghai": 2, "베이징": 1, "북경": 1, "beijing": 1, "마카오": 59, "macau": 59 };
  /* v40: 숙소는 이용자 나라의 Trip.com 사이트로 (통화·언어가 그 나라 기준). 공개 주소로 확인한 나라만, 그 밖은 www */
  var TRIP_SUB = { US: "us", GB: "uk", CA: "ca", AU: "au", NZ: "nz", SG: "sg", PH: "ph", IN: "in", AE: "ae", SA: "sa", ID: "id" };
  var TRIP_RE = /(트립\s*닷컴|트립닷컴|trip\s*\.\s*com|tripcom|trip\.com)\s*(에서|으로|로|에)?/gi;
  function tripHost(c) { return c === "KR" ? "https://kr.trip.com" : "https://www.trip.com"; }
  var HC_AFF = "clickref=1100lDHRM8ZP&affdtl=PHG.1100lDHRM8ZP.PZuPfKKK0I&rffrid=aff.hcom.KR.038.000.1110l47345.kwrd%3D1100lDHRM8ZP&affcid=HCOM-KR.DIRECT.PHG.1110l47345&afflid=1100lDHRM8ZP";   /* v454 숙소: kr.hotels.com 주소로 바로 (제휴 표시 값 포함) — 누리트립과 같음 */
  var HOTELS_AFF = "https://kr.hotels.com/?" + HC_AFF, EXP_FLIGHT = "https://expedia.com/affiliate/dH1Xh9T", EXP_CAR = "https://expedia.com/affiliate/8zSjtLw";
  /* v415 칸이 채워진 화면 + 제휴: 링크 빌더의 긴 제휴 링크(landingPage = 열 화면 주소)에 검색 주소를 넣는다.
     · 숙소: kr.hotels.com/Hotel-Search?destination&startDate&endDate&adults&rooms
     · 항공권: expedia.co.kr/go/flight/search/{Oneway|Roundtrip}/출발일[/돌아오는날]?load=1&FromAirport&ToAirport&NumAdult (Expedia Group deeplink 문서)
     · 렌터카: expedia.co.kr/go/car/search/Airport/시작일/종료일?PickUpLoc=공항코드&PickUpTime=11AM&DropTime=11AM (Expedia Group deeplink 문서)
     · 장소·날짜를 모르면 v414 짧은 제휴 링크(첫 화면) 그대로. */
  function HW(u) { return u + (u.indexOf("?") < 0 ? "?" : "&") + HC_AFF; }
  function EW(u) { return "https://expedia.com/affiliate?siteid=1&landingPage=" + encodeURIComponent(u) + "&camref=1101l6yR8z&creativeref=1100l86806&adref=PZ57Rpcpu5"; }
  var EXP_KR = "https://www.expedia.co.kr";
  function hotelsSearch(dest, o) {
    var d = String(dest || "").replace(TRIP_RE, " ").replace(GENERIC_STAY, " ").replace(/\s+/g, " ").trim();
    if (!d) return HOTELS_AFF;
    return HW("https://kr.hotels.com/Hotel-Search?destination=" + E(d) + (o.ci && o.co ? "&startDate=" + o.ci + "&endDate=" + o.co : "") + "&adults=" + (o.ppl || 2) + "&rooms=1");
  }   /* v414 숙소 → Hotels.com · 항공권·렌터카 → 익스피디아 (Expedia Group 제휴 링크) */   /* v412 숙소·항공권 → HopeGoo 첫 화면, 렌터카 → Daytrip 첫 화면 */
  function tripHotel(o) {
    return hotelsSearch(o.stay, o);   /* v415 Hotels.com 검색 (지역·날짜·인원 채움) · 아래 Trip.com 주소 만들기는 쓰지 않음 */
    var kw = String(o.stay || "").replace(TRIP_RE, " ").replace(/\b(accommodations?|lodgings?)\b/gi, " ").replace(/\s+/g, " ").trim(), l = kw.toLowerCase(), id = 0, hit = "";
    for (var k in TRIP_CITY) if (TRIP_CITY.hasOwnProperty(k) && l.indexOf(k) >= 0 && k.length > hit.length) { id = TRIP_CITY[k]; hit = k; }
    var rest = hit ? l.replace(hit, " ").replace(/(도|시)(?=\s|$)/g, " ").replace(/(호텔|숙소|hotels?)/g, " ").trim() : kw;
    /* v40: 해외에서 도시 번호를 모르면 Trip.com 은 목적지가 빈 화면이 된다 → Booking.com 검색(지역·날짜·인원 채워짐)으로 바로 */
    if (!id && o.c !== "KR") return "https://www.booking.com/searchresults.html?ss=" + E(kw) + (o.ci ? "&checkin=" + o.ci + "&checkout=" + o.co : "") + "&group_adults=" + (o.ppl || 2) + "&no_rooms=1";
    var q = (id ? "city=" + id : "") + (!id || rest ? (id ? "&" : "") + "searchWord=" + E(kw) : "");
    return (TRIP_SUB[o.c] ? "https://" + TRIP_SUB[o.c] + ".trip.com" : tripHost(o.c)) + "/hotels/list?" + q + (o.ci ? "&checkIn=" + o.ci + "&checkOut=" + o.co : "") + "&adult=" + (o.ppl || 2) + "&children=0&crn=1";
  }
  /* ── v37 내 숙소: 📒 내 연락처(이 기기 암호화 수첩)에 숙소 이름 + Trip.com 숙소 링크를 저장해 두면 다음부터 그 숙소가 날짜·인원 채워진 채 바로 열림 ──
     · 수첩은 이 기기에만(AES-GCM 암호화) — 서버로 보내지 않음. 이름 맞추기도 이 기기 안에서. */
  var GENERIC_STAY = /(호텔|리조트|숙소|펜션|모텔|게스트하우스|민박|풀빌라|콘도|hotels?|resorts?|inn|예약|해\s*줘|줘|좀|찾아|알려)/gi;
  var STAY_PLACES = ["서귀포", "중문", "애월", "성산", "함덕", "협재", "경주", "속초", "강원", "강원도", "전주", "통영", "거제", "남해", "가평", "춘천", "평창", "해운대", "광안리", "기장", "인천", "수원", "대전", "광주", "대구", "울산", "목포", "안동", "단양", "태안", "보령", "여수", "순천", "포항", "삼척", "동해", "양양", "고성", "홍대", "명동", "강남", "잠실", "종로", "이태원", "성수", "나트랑", "다낭", "푸꾸옥", "세부", "보라카이", "괌", "사이판", "하와이", "발리", "치앙마이", "푸켓", "후쿠오카", "삿포로", "오키나와", "교토", "나고야", "상하이", "베이징", "마카오", "파리", "런던", "뉴욕", "근처", "주변"];
  function nrm(t) { return String(t || "").replace(/\s+/g, "").toLowerCase(); }
  /* 도시 이름 · '호텔' 같은 말을 뺀 숙소 고유 이름 (예: "제주 그랜드 하얏트 호텔" → "그랜드하얏트") */
  function stayCore(name) {
    var t = nrm(String(name || "").replace(TRIP_RE, " ").replace(GENERIC_STAY, " "));
    var keys = Object.keys(TRIP_CITY).concat(Object.keys(IATA), STAY_PLACES).sort(function (a, b) { return b.length - a.length; });
    keys.forEach(function (k) { t = t.split(nrm(k)).join(""); });
    return t.replace(/^(도|시)|(도|시)$/g, "");
  }
  function savedStay(q) {
    var list = []; try { list = (window.cfBook && window.cfBook.stays) ? window.cfBook.stays() : []; } catch (e) {}
    var nq = nrm(q), best = null, bl = 0;
    list.forEach(function (r) { var c = stayCore(r.name); if (c.length >= 2 && nq.indexOf(c) >= 0 && c.length > bl) { best = r; bl = c.length; } });
    return best;
  }
  /* 저장된 Trip.com 숙소 링크 + 날짜·인원 */
  function tripSaved(url, o, name) {
    var su = String(url || "");
    /* v415 예전에 저장한 Trip.com · HopeGoo 숙소 → Hotels.com 에서 그 숙소 이름으로 검색 (날짜·인원 채움) */
    if (/^https:\/\/([a-z0-9-]+\.)*(trip|hopegoo)\.com\//i.test(su)) return hotelsSearch(name || o.stay, o);
    if (/^https:\/\/([a-z0-9-]+\.)*hotels\.com\//i.test(su) && !/\/affiliate/i.test(su)) return HW(su);   /* v415 Hotels.com 숙소 링크에 제휴 표시 */
    if (/^https:\/\/([a-z0-9-]+\.)*expedia\.[a-z.]+\//i.test(su) && !/\/affiliate/i.test(su)) return EW(su);
    return su;
    var u = String(url || ""), id = (u.match(/hotelId=(\d+)/i) || u.match(/hotel-detail-(\d+)/i) || u.match(/\/hotels\/detail\/(\d+)/i) || [])[1], city = (u.match(/cityId=(\d+)/i) || [])[1];
    if (!id) return u;
    var host = (u.match(/^https:\/\/[a-z0-9.-]*trip\.com/i) || [tripHost(o.c)])[0];
    return host + "/hotels/detail/?" + (city ? "cityId=" + city + "&" : "") + "hotelId=" + id + (o.ci ? "&checkIn=" + o.ci + "&checkOut=" + o.co : "") + "&adult=" + (o.ppl || 2) + "&children=0&crn=1";
  }
  var TRIP_CITYCODE = { ICN: "SEL", GMP: "SEL", NRT: "TYO", HND: "TYO", KIX: "OSA", PUS: "PUS" };
  function tripFlight(o) {
    if (!(o.fc && o.tc && o.dep)) return EXP_FLIGHT;   /* 출발·도착·날짜를 모르면 항공권 첫 화면 */
    /* v418 expedia.co.kr 실제 항공 검색 주소 (Flights-Search · 공항 코드만으로 앱·웹 모두 채워짐 — 이용자 폰·PC 확인). (/go/flight/search 는 404) */
    var dd = function (d) { return String(d).replace(/-/g, "."); }, d1 = function (d) { var a = String(d).split("-"); return a[0] + "-" + (+a[1]) + "-" + (+a[2]); };
    var leg = function (a, b, d) { return "from:" + a + ",to:" + b + ",departure:" + dd(d) + "TANYT,fromType:AIRPORT,toType:AIRPORT"; };
    return EW(EXP_KR + "/Flights-Search?flight-type=on&mode=search&trip=" + (o.ret ? "roundtrip" : "oneway") + "&leg1=" + leg(o.fc, o.tc, o.dep) + (o.ret ? "&leg2=" + leg(o.tc, o.fc, o.ret) : "") + "&options=cabinclass:economy&fromDate=" + dd(o.dep) + (o.ret ? "&toDate=" + dd(o.ret) : "") + "&d1=" + d1(o.dep) + (o.ret ? "&d2=" + d1(o.ret) : "") + "&passengers=adults:" + (o.adults || 1) + ",infantinlap:N");
    return EW(EXP_KR + "/go/flight/search/" + (o.ret ? "Roundtrip/" + o.dep + "/" + o.ret : "Oneway/" + o.dep) + "?load=1&FromAirport=" + o.fc + "&ToAirport=" + o.tc + "&NumAdult=" + (o.adults || 1));
    if (!(o.fc && o.tc && o.dep)) return tripHost(o.c) + "/flights/";
    var dc = (TRIP_CITYCODE[o.fc] || o.fc).toLowerCase(), ac = (TRIP_CITYCODE[o.tc] || o.tc).toLowerCase();
    return tripHost(o.c) + "/flights/showfarefirst?dcity=" + dc + "&acity=" + ac + "&ddate=" + o.dep + (o.ret ? "&rdate=" + o.ret + "&triptype=rt" : "&triptype=ow") + "&class=y&quantity=" + (o.adults || 1) + "&searchboxarg=t&nonstoponly=off";
  }
  function tripCar(o) {   /* v415 장소(공항 코드)·날짜가 있으면 채운 렌터카 검색, 없으면 익스피디아 첫 화면 (v414 짧은 링크는 빈 검색이라 오류가 났음) */
    var code = o.code === "SEL" ? "GMP" : o.code;
    if (!(code && o.dep && o.ret)) return EW(EXP_KR + "/Cars");   /* v584 장소·날짜를 모르면 익스피디아 렌터카 첫 화면(인수·반납·날짜 칸) */
    /* v418 expedia.co.kr 실제 렌터카 검색 주소 (carsearch · 공항 코드만으로 앱·웹 모두 채워짐 — 이용자 폰·PC 확인). (/go/car/search 는 칸이 비었음) */
    var dd = function (d) { return String(d).replace(/-/g, "."); }, d1 = function (d) { var a = String(d).split("-"); return a[0] + "-" + (+a[1]) + "-" + (+a[2]); };
    return EW(EXP_KR + "/carsearch?locn=" + code + "&pickupIATACode=" + code + "&d1=" + d1(o.dep) + "&d2=" + d1(o.ret) + "&date1=" + dd(o.dep) + "&date2=" + dd(o.ret) + "&time1=1030AM&time2=1030AM");
  }

  /* 숙소 예약: 날짜·인원이 채워진 검색 결과까지 (결제는 사이트에서 본인이) — 포도톡 bookingInfo 규칙 */
  function fmt(d) { function p(x) { return (x < 10 ? "0" : "") + x; } return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()); }
  function stayInfo(q) {
    var ppl = 2, mp = q.match(/(\d+)\s*(명|인원|인|사람|people|persons?|adults?|guests?)/i); if (mp) { var pn = parseInt(mp[1], 10); if (pn >= 1 && pn <= 30) ppl = pn; }
    var nights = 1, mn = q.match(/(\d+)\s*(박|nights?)/i); if (mn) { var nn = parseInt(mn[1], 10); if (nn >= 1 && nn <= 30) nights = nn; }
    var ci = "", co = "", now = new Date(), t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var md = q.match(/(\d{1,2})\s*월\s*(\d{1,2})\s*일?/); var d0 = null;
    if (md) { d0 = new Date(now.getFullYear(), parseInt(md[1], 10) - 1, parseInt(md[2], 10)); }
    else { var me = q.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*(\d{1,2})\b/i) || q.match(/\b(\d{1,2})\/(\d{1,2})\b/); if (me) { var mo = isNaN(me[1]) ? "janfebmaraprmayjunjulaugsepoctnovdec".indexOf(me[1].slice(0, 3).toLowerCase()) / 3 : parseInt(me[1], 10) - 1; d0 = new Date(now.getFullYear(), mo, parseInt(me[2], 10)); } }
    if (d0) { if (d0 < t0) d0 = new Date(d0.getFullYear() + 1, d0.getMonth(), d0.getDate()); ci = fmt(d0); co = fmt(new Date(d0.getTime() + nights * 86400000)); }
    /* v912 오늘·내일·모레·글피·tomorrow 도 체크인 날짜로 (전에는 지역 이름에 "내일"이 섞여 엉뚱한 곳이 검색됨) */
    if (!ci) { var rel = /글피/.test(q) ? 3 : /모레/.test(q) ? 2 : /내일|\btomorrow\b/i.test(q) ? 1 : /오늘|\b(today|tonight)\b/i.test(q) ? 0 : -1; if (rel >= 0) { var dr = new Date(t0.getFullYear(), t0.getMonth(), t0.getDate() + rel); ci = fmt(dr); co = fmt(new Date(dr.getFullYear(), dr.getMonth(), dr.getDate() + nights)); } }
    var name = q.replace(TRIP_RE, " ").replace(/(^|\s)(오늘|내일|모레|글피|다음\s*주말?|이번\s*주말?|주말|today|tonight|tomorrow)(에|부터)?(?=\s|$)/gi, " ").replace(/\d+\s*박\s*\d+\s*일/g, " ").replace(/\d{1,2}\s*월\s*\d{1,2}\s*일?/g, " ").replace(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*\d{1,2}\b/gi, " ").replace(/\b\d{1,2}\/\d{1,2}\b/g, " ")
      .replace(/\d+\s*(박|nights?|명|인원|인|사람|people|persons?|adults?|guests?)/gi, " ").replace(/(예약|숙박|묵을|묵고|체크인|빈\s*방|객실|방\s*잡아?|해\s*줘|줘|좀|알려|찾아)/g, " ")
      .replace(/(^|\s)(book(ing|ed)?|reserve|find|get|me|a|an|the|room|rooms|for|in|at|on|to|near|stay|nights?|please|from|until|till|people|persons?|adults?|guests?|and)(?=\s|$)/gi, "$1").replace(/\s+/g, " ").trim();
    return { stay: name || clean(q), ci: ci, co: co, ppl: ppl, nights: nights };
  }
  function stay(q, c) {
    var i = stayInfo(q); i.c = c;
    /* 숙소(v9): 쇼핑과 같은 법적 안전 — 제재국은 나라 값으로, 개인정보는 실제 형식으로. info 는 남겨 둔다(번역 경로가 info.stay 를 씀) */
    if (SANCTIONED[c]) return { u: "", w: "숙소", none: "이 지역에서는 숙소 연결을 제공하지 않습니다 (국제 제재 대상 지역).", info: i };
    if (STAY_OFF[c]) return { u: "", w: "숙소", none: "이 나라에서는 숙소 연결을 제공하지 않아요.", info: i };   /* v908 */
    var pk = piiKind(q, true);
    if (pk) return { u: "", w: "숙소", none: pk + " 같은 개인정보가 들어 있어 검색하지 않았어요. 지역·숙소 이름과 날짜·인원만 적어 주세요. (coverfo는 개인정보를 저장하지 않습니다)", info: i };
    var sv = savedStay(q);
    if (sv) { i.saved = { name: sv.name, u: tripSaved(sv.stay, i, sv.name) }; return { u: i.saved.u, w: "🏨 " + sv.name, info: i, stay: i }; }   /* v37: 내 숙소로 저장한 곳이면 그 숙소로 바로 */
    return { u: tripHotel(i), w: "🏨 Hotels.com", info: i, stay: i };   /* v36: 숙소는 Trip.com 한 곳만 (전에는 Booking.com + 여기어때/Airbnb) */
  }

  /* ── 규칙으로 판별 → {kind, q} ── */
  /* ══════════════ 현지어 규칙 (30개국 언어) — 낱말 표는 cf-quick-lang.js 에 따로 둔다 (먼저 불러올 것) ══════════════
     한국어·영어 규칙에 안 걸린 문장을 그 나라 말로 다시 본다. 낱말 목록(소문자 포함 검사)이라 띄어쓰기·어미 변화에 강하다.
     글자 모양으로 언어를 먼저 고르고(일본어 가나·중국어 한자·태국어·아랍어·힌디어·베트남어 성조 부호), 라틴 문자 언어는 가장 많이 맞는 목록을 쓴다.
     여는 곳은 나라별(위 표)과 같고, 현지어 검색어는 그 나라 지도·쇼핑이 그대로 알아들으므로 번역하지 않는다.
     표 파일이 아직 안 불렸으면 빈 표로 두어 한국어·영어 규칙만 돈다(오류 없음). */
  var LB = window.cfQuickLang || { L: {}, LATIN: [], CYRIL: [] };
  var L = LB.L, LATIN = LB.LATIN, CYRIL = LB.CYRIL;
  function allWords(d) { var out = []; for (var k in d) if (d.hasOwnProperty(k) && k !== "stop") out = out.concat(d[k]); return out; }
  var LETTER = null; try { LETTER = new RegExp("[\\p{L}\\p{M}]", "u"); } catch (e) { LETTER = /[A-Za-z\u00C0-\u024F\u0300-\u036F\u0370-\u03FF\u0400-\u04FF\u0590-\u06FF\u0900-\u097F\u1E00-\u1EFF]/; }
  function isLetter(ch) { return !!ch && LETTER.test(ch); }
  /* 글자 접기: 소문자 + 악센트 떼기(é→e, ά→α, ș→s). 글자 수가 안 변하게 한 글자씩 — 자른 위치를 원문에 그대로 쓸 수 있다 */
  function fold(str) {
    var out = "", t = String(str || "");
    for (var i = 0; i < t.length; i++) { var ch = t.charAt(i), d = ch; try { d = ch.normalize("NFD").charAt(0); } catch (e) {} out += d.toLowerCase(); }
    return out;
  }
  /* 낱말 찾기: 낱말 경계에서만. 낱말 끝이 "~" 면 앞부분만 맞으면 됨(어미 변화: jeftin~ → jeftine·jeftino) */
  function hasWord(q, w, cjk) {
    if (!w) return false;
    var pre = false; if (w.charAt(w.length - 1) === "~") { w = w.slice(0, -1); pre = true; }
    if (cjk) return q.indexOf(w) >= 0;
    var at = -1;
    while ((at = q.indexOf(w, at + 1)) >= 0) {
      if (!isLetter(q.charAt(at - 1)) && (pre || !isLetter(q.charAt(at + w.length)))) return true;
    }
    return false;
  }
  function hits(q, words, cjk) { var n = 0; for (var i = 0; i < words.length; i++) if (hasWord(q, fold(words[i]), cjk)) n++; return n; }
  function isCjk(lang) { return /^(ja|zh|th)$/.test(lang); }
  function detectLang(q) {
    if (/[぀-ヿ]/.test(q)) return "ja";
    if (/[一-鿿]/.test(q)) return "zh";
    if (/[฀-๿]/.test(q)) return "th";
    if (/[؀-ۿ]/.test(q)) return "ar";
    if (/[ऀ-ॿ]/.test(q)) return "hi";
    if (/[Ͱ-Ͽ]/.test(q)) return "el";
    if (/[Ѐ-ӿ]/.test(q)) { var cb = "ru", cn = 0, cq = fold(q); for (var ci = 0; ci < CYRIL.length; ci++) { var cm = hits(cq, allWords(L[CYRIL[ci]]), false); if (cm > cn) { cn = cm; cb = CYRIL[ci]; } } return cb; }
    if (/[ăâđêôơưĂÂĐÊÔƠƯ]|[àáảãạèéẻẽẹìíỉĩịòóỏõọùúủũụỳýỷỹỵ]/.test(q) && /[ạảẹẻịỉọỏụủđư]/.test(q)) return "vi";
    var best = "", bn = 0, lq = fold(q);
    for (var i = 0; i < LATIN.length; i++) { var n = hits(lq, allWords(L[LATIN[i]]), false); if (n > bn) { bn = n; best = LATIN[i]; } }
    return bn ? best : "";
  }
  /* 현지어로 판별 → {kind, q, lang} */
  function classifyL(q) {
    var lang = detectLang(q); if (!lang || !L[lang]) return null;   /* 표 파일이 안 불렸으면 현지어 판별은 건너뛴다 */
    var d = L[lang], lq = fold(q), cjk = isCjk(lang);
    var has = function (k) { return !!(d[k] && hits(lq, d[k], cjk)); };
    var n = hits(lq, allWords(d), cjk);   /* 몇 낱말이나 맞았나 — 영어 규칙과 겹칠 때 우선순위 판단에 씀 */
    var question = has("question");
    var out = function (kind) { return { kind: kind, q: q, lang: lang, n: n }; };
    if (has("pay") && !question && !has("sms")) return out("pay");
    if (has("call") && numIn(q)) return out("call");
    if (has("sms") && numIn(q)) return out("sms");
    if (has("taxi") && !question) return out("taxi");
    if (has("train") && !question) return out("train");
    if (has("delivery") && !question) return out("delivery");
    if (has("stay") && has("book") && !question) return out("stay");
    if (has("navi")) return out("navi");
    if (has("music")) return out("music");
    if (!question && (has("place") || (has("near") && has("kinds")))) return out("place");
    if (!question && has("shop") && !has("place") && !has("kinds")) return out("shop");
    return null;
  }
  /* 현지어 검색어 다듬기: 그 언어의 의도 낱말·군더더기만 빼고 장소·물건 이름은 남긴다 */
  function stripL(q, lang, kinds) {
    var d = L[lang]; if (!d) return q;
    var words = [].concat(d.stop || []);
    for (var i = 0; i < kinds.length; i++) words = words.concat(d[kinds[i]] || []);
    words.sort(function (a, b) { return b.length - a.length; });
    var cjk = /^(ja|zh|th)$/.test(lang), out = q;
    for (var k = 0; k < words.length; k++) {
      var w = String(words[k] || "").trim(); if (!w) continue;
      /* 일본어·중국어·태국어는 띄어쓰기가 없어 글자 그대로, 그 외는 낱말 경계(앞뒤 공백·문장부호)에서만 지운다 */
      if (cjk) { out = out.split(w).join(" "); continue; }
      var pre = false; if (w.charAt(w.length - 1) === "~") { w = w.slice(0, -1); pre = true; }
      var fw = fold(w), lo = fold(out), at = -1, parts = [], last = 0;
      while ((at = lo.indexOf(fw, at + 1)) >= 0) {
        if (!isLetter(lo.charAt(at - 1)) && (pre || !isLetter(lo.charAt(at + fw.length)))) {
          var end = at + fw.length; if (pre) { while (isLetter(lo.charAt(end))) end++; }   /* 어미까지 통째로 */
          parts.push(out.slice(last, at)); last = end; at = end - 1;
        }
      }
      parts.push(out.slice(last)); out = parts.join(" ");
    }
    return out.replace(/[?？¿؟!¡。、，,]/g, " ").replace(/\s+/g, " ").trim() || q;
  }
  function classify(t) {
    t = String(t || "").trim(); if (!t) return null;
    var en = classifyKE(t), lr = classifyL(t);
    if (en && (en.transit || en.bus || en.urgent || en.ticket)) return en;   /* 🚌 버스·전철(v841) · 버스 예매(v850) */
    if (lr && lr.kind === "train" && notTrainTicket(t)) lr = null;   /* v850 */
    if (en && en.kind === "plan") return en;   /* 🧳 한 번에 준비(v43): 여러 일 부탁은 현지어 규칙보다 먼저 */
    /* 배달 앱 이름(uber eats·doordash·grubhub)이 있으면 현지어 규칙(예: 'uber' → 택시)보다 배달 판정을 먼저 쓴다 (v13) */
    if (en && en.kind === "delivery" && /uber\s*eats|doordash|door\s*dash|grubhub/i.test(t)) return en;
    /* 항공권(v18): 영어·한국어 항공권 문장은 현지어 규칙보다 먼저 */
    if (en && en.kind === "flight") return en;
    if (en && en.kind === "weather") return en;   /* 날씨(v19) */
    if (en && en.kind === "used") return en;   /* 중고거래(v20) */
    if (en && en.kind === "rental") return en;   /* 렌터카(v21) */
    /* 영어 명소 표현(things to do·attractions·sightseeing 등)이면 현지어 규칙(예: 'do' → 슬로베니아어 길안내)보다 명소 판정을 먼저 쓴다 (v14) */
    if (en && en.kind === "place" && ATTR_EN.test(t)) return en;
    if (lr && (!en || lr.n >= 2 || isCjk(lr.lang) || /^(ar|hi|vi)$/.test(lr.lang) || (en.kind === "place" && lr.kind !== "place"))) return lr;
    return en;
  }
  /* 한국어·영어 규칙 */
  /* 🧳 한 번에 준비(v43): 여행·출장 + 준비·계획 말, 또는 항공·숙소·렌터카 중 2가지 이상이 한 문장에. 보고서·메일 같은 문서 일은 빼고, 사용법 질문도 뺀다 */
  var PLAN_TRIP = /(출장|여행|휴가|워크숍|워크샵|연수|신혼\s*여행)/;
  var PLAN_DO = /(준비|챙겨|계획|짜\s*줘|짜\s*봐|플랜|세워\s*줘|한\s*번에|한꺼번에|다\s*알아\s*봐|싹\s*다)/;
  var PLAN_EN_TRIP = /\b(trip|travel|vacation|holiday|getaway)\b/i, PLAN_EN_DO = /\b(plan|prepare|prep|organi[sz]e|get\s+ready|arrange)\b/i;
  var PLAN_NOT = /(보고서|문서|자료|발표|ppt|슬라이드|메일|이메일|정산|경비|품의|결재|계획서|신청서|서류|일지|후기|사진|영상|블로그|report|e-?mail|slides?|expense)/i;
  function isPlan(q) {
    if (!notQuestion(q) || PLAN_NOT.test(q)) return false;
    if ((PLAN_TRIP.test(q) && PLAN_DO.test(q)) || (PLAN_EN_TRIP.test(q) && PLAN_EN_DO.test(q))) return true;
    return (any(R.flight, q) ? 1 : 0) + (any(R.rental, q) ? 1 : 0) + (any(R.stayWord, q) ? 1 : 0) >= 2;
  }
  /* 🍽 v935 가게 종류로 찾는 말("부산 해운대 횟집 알려줘" · "단양 마늘밥 잘하는 데") — AI 판단(0.1크레딧) 없이 바로 맛집 지도로. 여는 곳은 AI 가 맛집으로 판단했을 때와 같다
     · 가게 말이 있어도 만들기·창업·레시피·뜻 같은 다른 부탁이면 건드리지 않는다(지금처럼 AI 판단 → 채팅) */
  var EAT_SHOP = /(횟집|(국밥|고기|치킨|피자|분식|초밥|냉면|막국수|국수|칼국수|우동|라면|라멘|만두|파스타|스테이크|버거|햄버거|샌드위치|돈까스|돈가스|떡볶이|순대|삼겹살|족발|보쌈|곱창|막창|대창|양꼬치|갈비|닭갈비|닭발|찜닭|해장국|순대국|설렁탕|곰탕|감자탕|삼계탕|추어탕|쌈밥|백반|한정식|쌀국수|마라탕|훠궈|샤브샤브|조개구이|장어|낙지|게장|아구찜|해물|커피|찻|빙수|도넛|케이크|와플|빵|술|맥주|전통주)집|고깃집|찻집|중국집|빵집|떡집|(한|중|일|양)식(당|집)|이자카야|와인\s?바|칵테일\s?바|맥주\s?바|루프탑\s?바|고기\s?뷔페|한식\s?뷔페|커피숍|커피\s?전문점|베이커리|스시야|오마카세|패밀리\s?레스토랑|레스토랑|(?<!네이버\s?|다음\s?|맘)카페(?![가-힣]{0,1}(인|라떼|모카|가입|회원)))/;
  var EAT_DISH = /(^|\s)([가-힣]{0,5}(밥|국수|냉면|칼국수|국밥|해장국|삼계탕|설렁탕|감자탕|매운탕|추어탕|마라탕|찌개|전골|아구찜|찜닭|갈비찜|조개구이|생선구이|초밥|물회|치킨|피자|파스타|스테이크|짜장면|짬뽕|탕수육|라멘|우동|쌀국수|떡볶이|순대|만두|돈까스|돈가스|삼겹살|갈비|족발|보쌈|곱창|막창|게장|빙수|케이크|커피|빵)|회)\s*(잘\s*하는|맛있게\s*하는|맛있는|맛나는|유명한)\s*(데|곳|집|가게)/;
  /* 가게 말 뒤에 와도 되는 말 — 이것만 남아야 '찾아 달라'는 말로 본다 ("카페 음악 추천" 같은 말은 안 걸리게) */
  var EAT_TAIL = /^(\s|[?.!~,]|들|을|를|이|가|은|는|도|에|로|으로|의|좀|하나|한\s?군데|한\s?곳|곳|데|목록|리스트|추천|알려|찾아|보여|소개|골라|해|줘|봐|주세요|줄래|있어|있나|있을까|있니|있는지|없나|없을까|없어|어디|야|지|예요|에요|인가|가자|가고|갈까|갈래|싶어|싶다|싶은데|요|예약|부탁|할래|할까)*$/;
  var EAT_NOT = /(레시피|만드|만들|끓이|굽는|요리\s*법|조리|방법|하는\s*법|창업|차리|차릴|개업|폐업|양도|매매|임대|월세|권리금|프랜차이즈|가맹|알바|아르바이트|구인|채용|직원|사장|매출|장사|마케팅|홍보|인테리어|메뉴판|로고|간판|포스터|디자인|그려|그림|이미지|사진|영상|동영상|앱|어플|홈페이지|웹|사이트|게임|프로그램|코드|글|문구|소개글|후기\s*(써|작성)|리뷰\s*(써|작성|답)|답글|문자|메일|편지|계획서|보고서|이름|상호|뜻|의미|유래|역사|차이|칼로리|영양|몸에|건강|세금|위생|법|왜|언제|누가|얼마|뭐야|뭔가요|무엇|번역|영어로|일본어로|중국어로|드라마|영화|노래|소설|주식|배달|시켜|주문|타고|기계|머신|원두|쿠폰|기프티콘)/;
  function eatPlace(t) {
    var q = String(t || "").replace(/\s+/g, " ").trim(); if (q.length > 40 || EAT_NOT.test(q) || !notQuestion(q)) return null;
    var d = q.match(EAT_DISH), m = d || q.match(EAT_SHOP); if (!m || !EAT_TAIL.test(q.slice(m.index + m[0].length))) return null;
    return d ? { kind: "place", q: q, eat: 1, query: (q.slice(0, d.index) + " " + d[2]).replace(/\s+/g, " ").trim() + " 맛집" } : { kind: "place", q: q, eat: 1, query: clean(q.slice(0, m.index + m[0].length)) };   /* 뒤의 '알려줘 · 예약 · ?' 는 빼고 검색 */
  }
  function classifyKE(t) {
    var q = t;
    if (isPlan(q)) return { kind: "plan", q: q };
    var ug = urgent(q); if (ug) return { kind: "place", q: q, urgent: ug };   /* 🚻 v860 */
    if (isTicket(q)) return { kind: "place", q: q, ticket: true };   /* 🎟 v860 */
    /* 카톡(v32): "OO한테 안녕이라고 카톡" → 메시지 복사 + 카카오톡 열기. 받는 사람은 카톡에서 본인이 고른다(연락처를 받거나 저장하지 않음) */
    if (/(카톡|카카오톡)/.test(q) && notQuestion(q) && (/(보내|전송|해\s*줘|줘|열어)/.test(q) || /(이?라고|다고|라구)\s*(카톡|카카오톡)\s*$/.test(q.trim())) && !/(오픈\s*(채팅|카톡|톡)|선물|이모티콘|송금|친구\s*추가|방법|어떻게)/.test(q)) return { kind: "kakao", q: q };
    if (any(R.pay, q) && notQuestion(q) && !/문자|메시지|카톡/.test(q) && (amountOf(q) || /토스|송금|이체|venmo|paypal|cash\s*app|zelle|upi|transfer/i.test(q))) return { kind: "pay", q: q };
    if (any(R.call, q) && notQuestion(q) && /(걸|연결|통화|해\s*줘|해줘|줘|콜|call|dial|ring)/i.test(q) && !/번호\s*(뭐|알려|찾|등록|저장)/.test(q) && !any(R.taxi, q)) return { kind: "call", q: q };
    if (any(R.sms, q) && notQuestion(q) && /(보내|전송|발신|써\s*줘|작성|해\s*줘|줘|에게|한테|께|send|text\s+\w+|message\s+\w+)/i.test(q)) return { kind: "sms", q: q };
    if (any(R.flight, q) && notQuestion(q) && !/(모드|종이\s*비행기|장난감|드론|환불|수하물|마일리지|몇\s*시간|얼마나\s*걸|flight\s*(mode|status|time))/i.test(q)) return { kind: "flight", q: q };
    if (any(R.rental, q) && notQuestion(q) && !/(보험\s*(료|비교)|면허|사고\s*(처리|났)|환불|취소\s*(방법|규정))/.test(q)) return { kind: "rental", q: q };
    if (any(R.used, q) && notQuestion(q) && !/(중고\s*등|중고생|중고교|중고차\s*(시세|보험|등록|이전)|중고\s*거래\s*(사기|방법))/.test(q) && !/\bused\s+(to|for|by|in|as)\b/i.test(q)) return { kind: "used", q: q };
    if (any(R.weather, q) && !/(틀어|재생|들려|노래|play|맛집|가볼만|갈\s*만한|추천|여행지|관광)/i.test(q)) return { kind: "weather", q: q };
    if (any(R.taxi, q) && !/uber\s*eats/i.test(q) && !/(요금|얼마|시세|몇\s*분|후기|리뷰|뭐야|차이|언제\s*오|how\s*much|price)/i.test(q)) return { kind: "taxi", q: q };
    if (country() !== "KR" && notQuestion(q) && isBusAbroad(q, country())) return { kind: "train", q: q, bus: true };   /* 🚌 v852 22개국 · v853 +17개국 */
    if (isBus(q) && notQuestion(q)) {   /* 🚌 v850 버스 예매 */
      if (country() === "KR") return { kind: "train", q: q, bus: true };
      if (BUS_EN.test(q)) { var bw = busWhere(q); return bw.to ? { kind: "train", q: q, bus: true, where: bw } : null; }   /* 해외는 다음 단계 — 도착지가 없으면 채팅에서 답한다 (쇼핑·기차로 열지 않음) */
    }
    if (country() !== "KR" && isTransit(q)) return { kind: "train", q: q, transit: true };   /* 🚌 v841 — 한국은 지금처럼 길안내(카카오맵) */
    if (any(R.train, q) && /(예매|예약|표|승차권|끊어|타고\s*가|편도|왕복|자리|좌석|에서.*(까지|행|가는|도착)|book|ticket|from\s+.+\s+to\s+|schedule|to\s+\w+)/i.test(q) && notQuestion(q)) return { kind: "train", q: q };
    if (any(R.delivery, q) && /(시켜|시키|주문|배달|order|deliver|get|doordash|uber\s*eats|grubhub|grab\s*food|배민|쿠팡\s*이츠|요기요)/i.test(q) && !/(배달비|배달료|얼마|몇\s*분|언제\s*오|환불|취소|후기|리뷰|how\s*much|how\s*long)/i.test(q)) return { kind: "delivery", q: q };
    if (any(R.stay, q) && any(R.stayWord, q) && notQuestion(q)) return { kind: "stay", q: q };
    /* v37: "그랜드 하얏트 제주 11월 4일 2박3일 2명 예약" 처럼 '호텔' 이라는 말이 없어도 — 몇 박 + 인원·날짜 / 내 숙소로 저장한 이름이면 숙소 */
    if (/\d+\s*박/.test(q) && (/\d+\s*(명|인|사람)/.test(q) || /\d{1,2}\s*월\s*\d{1,2}\s*일?/.test(q)) && notQuestion(q)) return { kind: "stay", q: q };
    if (savedStay(q) && notQuestion(q) && /(예약|박|체크인|\d+\s*월|\d+\s*(명|인))/.test(q)) return { kind: "stay", q: q };
    if (any(R.navi, q)) return { kind: "navi", q: q };
    if (any(R.music, q)) return { kind: "music", q: q };
    if (any([R.place[0], R.place[1], R.place[2]], q) || (any(R.placeNear, q) && any(R.placeKinds, q))) return { kind: "place", q: q };
    var ep = eatPlace(q); if (ep) return ep;   /* 🍽 v935 */
    if (!any([/(맛집|카페|식당|술집|숙소|펜션|호텔|관광|여행|가볼만|놀거리|근처|주변|길\s*안내|예약|항공권|비행기표|전화|문자|메일)/], q) && notQuestion(q)) {
      var shopWord = any(R.shopWord, q), buy = any(R.shopBuy, q), ask = any(R.shopAsk, q);
      if (shopWord || (buy && ask) || any(R.shopPay, q)) return { kind: "shop", q: q };
    }
    return null;
  }
  /* ── 맛집(v10): 음식점·맛집 요청만 맛집 화면(cf-food)으로. 약국·관광지 등 다른 장소는 지금처럼 지도를 바로 연다 ──
     · 여는 곳: 네이버지도·카카오맵·Google Maps(한국) / Google Maps·Yelp(미국·캐나다) — 2026-10-06 직접 열어 식당 목록 확인.
       캐치테이블·망고플레이트는 검색 주소로 목록이 나오지 않아(실측) 쓰지 않는다. 제휴 프로그램 없음.
     · 그 밖의 나라는 버튼이 하나(Google Maps)뿐이라 화면 없이 지금처럼 바로 연다.
     · 제재국·개인정보 확인은 쇼핑·숙소와 같다. 가게 위치로 쓰는 도로명 주소는 막지 않는다(찾는 장소이므로). */
  var FOOD_KO = /(맛집|맛짐|먹을\s*(곳|데|만한)|먹거리|음식점|식당|밥집|맛있는\s*(곳|집|데)|뭐\s*먹|배고파|배고픈|카페|술집|호프|포차|디저트|브런치|치킨|피자|분식|국밥|고기집|횟집|초밥|중국집|일식|한식|양식|빵집|베이커리|파스타|라멘|냉면|삼겹살|족발|보쌈|떡볶이|돈까스|돈가스|커피)/;
  var FOOD_EN = /\b(restaurants?|food|eat|eats|dinner|lunch|brunch|breakfast|cafe|cafes|coffee|pizza|sushi|burgers?|ramen|bbq|steak(house)?|bakery|diner)\b/i;
  var YELP = { US: 1, CA: 1 };
  function isFood(q) { return FOOD_KO.test(String(q || "")) || FOOD_EN.test(String(q || "")); }
  function foodQuery(pq) {
    /* "오늘 저녁 뭐 먹지" 처럼 때를 나타내는 말만 남으면 '맛집' 을 붙인다 */
    var t = String(pq || "").replace(/(^|\s)(오늘|내일|지금|이따|저녁|점심|아침|야식)(?=\s|$)/g, " ").replace(/\s+/g, " ").trim();
    if (!t) return "근처 맛집";
    if (!isFood(t) && !EAT_SHOP.test(t) && !/(근처|주변)/.test(t)) return t + " 맛집";
    return t;
  }
  function food(pq, c, raw) {
    if (SANCTIONED[c]) return { u: "", w: "맛집", none: "이 지역에서는 맛집 연결을 제공하지 않습니다 (국제 제재 대상 지역)." };
    var pk = piiKind(raw, true);
    if (pk) return { u: "", w: "맛집", none: pk + " 같은 개인정보가 들어 있어 검색하지 않았어요. 지역·음식 이름만 적어 주세요. (coverfo는 개인정보를 저장하지 않습니다)" };
    var fq = foodQuery(pq), res = mapsSearch(fq, c);
    if (c === "KR" || YELP[c]) res.food = { q: fq, c: c };
    return res;
  }
  /* ── 가볼만한곳·명소(v14): 관광지·명소 요청은 명소 화면(cf-attr)으로. 지도 + 투어·입장권(Klook·KKday) 검색 링크 ──
     · 크롤링 없음: 각 서비스가 공개한 검색 주소만 연다. 결제는 그 사이트에서 이용자가 직접(coverfo 는 결제를 받지 않음).
     · 제휴 ID 는 Cloudflare Secret(KLOOK_AID·KKDAY_CID)을 넣었을 때만 링크에 붙는다(/api/shop-ids). 없으면 일반 링크.
     · 제재국·개인정보 확인은 쇼핑·숙소·맛집과 같다(번역기로 보내기 전에 막음). 중국은 지금처럼 高德 지도를 바로 연다. */
  var ATTR_EN = /(things\s*to\s*do|attractions?|sightseeing|places\s*to\s*(visit|see|go)|tourist|landmarks?|must[- ]see|tours?\b)/i;
  function isAttr(q) { q = String(q || ""); return R.place[1].test(q) || ATTR_EN.test(q); }
  function attrArea(pq) {
    /* "부산 가볼만한곳" → "부산" (투어·입장권 사이트 검색어). 지역 이름이 없으면 "" */
    return String(pq || "")
      .replace(/(가\s*볼\s*만\s*한\s*(곳|데)?|가볼만한\s*(곳|데)?|볼\s*만\s*한\s*(곳|데)|관광\s*지|관광|명소|여행\s*지|여행|놀\s*(거리|데|곳)|갈\s*(만\s*한|데|곳)\s*(곳|데)?|볼\s*거리|구경\s*(거리|할\s*(곳|데)?|갈\s*(곳|데)?)|핫플(레이스)?|유명한\s*(곳|데)|데이트\s*(코스|장소)|나들이|놀러\s*(갈|가)\s*(곳|데)?|산책\s*(길|코스)|코스|추천|근처|주변|여기|가까운)/g, " ")
      .replace(/\b(things\s*to\s*do|attractions?|sightseeing|places\s*to\s*(visit|see|go)|tourist(\s*(spots?|places?|attractions?))?|landmarks?|must[- ]see|tours?|top|in|near\s*me|nearby|best|visit|the|to|do|of)\b/gi, " ")
      .replace(/(^|\s)(곳|데)(?=\s|$)/g, " ").replace(/(\S{2,})(에서|에|의)(?=\s|$)/g, "$1")
      .replace(/\s+/g, " ").trim();
  }
  function attr(pq, c, raw) {
    if (SANCTIONED[c]) return { u: "", w: "명소", none: "이 지역에서는 명소·관광 연결을 제공하지 않습니다 (국제 제재 대상 지역)." };
    var pk = piiKind(raw, true);
    if (pk) return { u: "", w: "명소", none: pk + " 같은 개인정보가 들어 있어 검색하지 않았어요. 지역·장소 이름만 적어 주세요. (coverfo는 개인정보를 저장하지 않습니다)" };
    var res = mapsSearch(pq, c);
    if (c !== "CN") res.attr = { q: pq, area: attrArea(pq), c: c };
    return res;
  }
  /* ── v860 🚻 급한 곳 찾기 ── 화장실 · ATM · 환전소 · 주유소 · 주차장 · 전기차 충전소 · 응급실 · 짐 보관
     한국은 카카오맵, 해외는 구글 지도 검색을 연다 (지도 앱이 지금 있는 곳 둘레를 보여 준다 · 위도·경도는 보내지 않음 · 크레딧 0) */
  var URG = [
    ["toilet", "🚻 화장실", "화장실", "public toilet", /화장실|\b(toilets?|restrooms?|washrooms?|bathrooms?)\b|トイレ|お手洗い|厕所|廁所|洗手[间間]|ห้องน้ำ|nhà\s*vệ\s*sinh|\bba[ñn]os?\b/i],
    ["atm", "🏧 ATM", "ATM", "ATM", /\batm\b|에이티엠|현금\s*(인출기|지급기)|현금\s*(을|좀)?\s*(뽑|찾을|인출할)|cajeros?\s*autom[aá]tico|提款机|提款機|自动取款机/i],
    ["fx", "💱 환전소", "환전소", "currency exchange", /환전소|환전\s*(할|하는|되는)\s*(곳|데)|\b(money|currency)\s*exchange\b|両替(所|できる)|casas?\s*de\s*cambio|兑换处|ร้านแลกเงิน/i],
    ["ev", "🔌 전기차 충전소", "전기차 충전소", "EV charging station", /(전기\s*차|전기\s*자동차)\s*(급속\s*)?충전(소)?|(^|\s)충전소|\b(ev|electric\s*(car|vehicle))\s*charg/i],
    ["gas", "⛽ 주유소", "주유소", "gas station", /주유소|기름\s*(넣을|넣는)\s*(곳|데)|\b(gas|petrol|filling)\s*station\b|gasolineras?/i],
    ["park", "🅿️ 주차장", "주차장", "parking", /주차장|주차\s*(할|하는|되는)\s*(곳|데)|\b(parking\s*(lot|garage|space)?|car\s*park)\b/i],
    ["er", "🏥 응급실", "응급실", "hospital emergency room", /응급실|\bemergency\s*room\b/i],
    ["bag", "🧳 짐 보관", "물품보관함", "luggage storage", /짐\s*(을|좀)?\s*(보관|맡길|맡기는)|(물품|수하물)\s*보관(함|소)|코인\s*(락커|라커|로커)|\b(luggage|baggage)\s*storage\b|コインロッカー/i]
  ];
  var URG_ASK = /(찾|어디|어딨|가까|근처|주변|알려|보여|열어|가고\s*싶|갈래|급해|급하|마려|필요|있어|있나|있니|있을까|있는|곳|데(\s|$)|좀\s*$|줘\s*$|\b(where|find|near(by|est)?|closest|need|show|looking)\b|d[oó]nde|cerca|どこ|近く|哪里|哪裡|附近|ที่ไหน|ở\s*đâu)/i;
  var URG_NOT = /(청소|막혔|막힘|막혀|뚫|수리|고장|공사|리모델|인테리어|변기|꿈|요금|수수료|비용|얼마|가격|등록|정기권|월\s*주차|창업|사업|알바|채용|운영|매매|임대|분양|방법|뜻|의미|영어로|일본어로|중국어로|뭐라고|번역|예절|문화|몰카|영상|노래|사고|뉴스|규정|불법|설치|단속|위반|비밀번호|추천\s*제품|용품|세제|휴지|조명|타일|이유|왜|역사|기계|주식|관련주|휴대\s*폰|교통\s*카드|크레딧|맛집|\b(clean(er|ing)?|remodel|repair|design|tiles?|buy|price|fees?|how\s*to|sensor|games?|ticket)\b)/i;
  function urgent(q) {
    var t = String(q || "").trim(); if (!t || t.length > 45 || URG_NOT.test(t) || any(R.navi, t) || any(R.call, t)) return null;
    for (var i = 0; i < URG.length; i++) if (URG[i][4].test(t)) {
      var rest = t.replace(new RegExp(URG[i][4].source, "gi"), " ").replace(/[^\p{L}\p{N}]/gu, "");
      if (!rest || URG_ASK.test(t) || (t.length <= 16 && new RegExp("(" + URG[i][4].source + ")\\s*[!.~]*$", "i").test(t))) return URG[i];   /* "인사동 환전소" */
      return null;
    }
    return null;
  }
  /* "명동 화장실 찾아줘" → 명동 · "화장실 급해" → "" (지금 있는 곳) */
  function urgPlace(q, u) {
    return String(q || "").replace(new RegExp(u[4].source, "gi"), " ").replace(/((배|머리|몸|목|가슴)\s*(이|가)?\s*)?((너무|많이)\s*)?(아파|아픈|다쳤|다쳐)[가-힣]*/g, " ")
      .replace(/(어디\s*(에)?\s*(있어|있나|있니|있을까|있는지|야|예요|에요|인지|지)?|어딨(어|나|니|지)?|찾아\s*(줘|봐|주세요|줄래)?|찾(고|는|을)?\s*(있어|싶어|중)?|알려\s*(줘|주세요)?|보여\s*(줘|주세요)?|열어\s*(줘)?|가고\s*싶(어|은데)?|갈래|급(해|한데|하게|함|히)?(요)?|마려(워)?|필요(해|한데)?|있(어|나|니|는|을까)(요)?|가까운|가까이|제일|가장|근처에?|주변에?|지금|여기서?|이\s*근방|무료|공중|공영|개방|문\s*연|24시(간)?|빨리|해\s*줘|주세요|줘|좀|곳|데|할|하는|수|스테이션)(?=\s|$|[.,!?~])/g, " ")
      .replace(/\b(where('?s)?|is|are|find|me|nearest|nearby|near|closest|need|i|a|an|the|show|looking|for|please|to|there|any|in|at|around|here|public|my|can|you)\b/gi, " ")
      .replace(/(d[oó]nde|est[aá]n?|hay|un|el|cerca|どこ|ですか|近く|哪里|哪裡|附近|在|的|の|は|に|ที่ไหน|อยู่|ở\s*đâu)/gi, function (m) { return /^[a-z]+$/i.test(m) && !/^(d[oó]nde|cerca|hay|el|est[aá]n?)$/i.test(m) ? m : " "; })
      .replace(/[.,!?~¿¡？。]/g, " ").replace(/(\S{2,})(에서|에|의|쪽)(?=\s|$)/g, "$1").replace(/(^|\s)(이|가|은|는|을|를|야|요|에|에서|쪽)(?=\s|$)/g, " ").replace(/\s+/g, " ").trim();
  }
  function urgBuild(q, u, place, c) {
    if (SANCTIONED[c]) return { u: "", w: u[1], none: "이 지역에서는 지도 연결을 제공하지 않습니다 (국제 제재 대상 지역)." };
    var pk = piiKind(q, true);
    if (pk) return { u: "", w: u[1], none: pk + " 같은 개인정보가 들어 있어 검색하지 않았어요. 장소 이름만 적어 주세요." };
    var res = mapsSearch(c === "KR" ? (place ? place + " " : "") + u[2] : c === "CN" ? u[2] : u[3] + (place ? " near " + place : " near me"), c);
    res.w = u[1] + " · " + res.w.replace(/^\S+\s/, "");
    return res;
  }
  /* ── v860 🎟 입장권·투어 ── "경복궁 입장권 예약해 줘" · "입장권 예약" · "오사카 투어 예약" → 명소 창(cf-attr)의 입장권 칸
     · 콘서트·공연·경기·영화·교통 표는 아님 · 장소 이름이 없으면 지금 있는 나라(한국은 큰 도시)로 찾는다 */
  var TKT = /(자유\s*이용권|입장\s*(권|티켓|표)|입장권)|(시티|현지|일일|데이|당일|반일|야경|가이드|버스|보트|크루즈|투어)?\s*투어\s*(상품|티켓|표|버스)?\s*(를|을|좀)?\s*(예약|예매|신청|찾아|추천|알려|보여|있어)|(놀이\s*공원|테마\s*파크|디즈니\s*(랜드|씨)|유니버[설셜]|에버랜드|롯데월드|레고랜드|서울랜드|박물관|미술관|수족관|아쿠아리움|동물원|식물원|전망대|스카이트리|케이블카|워터\s*파크)\s*(스튜디오)?\s*(티켓|표|이용권|예매|예약)/;
  var TKT_EN = /\b(admission|entrance|entry|attraction|theme\s*park|museum|zoo|aquarium|disney(land)?|universal\s*studios)\s*(tickets?|pass(es)?)\b|\b(book|find|buy|reserve)\b.{0,30}\btours?\b|\bentradas?\s+(para|al?|de)\b/i;
  var TKT_NOT = /(콘서트|공연|뮤지컬|영화|연극|야구|축구|농구|배구|골프|페스티벌|팬\s*미팅|티켓팅|월드\s*투어|세계\s*투어|전국\s*투어|앨범|컴백|항공|비행기|기차|열차|ktx|srt|호텔|숙소|펜션|렌터카|택시|맛집|식당|환불|취소|양도|중고|방법|뜻|의미|왜|이유|얼마|가격|요금|코스|일정|동선|디자인|만들|\b(concerts?|movies?|games?|match|refund|cancel|flight|train|hotel|price|how\s*much)\b)/i;
  function isTicket(q) { var t = String(q || ""); return t.length <= 60 && !TKT_NOT.test(t) && (TKT.test(t) || TKT_EN.test(t)); }
  function ticketArea(q) {
    return String(q || "").replace(/(자유\s*이용권|이용권|입장\s*(권|티켓|표)|(시티|현지|일일|데이|당일|반일|야경|가이드|버스|보트)?\s*투어(?=\s|$|예약|예매|상품|티켓)|상품|티켓|(^|\s)표(?=\s|$)|예약|예매|신청|구매|끊어|찾아|추천|알려|보여|있어|해\s*(줘|주세요|줄래)|주세요|줘|봐|좀|싶어|하고|오늘|내일|모레|글피|이번|다음|주말|\d+\s*(명|장|인|매|월|일)|성인|어린이|근처|주변|여기)/g, " ")
      .replace(/\b(admission|entrance|entry|attractions?|tickets?|pass(es)?|book|find|buy|reserve|city|day|guided|walking|tours?|for|to|in|at|of|a|an|the|me|please|near|entradas?|para|al|de)\b/gi, " ")
      .replace(/[.,!?~]/g, " ").replace(/(\S{2,})(에서|에|의|행)(?=\s|$)/g, "$1").replace(/(^|\s)(을|를|이|가|은|는|에|요|할)(?=\s|$)/g, " ").replace(/\s+/g, " ").trim();
  }
  function ticketHere(c) {
    if (c === "KR") return { 109: "서울", 105: "강원", 131: "충북", 133: "대전", 146: "전북", 156: "광주", 143: "대구", 159: "부산", 184: "제주" }[hereArea()] || "서울";
    try { return new Intl.DisplayNames(["en"], { type: "region" }).of(c) || ""; } catch (e) { return ""; }
  }
  function ticket(q, area, c) {
    var a = area || ticketHere(c), res = attr(area || (c === "KR" ? a + " 가볼만한곳" : "tourist attractions in " + a), c, q);
    if (res.none) { res.w = "입장권·투어"; return res; }
    res.w = "🎟 입장권·투어";
    if (res.attr) { res.attr.area = a; res.attr.ticket = 1; res.attr.here = area ? 0 : 1; }
    return res;
  }
  function naviDest(q) {
    return String(q || "").replace(/(으?로\s*)?(길\s*안내|내비게이션|내비|네비게이션|네비|길\s*찾기|길찾기|가는\s*길|가는\s*법|어떻게\s*가(는|요|줘)?|찾아\s*가(줘|기)?|까지\s*가(줘|는|기)?|가는\s*방법|가려면|경로|루트|데려다\s*(줘)?|목적지|운전|틀어\s*줘?|켜\s*줘?|실행(해|해줘)?|알려\s*줘?|해\s*줘|(^|\s)해(?=\s|$)|줘|좀)/g, " ").replace(/(^|\s)길(?=\s|$)/g, " ")
      .replace(/\b(directions?\s*to|navigate\s*to|how\s*(do\s*i|to)\s*get\s*to|route\s*to|take\s*me\s*to|drive\s*to|way\s*to|please|the)\b/gi, " ")
      .replace(/\b(give\s*me|show\s*me|get\s*me|can\s*you|could\s*you|i\s*want\s*to\s*go\s*to|i\s*need)\b/gi, " ").replace(/[.!?。]+\s*$/, "")
      .replace(/(까지|으로|로|에)\s*$/, "").replace(/\s+/g, " ").trim() || q;
  }
  /* ── 길안내(v11): "A에서 B까지" 면 출발지 A·도착지 B, 아니면 도착지만(출발은 현재 위치) ──
     · 여는 곳(2026-10-06 실측): Google Maps·Apple 지도 = 출발·도착이 채워진 경로가 나옴.
       네이버지도·카카오맵 = 경로 주소로는 칸이 비어 나와, 도착지 '장소 검색'으로 열고 화면에서 길찾기를 누르게 한다.
       Waze 는 PC 에서 앱 설치 안내만 나와 쓰지 않는다. 티맵·카카오내비는 웹 공개 주소가 없어 쓰지 않는다.
     · 제재국·개인정보 확인은 쇼핑·숙소·맛집과 같다. 목적지로 쓰는 도로명 주소는 막지 않는다. */
  function naviFromTo(q) {
    var s = String(q || "").trim(), m = s.match(/^(.*?\S)\s*에서\s+(.+)$/) || s.match(/\bfrom\s+(.+?)\s+to\s+(.+)$/i);
    if (m) { var f = naviDest(m[1]), t = naviDest(m[2]); if (f && t && f !== m[1] + m[2]) return { from: f, to: t }; }
    return { from: "", to: naviDest(s) };
  }
  function navi(dest, from, c, raw) {
    if (SANCTIONED[c]) return { u: "", w: "길안내", none: "이 지역에서는 길안내 연결을 제공하지 않습니다 (국제 제재 대상 지역)." };
    var pk = piiKind(raw, true);
    if (pk) return { u: "", w: "길안내", none: pk + " 같은 개인정보가 들어 있어 길안내를 열지 않았어요. 출발지·도착지 이름만 적어 주세요. (coverfo는 개인정보를 저장하지 않습니다)" };
    var res = mapsDir(dest, c);
    /* 한국만 길안내 화면(카카오맵·네이버지도). 해외는 Google Maps 하나라 화면 없이 바로, 중국은 高德 하나 (2026-10-06 결정: 애플 삭제, 한국 구글 삭제) */
    if (c === "KR") res.navi = { to: dest, from: from || "", c: c };
    return res;
  }
  /* 택시 목적지: "택시 불러줘 타임스퀘어로" → 타임스퀘어, "call a cab to Central Park" → Central Park. 없으면 "" (앱만 연다) */
  function taxiDest(q) {
    var t = String(q || "").replace(/(택시|카카오\s*t|카카오티|우버|그랩|리프트|불러\s*줘?|호출\s*해?\s*줘?|잡아\s*줘?|콜\s*해?\s*줘?|태워\s*줘?|보내\s*줘?|와\s*줘?|타고\s*가(자|고|줘)?|해\s*줘?|줘|좀|지금|빨리)/gi, " ")
      .replace(/\b(call|get|hail|book|order|me|a|an|the|taxi|cab|uber|lyft|grab|ride|to|please|now|from\s+here)\b/gi, " ")
      .replace(/(^|\s)(으로|로|에서)(?=\s)/g, " ").replace(/(^|\s)가(는|\s*(자|줘|요))?(?=\s|$)/g, " ")
      .replace(/(까지|으로|로|에)\s*$/, "").replace(/\s+/g, " ").trim();
    return t.length >= 2 ? t : "";
  }
  /* 쇼핑 검색어 다듬기 (v8): 낱말 단위로 군더더기("리뷰 좋은 순으로 알려줘" 등)를 빼고 상품 이름만 남긴다.
     · 앞부분이 같으면 빼는 말(PRE) — "추천해줘·리뷰순·인기많은" 처럼 어미가 붙어도 빠진다
     · 통째로 같아야 빼는 말(EXACT) — "순·싼·모델" 은 "순두부·싼타페·모델Y" 를 지키려고 낱말 전체가 같을 때만
     · 다 빠져서 두 글자도 안 남으면 예전 방식(shopTopicOld) 결과를 쓴다 */
  var SHOP_PRE = ["추천", "알려", "골라", "비교", "최저가", "가성비", "리뷰", "후기", "평점", "별점", "구매", "판매", "팔린", "인기", "베스트", "랭킹", "쇼핑", "판매처", "어디서", "검색", "가격", "얼마", "저렴", "싸게", "싸고", "싼거", "싼걸", "살까", "사고", "사는", "사줘", "살래", "파는", "팔아", "구입", "주문해", "주문하", "어딨", "어디", "나오게", "해줘", "찾아", "보여", "순으로", "순서", "정렬", "좋은", "좋고", "좋다", "좋게", "제일", "가장", "많은", "많이", "높은", "낮은", "할인", "세일", "특가",
    "cheapest", "cheap", "buy", "best", "price", "review", "recommend", "deal", "compare", "shopping", "purchase", "lowest", "rated",
    "결제", "결재", "장바구니", "checkout"];   /* v42 */
  var SHOP_EXACT = ["뭐", "뭐가", "어떤", "좀", "정도", "바로", "순", "싼", "제품", "상품", "모델", "브랜드", "살", "것", "거", "잘", "줘", "해", "요", "곳", "데", "데가", "곳이", "곳을", "사", "주문", "파나요", "파냐",
    "find", "show", "please", "me", "i", "want", "the", "a", "an", "some", "order", "sort", "sorted", "by", "in", "of",
    "화면", "창", "페이지", "화면을", "화면이", "까지", "now"];   /* v42: "결제 화면 보여줘" 의 '화면' 등 (통째로 같을 때만 → '화면보호필름' 은 남음) */
  function shopTopic(q) {
    var toks = String(q || "").replace(/[?？!！.,]/g, " ").split(/\s+/), out = [];
    for (var i = 0; i < toks.length; i++) {
      var w = toks[i], lw = w.toLowerCase(), drop = false; if (!w) continue;
      if (SHOP_EXACT.indexOf(lw) >= 0) drop = true;
      for (var k = 0; !drop && k < SHOP_PRE.length; k++) if (lw.indexOf(SHOP_PRE[k]) === 0) drop = true;
      if (/^\d+\s*개$/.test(w)) drop = true;
      if (!drop) out.push(w);
    }
    var core = out.join(" ").trim();
    return core.length >= 2 ? core : shopTopicOld(q);
  }
  /* v42 모델번호: "tat 1109" 처럼 띄어 쓴 것은 붙이고(영문 2~4자 + 숫자 3~6자만 — "iphone 15" 는 안 붙임),
     영문+숫자가 섞인 4~20자 낱말 중 가장 긴 것. 용량·크기 단위(128gb, 65인치 등)는 모델번호로 보지 않는다 */
  function joinModel(q) { return String(q || "").replace(/(^|[^a-z0-9])([a-z]{2,4})\s+(\d{3,6}[a-z]{0,3})(?=$|[^a-z0-9])/gi, "$1$2$3"); }
  function modelOf(q) {
    var best = "", toks = joinModel(q).split(/[^a-z0-9-]+/i);
    for (var i = 0; i < toks.length; i++) {
      var t = toks[i].replace(/^-+|-+$/g, "");
      if (t.length < 4 || t.length > 20 || !/\d/.test(t) || !/[a-z]/i.test(t)) continue;
      if (/^\d+(gb|tb|mb|mm|cm|kg|mah|hz|khz|ml|kw|w|v|l|g|p|k|fps|inch|in)$/i.test(t)) continue;
      if (t.length > best.length) best = t;
    }
    return best.toUpperCase();
  }
  function shopTopicOld(q) {
    var cut = ["추천", "알려", "골라", "비교", "어떤", "뭐가", "뭐 ", "살까", "사고", "최저가", "가성비", "쇼핑", "구매", "얼마", " recommend", " cheapest", " best price", " under", " buy"], idx = q.length;
    for (var k = 0; k < cut.length; k++) { var p = q.toLowerCase().indexOf(cut[k]); if (p > 0 && p < idx) idx = p; }
    var core = q.slice(0, idx).replace(/\d+\s*개/g, "").replace(/\b(i\s*want\s*to|where\s*can\s*i|find|me|a|the|some)\b/gi, "").replace(/\s+/g, " ").trim();
    return core.length >= 2 ? core : q;
  }
  /* ── 판별 결과 → 열 주소 ── */
  function build(r, c) {
    var q = r.q, k = r.kind;
    if (r.urgent) return urgBuild(q, r.urgent, r.where != null ? r.where : urgPlace(q, r.urgent), c);   /* v860 */
    if (r.ticket) return ticket(q, r.where != null ? r.where : ticketArea(q), c);   /* v860 */
    if (r.lang && !r.query) {
      if (k === "place") r.query = stripL(q, r.lang, ["near"]);
      else if (k === "navi") r.query = stripL(q, r.lang, ["navi"]);
      else if (k === "shop") r.query = stripL(q, r.lang, ["shop"]);
      else if (k === "music") r.query = stripL(q, r.lang, ["music"]);
      else if (k === "taxi") r.query = stripL(q, r.lang, ["taxi", "navi"]);
      else if (k === "delivery") r.query = stripL(q, r.lang, ["delivery"]);
      if (k === "place" && r.lang && !r.query) r.query = q;
    }
    if (k === "place") { var pq = r.query || clean(q); if (/^(근처|주변|여기|가까운|이\s*근방|근방)?$/.test(pq.trim())) pq = (pq.trim() || "근처") + " 맛집"; if (r.eat || isFood(q)) return food(pq, c, q); if (isAttr(q)) return attr(pq, c, q); return mapsSearch(pq, c); }   /* "배고파 근처 뭐 먹지" → 근처 맛집 */
    if (k === "navi") { if (r.query) return navi(r.query, "", c, q); var ft = naviFromTo(q); return navi(ft.to, ft.from, c, q); }
    if (k === "music") return music(r.query || q, c, q);
    if (k === "shop") {
      var sres2 = shop(joinModel(r.query || shopTopic(q)), c, q);
      /* v42: 결제 화면까지 — 한국 + 결제·구매 화면을 말했고 모델번호가 있으면, 홈 화면이 /api/shop-find 로 그 상품 페이지를 찾아 바로 연다 */
      if (sres2 && sres2.shop) { sres2.shop.pay = any(R.shopPay, q); sres2.shop.model = modelOf(sres2.shop.q); }
      return sres2;
    }
    if (k === "call") { var n = numIn(q); if (n) return { u: "tel:" + n, w: "📞 전화" };
      var bf = bookFind(q); if (bf.e && bf.e.tel) return { u: "tel:" + bf.e.tel, w: "📞 " + bf.e.name + " 전화" };
      if (bf.name) return { u: "", w: "전화", need: { kind: "call", name: bf.name, q: q } };
      return { u: "", w: "전화", none: "전화번호나 이름을 같이 말해 주세요 (예: 김씨한테 전화해줘)" }; }
    if (k === "sms") { var n2 = numIn(q), body = (r.body || String(q).replace(/(\+?\d[\d\-\s]{6,}\d)/g, " ").replace(/^\s*.+?(에게|한테|께서|께)/, "").replace(/(문자|메시지|메세지|sms|전송|발신|보내\s*줘?|보내|써\s*줘?|작성|줘|해\s*줘?|해|좀|부탁(해|해줘)?|\btext\b|\bsend\b|\bmessage\b|\bto\b)/gi, " ").replace(/\s+/g, " ").trim().replace(/고\s*$/, ""));
      if (!n2) { var bs = bookFind(q); if (bs.e && bs.e.tel) n2 = bs.e.tel; else if (bs.name) return { u: "", w: "문자", need: { kind: "sms", name: bs.name, q: q } }; }
      return { u: "sms:" + n2 + (body ? "?body=" + E(body) : ""), w: "💬 문자" }; }
    if (k === "taxi") return taxi(r.query || taxiDest(q), c, q);
    if (k === "train" && r.bus) return bus(q, c, r.where);   /* v850 */
    if (k === "train" && r.transit) return transit(q, c, r.where);   /* v841 */
    if (k === "train") return train(q, c, q);
    if (k === "flight") return flight(q, c, q);
    if (k === "weather") return weather(q, c, q);
    if (k === "used") return used(q, c, q);
    if (k === "rental") return rental(q, c, q);
    if (k === "delivery") return delivery(r.query || q, c, q);
    if (k === "pay") return pay(q, c);
    /* 🧳 한 번에 준비(v43): 홈 화면(cf-plan-js)이 /api/plan 으로 계획을 받는다. u 는 그 화면이 없는 옛 홈에서만 쓰는 길(채팅) */
    if (k === "plan") {
      if (SANCTIONED[c]) return { u: "", w: "한 번에 준비", none: "이 지역에서는 여행 연결을 제공하지 않습니다 (국제 제재 대상 지역)." };
      var ppk = piiKind(q, true);
      if (ppk) return { u: "", w: "한 번에 준비", none: ppk + " 같은 개인정보가 들어 있어 보내지 않았어요. 목적지·날짜·인원만 적어 주세요. (coverfo는 개인정보를 저장하지 않습니다)" };
      return { u: "/chat?prompt=" + E(q) + "&mode=discuss", w: "🧳 한 번에 준비", plan: { text: q, c: c } };
    }
    if (k === "kakao") return kakao(q);
    if (k === "stay") { if (r.lang) { var sres = stay(q, c), nm = stripL(stayInfo(q).stay, r.lang, ["stay", "book"]); if (nm && nm !== sres.info.stay) { sres.u = sres.u.split(E(sres.info.stay)).join(E(nm)); if (sres.alt) sres.alt.u = sres.alt.u.split(E(sres.info.stay)).join(E(nm)); sres.info.stay = nm; } return sres; } return stay(q, c); }
    return null;
  }
  /* 한국 밖에서 한국어로 치면 지도·쇼핑 검색어만 영어로 (cf-ui-lang.js 의 무료 번역기, 실패하면 원문) */
  function maybeTranslate(text, c, cb) {
    if (c === "KR" || !KO.test(text) || !(window.cfUiLang && window.cfUiLang.translate)) { cb(text); return; }
    var done = false, t = setTimeout(function () { if (!done) { done = true; cb(text); } }, 2500);
    window.cfUiLang.translate(text, "en", function (out) { if (done) return; done = true; clearTimeout(t); cb(out || text); });
  }
  /* ── v922 💸 크레딧 알림: 해외 장소 목록 · 해외 내주변 · 웹 검색을 부를 때 몇 크레딧인지, 모자라면 무료로 구글 지도를 여는 길을 알려 준다.
     화면 흐름은 그대로 두고 아래쪽에 작은 안내만 띄운다 (요청과 답을 바꾸지 않음) ── */
  var PRICE = { places: 1, near: 1, more: 0.7, search: 0.2 }, PNAME = { places: "🌍 해외 장소 찾기", near: "📍 해외 내주변", more: "📷 사진·영업시간", search: "🔎 웹 검색" }, costT = 0;
  function costSay(parts, ms) {
    try {
      var e = document.getElementById("cf-cost"); if (!parts) { if (e) e.remove(); return; }
      if (!e) { e = document.createElement("div"); e.id = "cf-cost"; e.setAttribute("role", "status"); e.style.cssText = "position:fixed;left:12px;right:12px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:2147481000;max-width:460px;margin:0 auto;background:#1c1440;color:#fff;border-radius:16px;padding:12px 16px;font:600 14.5px/1.55 system-ui,-apple-system,sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.28);text-align:center"; document.body.appendChild(e); }
      e.textContent = ""; parts.forEach(function (p) { var n; if (typeof p === "string") { n = document.createElement("div"); n.style.wordBreak = "keep-all"; } else { n = document.createElement("a"); n.href = p.u; if (/^https:/.test(p.u)) { n.target = "_blank"; n.rel = "noopener noreferrer"; } n.style.cssText = "display:inline-block;margin:8px 4px 0;padding:9px 14px;border-radius:12px;background:#fff;color:#1c1440;text-decoration:none;font-weight:700"; } n.textContent = typeof p === "string" ? p : p.t; e.appendChild(n); });
      clearTimeout(costT); costT = setTimeout(function () { var x = document.getElementById("cf-cost"); if (x) x.remove(); }, ms);
    } catch (e2) {}
  }
  function costWatch() {
    if (window.__cfCost || window.__cfLocal || !window.fetch) return; window.__cfCost = 1; var F = window.fetch;
    window.fetch = function (u, o) {
      var r = F.apply(this, arguments), k = "", b = null;
      try {
        var url = String((u && u.url) || u || ""); if (o && typeof o.body === "string" && /\/api\/(talk-live|near-world)(\?|$)/.test(url)) {
          b = JSON.parse(o.body); k = /near-world/.test(url) ? (b.op === "more" ? "more" : b.kind === "event" ? "" : "near") : b.op === "places" || b.op === "search" ? b.op : "";
        }
      } catch (e) { k = ""; }
      if (!k) return r;
      if (k !== "places" || country() !== "KR") costSay([PNAME[k] + " · " + PRICE[k] + "크레딧"], 12000);   /* 한국 안 장소(카카오)는 무료라 알리지 않음 */
      r.then(function (x) { return x.clone().json(); }).then(function (j) {
        if (j && j.cost > 0) costSay([PNAME[k] + " · " + j.cost + "크레딧 썼어요"], 4000);
        else if (j && j.needCredit) { var q = String(b.q || "").slice(0, 100), a = ["크레딧이 부족해요. " + PNAME[k] + " · 1번 " + j.need + "크레딧"]; if (k === "places" && q) a.push({ t: "🗺 구글 지도로 보기 (무료)", u: "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q) }); if (k === "near") a.push({ t: "🗺 구글 지도 열기 (무료)", u: "https://www.google.com/maps" }); a.push({ t: "크레딧 충전", u: "/pricing" }); costSay(a, 15000); }
        else costSay(null);
      })["catch"](function () { costSay(null); });
      return r;
    };
  }
  try { costWatch(); } catch (e) {}
  /* ── v929 🧳 해외 여행 일정: 날 수에 따라 5~15크레딧이라, 서버가 "몇 크레딧"이라고 물으면 여기서 물어보고 그러자고 할 때만 다시 보낸다 ── */
  function askPay(j, cb) {
    var w = document.createElement("div"), box = document.createElement("div"), done = false;
    function end(v) { if (done) return; done = true; document.removeEventListener("keydown", key); w.remove(); cb(v); }
    function key(e) { if (e.key === "Escape") end(false); }
    function add(tag, css, txt) { var n = document.createElement(tag); n.style.cssText = css; n.textContent = txt; box.appendChild(n); return n; }
    w.id = "cf-ask"; w.style.cssText = "position:fixed;inset:0;z-index:2147482000;background:rgba(20,12,50,.5);display:flex;align-items:center;justify-content:center;padding:20px";
    box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", "크레딧 확인");
    box.style.cssText = "width:100%;max-width:360px;background:#fff;color:#1c1440;border-radius:20px;padding:22px 20px 18px;text-align:center;font-family:system-ui,-apple-system,sans-serif;box-shadow:0 16px 48px rgba(0,0,0,.3);word-break:keep-all";
    add("div", "font:800 19px/1.4 inherit;font-size:19px;font-weight:800", "🧳 해외 여행 일정 " + j.days + "일");
    add("div", "margin:10px 0 0;font-size:16px;line-height:1.6", "장소 · 맛집 · 사진까지 찾아서 짜는 데 " + j.cost + "크레딧이 들어요.");
    add("div", "margin:6px 0 16px;font-size:13.5px;line-height:1.5;color:#5b5675", "실패하면 크레딧을 돌려드려요 · Trip plan for " + j.days + " day(s): " + j.cost + " credits");
    var y = add("button", "display:block;width:100%;min-height:50px;border:0;border-radius:14px;background:#5b21b6;color:#fff;font-size:16px;font-weight:800;cursor:pointer", j.cost + "크레딧으로 짜기");
    var n = add("button", "display:block;width:100%;min-height:46px;margin-top:8px;border:0;border-radius:14px;background:#f1effa;color:#1c1440;font-size:15px;font-weight:700;cursor:pointer", "안 할래요");
    y.type = n.type = "button"; y.onclick = function () { end(true); }; n.onclick = function () { end(false); }; document.addEventListener("keydown", key);
    w.appendChild(box); document.body.appendChild(w); try { y.focus(); } catch (e) {}
  }
  function planWatch() {
    if (window.__cfAsk || window.__cfLocal || !window.fetch) return; window.__cfAsk = 1; var F = window.fetch;
    window.fetch = function (u, o) {
      var me = this, r = F.apply(me, arguments), b = null;
      try { if (o && typeof o.body === "string" && /\/api\/plan(\?|$)/.test(String((u && u.url) || u || ""))) { b = JSON.parse(o.body); if (!b || b.op !== "itin" || b.okCost) b = null; } } catch (e) { b = null; }
      if (!b) return r;
      return r.then(function (x) {
        if (x.status !== 409) return x;
        return x.clone().json().then(function (j) {
          if (!j || j.confirm !== "itin_world" || !(j.cost > 0)) return x;
          return new Promise(function (ok, no) {
            askPay(j, function (yes) {
              if (!yes) { ok(new Response(JSON.stringify({ error: "일정은 짜지 않았어요. 크레딧은 빠지지 않았어요", canceled: true }), { status: 409, headers: { "Content-Type": "application/json" } })); return; }
              b.okCost = j.cost; var p = {}, k; for (k in o) p[k] = o[k]; p.body = JSON.stringify(b); F.call(me, u, p).then(ok, no);
            });
          });
        }, function () { return x; });
      });
    };
  }
  try { planWatch(); } catch (e) {}
  /* ── v922 AI 판단 기억: 같은 말을 또 하면 크레딧 없이 이 폰의 기억으로. 7일 · 최대 60개 · 전화·문자·송금은 기억하지 않음 · 쓴 말 대신 지문(해시)으로 찾는다 ── */
  var AIK = "cf_ai_memo";
  function aiKey(s) { var a = 2166136261, b = 5381; for (var i = 0; i < s.length; i++) { a = Math.imul(a ^ s.charCodeAt(i), 16777619) >>> 0; b = (Math.imul(b, 33) ^ s.charCodeAt(i)) >>> 0; } return a.toString(36) + b.toString(36); }
  function aiMemo(k, v) {
    try {
      var m = JSON.parse(localStorage.getItem(AIK) || "{}"), now = Date.now(), x; for (x in m) if (!(now - m[x].t < 6048e5)) delete m[x];
      if (!v) return m[k] || null;
      m[k] = v; v.t = now; var ks = Object.keys(m).sort(function (p, q) { return m[p].t - m[q].t; }); while (ks.length > 60) delete m[ks.shift()];
      localStorage.setItem(AIK, JSON.stringify(m));
    } catch (e) {} return null;
  }
  /* ── 규칙 실패 시 AI(Claude Haiku 5.5 · v922)에게 한 번: /api/quick-intent ── */
  var AI_FALLBACK = true;   /* v254 AI 판단 라우터 켬: 규칙에 안 걸린 문장을 AI(1회 0.1크레딧)에게 한 번 물음. false 면 바로 채팅으로 */
  var AI_COST = 0.1;   /* 표시용 기본값(1회 0.1). 서버 GET /api/quick-intent 의 cost 로 갱신 */
  function aiClassify(text, c, cb) {
    var tok = null;
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf("sb-") === 0 && k.indexOf("-auth-token") > 0) { var v = JSON.parse(localStorage.getItem(k) || "null"); if (v && v.access_token) tok = v.access_token; } } } catch (e) {}
    if (!tok) { cb(null); return; }
    var mk = aiKey(c + "|" + String(text).replace(/\s+/g, " ").trim()), hit = aiMemo(mk); if (hit) { cb(hit.k ? { kind: hit.k, query: hit.q || "", body: "" } : null); return; }   /* v922 */
    try { if (window.cfQuick && window.cfQuick.onAI) window.cfQuick.onAI(AI_COST); } catch (e) {}
    var done = false, t = setTimeout(function () { if (!done) { done = true; cb(null); } }, 4000);
    fetch("/api/quick-intent", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + tok }, body: JSON.stringify({ text: text, country: c }) })
      .then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && j.kind && !j.error && !/^(call|sms|pay)$/.test(j.kind)) aiMemo(mk, { k: j.kind === "none" ? "" : j.kind, q: j.query || "" }); if (done) return; done = true; clearTimeout(t); cb(j && j.kind && j.kind !== "none" ? j : null); })
      ["catch"](function () { if (done) return; done = true; clearTimeout(t); cb(null); });
  }
  /* ── 공개 API ──
     decide(text, cb): cb({u, w, note?, alt?}) 또는 cb(null → 채팅으로). 비동기(번역·AI). */
  function decide(text, cb, opts) {
    opts = opts || {}; var c = opts.country || country();
    /* v912 ✋ 실행 전 확인(cf-confirm.js): 방금 확인한 말이면 고른 것을 그대로 연다 */
    var CF = opts.country ? null : window.cfConfirm, ok = CF && CF.take(text); if (ok && ok.res) { cb(ok.res); return; }
    var r = ok && ok.k ? ok.k : classify(text);
    var finish = function (res) { if (!res) { cb(null); return; } if (res.none) { cb({ none: res.none, w: res.w }); return; } cb(res); };
    var go = function (rr) {
      if (!rr) { cb(null); return; }
      /* 쇼핑·숙소: 제재국이거나 개인정보 형식이 보이면 번역기로 보내기 전에 바로 막는다 (문장이 밖으로 나가지 않게) */
      if ((rr.kind === "shop" || rr.kind === "stay") && (SANCTIONED[c] || piiKind(rr.q, rr.kind === "stay"))) { finish(build(rr, c)); return; }
      if (rr.kind === "place" && (rr.eat || isFood(rr.q)) && (SANCTIONED[c] || piiKind(rr.q, true))) { finish(build(rr, c)); return; }
      if (rr.kind === "navi" && (SANCTIONED[c] || piiKind(rr.q, true))) { finish(build(rr, c)); return; }
      if (rr.kind === "place" && !isFood(rr.q) && isAttr(rr.q) && (SANCTIONED[c] || piiKind(rr.q, true))) { finish(build(rr, c)); return; }
      if (rr.kind === "delivery" && (SANCTIONED[c] || piiKind(rr.q))) { finish(build(rr, c)); return; }
      if (rr.kind === "taxi" && (SANCTIONED[c] || piiKind(rr.q, true))) { finish(build(rr, c)); return; }
      if (rr.kind === "train" && (SANCTIONED[c] || piiKind(rr.q, true))) { finish(build(rr, c)); return; }
      if (rr.urgent || rr.ticket) {   /* v860: 한국 밖 + 한국어 장소 이름만 영어로 */
        var up = rr.urgent ? urgPlace(rr.q, rr.urgent) : ticketArea(rr.q);
        if (c === "KR" || !up || SANCTIONED[c] || piiKind(rr.q, true) || !KO.test(up)) { finish(build(rr, c)); return; }
        maybeTranslate(up, c, function (en) { finish(build({ kind: "place", q: rr.q, urgent: rr.urgent, ticket: rr.ticket, where: en || up }, c)); });
        return;
      }
      if (rr.transit && c !== "KR") {   /* 🚌 v841: 한국어 도착지는 지도·택시와 같이 영어로 바꿔 연다 */
        var tw = transitWhere(rr.q); if (!tw.to) { finish(build(rr, c)); return; }
        maybeTranslate(tw.to, c, function (en) {
          maybeTranslate(tw.from, c, function (fr) { finish(build({ kind: "train", q: rr.q, transit: true, where: { from: fr || tw.from, to: en || tw.to } }, c)); });
        });
        return;
      }
      if (rr.kind === "flight") { finish(build(rr, c)); return; }
      if (rr.kind === "weather") { finish(build(rr, c)); return; }   /* 날씨: 번역기를 쓰지 않음 */
      if (rr.kind === "used" && (SANCTIONED[c] || piiKind(rr.q))) { finish(build(rr, c)); return; }
      if (rr.kind === "rental") { finish(build(rr, c)); return; }   /* 렌터카: 번역기를 쓰지 않음(도시 이름 → 공항 코드 표) */   /* 항공권: 번역기를 쓰지 않음(도시 이름 → 공항 코드 표) */
      /* 한국 밖 + 한국어 검색어 → 지도·쇼핑·숙소 검색어만 영어로 바꿔 넣는다 (그 나라 서비스가 한국어를 못 알아듣는 경우가 많다) */
      if ((rr.kind === "place" || rr.kind === "navi" || rr.kind === "shop" || rr.kind === "stay" || rr.kind === "taxi") && c !== "KR" && KO.test(rr.query || rr.q)) {
        var base = rr.query || (rr.kind === "place" ? clean(rr.q) : rr.kind === "navi" ? naviDest(rr.q) : rr.kind === "shop" ? shopTopic(rr.q) : rr.kind === "taxi" ? taxiDest(rr.q) : stayInfo(rr.q).stay);
        if (!base) { finish(build(rr, c)); return; }
        maybeTranslate(base, c, function (en) {
          if (rr.kind === "stay") { var res = stay(rr.q, c); if (en && en !== base) { res.u = res.u.split(E(res.info.stay)).join(E(en)); if (res.alt) res.alt.u = res.alt.u.split(E(res.info.stay)).join(E(en)); res.info.stay = en; } finish(res); return; }
          finish(build({ kind: rr.kind, q: rr.q, query: en || base, eat: rr.eat }, c));
        });
        return;
      }
      finish(build(rr, c));
    };
    if (r) { go(r); return; }
    if (opts.noAI || !AI_FALLBACK) { cb(null); return; }
    aiClassify(text, c, function (j) { if (!j) { cb(null); return; } var ak = { kind: j.kind, q: text, query: j.query || "", body: j.body || "" }; if (CF && CF.want(text, ak, c)) { cb({ none: "✋ 고르고 [확인]을 눌러 주세요.", w: "확인" }); return; } go(ak); });
  }
  if (window.__cfLocal && window.cfCountry && window.cfCountry.go) ENGINE = applyEngine(window.cfCountry.go);   /* v910 📱 로컬 화면: 설정표를 스크립트로 받음 */
  if (AI_FALLBACK && !window.__cfLocal) try { fetch("/api/quick-intent").then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && j.cost != null) AI_COST = Number(j.cost) || 0; })["catch"](function () {}); } catch (e) {}
  window.cfQuick = { isTransit: isTransit, transitWhere: transitWhere, /* v866 cf-transit.js */ kma: kma, country: country, setCountry: setCountry, isOverride: isOverride, classify: classify, build: build, decide: decide, stayInfo: stayInfo, foodOf: deliveryFood, amountOf: amountOf, trip: { hotel: tripHotel, flight: tripFlight, car: tripCar, saved: tripSaved, core: stayCore }, aiCost: function () { return AI_COST; }, onAI: null, engine: function () { return ENGINE; } /* v908 설정표를 읽었는지 */,
    /* 세계 주요 경제국 30 (관리자 시험 칩·확인표에 쓰임) */
    COUNTRIES: [["AUTO", "🌐 자동(시간대)"], ["KR", "🇰🇷 대한민국"], ["US", "🇺🇸 미국"], ["JP", "🇯🇵 일본"], ["CN", "🇨🇳 중국"], ["IN", "🇮🇳 인도"], ["GB", "🇬🇧 영국"], ["DE", "🇩🇪 독일"], ["FR", "🇫🇷 프랑스"], ["ES", "🇪🇸 스페인"], ["IT", "🇮🇹 이탈리아"],
      ["CA", "🇨🇦 캐나다"], ["AU", "🇦🇺 호주"], ["BR", "🇧🇷 브라질"], ["MX", "🇲🇽 멕시코"], ["NL", "🇳🇱 네덜란드"], ["CH", "🇨🇭 스위스"], ["SE", "🇸🇪 스웨덴"], ["BE", "🇧🇪 벨기에"], ["AT", "🇦🇹 오스트리아"], ["PL", "🇵🇱 폴란드"], ["TR", "🇹🇷 튀르키예"],
      ["SA", "🇸🇦 사우디"], ["AE", "🇦🇪 UAE"], ["SG", "🇸🇬 싱가포르"], ["HK", "🇭🇰 홍콩"], ["TW", "🇹🇼 대만"], ["TH", "🇹🇭 태국"], ["VN", "🇻🇳 베트남"], ["ID", "🇮🇩 인도네시아"], ["MY", "🇲🇾 말레이시아"], ["AR", "🇦🇷 아르헨티나"],
      ["GR", "🇬🇷 그리스"], ["HU", "🇭🇺 헝가리"], ["SK", "🇸🇰 슬로바키아"], ["BG", "🇧🇬 불가리아"], ["HR", "🇭🇷 크로아티아"], ["RS", "🇷🇸 세르비아"], ["SI", "🇸🇮 슬로베니아"], ["BA", "🇧🇦 보스니아"], ["AL", "🇦🇱 알바니아"], ["MK", "🇲🇰 북마케도니아"], ["MD", "🇲🇩 몰도바"], ["BY", "🇧🇾 벨라루스"]] };
})();

/* v846 📍 설정 '지금 있는 나라'에 열려 있는 17개 나라 더하기 (112 → 129)
   · 홈 설정의 나라 고르기 칸(나라 코드가 100개 넘게 든 select)을 찾아, 없는 나라만 가나다 자리에 끼워 넣는다 (이미 있으면 아무것도 안 함)
   · 고르면 홈이 하던 저장을 그대로 쓰고, 홈이 저장하지 않았을 때만 같은 값(cf_country)으로 저장하고 새로 연다
   · 나라 목록은 functions/api/geo-registry.js 의 PICK 과 같게 유지 */
(function () {
  "use strict";
  if (typeof document === "undefined" || window.__cfPick17 || /^\/(abroad|world|health)(\/|$)/.test(location.pathname)) return;
  window.__cfPick17 = 1;
  var ADD = ["UA", "ZM", "BO", "PY", "GY", "SR", "BZ", "SV", "HN", "NI", "TT", "DM", "VI", "AS", "PG", "TL", "IQ"];
  function dn(l, c) { try { return new Intl.DisplayNames([l], { type: "region" }).of(c) || c; } catch (e) { return c; } }
  function ui() { try { return (window.cfUiLang && window.cfUiLang.lang()) || "ko"; } catch (e) { return "ko"; } }
  function flag(c) { return String.fromCodePoint(0x1F1E6 + c.charCodeAt(0) - 65, 0x1F1E6 + c.charCodeAt(1) - 65); }
  function saved() { try { if (window.cfUiLang && window.cfUiLang.pin) window.cfUiLang.pin(); return String(localStorage.getItem("cf_country") || "").toUpperCase(); } catch (e) { return ""; } }
  function codes(s) { var m = {}, n = 0; for (var i = 0; i < s.options.length; i++) { var v = s.options[i].value; if (/^[A-Z]{2}$/.test(v) && !m[v]) { m[v] = 1; n++; } } return n >= 100 && m.KR ? m : null; }
  function plain(t) { return String(t || "").replace(/^[^\p{L}]+/u, "").trim(); }
  function fill(s) {
    var m = codes(s); if (!m) return false;
    var l = ui(), add = ADD.filter(function (c) { return !m[c]; });
    if (add.length) {
      var last = s.options[s.options.length - 1], box = last.parentNode;
      var kids = Array.prototype.filter.call(box.children, function (o) { return o.tagName === "OPTION" && /^[A-Z]{2}$/.test(o.value); });
      var asc = 0; for (var i = 1; i < kids.length; i++) if (plain(kids[i - 1].textContent).localeCompare(plain(kids[i].textContent), l) <= 0) asc++;
      var sorted = kids.length > 1 && asc >= (kids.length - 1) * 0.9;
      add.forEach(function (c) {
        var o = document.createElement("option"), nm = dn(l, c), at = null; o.value = c; o.textContent = flag(c) + " " + nm;
        if (sorted) for (var k = 0; k < box.children.length; k++) { var x = box.children[k]; if (x.tagName === "OPTION" && /^[A-Z]{2}$/.test(x.value) && kids.indexOf(x) >= 0 && plain(x.textContent).localeCompare(nm, l) > 0) { at = x; break; } }
        box.insertBefore(o, at); kids.push(o);
      });
    }
    var v = saved(); if (ADD.indexOf(v) >= 0 && s.value !== v) s.value = v;
    return true;
  }
  function find() { var a = document.querySelectorAll("select"), r = null; for (var i = 0; i < a.length; i++) if (a[i].options.length >= 100 && fill(a[i])) r = a[i]; return r; }
  var t = null; function soon() { if (t) return; t = setTimeout(function () { t = null; find(); }, 200); }
  function start() { find(); try { new MutationObserver(soon).observe(document.body, { childList: true, subtree: true }); } catch (e) {} }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
  document.addEventListener("pointerdown", function (e) { if (e.target && e.target.tagName === "SELECT") find(); }, true);
  /* 고르기 — 홈이 저장하지 않았을 때만 대신 저장 */
  document.addEventListener("change", function (e) {
    var s = e.target; if (!s || s.tagName !== "SELECT" || ADD.indexOf(s.value) < 0 || !codes(s)) return;
    var c = s.value;
    setTimeout(function () { if (saved() !== c) { try { localStorage.setItem("cf_country", c); } catch (x) { return; } location.reload(); } }, 150);
  }, true);
  /* 🔎 나라 찾기 — 더한 나라도 찾아지게 */
  var hid = [];
  function area(i) { var p = i.parentNode; for (var k = 0; k < 4 && p && p !== document.body; k++, p = p.parentNode) { var a = p.querySelectorAll("select"); for (var j = 0; j < a.length; j++) if (codes(a[j])) return { box: p, sel: a[j] }; } return null; }
  function norm(x) { return String(x).toLowerCase().replace(/[\s·.,-]/g, ""); }
  document.addEventListener("input", function (e) {
    var i = e.target; if (!i || i.tagName !== "INPUT" || !/^(text|search)$/.test(i.type)) return;
    var a = area(i); if (!a) return;
    setTimeout(function () {
      hid.forEach(function (x) { x.style.display = ""; }); hid = [];
      var old = a.box.querySelector(".cf-pk17"); if (old) old.remove();
      var q = norm(i.value); if (!q) return;
      var l = ui(), hit = ADD.filter(function (c) { return norm(dn("ko", c)).indexOf(q) >= 0 || norm(dn("en", c)).indexOf(q) >= 0 || norm(dn(l, c)).indexOf(q) >= 0 || (q.length === 2 && q === c.toLowerCase()); });
      var bt = Array.prototype.map.call(a.box.querySelectorAll("button,a"), function (b) { return b.textContent; });
      hit = hit.filter(function (c) { return !bt.some(function (x) { return x.indexOf(flag(c)) >= 0 || x.indexOf(dn(l, c)) >= 0; }); });
      if (!hit.length) return;
      Array.prototype.forEach.call(a.box.querySelectorAll("*"), function (x) { if (!x.children.length && /목록에 없는 나라|찾는 나라가 없/.test(x.textContent)) { x.style.display = "none"; hid.push(x); } });
      var d = document.createElement("div"); d.className = "cf-pk17"; d.setAttribute("data-cf-noui", "1"); d.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;margin-top:8px";
      hit.forEach(function (c) {
        var b = document.createElement("button"); b.type = "button"; b.textContent = flag(c) + " " + dn(l, c);
        b.style.cssText = "border:1.5px solid #ddd6fe;background:#f1edfb;color:#222;border-radius:999px;padding:8px 13px;font-size:13px;font-weight:600;font-family:inherit;cursor:pointer";
        b.onclick = function (ev) { ev.preventDefault(); ev.stopPropagation(); a.sel.value = c; a.sel.dispatchEvent(new Event("change", { bubbles: true })); };
        d.appendChild(b);
      });
      i.insertAdjacentElement("afterend", d);
    }, 120);
  }, true);
})();

/* ── v854 🛍 홈 'AI 생활비서'의 상품 · 배달 칸 (한국) ──
   · 상품 → 🥕 중고거래 창(당근 · 번개장터 · 중고나라) · 배달 → 🛵 배달 창(배민 · 쿠팡이츠 · 요기요) — 홈 입력칸에서 "중고 ○○" · "○○ 배달"이라고 할 때와 같은 창
     (전에는 두 칸이 포도다 pododa.kr 로 열렸다 · 2026-12-26 결정)
   · 'AI 생활비서' 묶음 안의 두 칸만 바꾼다 — 말로열기 · AI 쇼핑 창의 같은 이름 칸과 한국 밖은 전과 같음
   · 홈에 그 창(cfUsedOpen · cfDlvOpen)이 없으면 아무것도 막지 않고 전처럼 열린다 */
(function () {
  if (typeof document === "undefined" || window.__cfLifeTiles) return;
  window.__cfLifeTiles = 1;
  /* 화면 언어를 바꿔도 원래 한국어 글자로 본다 (cf-ui-lang.js 가 글자마다 __ko 에 남겨 둠) */
  function ko(el) {
    var s = "", w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), n;
    while ((n = w.nextNode())) { var p = n.parentNode && n.parentNode.nodeName; if (p !== "SCRIPT" && p !== "STYLE") s += (n.__ko || n.nodeValue || "") + " "; if (s.length > 4000) break; }
    return s.replace(/\s+/g, " ").trim();
  }
  function word(x) { return String(x || "").replace(/[^가-힣A-Za-z0-9]/g, ""); }
  function tile(t) {
    var el = t && t.nodeType === 1 ? t : t && t.parentNode, name = "";
    var btn = el && el.closest ? el.closest('a,button,[role="button"],[onclick]') : null;
    if (btn) {   /* 칸 안에 작은 설명 글이 더 있어도 이름 글자로 찾는다 */
      var w = document.createTreeWalker(btn, NodeFilter.SHOW_TEXT, null), x;
      if (ko(btn).length <= 60) while ((x = w.nextNode())) { var v = word(x.__ko || x.nodeValue); if (v === "상품" || v === "배달") { name = v; el = btn; break; } }
    } else {
      for (var i = 0; el && el !== document.body && i < 6; i++, el = el.parentNode) {
        var s = word(ko(el));
        if (s === "상품" || s === "배달") { name = s; break; }
        if (s) return "";
      }
    }
    if (!name) return "";
    for (var j = 0; el && el !== document.documentElement && j < 14; j++, el = el.parentNode) {
      var g = ko(el);
      if (/AI\s*생활\s*비서/.test(g)) return /AI에게\s*시키기|AI\s*음성\s*비서/.test(g) ? "" : name;   /* 묶음 밖(홈 전체)까지 올라갔으면 이 칸이 아님 */
    }
    return "";
  }
  function open(name) {
    var a = document.getElementById("cf-shop"), body = document.getElementById("cf-shop-body");
    if (!a || !body) return false;
    if (name === "배달") {
      if (typeof window.cfDlvOpen !== "function") return false;
      window.cfLastCmd = null; window.cfDlvOpen({ food: "", app: "", c: "KR" });
      return a.classList.contains("on");
    }
    if (typeof window.cfUsedOpen !== "function") return false;
    window.cfLastCmd = null; window.cfUsedOpen({ item: "", c: "KR" });
    /* 물건 이름 없이 연 창 — 빈 따옴표 · 빈 검색 주소를 정리 */
    var q = body.querySelector(".sp-q"); if (q) q.textContent = "중고 물건 찾기";
    var HOME = [["daangn.com", "https://www.daangn.com/kr/buy-sell/"], ["bunjang.co.kr", "https://m.bunjang.co.kr/"], ["joongna.com", "https://web.joongna.com/"]];
    Array.prototype.forEach.call(body.querySelectorAll("a.sp-card"), function (c) {
      var d = c.querySelector(".sp-t span"); if (d) d.textContent = d.textContent.replace(/^\s*''\s*/, "");
      HOME.forEach(function (h) { if (String(c.getAttribute("href")).indexOf(h[0]) >= 0) c.setAttribute("href", h[1]); });
    });
    return a.classList.contains("on");
  }
  window.addEventListener("click", function (e) {
    try {
      if (e.button || e.ctrlKey || e.metaKey || !window.cfQuick || window.cfQuick.country() !== "KR") return;
      var n = tile(e.target); if (!n || !open(n)) return;
      e.preventDefault(); e.stopImmediatePropagation();
    } catch (x) {}
  }, true);
})();

/* ── v855 🌤 홈 날씨 창(한국): 네이버 날씨 칸을 빼고 기상청 날씨누리를 맨 위로 (미세먼지를 물으면 에어코리아가 맨 위) ──
   · 기상청 칸과 네이버 칸이 함께 있는 창만 고친다 — 쇼핑·맛집·배달 등 다른 창과 해외는 그대로 */
(function () {
  if (typeof document === "undefined" || window.__cfKma) return;
  window.__cfKma = 1;
  function card(b, h) { return b.querySelector('a.sp-card[href*="' + h + '"]'); }
  function fix(b) {
    var k = card(b, "weather.go.kr"), n = card(b, "search.naver.com"); if (!k || !n) return;
    var a = card(b, "airkorea.or.kr"), q = b.querySelector(".sp-q");
    try { k.setAttribute("href", window.cfQuick.kma(q ? q.textContent : "")); } catch (e) {}
    n.parentNode.insertBefore(k, n); if (a) n.parentNode.insertBefore(a, k); n.remove();
    var d = k.querySelector(".sp-t span"); if (d) d.textContent = "공식 예보 · 동네는 화면의 돋보기에서 선택";
    Array.prototype.forEach.call(b.querySelectorAll(".sp-note p"), function (p) { if (/네이버·기상청/.test(p.textContent)) p.textContent = p.textContent.replace("네이버·기상청", "기상청"); });
  }
  function start() {
    var b = document.getElementById("cf-shop-body"); if (!b) return false;
    new MutationObserver(function () { try { fix(b); } catch (e) {} }).observe(b, { childList: true }); fix(b); return true;
  }
  function boot() { if (start()) return; var n = 0, t = setInterval(function () { if (start() || ++n > 40) clearInterval(t); }, 500); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();

/* ── v860 🎟 명소 창(cf-attr)을 "입장권·투어"로 물어서 열었을 때 ──
   · 입장권 칸을 지도보다 위로 올리고, 한국 밖에서는 GetYourGuide · Viator 검색 단추를 더한다 (일반 링크 · 제휴 아님 · 결제는 그 사이트에서 본인이)
   · "부산 가볼만한곳" 처럼 물었을 때는 전과 같은 창 */
(function () {
  if (typeof document === "undefined" || window.__cfTkt) return;
  window.__cfTkt = 1;
  var cur = null, busy = false, E = encodeURIComponent;
  function card(i, t, d, g, u) {
    var a = document.createElement("a"); a.className = "sp-card"; a.href = u; a.target = "_blank"; a.rel = "noopener"; a.style.background = g; a.setAttribute("data-tkt", "1");
    a.innerHTML = '<div class="sp-i"></div><div class="sp-t"><b></b><span></span></div><div class="sp-b"></div>';
    a.children[0].textContent = i; a.querySelector("b").textContent = t; a.querySelector("span").textContent = d; a.children[2].textContent = t; return a;
  }
  function fix() {
    var b = document.getElementById("cf-shop-body"), t = document.getElementById("cf-shop-title");
    if (!cur || !b || busy || b.querySelector("[data-tkt]")) return;
    var k = b.querySelector('a.sp-card[href*="klook.com"]'); if (!k) return;
    busy = true;
    try {
      if (t) t.textContent = "🎟 입장권·투어";
      var q = b.querySelector(".sp-q"); if (q) { q.textContent = cur.area + " 입장권·투어"; q.setAttribute("data-tkt", "1"); }
      var hs = b.querySelectorAll(".sp-h"), first = hs[0], h = k.previousElementSibling, L = [h], n = k;
      while (n && n.classList.contains("sp-card")) { L.push(n); n = n.nextElementSibling; }
      if (cur.c !== "KR") {
        L.push(card("🎟", "GetYourGuide", cur.area + " 투어·입장권 검색", "linear-gradient(135deg,#ff5533,#d9381e)", "https://www.getyourguide.com/s/?q=" + E(cur.area)));
        L.push(card("🎫", "Viator", cur.area + " 투어·입장권 검색", "linear-gradient(135deg,#1b8a5a,#0f6b44)", "https://www.viator.com/searchResults/all?text=" + E(cur.area)));
      }
      if (h && h.classList.contains("sp-h") && first && first !== h) L.forEach(function (x) { b.insertBefore(x, first); });
      if (cur.here) { var p = document.createElement("div"); p.className = "sp-sub"; p.textContent = "📍 장소 이름이 없어 지금 계신 곳(" + cur.area + ")으로 찾았어요. \"경복궁 입장권\"처럼 이름을 같이 말하면 그곳만 찾아요."; if (q && q.parentNode) q.parentNode.insertBefore(p, q.nextSibling); }
    } catch (e) {}
    busy = false;
  }
  function hook() {
    var f = window.cfAttrOpen; if (typeof f !== "function") return false; if (f.__tkt) return true;
    var g = function (o) {
      cur = o && o.ticket ? o : null;
      /* v865 홈의 '지도 바로 열기'(cfMapGo)가 먼저 가로채 입장권 창이 안 뜨던 것 — 입장권으로 물었을 때만 이 한 번은 창을 연다 */
      var mg = window.cfMapGo, r; if (cur && mg) window.cfMapGo = null;
      try { r = f.apply(this, arguments); } finally { if (cur && mg) window.cfMapGo = mg; }
      fix(); return r;
    };
    g.__tkt = 1; window.cfAttrOpen = g;
    ["cfShopOpen", "cfStayOpen", "cfFoodOpen", "cfNaviOpen", "cfDlvOpen", "cfUsedOpen"].forEach(function (n) { var h = window[n]; if (typeof h === "function") window[n] = function () { cur = null; return h.apply(this, arguments); }; });
    var b = document.getElementById("cf-shop-body"); if (b) try { new MutationObserver(function () { if (cur) fix(); }).observe(b, { childList: true }); } catch (e) {}
    return true;
  }
  function boot() { if (hook()) return; var n = 0, t = setInterval(function () { if (hook() || ++n > 40) clearInterval(t); }, 500); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();

/* v912 ✋ 실행 전 확인 — 홈에서만 (쇼핑·메시지·애매한 예약) */
(function () {
  if (window.__cfLocal || !/^\/(index\.html)?$/.test(location.pathname) || document.getElementById("cf-confirm-js")) return;
  var s = document.createElement("script"); s.id = "cf-confirm-js"; s.src = "/cf-confirm.js?v=914"; (document.head || document.documentElement).appendChild(s);
  var f = document.createElement("script"); f.src = "/cf-sori-fix.js?v=914"; (document.head || document.documentElement).appendChild(f);   /* v914 앱 틱 소리 */
})();
