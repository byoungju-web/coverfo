/* coverfo 화면 언어 — 포도톡(pt2.js)의 "화면 언어"와 같은 방식
   ① 자동(시간대 따름): 폰 시간대로 나라를 어림해 그 나라 말로 (준비 안 된 말이면 영어)
   ② 화면의 한국어 글자를 모아 번역해 바꿔 넣고, 한 번 번역한 문장은 이 기기(localStorage)에 적어 둔다 → 다음부터 즉시
   ③ 번역기: 구글(무료) → MyMemory(무료) 순. 키 필요 없음
   ④ 같은 값을 답변 언어(cf-answer-lang)에도 넣어 AI 답변·렌즈 분석·음성 인식 언어가 함께 바뀐다
   홈(landing-html.ts)과 채팅(/chat, root.tsx)에서 같은 파일을 쓴다. */
(function () {
  if (window.cfUiLang) return;
  var LANGS = [
    ["auto", "🌐", "자동(시간대 따름)"],
    ["ko", "🇰🇷", "한국어"],
    ["en", "🇺🇸", "English"],
    ["zh", "🇨🇳", "中文"],
    ["hi", "🇮🇳", "हिन्दी"],
    ["es", "🇪🇸", "Español"],
    ["fr", "🇫🇷", "Français"],
    ["de", "🇩🇪", "Deutsch"]
  ];
  /* 시간대 도시 → [말, 나라 이름, 나라 코드]. 나라 코드는 cf-quick.js(빠른 실행: 지도·쇼핑·송금·숙소를 나라별 앱으로)가 쓴다 */
  var TZ = {
    Seoul: ["ko", "대한민국", "KR"], Pyongyang: ["ko", "조선", "KP"],
    Tokyo: ["ja", "일본", "JP"], Shanghai: ["zh", "중국", "CN"], Chongqing: ["zh", "중국", "CN"], Hong_Kong: ["zh", "홍콩", "HK"], Taipei: ["zh", "대만", "TW"], Macau: ["zh", "마카오", "MO"],
    Kolkata: ["hi", "인도", "IN"], Calcutta: ["hi", "인도", "IN"],
    Madrid: ["es", "스페인", "ES"], Mexico_City: ["es", "멕시코", "MX"], Bogota: ["es", "콜롬비아", "CO"], Buenos_Aires: ["es", "아르헨티나", "AR"], Santiago: ["es", "칠레", "CL"], Lima: ["es", "페루", "PE"],
    Paris: ["fr", "프랑스", "FR"], Brussels: ["fr", "벨기에", "BE"],
    Berlin: ["de", "독일", "DE"], Vienna: ["de", "오스트리아", "AT"], Zurich: ["de", "스위스", "CH"],
    New_York: ["en", "미국", "US"], Detroit: ["en", "미국", "US"], Chicago: ["en", "미국", "US"], Denver: ["en", "미국", "US"], Los_Angeles: ["en", "미국", "US"], Phoenix: ["en", "미국", "US"], Anchorage: ["en", "미국", "US"], Honolulu: ["en", "미국", "US"], Boise: ["en", "미국", "US"],
    Toronto: ["en", "캐나다", "CA"], Vancouver: ["en", "캐나다", "CA"], Edmonton: ["en", "캐나다", "CA"], Winnipeg: ["en", "캐나다", "CA"], Halifax: ["en", "캐나다", "CA"],
    London: ["en", "영국", "GB"], Dublin: ["en", "아일랜드", "IE"],
    Sydney: ["en", "호주", "AU"], Melbourne: ["en", "호주", "AU"], Brisbane: ["en", "호주", "AU"], Perth: ["en", "호주", "AU"], Adelaide: ["en", "호주", "AU"], Auckland: ["en", "뉴질랜드", "NZ"], Singapore: ["en", "싱가포르", "SG"], Manila: ["en", "필리핀", "PH"],
    Bangkok: ["th", "태국", "TH"], Ho_Chi_Minh: ["vi", "베트남", "VN"], Jakarta: ["id", "인도네시아", "ID"],
    Rome: ["it", "이탈리아", "IT"], Amsterdam: ["nl", "네덜란드", "NL"], Lisbon: ["pt", "포르투갈", "PT"], Sao_Paulo: ["pt", "브라질", "BR"], Dubai: ["ar", "아랍에미리트", "AE"],
    Riyadh: ["ar", "사우디아라비아", "SA"], Istanbul: ["tr", "튀르키예", "TR"], Warsaw: ["pl", "폴란드", "PL"], Stockholm: ["sv", "스웨덴", "SE"], Oslo: ["no", "노르웨이", "NO"], Copenhagen: ["da", "덴마크", "DK"], Helsinki: ["fi", "핀란드", "FI"],
    Athens: ["el", "그리스", "GR"], Budapest: ["hu", "헝가리", "HU"], Bratislava: ["sk", "슬로바키아", "SK"], Sofia: ["bg", "불가리아", "BG"], Zagreb: ["hr", "크로아티아", "HR"], Belgrade: ["sr", "세르비아", "RS"],
    Ljubljana: ["sl", "슬로베니아", "SI"], Sarajevo: ["bs", "보스니아 헤르체고비나", "BA"], Tirane: ["sq", "알바니아", "AL"], Skopje: ["mk", "북마케도니아", "MK"], Chisinau: ["ro", "몰도바", "MD"], Minsk: ["ru", "벨라루스", "BY"],
    Kuala_Lumpur: ["ms", "말레이시아", "MY"], Johannesburg: ["en", "남아프리카", "ZA"], Cairo: ["ar", "이집트", "EG"], Karachi: ["ur", "파키스탄", "PK"], Dhaka: ["bn", "방글라데시", "BD"],
    /* v317: 여행·외국인 근로자가 많은 곳 — 전에는 목록에 없어 한국으로 처리되던 시간대 */
    Guam: ["en", "괌", "GU"], Saipan: ["en", "사이판", "MP"], Makassar: ["id", "인도네시아", "ID"], Jayapura: ["id", "인도네시아", "ID"], Pontianak: ["id", "인도네시아", "ID"], Phnom_Penh: ["km", "캄보디아", "KH"], Yangon: ["my", "미얀마", "MM"], Rangoon: ["my", "미얀마", "MM"], Kathmandu: ["ne", "네팔", "NP"], Katmandu: ["ne", "네팔", "NP"], Tashkent: ["uz", "우즈베키스탄", "UZ"], Samarkand: ["uz", "우즈베키스탄", "UZ"], Ulaanbaatar: ["mn", "몽골", "MN"], Ulan_Bator: ["mn", "몽골", "MN"], Vientiane: ["lo", "라오스", "LA"], Saigon: ["vi", "베트남", "VN"], Colombo: ["si", "스리랑카", "LK"], Almaty: ["kk", "카자흐스탄", "KZ"], Moscow: ["ru", "러시아", "RU"], Vladivostok: ["ru", "러시아", "RU"]
  };
  function LS(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function LSS(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function tzGuess() {
    try { var tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; var city = tz.split("/").pop(); if (TZ[city]) return TZ[city]; } catch (e) {}
    try { var nl = (navigator.language || "").slice(0, 2).toLowerCase(); for (var i = 1; i < LANGS.length; i++) if (LANGS[i][0] === nl) return [nl, ""]; } catch (e2) {}
    return ["ko", "대한민국"];
  }
  function pick() { return LS("cf_ui") || "auto"; }
  function lang() {
    var p = pick(); if (p !== "auto") return p;
    var g = tzGuess()[0];
    for (var i = 1; i < LANGS.length; i++) if (LANGS[i][0] === g) return g;
    return "en";
  }
  /* v317: 시간대로 못 맞추면 접속 나라(서버 /api/where — Cloudflare 가 알려주는 나라 코드. 위치(GPS)는 받지 않는다). 이 탭에서 한 번만 묻는다 */
  var CN = { KR: "대한민국", US: "미국", JP: "일본", CN: "중국", TW: "대만", HK: "홍콩", MO: "마카오", TH: "태국", VN: "베트남", PH: "필리핀", ID: "인도네시아", MY: "말레이시아", SG: "싱가포르", KH: "캄보디아", MM: "미얀마", LA: "라오스", NP: "네팔", UZ: "우즈베키스탄", MN: "몽골", KZ: "카자흐스탄", LK: "스리랑카", IN: "인도", BD: "방글라데시", PK: "파키스탄", GU: "괌", MP: "사이판", AU: "호주", NZ: "뉴질랜드", CA: "캐나다", GB: "영국", FR: "프랑스", DE: "독일", IT: "이탈리아", ES: "스페인", PT: "포르투갈", NL: "네덜란드", RU: "러시아", TR: "튀르키예", AE: "아랍에미리트", SA: "사우디아라비아", EG: "이집트", MX: "멕시코", BR: "브라질" };
  function ipCountry() { try { return sessionStorage.getItem("cf_ipc") || ""; } catch (e) { return ""; } }
  function askIp() {
    try { if (sessionStorage.getItem("cf_ipc") != null) return; sessionStorage.setItem("cf_ipc", ""); } catch (e) { return; }
    try { fetch("/api/where", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { var c = j && /^[A-Z]{2}$/.test(j.country || "") ? j.country : ""; try { sessionStorage.setItem("cf_ipc", c); } catch (e) {} }).catch(function () {}); } catch (e) {}
  }
  function where() { var g = tzGuess(); if (g[2]) return g[1] || ""; var ip = ipCountry(); return ip ? countryName(ip) : (g[1] || ""); }
  /* 나라 코드 (US·KR…): 시간대로 어림. 못 맞추면 "" (cf-quick.js 가 KR 로 본다) */
  function country() { var g = tzGuess(); if (g[2]) return g[2]; return ipCountry(); }
  function countryName(code) { for (var k in TZ) if (TZ[k][2] === code) return TZ[k][1]; return CN[code] || code; }
  function cache(l) { try { return JSON.parse(LS("cf_uic_" + l) || "{}"); } catch (e) { return {}; } }
  /* v651 정해 둔 번역(용어집) — 짧은 이름·단추는 기계 번역이 엉뚱해서("포도야 비서" → "Grape, secretary") 사람이 고른 문장으로 바로 바꾼다.
     네트워크 없이 즉시 바뀌고, 예전에 저장된 엉뚱한 번역보다 우선한다. (지금은 English · 다른 말은 아래 이름 보호 + 기계 번역) */
  var GLOSS = {"en": {"로그인 / 가입": "Log in / Sign up", "나의 AI 비서": "My AI Assistant", "＋ 일정 추가": "＋ Add schedule", "🌤 오늘 날씨": "🌤 Today's weather", "무엇이든 시켜만 주세요!!": "Ask me to do anything!!", "무엇이든 물어보기": "Ask anything", "🧊 앱 생성하기 · 3D · 영상": "🧊 Make apps · 3D · Video", "앱 생성하기 · 3D · 영상": "Make apps · 3D · Video", "말로열기": "Voice Open", "릴레이": "Relay", "마켓": "Market", "소리": "Sori", "소리야": "Sori", "포도야 비서": "Podoya Assistant", "말 한마디로 끝까지 맡기는 34가지 비서": "34 assistants that finish the job with one sentence", "AI 대화": "AI Chat", "포도야끼리 약속 · 수다": "Podoyas make plans · chat", "AI 예약": "AI Booking", "맛집 · 숙소 · 항공": "Food · Stays · Flights", "AI 전화걸기": "AI Call", "가게에 전화 예약": "Calls stores to book", "AI에게 시키기": "Let AI Do It", "더보기": "More", "접기": "Less", "전화·문자": "Call · Text", "유튜브": "YouTube", "쇼핑": "Shopping", "배달": "Delivery", "같이 정하기": "Decide Together", "AI 여행 파트너": "AI Travel Partner", "길안내부터 숙소·항공·렌터카까지 말 한마디로": "Directions, stays, flights and car rental in one sentence", "길안내": "Directions", "맛집": "Restaurants", "축제·가볼 곳": "Festivals · Places", "숙소": "Stays", "AI에게 물어보기": "Ask AI", "궁금한 것, 사진 한 장, 택배까지 바로 물어보세요": "Ask anything — a photo, even a parcel", "영상통화 번역": "Video call translation", "오디오·스트림 번역": "Audio · Stream translation", "라이브 청취": "Live listening", "음성통화 번역": "Voice call translation", "AI와 함께 만들기 + 자동화 비서": "Create with AI + Automation", "말로 설명하면 앱·그림·영상·3D, 자주 쓰는 일도 한 번에": "Describe it and get apps, images, video, 3D — and routine tasks done at once", "앱 생성": "Make an app", "이미지": "Image", "영상": "Video", "3D": "3D", "아침 브리핑": "Morning briefing", "업무 비서": "Work assistant", "이용약관": "Terms of Use", "환불정책": "Refund Policy", "개인정보처리방침": "Privacy Policy", "coverfo 사업자정보": "coverfo Business Info", "홈": "Home", "스튜디오": "Studio", "통역": "Interpret", "내 정보": "My Info", "설정": "Settings", "말로 여는 생활서비스": "Everyday services, opened by voice", "흥정·문의": "Haggle · Inquiry", "부탁 비서": "Errand assistant", "AI 전화 예약": "AI phone booking", "대기·환불 대행": "Waiting · Refund help", "중고": "Used goods", "전화": "Call", "문자": "Text", "카톡": "KakaoTalk", "송금": "Send money", "내 연락처": "My contacts", "누리트립": "Nuritrip", "여행쇼츠": "Travel Shorts", "AI 전화 걸기": "AI Call", "일정짜기": "Plan a trip", "장소·후기": "Places · Reviews", "내 주변 명소": "Sights near me", "렌터카": "Car rental", "항공권": "Flights", "기차": "Train", "택시": "Taxi", "날씨": "Weather", "사진 번역": "Photo translation", "메뉴판·안내판": "Menus · Signs", "텍스트 번역": "Text translation", "이어서 하기": "Continue", "내 발자취": "My history", "주문·배송": "Orders · Delivery", "실시간 뉴스": "Live news", "📰 실시간 뉴스": "📰 Live news", "포도야 기능": "Podoya features", "내 작업함": "My works", "AI 쇼핑": "AI Shopping", "AI 건강비서": "AI Health", "알림 · 기념일": "Reminders · Dates", "내 비서 기억": "Assistant memory", "음성 메모·회의록": "Voice memos · Minutes", "뉴스 요약": "News summary", "저장루틴": "Saved routines", "고급기능": "Advanced", "커넥션 허브": "Connection hub", "자동화 비서": "Automation", "🤖 자동화 비서": "🤖 Automation", "친구랑 같이 정할 게 있어요?": "Something to decide with friends?", "링크 하나로 투표 만들기 →": "Make a poll with one link →", "닫기": "Close", "✕ 닫기": "✕ Close", "열기": "Open", "보기": "View", "방법 보기": "How it works", "채팅": "Chat", "일반채팅": "Chat", "통역톡": "Interpret Talk", "사진으로 물어보기": "Ask with a photo", "뉴스를 불러오는 중이에요…": "Loading the news…", "해외에서 접속하면 뉴스를 보여 주지 않아요.": "News isn't shown when you connect from abroad.", "오늘은 내가": "Today, I'll", "다 챙길게": "take care of it all", "오늘은 내가 다 챙길게": "Today, I'll take care of it all", "포도야, 오늘 일정 정리해줘 — 라고 말해보세요": "Try saying “Podoya, sort out my day”", "[+] 일정 추가": "[+] Add schedule", "#오늘 일정 정리": "#Sort my day", "#선물 골라줘": "#Pick a gift", "#룰렛 돌려줘": "#Spin the roulette", "전체": "All", "생활": "Life", "소통": "Social", "업무": "Work", "세계": "World", "눌러서 바로 써보기": "Tap to try", "포도야, ...라고 말해보세요": "Say “Podoya, …”", "맞는 비서를 못 찾았어요. 다른 말로 해 보거나 아래 탭에서 골라 보세요.": "No matching assistant. Try other words or pick from the tabs.", "비서를 누르면 그 화면이 바로 열려요. 위 칸에 하고 싶은 말을 적거나 🎙 말하면 맞는 비서를 찾아 드려요 (말소리는 브라우저의 음성 인식으로 글자가 되고, coverfo 서버로는 보내지 않아요).": "Tap an assistant to open it. Type or 🎙 say what you need above and I'll find the right one (your voice becomes text via the browser's speech recognition and is not sent to the coverfo server).", "비서 34개": "34 assistants", "비서 11개": "11 assistants", "비서 12개": "12 assistants", "비서 5개": "5 assistants", "비서 6개": "6 assistants", "돈 찾아주기": "Find My Money", "기다림 + 예약": "Waiting + Booking", "기념일 + 선물": "Anniversary + Gifts", "병원 / 약": "Clinic / Medicine", "흥정 / 문의": "Haggle / Inquiry", "차 / 집수리": "Car / Home Repair", "외국어": "Languages", "냉장고 + 요리": "Fridge + Cooking", "날씨 + 옷": "Weather + Outfit", "교통 + 약속": "Transit + Meetups", "운동 + 건강": "Exercise + Health", "반려동물": "Pets", "시차 비서": "Time Zone Assistant", "해외 결제 비서": "Overseas Payment", "잠 비서": "Sleep Assistant", "글로벌 매너 비서": "Global Manners", "잃어버린 물건 비서": "Lost Items", "티켓팅 비서": "Ticketing Assistant", "덕질 / 취미 비서": "Fandom / Hobby", "첫 자취 비서": "First Apartment", "마감 비서": "Deadline Assistant", "자랑 배틀": "Brag Battle", "챌린지 룰렛": "Challenge Roulette", "숏폼 자동": "Auto Short-form", "코디 배틀": "Outfit Battle", "밈 비서": "Meme Assistant", "취향 친구": "Taste Friends", "익명 응원": "Anonymous Cheers", "듀엣": "Duet", "방 자랑 배틀": "Room Brag Battle", "플레이리스트 배틀": "Playlist Battle", "한국 여행": "Korea Trip", "해외여행": "Trip Abroad", "놓친 환급금·포인트, 찾는 곳 알려줘요": "Shows where to claim missed refunds & points", "· 놓친 환급금·포인트, 찾는 곳 알려줘요": "· Shows where to claim missed refunds & points", "웨이팅, 포도야가 전화로 물어봐요": "Podoya calls and asks about the wait", "· 웨이팅, 포도야가 전화로 물어봐요": "· Podoya calls and asks about the wait", "기념일 챙기고 선물까지 골라줘요": "Remembers dates and picks a gift", "· 기념일 챙기고 선물까지 골라줘요": "· Remembers dates and picks a gift", "병원 찾고, 물어보고, 약까지 챙겨요": "Find a clinic, ask questions, track meds", "· 병원 찾고, 물어보고, 약까지 챙겨요": "· Find a clinic, ask questions, track meds", "어렵게 말하기, 대신 해줄게요": "I'll say the awkward things for you", "· 어렵게 말하기, 대신 해줄게요": "· I'll say the awkward things for you", "자료 모아 핵심 3줄·PPT까지 만들어요": "Gathers info into 3 key lines and slides", "· 자료 모아 핵심 3줄·PPT까지 만들어요": "· Gathers info into 3 key lines and slides", "차 소리·집 고장, 원인 짚어줘요": "Pinpoints car noises and home breakdowns", "· 차 소리·집 고장, 원인 짚어줘요": "· Pinpoints car noises and home breakdowns", "말하고 싶은 문장, 바로 번역해요": "Translates what you want to say instantly", "· 말하고 싶은 문장, 바로 번역해요": "· Translates what you want to say instantly", "있는 재료로 오늘 메뉴 정해줘요": "Picks today's menu from what you have", "· 있는 재료로 오늘 메뉴 정해줘요": "· Picks today's menu from what you have", "오늘 날씨에 맞는 옷 골라줘요": "Picks clothes for today's weather", "· 오늘 날씨에 맞는 옷 골라줘요": "· Picks clothes for today's weather", "늦지 않게 출발 시간 알려줘요": "Tells you when to leave so you're on time", "· 늦지 않게 출발 시간 알려줘요": "· Tells you when to leave so you're on time", "오늘 할 운동, 같이 골라줘요": "Helps choose today's workout", "· 오늘 할 운동, 같이 골라줘요": "· Helps choose today's workout", "강아지·고양이 일정도 같이 챙겨요": "Keeps track of your dog's or cat's schedule", "· 강아지·고양이 일정도 같이 챙겨요": "· Keeps track of your dog's or cat's schedule", "시차 계산하고 연락 시간 잡아줘요": "Works out time differences and call times", "· 시차 계산하고 연락 시간 잡아줘요": "· Works out time differences and call times", "해외 결제, 환율·수수료 먼저 봐요": "Check exchange rates and fees first", "· 해외 결제, 환율·수수료 먼저 봐요": "· Check exchange rates and fees first", "잘 시각 정하고 시간 맞춰 알려줘요": "Sets a bedtime and reminds you on time", "· 잘 시각 정하고 시간 맞춰 알려줘요": "· Sets a bedtime and reminds you on time", "나라별 예절, 실수 전에 알려줘요": "Etiquette by country, before you slip up", "· 나라별 예절, 실수 전에 알려줘요": "· Etiquette by country, before you slip up", "찾을 곳·신고할 곳 같이 정리해요": "Lists where to look and where to report", "· 찾을 곳·신고할 곳 같이 정리해요": "· Lists where to look and where to report", "티켓팅 시간, 미리 준비해줘요": "Gets you ready before tickets open", "· 티켓팅 시간, 미리 준비해줘요": "· Gets you ready before tickets open", "좋아하는 거, 더 깊게 파줘요": "Digs deeper into what you love", "· 좋아하는 거, 더 깊게 파줘요": "· Digs deeper into what you love", "처음 자취, 할 일부터 정리해요": "Living alone? Start with a to-do list", "· 처음 자취, 할 일부터 정리해요": "· Living alone? Start with a to-do list", "마감 전에 끝내게 시간을 쪼개줘요": "Splits your time to finish before the deadline", "· 마감 전에 끝내게 시간을 쪼개줘요": "· Splits your time to finish before the deadline", "오늘 자랑, 배틀로 붙여줘요": "Put today's brag into a battle", "· 오늘 자랑, 배틀로 붙여줘요": "· Put today's brag into a battle", "오늘 챌린지, 룰렛으로 골라줘요": "Spin the roulette for today's challenge", "· 오늘 챌린지, 룰렛으로 골라줘요": "· Spin the roulette for today's challenge", "숏폼 아이디어·자막까지 만들어줘요": "Short-video ideas, even captions", "· 숏폼 아이디어·자막까지 만들어줘요": "· Short-video ideas, even captions", "오늘 코디, 배틀로 붙여줘요": "Put today's outfit into a battle", "· 오늘 코디, 배틀로 붙여줘요": "· Put today's outfit into a battle", "오늘 기분에 맞는 밈 만들어줘요": "Makes a meme that fits your mood", "· 오늘 기분에 맞는 밈 만들어줘요": "· Makes a meme that fits your mood", "취향 맞는 친구 찾아줘요": "Finds friends who share your taste", "· 취향 맞는 친구 찾아줘요": "· Finds friends who share your taste", "익명으로 응원 나눠요": "Share cheers anonymously", "· 익명으로 응원 나눠요": "· Share cheers anonymously", "듀엣 친구 찾고 영상 나란히 붙여요": "Find a duet partner and put videos side by side", "· 듀엣 친구 찾고 영상 나란히 붙여요": "· Find a duet partner and put videos side by side", "내 방 자랑, 배틀로 붙여줘요": "Put your room into a battle", "· 내 방 자랑, 배틀로 붙여줘요": "· Put your room into a battle", "플레이리스트로 대결해줘요": "Battle with your playlists", "· 플레이리스트로 대결해줘요": "· Battle with your playlists", "외국인 한국 여행, 공항부터 출국까지": "For visitors: from the airport to departure", "· 외국인 한국 여행, 공항부터 출국까지": "· For visitors: from the airport to departure", "해외여행, 출국부터 귀국까지 함께해요": "With you from departure to coming home", "· 해외여행, 출국부터 귀국까지 함께해요": "· With you from departure to coming home"}};
  /* v651 이름 보호: 서비스 이름은 번역기에 보내기 전에 영문 이름으로 바꿔 둔다 (포도야 → "Grape" 같은 직역 막기) */
  function prot(t) { return String(t).replace(/포도야/g, "Podoya").replace(/포도톡/g, "Podotalk").replace(/포도랑/g, "Podolang").replace(/포도다/g, "Pododa").replace(/누리트립/g, "Nuritrip").replace(/소리야/g, "Sori"); }
  function cacheSave(l, o) { LSS("cf_uic_" + l, JSON.stringify(o)); }

  /* ── 번역기 (무료) ── */
  function trGoogle(text, to, ok, fail) {
    try {
      var u = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=ko&tl=" + encodeURIComponent(to) + "&dt=t&q=" + encodeURIComponent(prot(text));
      var t = setTimeout(function () { t = null; fail(); }, 8000);
      fetch(u).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
        if (t === null) return; clearTimeout(t);
        var seg = d && d[0]; if (!seg || !seg.length) { fail(); return; }
        var out = ""; for (var i = 0; i < seg.length; i++) out += (seg[i][0] || "");
        out = out.trim(); if (!out) { fail(); return; } ok(out);
      })["catch"](function () { if (t === null) return; clearTimeout(t); fail(); });
    } catch (e) { fail(); }
  }
  function trMyMemory(text, to, ok, fail) {
    try {
      var u = "https://api.mymemory.translated.net/get?q=" + encodeURIComponent(prot(text)) + "&langpair=" + encodeURIComponent("ko|" + to);
      var t = setTimeout(function () { t = null; fail(); }, 8000);
      fetch(u).then(function (r) { return r.json(); }).then(function (d) {
        if (t === null) return; clearTimeout(t);
        var x = d && d.responseData && d.responseData.translatedText;
        if (x && !/MYMEMORY WARNING|INVALID|NO QUERY/i.test(x)) ok(String(x).trim()); else fail();
      })["catch"](function () { if (t === null) return; clearTimeout(t); fail(); });
    } catch (e) { fail(); }
  }
  function translateOne(text, to, done) { trGoogle(text, to, done, function () { trMyMemory(text, to, done, function () { done(""); }); }); }
  /* 한 문장 번역(밖에서도 씀 — cf-quick.js 가 한국 밖에서 지도·쇼핑 검색어를 영어로 바꿀 때). 실패하면 "" */
  function translate(text, to, done) { var gl = GLOSS[to] && GLOSS[to][String(text || "").trim()]; if (gl) { done(gl); return; } var key = "cf_tr_" + to + "|" + text; var hit = LS(key); if (hit) { done(hit); return; } translateOne(String(text || ""), to || "en", function (out) { if (out) LSS(key, out); done(out || ""); }); }

  /* v322: 처음 번역도 빠르게 — 예전에는 한 문장씩 차례로(한 번에 1개) 물어서 첫 화면이 오래 걸렸다.
     · 여러 문장을 줄바꿈으로 묶어 한 번에 묻고(최대 25문장·1,800자), 묶음 4개를 동시에 보낸다.
     · 돌아온 줄 수가 맞지 않으면 그 묶음만 예전처럼 한 문장씩 다시 묻는다 (틀린 줄에 엉뚱한 번역이 붙지 않게).
     · 저장소(localStorage)는 한 번만 읽고, 쓰기는 모아서 0.4초 뒤에 한 번. 두 번째부터는 저장된 번역으로 바로 바뀐다(예전과 같음). */
  var Q = [], busy = false, seen = {}, paintT = null, active = 0, MAXA = 6, MC = {}, saveT = null;   /* v651 동시에 6묶음 (전에는 4) */
  function memCache(l) { if (!MC[l]) { MC[l] = cache(l); var g = GLOSS[l] || GLOSS[String(l).slice(0, 2)]; if (g) for (var k in g) MC[l][k] = g[k]; } return MC[l]; }
  function memPut(l, k, v) { memCache(l)[k] = v; if (saveT) clearTimeout(saveT); saveT = setTimeout(function () { saveT = null; for (var x in MC) cacheSave(x, MC[x]); }, 400); }
  function trGoogleBatch(texts, to, ok, fail) {
    try {
      var u = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=ko&tl=" + encodeURIComponent(to) + "&dt=t&q=" + encodeURIComponent(texts.map(prot).join("\n"));
      var t = setTimeout(function () { t = null; fail(); }, 9000);
      fetch(u).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
        if (t === null) return; clearTimeout(t);
        var seg = d && d[0]; if (!seg || !seg.length) { fail(); return; }
        var out = ""; for (var i = 0; i < seg.length; i++) out += (seg[i][0] || "");
        var lines = out.split(/\r?\n/);
        while (lines.length > texts.length && !lines[lines.length - 1].trim()) lines.pop();
        if (lines.length !== texts.length) { fail(); return; }
        for (var j = 0; j < lines.length; j++) { lines[j] = lines[j].trim(); if (!lines[j]) { fail(); return; } }
        ok(lines);
      })["catch"](function () { if (t === null) return; clearTimeout(t); fail(); });
    } catch (e) { fail(); }
  }
  function got(l, k, out) { if (!out) return; memPut(l, k, out); if (paintT) clearTimeout(paintT); paintT = setTimeout(paintNow, 120); }
  function pump() {
    while (active < MAXA && Q.length) {
      var l = Q[0].l, batch = [], chars = 0;
      while (Q.length && Q[0].l === l && batch.length < 25 && chars + Q[0].t.length < 1800) { var j = Q.shift(); if (j.one) { if (!batch.length) batch.push(j); else Q.unshift(j); break; } batch.push(j); chars += j.t.length; }
      if (!batch.length) batch.push(Q.shift());
      active++;
      (function (b, l) {
        var fin = function () { active--; pump(); };
        if (b.length === 1) { translateOne(b[0].t, l, function (out) { got(l, b[0].t, out); fin(); }); return; }
        var texts = b.map(function (x) { return x.t; });
        trGoogleBatch(texts, l, function (outs) {
            /* 그대로 돌아온 줄(번역 안 된 줄)은 저장하지 않고 한 문장씩 다시 묻는다 */
            for (var i = b.length - 1; i >= 0; i--) { if (outs[i] === b[i].t) Q.unshift({ t: b[i].t, l: l, one: 1 }); else got(l, b[i].t, outs[i]); }
            fin(); },
          function () { /* 묶음이 안 맞으면 한 문장씩 (앞쪽에 다시 넣어 먼저 처리) */ for (var i = b.length - 1; i >= 0; i--) Q.unshift({ t: b[i].t, l: l, one: 1 }); fin(); });
      })(batch, l);
    }
    busy = active > 0 || Q.length > 0;
  }
  function step() { pump(); }
  var KO = /[가-힣]/;
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, SELECT: 1, OPTION: 1, CODE: 1, PRE: 1, NOSCRIPT: 1 };
  function skipEl(pn) {
    if (!pn) return true;
    if (SKIP[pn.nodeName]) return true;
    try {
      if (pn.closest && pn.closest("[data-cf-noui], .cm-editor, .cm-content, [contenteditable=true], pre, code")) return true;
    } catch (e) {}
    return false;
  }
  function paintNow() {
    var l = lang(); if (l === "ko") return;
    var c = memCache(l), miss = [];
    var walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: function (n) {
      if (!n.nodeValue || !KO.test(n.nodeValue)) return NodeFilter.FILTER_REJECT;
      if (skipEl(n.parentNode)) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    } });
    var n, list = []; while ((n = walk.nextNode())) list.push(n);
    /* v321: 지금 화면에 보이는 글자를 먼저 번역 (숨은 창의 글자는 나중에) */
    var vis = [], hid = {};
    list.forEach(function (node) {
      var raw = node.__ko || node.nodeValue, key = raw.trim(); if (!key) return;
      node.__ko = raw;
      if (c[key]) { node.nodeValue = raw.replace(key, c[key]); return; }
      if (seen[l + "|" + key]) return;
      var shown = false; try { shown = node.parentNode.getClientRects().length > 0; } catch (e) {}
      if (shown) { if (vis.indexOf(key) < 0) vis.push(key); } else hid[key] = 1;
    });
    for (var hk in hid) { if (vis.indexOf(hk) < 0) miss.push(hk); }
    [].forEach.call(document.querySelectorAll("input[placeholder],textarea[placeholder],[title]"), function (el) {
      /* v321: 번역 제외 칸(data-cf-noui)은 안내 글자·제목도 그대로 둔다 (홈 입력칸은 다른 기능들이 안내 글자로 찾는다) */
      try { if (el.closest && el.closest("[data-cf-noui]")) return; } catch (e) {}
      var isTitle = !el.hasAttribute("placeholder");
      var raw = el.__ko || el.getAttribute(isTitle ? "title" : "placeholder") || "";
      if (!KO.test(raw)) return;
      el.__ko = raw;
      if (c[raw]) { el.setAttribute(isTitle ? "title" : "placeholder", c[raw]); return; }
      if (!seen[l + "|" + raw] && miss.indexOf(raw) < 0) miss.push(raw);
    });
    /* v321: 맡긴 것만 '봤음' 표시 — 예전에는 한 번에 80개만 맡기고 나머지도 '봤음'으로 표시해 영영 번역되지 않았다.
       보이는 글자는 줄 맨 앞에, 나머지는 80개씩 (한 개 번역될 때마다 다시 훑으므로 남은 것은 다음 차례에 맡긴다) */
    vis.slice(0, 80).reverse().forEach(function (t) { seen[l + "|" + t] = 1; Q.unshift({ t: t, l: l, one: /\n/.test(t) ? 1 : 0 }); });
    var room = Math.max(0, 80 - Q.length);
    miss.slice(0, room).forEach(function (t) { if (seen[l + "|" + t]) return; seen[l + "|" + t] = 1; Q.push({ t: t, l: l, one: /\n/.test(t) ? 1 : 0 }); });
    if (Q.length) pump();
  }
  var obs = null, obsT = null;
  function watch() {
    if (lang() === "ko") return;
    if (obs) return;
    try {
      obs = new MutationObserver(function () { if (obsT) clearTimeout(obsT); obsT = setTimeout(paintNow, 160); });
      obs.observe(document.body, { childList: true, subtree: true, characterData: true });
    } catch (e) {}
    paintNow();
  }
  function set(v) {
    LSS("cf_ui", v);
    /* 답변 언어도 같이 — 채팅 답변·렌즈 분석·음성 인식이 같은 말을 쓴다 */
    LSS("cf-answer-lang", v === "auto" ? "auto" : v);
    seen = {}; MC = {};
    if (obs) { try { obs.disconnect(); } catch (e) {} obs = null; }
    if (lang() === "ko") { location.reload(); return; }   /* 한국어로 되돌릴 때는 새로 고쳐 원문을 되살린다 */
    watch();
  }
  /* 관리자가 빠른 실행 나라를 시험용으로 바꿔 두었으면 표시 (cf-quick.js 의 localStorage cf_country) */
  function overrideNote() { var o = null; try { o = localStorage.getItem("cf_country"); } catch (e) {} return o ? ' · 앱은 <b>' + esc(countryName(o)) + "</b> 기준 (직접 고름)" : ""; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  /* 설정 칸에 넣는 칩 HTML (홈 사이드바·채팅 사이드바 공용). data-cf-noui: 이 칸 글자는 번역하지 않는다 */
  function chipsHtml() {
    var p = pick();
    return '<div class="cf-ui-lang" data-cf-noui="1">' +
      LANGS.map(function (x) { return '<button type="button" class="cf-ui-chip' + (p === x[0] ? " on" : "") + '" data-cf-ui="' + x[0] + '">' + x[1] + " " + x[2] + "</button>"; }).join("") +
      "</div>" + (where() ? '<div class="cf-ui-where" data-cf-noui="1">🕐 시간대 기준 · <b>' + esc(where()) + "</b>" + overrideNote() + "</div>" : "");
  }
  function mount(el) {
    if (!el) return;
    el.innerHTML = chipsHtml();
    el.addEventListener("click", function (e) {
      var b = e.target && e.target.closest ? e.target.closest("[data-cf-ui]") : null; if (!b) return;
      e.preventDefault(); e.stopPropagation();
      set(b.getAttribute("data-cf-ui"));
      el.innerHTML = chipsHtml();
    });
  }
  if (!document.getElementById("cf-ui-lang-css")) {
    var st = document.createElement("style"); st.id = "cf-ui-lang-css";
    st.textContent = ".cf-ui-lang{display:flex;flex-wrap:wrap;gap:6px;padding:4px 0 2px}" +
      ".cf-ui-chip{border:1.5px solid transparent;background:#f1edfb;color:#222;border-radius:999px;padding:7px 11px;font-size:12.5px;font-weight:600;cursor:pointer;font-family:inherit}" +
      ".cf-ui-chip.on{background:#fff;border-color:#6d28d9;color:#5b21b6}" +
      ".cf-ui-where{font-size:11.5px;color:#777;margin-top:6px}" +
      "html[data-theme=dark] .cf-ui-chip{background:#2a2540;color:#eee}html[data-theme=dark] .cf-ui-chip.on{background:#1b1533;border-color:#a78bfa;color:#e9d5ff}html[data-theme=dark] .cf-ui-where{color:#aaa}";
    (document.head || document.documentElement).appendChild(st);
  }
  window.cfUiLang = { LANGS: LANGS, pick: pick, lang: lang, where: where, country: country, countryName: countryName, translate: translate, set: set, chipsHtml: chipsHtml, mount: mount, paint: paintNow, watch: watch };
  try { if (!tzGuess()[2]) askIp(); } catch (e) {}
  if (document.body) watch(); else document.addEventListener("DOMContentLoaded", watch);
})();
