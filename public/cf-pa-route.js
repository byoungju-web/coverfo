/* coverfo 🤖 홈 입력칸 → 포도야 비서 바로 실행 — public/cf-pa-route.js (v666 · v667 · v671 · v672 · v674 · v724 여러 나라 말 📍 내주변)
   © 2026 coverfo All Rights Reserved

   홈 입력칸(무엇이든 시켜만 주세요!!)에 글로 쓰거나 🎙 말로 한 부탁이 비서가 할 일이면 채팅 대신 그 비서를 열어 첫 단계부터 시작한다.
     예) "엄마 생일 선물 골라줘" → 🎁 기념일 + 선물 · "세탁기에서 소리 나" → 🔧 차 / 집수리 · "오늘 뭐 입지?" → 👕 날씨 + 옷
   · 홈의 Enter · ➤ 보내기 · 🎙 말하기가 모두 같은 길(tryQuick)을 지나므로 거기서 window.cfPaHome(text) 한 번만 부른다.
     (v677: "무엇이든 물어보기"는 이 길을 거치지 않고 바로 chat 으로)
   · 물어보는 말·알아봐 달라는 말("○○ 알아봐줘", "왜 ~야", "뜻", "차이")은 지금처럼 채팅으로 (비서로 보내지 않음).
   · 비서 고르기는 이 폰에서 낱말 규칙으로만 (서버·AI·크레딧 없음). 맞는 규칙이 없으면 지금 흐름(빠른 실행 → 채팅) 그대로.
   · v677: 💬 단추는 지움 — 바로 채팅은 "무엇이든 물어보기" 단추로.
   · 결제·충전 코드는 건드리지 않음.
   v667 🪜 단계 비서: 비서·빠른 실행 어디에도 안 맞아 채팅으로 가던 부탁 중 "해 줘·준비·챙겨·정리·계획" 같은 일 시키는 말은 /step/ (단계 비서)로.
     뜻·의미·왜·설명(EXPLAIN), 인사·잡담, 글쓰기·번역·요약·코드처럼 채팅이 더 잘 맞는 말은 지금처럼 채팅으로 (2026-12-11 결정). 판단은 낱말 규칙(무료).
   v720 📍 "내주변" · "내 주변 열어줘"라고 하면 내주변 화면 (홈 '📍 내주변' 칸과 같음)
   v710 🌍 포도야 world 비서 12개 아이콘: 이름을 말하거나 쓰면("월드 프렌드" · "렌즈 월드" · "월드 헬프" · "World Voice 열어줘") 그 화면을 바로 연다 (낱말 규칙 · 무료)
   v672: 알아봐·찾아봐·조사·검색·비교·확인·추천·정보 알려(RESEARCH)도 단계 비서로 (2026-12-11 결정). 비서 36개를 고를 때(pick)는 전처럼 ASK 면 고르지 않음. */
(function(){
  if(window.cfPaHome) return;
  /* 채팅으로 보낼 말: 알아봐·검색·뜻·이유·설명·차이·역사 */
  var ASK=/(알아\s*봐|알아\s*봐\s*줘|검색|조사해|뜻이|뜻\s*(알려|뭐)|의미|역사|이유|왜\s|^왜|설명해|차이(가|점|는)|정보\s*(알려|좀)|궁금)/;
  /* 순서대로 처음 맞는 비서 (q: 그 비서가 ?q= 로 첫 단계를 받는지) */
  var R=[
    ["money","💰 돈 찾아주기",/(환급금|미환급|놓친\s*돈|숨은\s*돈|잠자는\s*돈|카드\s*포인트\s*(찾|조회)|안\s*쓰는\s*구독)/,0],
    ["waiting","⏳ 기다림 + 예약",/(웨이팅|줄\s*서|대기\s*(몇|팀|시간)|몇\s*팀)/,1],
    ["gift","🎁 기념일 + 선물",/(선물\s*(골라|추천|챙겨|사\s|살|뭐)|기념일\s*(챙겨|선물)|생일\s*선물|어버이날|결혼\s*기념일|집들이\s*선물)/,1],
    ["clinic","🩺 병원 / 약",/(아파(?!트)|아프|감기|기침|열이\s*나|열나|두통|복통|목이\s*아|병원\s*(찾아|예약|가야|알려)|약\s*(챙겨|먹을\s*시간)|진료\s*예약)/,1],
    ["haggle","💬 흥정 / 문의",/(흥정|깎아\s*줘|가격\s*(깎|흥정|문의)|할인\s*(받아|요청|부탁))/,1],
    ["work","📚 업무",/(회의\s*자료|ppt|피피티|발표\s*자료|보고서\s*(써|만들|작성)|회의록)/i,1],
    ["fix","🔧 차 / 집수리",/(고장|수리\s*(해|불러|기사)|누수|물이\s*새|안\s*켜져|작동\s*(안|이\s*안)|소리가\s*나|소리\s*나)/,1],
    ["lang","🗣 외국어",/(번역해|통역해|(영어|일본어|중국어|태국어|베트남어|외국어)로\s*(말|뭐|번역|바꿔)|뭐라고\s*해)/,1],
    ["fridge","🍳 냉장고 + 요리",/(냉장고|뭐\s*해\s*먹|해\s*먹을|반찬\s*(뭐|추천)|있는\s*재료로)/,1],
    ["wear","👕 날씨 + 옷",/(뭐\s*입|입을\s*옷|옷\s*(골라|추천)|코디\s*추천)/,1],
    ["go","🚌 교통 + 약속",/(약속\s*(시간|늦|장소까지)|출발\s*(시간|해야)|몇\s*시에\s*(출발|나가)|늦지\s*않게)/,1],
    ["move","🏃 운동 + 건강",/(운동\s*(뭐|추천|골라|할까|루틴)|스트레칭|홈트)/,1],
    ["pet","🐾 반려동물",/(강아지|고양이|반려\s*(견|묘|동물)|댕댕이|냥이|사료|산책\s*시간)/,1],
    ["tz","🌐 시차 비서",/(시차|(뉴욕|런던|파리|도쿄|베를린|시드니|엘에이|두바이|방콕|싱가포르|밴쿠버|토론토)\s*(은|는)?\s*(지금\s*)?몇\s*시|해외\s*(회의|미팅)\s*시간)/,1],
    ["pay","💳 해외 결제",/(해외\s*결제|환전|해외\s*카드\s*수수료|달러로\s*결제)/,1],
    ["sleep","🌙 잠 비서",/(잠이\s*안|잠\s*안\s*와|수면\s*(계획|시간)|잘\s*시간|몇\s*시에\s*자|불면)/,1],
    ["manner","🤝 글로벌 매너",/(매너|예절|팁\s*문화|금기)/,1],
    ["lost","🔎 잃어버린 물건",/(잃어버|분실|두고\s*(왔|내렸)|어디\s*뒀는지)/,1],
    ["ticket","🎟️ 티켓팅",/(티켓팅|예매\s*(오픈|준비)|콘서트\s*예매|팬미팅\s*예매)/,1],
    ["fan","💜 덕질 / 취미",/(최애|덕질|컴백\s*(언제|소식)|굿즈)/,1],
    ["home1","🏠 첫 자취",/(자취|첫\s*이사|원룸\s*(구|계약)|전입\s*신고)/,0],
    ["due","⏰ 마감 비서",/(마감|과제\s*(해야|제출|계획)|제출\s*(기한|까지|해야))/,0],
    ["meme","😂 밈 비서",/(밈\s*(만들|골라|추천))/,0],
    ["roulette","🎡 챌린지 룰렛",/(룰렛|오늘\s*챌린지)/,0],
    ["duet","🎤 듀엣",/(듀엣)/,0],
    ["cheer","💌 익명 응원",/(익명\s*(응원|으로\s*위로)|위로\s*받고\s*싶)/,0],
    ["brag","🏆 자랑 배틀",/(자랑\s*(배틀|하고\s*싶|할래))/,0],
    ["world","🌍 세계 배틀",/(세계\s*배틀|나라\s*대결)/,0]
  ];
  function pick(t){
    t=String(t||"").replace(/포도야[,，]?\s*/g,"").trim(); if(t.length<2) return null;
    if(ASK.test(t)) return null;   /* 물어보기·알아봐 → 채팅 */
    for(var i=0;i<R.length;i++) if(R[i][2].test(t)) return {p:R[i][0],n:R[i][1],q:!!R[i][3],t:t};
    return null;
  }
  function toast(m){ var t=document.getElementById("cf-quick-toast"); if(!t){ t=document.createElement("div"); t.id="cf-quick-toast"; t.setAttribute("data-cf-noui","1"); t.style.cssText="position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#1f1b33;color:#fff;padding:10px 16px;border-radius:999px;font-size:13px;z-index:99999;box-shadow:0 8px 24px rgba(0,0,0,.25);max-width:92vw;line-height:1.4"; document.body.appendChild(t); } t.textContent=m; t.style.display=""; clearTimeout(t.__t); t.__t=setTimeout(function(){ t.style.display="none"; },2400); }
  function open(u){ try{ if(window.cfPageOpen&&window.cfPageOpen(u)) return; }catch(e){} location.href=u; }
  /* 홈 길(tryQuick)이 부름: 비서가 할 일이면 열고 true */
  window.cfPaPick=pick;
  /* v667 채팅이 더 잘 맞는 말 (인사·잡담 · 글쓰기·번역·요약·코드 · 묻는 말) */
  var CHATY=/(안녕|고마워|감사|ㅋㅋ|ㅎㅎ|심심|사랑해|잘\s*자|반가|(글|시|소설|가사|편지|이메일|메일|자기소개서|댓글|문장)\s*(을|를)?\s*(써|지어|작성)|써\s*줘|작성해|요약해|번역|코드|프로그램\s*짜|함수|뭐야\s*\??$|어때\s*\??$|할까\s*\??$|\?\s*$)/;
  /* v667 일을 시키는 말 → 단계 비서 */
  var DOIT=/(해\s*줘|해\s*주세요|해\s*줄래|줘\s*$|주세요\s*$|준비|챙겨|정리해|계획|짜\s*줘|찾아\s*줘|맡길|맡겨|알아서|부탁)/;
  /* v672 알아봐·찾아봐·조사·검색·비교·확인·추천·정보 알려 같은 "알아내 달라"는 말 → 단계 비서 (2026-12-11 결정 — 전에는 채팅)
     뜻·의미·왜·이유·설명·원리·역사 같은 "설명해 달라"는 말과 인사·글쓰기·번역·코드는 지금처럼 채팅 */
  var RESEARCH=/(알아\s*봐|알아\s*보|알아\s*내|찾아\s*봐|찾아\s*줘|찾아\s*주|검색|서치|조사|비교\s*해|비교\s*좀|비교\s*분석|확인\s*해\s*줘|확인\s*좀|체크\s*해|살펴\s*봐|뒤져|모아\s*줘|추려|골라\s*줘|추천\s*해|추천\s*좀|정보\s*(알려|좀|찾|모아)|(방법|조건|절차|서류|자격|요금|가격|일정|순서|후기|리뷰)\s*(좀\s*)?(알려|정리))/;
  var EXPLAIN=/(뜻이|뜻\s*(알려|뭐|좀)|의미|역사|이유|왜\s|^왜|설명\s*해|원리|궁금|이란\s|이란\?|란\s*뭐)/;
  /* v851 🚌 버스 예매·조회("서울에서 부산 고속버스 알아봐 줘")는 단계 비서가 아니라 빠른 실행(cf-quick.js)이 공식 예매 화면을 연다 */
  function busAsk(text){ try{ var k=window.cfQuick&&window.cfQuick.classify(String(text||"")); if(!k||!k.bus) return false; var b=window.cfQuick.build(k,window.cfQuick.country()); return !!(b&&b.u); }catch(e){ return false; } }
  /* v860 🚻 급한 곳(화장실·ATM·환전소·주유소·주차장…) · 🎟 입장권·투어도 단계 비서가 아니라 빠른 실행으로 */
  function quickAsk(text){ try{ var k=window.cfQuick&&window.cfQuick.classify(String(text||"")); return k&&(k.urgent||k.ticket)?k:null; }catch(e){ return null; } }
  window.cfStepWant=function(text){
    if(window.cfSosPick&&window.cfSosPick(text)) return false;   /* v856 🆘 */
    if(wxWant(text)) return false;   /* v858 🌤 */
    var t=String(text||"").replace(/포도야[,，]?\s*/g,"").trim(); if(t.length<4) return false;
    if(busAsk(t)||quickAsk(t)) return false;
    if(EXPLAIN.test(t)) return false;
    if(RESEARCH.test(t)) return true;
    if(CHATY.test(t)) return false;
    return DOIT.test(t);
  };
  /* v674 단계 비서는 chat 안의 🪜 단계 모드로 (2026-12-11 결정) — chat 서버(app/lib/.server/cfstep.ts)가 같은 규칙으로 알아보고
     관광공사·기상청·웹 검색 자료를 먼저 모아 답에 지도·장소 카드를 붙인다. chat 은 덮개가 아니라 전체 화면으로 연다 */
  window.cfStepOpen=function(text){
    toast("🪜 chat 단계 모드로 진행해요");
    var u="/chat?prompt="+encodeURIComponent(String(text||"").slice(0,400))+"&mode=discuss";
    setTimeout(function(){ location.href=u; },250);
    return true;
  };
  /* v674 화면에서 그대로 하는 비서 (chat 으로 옮기지 않음): 건강·고민(병원/약 · 운동 + 건강 · 잠 · 익명 응원) — chat 대화는 서버에 저장돼서,
     놀이·배틀(밈 · 룰렛 · 듀엣 · 자랑 · 세계 배틀) — 사진·영상을 올리고 겨루는 화면이라서. 나머지 비서 일은 chat 단계 모드로 */
  var PAGE_ONLY={clinic:1,move:1,sleep:1,cheer:1,meme:1,roulette:1,duet:1,brag:1,world:1};
  /* v671 🗺 여행·나들이 코스·일정 짜기 → 단계 비서 (숙소 화면·🧳 한 번에 준비보다 먼저).
     "1월 20일 부산 여행 1박 2일 코스 만들어 줘"가 cf-quick.js 의 '몇 박 + 날짜 → 숙소' 규칙에 걸려 Hotels.com 만 열리던 것 (2026-12-11 실측) */
  var ITIN_T=/(가는데|갈\s*건데|놀러|여행|관광|투어|나들이|데이트|출장|휴가|소풍|드라이브|당일\s*치기|\d+\s*박)/;
  var ITIN_D=/(코스|일정|동선|루트|스케줄|여정|일정표)\s*(을|를|좀|도|로)?\s*(짜|만들|세워|잡아|추천|구성|정리|계획|부탁|알아|찾아|조사|검색|비교|해\s*줘|줘)/;
  window.cfItinWant=function(text){ var t=String(text||""); return ITIN_T.test(t)&&ITIN_D.test(t)&&!EXPLAIN.test(t); };   /* v672: 코스 알아봐줘도 단계 비서 */
  /* v710 🌍 포도야 world 비서 12개 아이콘 — 아이콘 이름(한글로 읽은 말 · 영어)이 들어 있으면 그 화면을 바로 연다 (말로하기 · 글 모두)
     · 🎙 말소리가 글자로 바뀔 때 띄어쓰기가 달라도 되게 \s* · 영어는 대소문자 무관 · 맨 아래는 world 비서 전체 화면 */
  var WD="(월드|월드에|world)\\s*";
  var WORLD=[
    ["World Friend","/world/friend/",new RegExp(WD+"(프렌드|프랜드|프렌즈|friend)|세계\\s*친구|친구\\s*방\\s*(열|만들|들어|가)","i")],
    ["World Live / Shorts","/world/live/",new RegExp(WD+"(라이브|live|쇼츠|숏츠|shorts)|라이브\\s*방송\\s*(열|켜|시작|하)","i")],
    ["World Task","/world/task/",new RegExp(WD+"(태스크|테스크|task)","i")],
    ["World Battle 2.0","/world/battle/",new RegExp(WD+"(배틀|battle)","i")],
    ["AI Passport","/world/passport/",new RegExp("(ai|에이아이|월드|world)\\s*(패스포트|passport)","i")],
    ["World Memory","/world/memory/",new RegExp(WD+"(메모리|memory)","i")],
    ["World Voice","/world/voice/",new RegExp(WD+"(보이스|voice)","i")],
    ["World Learn","/world/learn/",new RegExp(WD+"(런|러닝|learn)","i")],
    ["World Shop","/world/shop/",new RegExp(WD+"(샵|숍|shop)","i")],
    ["World Job","/world/job/",new RegExp(WD+"(잡|job)","i")],
    ["World Help / SOS","/world/help/",new RegExp(WD+"(헬프|help|sos|에스오에스)|^\\s*(sos|에스오에스)\\s*(열어\\s*줘|열어|켜\\s*줘)?\\s*$","i")],
    ["Lens World","/world/?tab=lens",new RegExp("(렌즈|lens)\\s*(월드|world)","i")],
    ["포도야 world 비서","/world/",new RegExp("포도야\\s*(월드|world)|(월드|world)\\s*비서","i")]
  ];
  function worldPick(text){ var t=String(text||""); if(t.length>60) return null; for(var i=0;i<WORLD.length;i++) if(WORLD[i][2].test(t)) return WORLD[i]; return null; }
  window.cfWorldPick=worldPick;
  /* v720 📍 "내주변" · "내 주변 열어줘" → 내주변 화면 (내 위치로 축제·가볼 곳·반려동물·캠핑장 · 위 칩으로 약국·주유소·주차장) */
  var NEAR_RE=/^\s*(📍\s*)?(내\s*주변|내\s*근처)\s*(화면)?\s*(열어\s*줘|보여\s*줘|열어|보여|켜\s*줘|가자|찾아\s*줘)?\s*[.!?]?\s*$/;
  /* v724 🌍 여러 나라 말로 "내 주변" · 종류("pharmacy near me" · "近くの薬局" · "附近的药店") → 그 종류로 바로 (나라 밖이면 구글 지도 · 한국이면 한국 내주변)
     · 한국어 "근처 약국" 같은 말은 지금처럼 (한국 약국·주유소 화면) — 다만 이 폰이 한국 밖(시간대·접속 나라)이면 내주변으로 */
  var NEAR_W=new RegExp("("+[
    "내\\s*주변","내\\s*근처","근처","주변",
    "near\\s*me","nearby","near\\s*here","around\\s*me","around\\s*here","close\\s*by",
    "近く","周辺","近所","付近","附近","周边","周邊","旁边",
    "ใกล้ฉัน","ใกล้ๆ","ใกล้ที่นี่","แถวนี้","ใกล้",
    "gần\\s*đây","gần\\s*tôi","gần\\s*nhất","quanh\\s*đây","xung\\s*quanh",
    "terdekat","dekat\\s*sini","di\\s*sekitar","berhampiran","malapit",
    "cerca\\s*de\\s*m[ií]","cerca\\s*de\\s*aqu[ií]","cercan[oa]s?","perto\\s*de\\s*mim","por\\s*perto",
    "pr[eè]s\\s*de\\s*moi","à\\s*proximit[ée]","autour\\s*de\\s*moi",
    "in\\s*der\\s*n[äa]he","in\\s*meiner\\s*n[äa]he","vicino\\s*a\\s*me","nelle\\s*vicinanze",
    "yak[ıi]n[ıi]mda","yak[ıi]ndaki","рядом","поблизости",
    "بالقرب\\s*مني","قريب\\s*مني","मेरे\\s*पास","आस\\s*पास","आसपास","نزدیک"
  ].join("|")+")","i");
  var NEAR_K=[
    ["pharm",/약국|pharmac|drug\s*store|chemist|薬局|ドラッグストア|药店|藥局|藥房|ร้านขายยา|nhà\s*thuốc|apotek|farmacia|farm[aá]cia|pharmacie|apotheke|eczane|аптек|صيدلية|फार्मेसी|दवा/i],
    ["hosp",/병원|응급실|hospital|clinic|病院|クリニック|医院|醫院|診所|诊所|โรงพยาบาล|bệnh\s*viện|rumah\s*sakit|hospital|h[ôo]pital|krankenhaus|ospedale|hastane|больниц|مستشفى|अस्पताल/i],
    ["atm",/\batm\b|은행|bank|銀行|银行|ธนาคาร|ngân\s*hàng|banco|banque|банк|بنك|बैंक/i],
    ["gas",/주유소|gas\s*station|petrol|fuel|ガソリン|加油站|ปั๊มน้ำมัน|cây\s*xăng|pom\s*bensin|gasolinera|station[-\s]service|tankstelle|benzin|заправк|محطة\s*وقود|पेट्रोल/i],
    ["park",/주차|parking|car\s*park|駐車場|停车场|停車場|ที่จอดรถ|bãi\s*đỗ|parkir|estacionamiento|stationnement|parkplatz|otopark|парковк|موقف|पार्किंग/i],
    ["mart",/편의점|마트|슈퍼|convenience|supermarket|grocery|コンビニ|スーパー|便利店|便利商店|超市|ร้านสะดวกซื้อ|ซูเปอร์|tiện\s*lợi|siêu\s*thị|minimarket|supermercado|supermarch|supermarkt|market|магазин|سوبرماركت|सुपरमार्केट/i],
    ["cafe",/카페|커피|cafe|café|coffee|カフェ|喫茶|咖啡|คาเฟ่|กาแฟ|cà\s*phê|kopi|cafetería|kaffee|kahve|кофе|кафе|مقهى|कैफे/i],
    ["event",/축제|행사|공연|콘서트|events?\b|festival|concert|show\s*tonight|イベント|祭り|ライブ|コンサート|活动|活動|节日|節慶|演唱会|演唱會|เทศกาล|คอนเสิร์ต|sự\s*kiện|lễ\s*hội|acara|konser|evento|concierto|événement|concert|veranstaltung|konzert|etkinlik|фестивал|концерт|فعالية|مهرجان|उत्सव|कार्यक्रम/i],
    ["spot",/가볼|명소|관광|볼거리|attraction|sightseeing|sights|things\s*to\s*do|観光|名所|景点|景點|ที่เที่ยว|địa\s*điểm|tham\s*quan|wisata|turismo|tourist|sehensw|turistik|достопримеч|معالم|पर्यटन/i],
    ["food",/맛집|식당|음식점|밥집|restaurant|food|\beat\b|レストラン|飲食|ご飯|グルメ|餐厅|餐廳|美食|饭店|好吃|吃的|食べ|ร้านอาหาร|nhà\s*hàng|quán\s*ăn|makan|restoran|comida|restaurante|essen|ristorante|lokanta|ресторан|еда|مطعم|रेस्टोरेंट|खाना/i]
  ];
  function nearKind(t){ for(var i=0;i<NEAR_K.length;i++) if(NEAR_K[i][1].test(t)) return NEAR_K[i][0]; return ""; }
  function abroad(){ try{ var c=window.cfUiLang&&window.cfUiLang.country?String(window.cfUiLang.country()||""):""; return !!c&&c!=="KR"; }catch(e){ return false; } }
  function nearAsk(text){
    var t=String(text||"").trim(); if(!t||t.length>60) return null;
    if(NEAR_RE.test(t)) return {k:""};
    if(!NEAR_W.test(t)) return null;
    if(/(방법|뜻|이란|창업|레시피|만드는|번역|how\s+to|what\s+is|meaning)/i.test(t)) return null;   /* 물어보는 말은 채팅으로 */
    var ko=/[가-힣]/.test(t), k=nearKind(t);
    if(ko&&!abroad()) return null;   /* 한국 안의 한국어 "근처 약국" 등은 지금 흐름 그대로 */
    if(ko&&!k&&!/(내\s*주변|내\s*근처)/.test(t)) return null;
    return {k:k};
  }
  window.cfNearAsk=nearAsk;
  /* v856 🆘 "구급차 불러줘 · 경찰 번호 · 대사관 연락처 · 불났어" → 지금 있는 나라의 긴급번호 화면을 바로 (크레딧 0 · 전화는 사람이 번호를 눌러야 걸린다) */
  var SOS=[
    ["a",/(구급\s*차|구급\s*대|앰뷸런스|앰블런스|엠뷸런스|엠블란스)\s*(좀|를|을)?\s*(불러|호출|번호|전화|신고|연락|필요|와\s*줘)|(구급|응급|긴급)\s*(전화\s*)?(번호|신고|전화|연락처)|119\s*(좀|를|에|로)?\s*(불러|신고)|교통\s*사고\s*(가)?\s*났|\b(call|need|get)\s*(me\s*)?(an?\s*)?ambulance|emergency\s*(number|call)|救急車|叫救护车|叫救護車/i],
    ["p",/경찰\s*(에|을|좀)?\s*(번호|전화|신고|불러|연락처)|112\s*(좀|를|에|로)?\s*(불러|신고)|\bcall\s*(the\s*)?police|police\s*number|^\s*(살려|도와)\s*(줘|주세요|줘요)\s*[!.~]*\s*$|^\s*help\s*me\s*[!.]*\s*$/i],
    ["f",/소방\s*(서|차)?\s*(에|를|을|좀)?\s*(번호|전화|신고|불러|연락처)|불\s*(이)?\s*났(어|다|습|는데)|\bcall\s*(the\s*)?fire|fire\s*department\s*number/i],
    ["m",/^\s*(한국|우리\s*나라|대한민국)?\s*(대사관|영사관|영사\s*콜\s*센터)\s*(에)?\s*(번호|전화|연락|긴급|알려)/]
  ];
  var SOS_NOT=/(노래|영상|게임|그림|이미지|만들|그려|장난감|뜻|역사|소설|꿈|통계|뉴스|채용|시험|되는\s*법|되려면)/;
  function sosPick(text){ var t=String(text||""); if(!t||t.length>60||SOS_NOT.test(t)) return ""; for(var i=0;i<SOS.length;i++) if(SOS[i][1].test(t)) return SOS[i][0]; return ""; }
  window.cfSosPick=sosPick;
  /* v858 🌤 글로 쓴 "서울 날씨 알려줘"도 말로 할 때와 같은 날씨 창(기상청 · 에어코리아 · 홈 cf-tour)으로 바로 — 크레딧 0
     · 날씨만 묻는 말일 때만. 3일 넘는 날짜 · 옷 · 여행 · 외국 도시 · 폰이 한국 밖이면 지금 흐름 그대로 */
  var WX_ASK=/(날씨|기온|일기\s*예보|미세\s*먼지|초미세|우산\s*(챙|필요|가져)|(비|눈)\s*(가|이)?\s*(와|올까|오나|오니|올래|온대))/;
  var WX_NOT=/(여행|코스|옷|입|노래|음악|영화|갈\s*만|가볼|맛집|데이트|캠핑|이유|왜|원리|뜻|영어로|번역|작년|지난|어제|역사|기후|평균|알림|매일|깨워|뉴스|기사|써\s*줘|만들|그려|앱|비교|다음\s*주|이번\s*주|주간|주말|한\s*달|다음\s*달|\d+\s*월|일주일|열흘|글피|체온|노트북|제습기|청정기|마스크\s*추천)/;
  var WX_FAR=/(도쿄|동경|오사카|후쿠오카|삿포로|오키나와|교토|나고야|일본|중국|베이징|상하이|홍콩|마카오|대만|타이베이|방콕|태국|푸켓|치앙마이|베트남|하노이|다낭|호치민|나트랑|냐짱|필리핀|마닐라|세부|보라카이|싱가포르|말레이시아|쿠알라|발리|자카르타|인도|몽골|울란바토르|괌|사이판|하와이|미국|뉴욕|엘에이|로스앤젤레스|샌프란시스코|라스베이거스|시애틀|캐나다|밴쿠버|토론토|영국|런던|프랑스|파리|독일|베를린|이탈리아|로마|스페인|바르셀로나|마드리드|유럽|튀르키예|터키|이스탄불|두바이|호주|시드니|멜버른|뉴질랜드|세계|해외)/;
  function wxWant(text){
    var t=String(text||"").trim(); if(t.length<2||t.length>40||!WX_ASK.test(t)||WX_NOT.test(t)||WX_FAR.test(t)||abroad()) return false;
    try{ var T=window.cfTour, p=T&&T.ask&&T.parse&&T.parse(t); return !!(p&&p.kind==="wx"); }catch(e){ return false; }
  }
  /* v862 🧭 한국: 곳 이름 없이 찾는 말("화장실 찾아줘" · "근처 편의점" · "근처 맛집")은 카카오맵을 지금 위치 둘레로 연다 (cf-loc.js cfKakaoNear)
     · 약국·주유소·주차장은 홈의 목록 창이 있으면 그대로 · 소리 앱의 맛집은 홈의 장소 목록 흐름 그대로 · 단계 비서로 가던 말도 그대로 */
  function nearOpen(text,k){
    try{
      if(!window.cfKakaoNear||abroad()) return false;
      k=k||(window.cfQuick&&window.cfQuick.classify(String(text||""))); if(!k||k.kind!=="place"||k.ticket) return false;
      if(!k.urgent&&window.cfStepWant(text)) return false;
      var T=window.cfTour, p=T&&T.parse&&T.parse(String(text)); if(p&&/^(gas|park|pharm)$/.test(p.kind||"")) return false;
      var b=window.cfQuick.build(k,"KR"), m=b&&!b.none&&!b.attr&&/^https:\/\/map\.kakao\.com\/\?q=([^&]+)$/.exec(b.u||""); if(!m) return false;
      if(b.food&&window.cfKakaoSearch&&(window.CoverfoApp||/CoverfoSori/i.test(navigator.userAgent||""))) return false;
      return window.cfKakaoNear(decodeURIComponent(m[1]));
    }catch(e){ return false; }
  }
  window.cfPaHome=function(text){
    var so=sosPick(text);
    if(so){ toast("🆘 긴급번호 열어요"); setTimeout(function(){ open("/world/help/?sos="+so); },50); return true; }
    if(wxWant(text)){ try{ if(window.cfTour.ask(String(text))) return true; }catch(e){} }
    var na=nearAsk(text);
    if(na&&window.cfTour&&window.cfTour.hub){ toast("📍 내주변 열어요"); setTimeout(function(){ window.cfTour.hub(na.k); },250); return true; }
    var wr=worldPick(text);
    if(wr){ toast("🌍 "+wr[0]+" 열어요"); setTimeout(function(){ open(wr[1]); },250); return true; }
    if(window.cfItinWant(text)) return window.cfStepOpen(text);
    var qk=quickAsk(text);
    if(qk){   /* v860 한국의 주유소·주차장은 홈에 있는 목록 창(가격·거리)으로, 나머지는 빠른 실행(지도·입장권 창)으로 */
      if(qk.urgent&&(qk.urgent[0]==="gas"||qk.urgent[0]==="park")&&!abroad()) try{ var T=window.cfTour, p=T&&T.ask&&T.parse&&T.parse(String(text)); if(p&&p.kind===qk.urgent[0]&&T.ask(String(text))) return true; }catch(e){}
      if(nearOpen(text,qk)) return true;   /* v862 */
      return false;
    }
    if(nearOpen(text)) return true;   /* v862 */
    if(busAsk(text)) return false;   /* v851 → 빠른 실행으로 */
    var r=pick(text); if(!r) return false;
    if(!PAGE_ONLY[r.p]) return window.cfStepOpen(text);   /* v674 비서 일 18개 + 웨이팅·티켓팅·반려동물 → chat 단계 모드 (실행은 카드의 단추로 비서 화면) */
    toast("🤖 "+r.n+" 비서가 시작해요 · 채팅으로 물으려면 💬");
    var u="/"+(r.p==="world"?"world-battle":r.p)+"/"+(r.q?"?q="+encodeURIComponent(r.t):"");
    setTimeout(function(){ open(u); },250);
    return true;
  };

  /* v677 💬 단추(입력칸 🎙 옆)는 지움 — '무엇이든 물어보기'가 바로 chat 으로 가는 일을 맡음 (2026-12-11 결정 · app/landing-html.ts) */
})();
