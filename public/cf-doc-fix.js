/* coverfo 🔒 개인정보 처리방침 문장 바로잡기 — public/cf-doc-fix.js (v901)
   처리방침 본문은 app/landing-html.ts 의 DOCS.privacy 에 있다. 아래 문장만 문서 창(#cf-doc-body)이 열릴 때 바꿔 보여 준다.
   · 📒 송금을 화면에서 빼고 계좌 저장 칸을 없앤 것(v878~v881)에 맞춤 · 🗣️ 소리 비서 음성 회사를 실제 쓰는 대로(Google Gemini 또는 OpenAI — functions/api/talk-live.js)
   · 나중에 본문을 직접 고치면 이 파일은 지워도 된다 (같은 문장이 없으면 아무 일도 하지 않음) */
(function () {
  'use strict';
  if (window.cfDocFix) return; window.cfDocFix = 1;
  var AI = 'Google Gemini 또는 OpenAI';
  /* [예전 말, 새 말] — 글자 한 덩어리(태그 안쪽) 단위 */
  var T = [
    ['내 연락처의 전화번호·계좌번호 (1·6항)', '내 연락처의 전화번호 (1·6항)'],
    ['전화·문자·송금에 쓰는 ', '전화·문자에 쓰는 '],
    ['(이름·전화번호·은행·계좌번호)와', '(이름·전화번호)와'],
    ['장소·음식 — 전화번호·계좌번호는 제외)만 음성 인공지능(OpenAI)에', '장소·음식 — 전화번호는 제외)만 음성 인공지능(' + AI + ')에'],
    ['대답을 만들기 위해 OpenAI 실시간 음성에', '대답을 만들기 위해 ' + AI + ' 실시간 음성에'],
    ['소리 대화(OpenAI)에는', '소리 대화(' + AI + ')에는'],
    ['최근 기억 30줄을 OpenAI 실시간 음성(소리 비서)에', '최근 기억 30줄을 ' + AI + ' 실시간 음성(소리 비서)에'],
    ['인공지능 모델로 글·이미지·영상 생성, 사진 분석', '인공지능 모델로 글·이미지·영상 생성, 🗣️ 소리 비서 음성 대화(' + AI + '), 사진 분석'],
    ['(🧭 카카오맵을 지금 위치 둘레로 열기 — 2항·13항)', '(🧭 카카오맵을 지금 위치 둘레로 열기 · 📒 내 연락처에서 계좌번호 뺌 · 🗣️ 소리 비서에 쓰는 회사 표기 · 🌍 인도네시아·아랍에미리트를 서비스 준비 중으로 — 1항·2항·3항·6항·11항·12항·13항) · 2027년 1월 6일 시행 (🌏 나라별 부속서(한국·미국·일본·스페인어권·호주·뉴질랜드·아시아·중동) · 🌍 튀니지·잠비아·페루·에콰도르를 서비스 준비 중으로 · 국외 이전 동의를 받는 나라 넓힘 · 네 나라에서 커뮤니티 기능 끔 · 📋 맡기는 회사 표를 더 자세히 · 📝 로그인 동의를 나눔 · 🔗 커넥션 허브 새 연결 멈춤 — 1항·2항·3항·5항·7항·11항·12항·13항) · 2027년 1월 8일 시행 (🏝️ 캐나다·카리브·태평양·우크라이나·아프리카 등 15개국 부속서 · 국외 이전 동의를 받는 나라 넓힘 · 유출 신고 기한 · 🍁 퀘벡 주 거주 확인 · 🇺🇸 마이크 동의 기록 · 📍 우크라이나에서 현재 위치 끔 · 🇮🇳 인도 고지문·기능 끔·1년 보관(2027년 5월 13일부터)·대신할 사람 · 🎙 탈퇴하면 음성 메모 글도 삭제 · 🤖 자동으로 하는 일 — 1항·5항·11항·12항·13항)'],
    /* v883 인도네시아·아랍에미리트 준비 중 (functions/api/geo-registry.js 와 같게) */
    ['필리핀·브루나이·인도네시아·캄보디아·', '필리핀·브루나이·캄보디아·'],
    ['몰디브·부탄 · 아랍에미리트·카타르', '몰디브·부탄 · 카타르'],
    ['브루나이·인도네시아·인도·중남미(멕시코', '브루나이·인도·중남미(멕시코'],
    ['제28조, 인도네시아 개인정보보호법, 인도', '제28조, 인도'],
    /* v884 국외 이전 동의를 받는 나라 = 한국 뺀 아시아·중동 20개국 + 중남미 + 아르메니아 (functions/api/geo-policy.js 와 같게) */
    ['12. 일본·동남아·인도·중남미·몽골·라오스·아르메니아 이용자', '12. 아시아(한국 제외)·중동·중남미·캐나다·카리브·태평양·아르메니아·우크라이나·아프리카 이용자'],
    ['일본·싱가포르·말레이시아·필리핀·브루나이·인도·중남미(멕시코', '일본·대만·홍콩·싱가포르·말레이시아·필리핀·브루나이·캄보디아·인도·네팔·파키스탄·몰디브·부탄·카타르·쿠웨이트·이스라엘·이라크·동티모르·중남미(멕시코'],
    ['아르메니아 개인정보보호법 등)', '아르메니아 개인정보보호법 등 · 법에 동의가 꼭 정해져 있지 않은 나라에서도 같은 방법으로 받습니다)'],
    ['일본·동남아·인도·중남미 이용자에게는 12항에 따라', '12항에 적은 나라의 이용자에게는 12항에 따라'],
    ['몽골·라오스·아르메니아에서 로그인 기능을 쓰려면', '몽골·라오스·아르메니아·남아프리카공화국·호주·뉴질랜드·피지·팔라우·파푸아뉴기니·캐나다·바하마·트리니다드토바고·도미니카연방·우크라이나·세이셸·나미비아에서 로그인 기능을 쓰려면'],   /* v887 */
    /* v889 튀니지·잠비아 준비 중 · 호주·뉴질랜드 국외 이전 동의 (functions/api/geo-config.js 와 같게) */
    ['남아프리카공화국·튀니지·잠비아·세이셸', '남아프리카공화국·세이셸'],
    /* v891 페루·에콰도르 준비 중 */
    ['콜롬비아·에콰도르·페루·볼리비아', '콜롬비아·볼리비아'],
    ['콜롬비아·페루 등, 브라질·베네수엘라 제외', '콜롬비아·우루과이 등, 브라질·베네수엘라·페루·에콰도르 제외'],
    /* v886 공통 본문 */
    ['이들 중 일부는 해외에 있습니다.', '이들 중 일부는 해외에 있습니다. 회사마다 정보가 보관되는 기간과 쓰지 않을 때 멈추는 기능을 함께 적었습니다. 회사가 바뀌면 이 표와 13항에 알립니다.'],
    ['계정·크레딧 정보는 가입할 때부터 클라우드 데이터베이스(Supabase)에 보관', '계정·크레딧 정보는 가입할 때부터 대한민국 서울에 있는 클라우드 데이터베이스(Supabase — 운영 회사는 해외 회사)에 보관'],
    ['인공지능·검색 사업자는 답을 만든 뒤 각 사업자 약관에 정한 기간(악용 방지 기록 등)만 보관하고 학습에 쓰지 않음', '인공지능·검색 사업자는 답을 만든 뒤 위 표에 적은 기간만 보관하고 학습에 쓰지 않음'],
    ['피해를 줄이는 방법·회사의 대응과 연락처를 알리고', '피해를 줄이는 방법·회사의 대응과 연락처·손해배상 청구와 분쟁조정 신청 방법을 알리고(정보가 위조·변조·훼손된 경우도 같음)']
  ];
  /* 13항 변경 이력 '2027년 1월 4일 시행' 묶음에 더할 줄 */
  var LOG = [
    '📒 내 연락처(맨 위 한눈에 보기·6항): 송금 기능을 화면에서 빼면서 은행·계좌번호를 저장하는 칸을 없앰 (이름·전화번호만 이용자 기기에 저장)',
    '🗣️ 소리 비서(1항·3항·6항): 말소리와 대화를 전달받는 음성 인공지능 회사를 실제 쓰는 대로 ' + AI + ' 로 바로잡음 (회사 서버에 녹음을 저장하지 않는 것은 같음)',
    '🌍 쓸 수 있는 나라(11항·12항): 인도네시아·아랍에미리트를 서비스 준비 중으로 바꿈 (외국 서비스 등록 의무와 나이 확인 규정을 갖추기 전까지 · 이용자 보호를 위해 시행일 전에 먼저 적용) · 예전에 가입한 분은 그곳에서도 🛡️ 개인정보 보호 센터에서 내 데이터 다운로드와 계정 삭제를 할 수 있음'
  ];
  var LOG6 = [
    '🔗 커넥션 허브(3항): 캘린더·메일·드라이브 같은 앱을 새로 연결하는 것을 잠시 멈춤 — 연결 열쇠를 보관하는 회사(Composio)와 개인정보 처리 계약을 갖출 때까지 · 이미 연결한 앱은 그대로 쓰거나 언제든 끊을 수 있고, 탈퇴하면 자동으로 끊김 (이용자 보호를 위해 시행일 전에 먼저 적용)',
    '🌏 나라별 부속서(11항): 한국·미국·일본·스페인어권 14개국·호주·뉴질랜드·아시아·중동 19개국에 적용되는 법·알려야 할 내용·감독기관을 11항과 🛡️ 개인정보 보호 센터에 넣음 (영어 요약 포함 · 스페인어권은 스페인어, 말레이시아는 말레이어 요약도)',
    '🧑‍💼 책임 주체(11항): 어느 나라에서 써도 개인정보를 책임지는 곳은 대한민국의 커버포(coverfo) 하나임을 분명히 적음',
    '🌍 쓸 수 있는 나라(11항): 튀니지·잠비아를 서비스 준비 중으로 바꿈 (당국 신고·국외 이전 허가, 등록·국내 저장 규정을 확인하고 갖추기 전까지 · 이용자 보호를 위해 시행일 전에 먼저 적용) · 예전에 가입한 분은 그곳에서도 내 데이터 다운로드와 계정 삭제를 할 수 있음',
    '🌍 쓸 수 있는 나라(11항·12항): 페루·에콰도르를 서비스 준비 중으로 바꿈 (해외 회사에도 그 나라에 대리인을 두게 하는 규정이 있어, 대리인을 지정하기 전까지 · 이용자 보호를 위해 시행일 전에 먼저 적용) · 예전에 가입한 분은 그곳에서도 내 데이터 다운로드와 계정 삭제를 할 수 있음',
    '✈️ 국외 이전 동의(12항): 동의를 따로 받는 나라에 대만·홍콩·캄보디아·네팔·파키스탄·몰디브·부탄·카타르·쿠웨이트·이스라엘·이라크·동티모르·호주·뉴질랜드를 더함 (이용자를 더 보호하는 변경이라 시행일 전부터 받음)',
    '🚫 일부 기능을 끈 나라(11항): 파키스탄·네팔·라오스·이라크에 있는 동안 게시판·라이브·친구방·채팅처럼 이용자끼리 글을 주고받는 기능을 쓸 수 없게 함 (외국 소셜미디어의 등록 규정이 있거나 기준이 분명하지 않아 시행일 전에 먼저 적용)',
    '📋 맡기는 회사(3항): 계정 데이터베이스가 대한민국 서울에 있음을 적고, 회사마다 보관 기간과 쓰지 않을 때 멈추는 기능을 더함 · 이미 쓰고 있었지만 빠져 있던 네이버 검색·Open-Meteo 날씨·스마트택배·공공데이터포털을 표에 더함',
    '✋ 공통 내용(1항·2항·5항·7항): 나이 확인·동의 기록, 광고·판매·학습에 쓰지 않는다는 것, 동의 철회·이동·반대·인공지능 설명 요구, 유출 때 피해 구제 안내를 더함',
    '📝 동의 화면(1항·12항): 로그인할 때 만 18세·이용약관·처리방침 확인·계정 기본 정보를 따로따로 받고 기록함 · 🎙 마이크는 처음 쓸 때 왜 쓰는지 먼저 알림 · 남아프리카공화국에서도 국외 이전 동의를 받음 (이용자를 더 보호하는 변경이라 시행일 전부터 적용)'
  ];
  /* v892 '2027년 1월 8일 시행' 묶음 */
  var LOG8 = [
    '🌤 맡기는 회사(3항): 일정 알림·아침 브리핑의 날씨를 기상청과 MET Norway 로 바꾸고 Open-Meteo 를 표에서 뺌 · 여행 일정 만들기의 국내 명소·맛집을 한국관광공사 자료로 바꿈',
    '🏝️ 나라별 부속서(11항): 캐나다·바하마·벨리즈·가이아나·수리남·트리니다드토바고·도미니카연방·피지·팔라우·파푸아뉴기니·우크라이나·세이셸·나미비아·남아프리카공화국·아르메니아에 적용되는 법·알려야 할 내용·감독기관을 더함 (수리남은 네덜란드어, 우크라이나는 우크라이나어 요약도)',
    '✈️ 국외 이전 동의(12항): 동의를 따로 받는 나라에 캐나다·바하마·트리니다드토바고·도미니카연방·피지·팔라우·파푸아뉴기니·우크라이나·세이셸·나미비아를 더함 (이용자를 더 보호하는 변경이라 시행일 전부터 받음)',
    '🚨 유출 신고 기한(11항 부속서): 푸에르토리코는 소비자보호부(DACO)에 10일 안, 엘살바도르는 사이버보안청·검찰총장실·이용자에게 72시간 안에, 괌은 이용자에게 지체 없이, 호주는 30일 안에 조사를 마치고, 세이셸은 감독기관에 72시간 안에 알리는 것을 적음',
    '📍 현재 위치를 끈 나라(11항): 우크라이나에 있는 동안 현재 위치를 쓰는 기능을 끔 (그 나라가 위치 정보를 감독기관에 알려야 하는 정보로 정하고 있어, 이용자 보호를 위해 시행일 전에 먼저 적용)',
    '🇮🇳 인도(11항): 받는 정보와 목적·철회·불만 방법을 모은 고지문을 영어·힌디어·한국어로 따로 만들어 로그인하기 전에 보여 주고 본 기록을 남김 · 인도에 있는 동안 게시판·여행 커뮤니티·세계 배틀·포도야 친구와 🧠 기억하기를 끔 (인도 규칙에 따라 1년 보관해야 할 정보를 줄이려는 것 · 이용자를 더 보호하는 변경이라 시행일 전부터 적용)',
    '🇮🇳 인도 1년 보관(2항·11항 부속서): 인도에서 가입한 분의 정보는 2027년 5월 13일부터, 지우거나 탈퇴한 뒤에도 인도 규칙에 따라 1년 보관한 뒤 자동으로 지움 · 서버만 볼 수 있는 잠긴 곳에 둠 · 다른 나라에서 가입한 분은 지금과 같음',
    '🇮🇳 인도 대신할 사람(5항·11항 부속서): 세상을 떠나거나 스스로 할 수 없게 됐을 때 권리를 대신 쓸 사람을 정하는 기능을 넣음 · 이름과 연락처는 받지 않고 코드를 알아보는 값만 저장함 · 요청이 들어오면 이용자에게 알리고, 30일 동안 계정이 쓰이지 않았을 때만 내려받기와 계정 삭제를 할 수 있음',
    '🎙 음성 메모(2항): 탈퇴하면 음성 메모를 받아쓴 글도 자동으로 지우게 고침 (지금까지는 메모를 하나씩 지울 때만 지워졌음 · 이미 탈퇴한 분의 남은 글도 찾아 지움)',
    '🤖 자동으로 하는 일(5항): 공개로 올리거나 친구방에 보내는 사진·영상과 방송 장면의 자동 검사와, 신고가 쌓인 글·방을 저절로 숨기거나 멈추는 것을 적음 (이미 하고 있던 것을 더 분명히 알림)',
    '💳 매달 자동 충전(1항): 카드 회사 이름과 카드 끝자리가 남는 것을 적음 (이미 하고 있던 것을 더 분명히 알림 · 카드번호 전체는 저장하지 않음)',
    '🍁 퀘벡 주(1항·11항): 퀘벡 주에 사는 분에게는 제공하지 않음을 분명히 적고, 캐나다에서 로그인할 때 퀘벡 주에 살지 않는지 확인하고 기록함 (시행일 전부터 적용) · 예전에 가입한 분은 내 데이터 다운로드와 계정 삭제를 할 수 있음',
    '🎙 미국 마이크 동의(1항·11항 부속서): 미국에서 웹과 소리 앱(새 판부터)으로 마이크를 처음 쓸 때 따로 동의를 받고 기록함 · 목소리로 누구인지 알아내지 않고 성문을 만들거나 저장하지 않음을 적음 (이용자를 더 보호하는 변경이라 시행일 전부터 적용)'
  ];
  /* v886 3항 맡기는 회사 표 — [사업자 칸 첫 글, 위치(빈칸이면 그대로), 보관, 쓰지 않으면] · 기간은 각 회사 공식 문서를 확인한 것만(2026-12-28), 확인 못 한 곳은 '그 회사 처리방침에 따름' */
  var OWN = '그 회사의 개인정보 처리방침에 따름';
  var V = [
    ['Supabase', '대한민국 (서울) — 운영 회사는 해외 회사', '2항의 기간 (탈퇴하면 삭제, 백업은 최대 7일)', '로그인과 모든 로그인 기능'],
    ['Cloudflare', '전 세계 분산 — 미국 회사', '만든 파일과 분석 결과는 2항의 기간', '사이트 전체 (꼭 필요함)'],
    ['Anthropic, OpenAI', '미국 — Google 은 시설이 있는 다른 나라에서도 잠깐 처리할 수 있음', 'Anthropic·OpenAI 최대 30일, Google Gemini 55일 (악용 방지용 · 약관 위반이나 법에 따른 경우 더 길 수 있음)', '인공지능 답·만들기·소리 비서'],
    ['포도랑', '', '이용 표는 12시간 · 통화 연결 기록은 포도랑과 Twilio 의 개인정보 처리방침에 따름', '전화통역'],
    ['Samsung SmartThings', '', OWN, '집안 기기 켜고 끄기'],
    ['Composio', '', "'끊기'를 누를 때까지 (지금은 이미 연결한 분만 해당하며 새 연결은 받지 않음)", '커넥션 허브'],
    ['Telegram', '해외 (여러 나라의 서버에 나눠 보관)', '이용자의 텔레그램 대화방에 남음 (이용자가 지울 수 있음)', '텔레그램 알림·봇·미니앱'],
    ['브라우저 알림', '해외 (미국 등)', '알림이 전달될 때까지 · ' + OWN, '웹 알림'],
    ['Brave Software', '', '검색어 최대 90일 (이용자와 연결되지 않음)', '최신 정보 검색'],
    ['MET Norway', '', OWN, '해외 날씨·아침 브리핑 날씨'],
    ['카카오', '', OWN, '길안내 도착지 찾기·내주변'],
    ['Google (Places', '', OWN, '해외 내주변'],
    ['Ticketmaster', '', OWN, '해외 행사 찾기'],
    ['Google (YouTube', '', OWN, '음악 바로 재생'],
    ['토스페이먼츠', '', '전자금융거래법 등 법에서 정한 기간', '충전·결제']
  ];
  var VNEW = [   /* 이미 쓰고 있었지만 표에 없던 곳 (functions/api 에서 확인) */
    ['네이버 (검색 API)', '상품·뉴스·장소·블로그 검색, 홈 입력칸의 한/영 오타 고치기 (검색어나 입력한 낱말만 전달, 이용자 정보는 전달하지 않음)', '대한민국', OWN, '상품 가격·뉴스·후기 찾기, 오타 고치기'],
    ['스마트택배 (스윗트래커)', '배송 조회·배송완료 확인 (택배사·송장번호만 전달)', '대한민국', OWN, '배송 조회·배송완료 알림'],
    ['공공데이터포털 (한국관광공사·기상청 등)', '관광지·축제 찾기, 여행 일정, 한국 날씨 등 (지역 이름이나 찾는 곳의 좌표만 전달, 이용자 정보는 전달하지 않음)', '대한민국', OWN, '관광지·축제 찾기']
  ];
  /* v884 🌏 나라별 부속서 — 11항 끝(12항 제목 앞). 글은 서버 한 곳(functions/api/geo-annex.js) */
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function nm(c) { try { return new Intl.DisplayNames(['ko'], { type: 'region' }).of(c) || c; } catch (e) { return c; } }
  function annex(b, before) {
    var d = document.createElement('div'); d.id = 'cf-annex'; d.innerHTML = '<p><b>🌏 나라별 부속서</b></p><p class="cf-ax">불러오는 중…</p>'; before.parentNode.insertBefore(d, before);
    fetch('/api/geo-policy?annex=1', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.ok || !j.list) throw 0;
      var li = function (k, v) { return '<li><b>' + esc(k) + '</b>: ' + v + '</li>'; };
      var one = function (x) {
        return '<details style="border-top:1px solid #e9e4f7;padding:9px 0 9px 10px"><summary style="cursor:pointer;font-weight:700">' + esc(nm(x.cc)) + '</summary><ul>' + li('적용되는 법', esc(x.law)) + x.items.map(function (i) { return li(i[0], esc(i[1]).replace(/coverfo\.com(\/india\/(?:nominee\/)?)/, '<a href="$1" target="_blank" rel="noopener">coverfo.com$1</a>')); }).join('') +
          li('감독기관', esc(x.authority.name) + (x.authority.url ? ' · <a href="' + esc(x.authority.url) + '" target="_blank" rel="noopener">누리집</a>' : '')) + '</ul>' + (x.more ? '<p lang="' + esc(x.more[0]) + '"><b>' + esc(x.more[1]) + '</b><br>' + esc(x.more[2]) + '</p>' : '') + '</details>';
      };
      d.innerHTML = '<p><b>🌏 나라별 부속서 (' + j.list.length + '개국)</b><br>공통 내용(1~10항)에 더해 적용돼요. 묶음을 누르면 펼쳐져요. (' + esc(j.checked) + ' 확인)</p>' + j.sets.map(function (t) {
        var a = j.list.filter(function (x) { return x.set === t[0]; }).sort(function (x, y) { return nm(x.cc).localeCompare(nm(y.cc), 'ko'); });
        return a.length > 1 ? '<details class="cf-axg" style="border-top:1px solid #e9e4f7;padding:9px 0"><summary style="cursor:pointer;font-weight:700">' + t[1] + ' ' + esc(t[2]) + ' (' + a.length + '개국)</summary>' + a.map(one).join('') + '</details>' : a.map(one).join('').replace('padding:9px 0 9px 10px', 'padding:9px 0');
      }).join('') + '<details style="border-top:1px solid #e9e4f7;padding:9px 0"><summary style="cursor:pointer;font-weight:700">English summary</summary><p lang="en">' + esc(j.en) + '</p></details>';
    }).catch(function () { d.querySelector('.cf-ax').innerHTML = '부속서를 불러오지 못했어요. <a href="/privacy-center/">🛡️ 개인정보 보호 센터</a>에서도 볼 수 있어요.'; });
  }
  function more(td, keep, off) { var s = document.createElement('div'); s.className = 'cf-v886'; s.style.cssText = 'margin-top:6px;padding-top:6px;border-top:1px dashed #ddd6f3;font-size:.92em'; s.innerHTML = '⏳ <b>보관</b>: ' + esc(keep) + '<br>⛔ <b>쓰지 않으면 멈추는 기능</b>: ' + esc(off); td.appendChild(s); }
  function li(ul, t, before) { var x = document.createElement('li'); x.textContent = t; ul.insertBefore(x, before || null); return x; }
  /* v886 공통 본문 보강 */
  function common(b, h) {
    var i, j, r, c, tb = b.querySelectorAll('table');
    for (i = 0; i < tb.length; i++) {
      r = tb[i].rows; if (!r.length) continue;
      var k = r[0].textContent;
      if (k.indexOf('사업자') >= 0 && k.indexOf('위치') >= 0) {
        for (j = 1; j < r.length; j++) { c = r[j].cells; if (c.length < 3) continue;
          for (var n = 0; n < V.length; n++) if (c[0].textContent.trim().indexOf(V[n][0]) === 0) { if (V[n][1]) c[2].textContent = V[n][1]; more(c[1], V[n][2], V[n][3]); break; } }
        VNEW.forEach(function (v) { var tr = r[1].cloneNode(false); [v[0], v[1], v[2]].forEach(function (t, q) { var td = r[1].cells[q].cloneNode(false); td.textContent = t; tr.appendChild(td); }); more(tr.cells[1], v[3], v[4]); r[1].parentNode.appendChild(tr); });
      } else if (k.indexOf('수집 시점') >= 0) {
        var tr2 = r[1].cloneNode(false);
        ['✅ 나이 확인·동의 기록: 만 18세 이상 확인(로그인할 때 누른 것은 이용자 기기에, 게시판은 계정에 저장) · 동의의 종류·날짜·접속 나라·동의 문구 판 (캐나다에서는 퀘벡 주에 살지 않는다는 확인, 미국에서는 마이크 동의와 철회 포함)', '만 18세 이상만 쓰게 하기 · 언제 무엇에 동의했는지 이용자와 회사가 확인하기', '로그인하거나 동의·철회할 때 (마이크는 처음 쓸 때)'].forEach(function (t, q) { var td = r[1].cells[q].cloneNode(false); td.textContent = t; tr2.appendChild(td); });
        r[1].parentNode.insertBefore(tr2, r[2] || null);
        var tr3 = r[1].cloneNode(false);   /* v895 */
        ['💳 매달 자동 충전을 쓸 때: 카드 회사 이름과 카드 끝자리, 자동 결제용 열쇠(토스페이먼츠가 발급) — 카드번호 전체는 받지도 저장하지도 않음', '어느 카드로 충전하는지 보여 주기 · 매달 자동 충전', '매달 자동 충전을 신청할 때'].forEach(function (t, q) { var td = r[1].cells[q].cloneNode(false); td.textContent = t; tr3.appendChild(td); });
        r[1].parentNode.insertBefore(tr3, tr2.nextSibling);
        var p = document.createElement('p'); p.innerHTML = '<b>쓰지 않는 목적:</b> 위 정보는 표에 적은 목적에만 씁니다. 맞춤 광고에 쓰거나 다른 회사에 팔지 않고, 인공지능 학습에 쓰지 않습니다. 위치로 이동 기록을 만들지 않습니다.';
        var box = tb[i]; while (box.parentNode && box.parentNode !== h[0].parentNode && box.parentNode !== b) box = box.parentNode; box.parentNode.insertBefore(p, box.nextSibling);
      }
    }
    var top = b.querySelector('ul'); if (top) li(top, '🚫 하지 않는 것: 맞춤 광고에 쓰기 · 다른 회사에 팔기 · 인공지능 학습에 쓰기 (1항)');
    for (i = 0; i < h.length; i++) {
      var t = h[i].textContent, u = h[i].nextElementSibling; while (u && u.tagName !== 'UL' && u.tagName !== 'H3') u = u.nextElementSibling; if (!u || u.tagName !== 'UL') continue;
      if (t.indexOf('2. 보관 기간') === 0) li(u, '✅ 동의 기록·게시판 나이 확인: 탈퇴할 때까지 (탈퇴하면 함께 삭제)', u.children[1]);
      if (t.indexOf('5. 이용자의 권리') === 0) {
        li(u, '동의 철회: 📍 위치·🧠 기억하기·국외 이전 동의는 보호 센터에서 끄거나 철회하고(국외 이전은 로그아웃 또는 계정 삭제), 철회하면 그 기능만 멈춥니다. 철회하기 전의 처리에는 영향이 없습니다.');
        li(u, '이동: 📥 내 데이터 다운로드로 받은 파일을 다른 곳에 옮겨 쓸 수 있습니다.');
        li(u, '반대·처리 제한: 원하지 않는 기능을 끄거나 연결을 끊으면 그 처리가 바로 멈춥니다.');
        li(u, '프로그램이 자동으로 하는 일: 공개로 올리거나 친구방에 보내는 사진·영상과 방송 장면은 인공지능이 검사해 성적이거나 잔혹한 장면이면 올리지 않거나 방송을 멈춥니다. 신고가 쌓인 글과 방은 저절로 숨기거나 멈춥니다. 잘못 숨겨졌다고 생각하면 9항의 연락처로 알릴 수 있습니다.');   /* v895 */
        li(u, '인공지능 결과에 대한 설명과 이의: 인공지능이 만든 답이 틀리거나 불편하면 다시 만들거나 쓰지 않을 수 있고, 설명이 필요하면 9항의 연락처로 물어볼 수 있습니다.');
      }
    }
  }
  /* v900 🇮🇳 인도에서 연 계정 탈퇴 창에 1년 보관 알림 (2027-05-13 인도 시각부터) */
  function india(b) {
    var p = b.querySelector('#cf-pane-withdraw'); if (!p || p.getAttribute('data-in') || Date.now() < Date.UTC(2027, 4, 12, 18, 30)) return;
    p.setAttribute('data-in', '1');
    (window.__cfGeo || (window.__cfGeo = fetch('/api/geo-policy', { cache: 'no-store' }).then(function (r) { return r.json(); })['catch'](function () { return null; }))).then(function (g) { if (g && g.country === 'IN') indiaNote(p); });   /* cf-consent.js · cf-loc.js 와 나눠 쓰는 요청 */
  }
  function indiaNote(p) {
    var d = document.createElement('p'); d.className = 'cf-in-hold'; d.setAttribute('data-cf-noui', ''); d.style.cssText = 'padding:10px 12px;border-radius:12px;background:#f4f1ff;color:#1c1440';
    d.innerHTML = '🇮🇳 <span lang="en">If you signed up in India, Indian rules require us to keep your data for one year after you delete your account. It is then erased automatically.</span><br><span lang="hi">अगर आपने भारत में साइन अप किया है, तो भारत के नियमों के अनुसार खाता हटाने के बाद भी आपका डेटा एक वर्ष तक रखा जाता है। उसके बाद वह अपने आप मिट जाता है।</span><br>인도에서 가입했다면 탈퇴한 뒤에도 1년 보관한 뒤 자동으로 지워요. <a href="/india/" target="_blank" rel="noopener">coverfo.com/india/</a>';
    p.insertBefore(d, p.firstChild);
  }
  /* v901 이용약관에 인도 이용자 조항 (대신할 사람) */
  function terms(b) {
    var h = b.querySelectorAll('h3'), i, at = null; if (b.querySelector('#cf-in-term') || !h.length || h[0].textContent.indexOf('제1조 (목적)') !== 0) return;
    for (i = 0; i < h.length; i++) if (h[i].textContent.indexOf('사업자 정보') === 0) at = h[i]; if (!at) return;
    var d = document.createElement('div'); d.id = 'cf-in-term';
    d.innerHTML = '<h3>제12조의2 (인도 이용자 — 대신할 사람)</h3><ul><li>인도에서 가입했거나 인도에서 이용하는 이용자는 사망하거나 스스로 할 수 없게 됐을 때 개인정보 권리를 대신 쓸 사람을 3명까지 정할 수 있습니다. 회사가 만든 코드를 이용자가 직접 건네는 방법으로 정하고, 언제든 없앨 수 있습니다.</li><li>대신할 사람은 코드와 함께 까닭을 밝혀 요청합니다. 회사는 이용자 화면에 알리고, 요청한 날부터 30일 동안 그 계정이 쓰이지 않았을 때 내려받기와 계정 삭제를 할 수 있게 합니다. 그 사이 계정이 쓰이면 요청은 멈춥니다.</li><li>거짓으로 요청해서는 안 됩니다. 코드를 가진 사람은 요청할 수 있으므로, 이용자는 믿는 사람에게만 코드를 주어야 합니다.</li><li>이 조항은 2027년 1월 8일부터 적용합니다. <a href="/india/nominee/" target="_blank" rel="noopener">대신할 사람 정하기</a></li></ul>';
    at.parentNode.insertBefore(d, at);
  }
  function fix(b) {
    india(b); terms(b);
    var d = b.querySelector('.dc-date'); if (!d || d.getAttribute('data-fix')) return;
    if (b.textContent.indexOf('개인정보') < 0 || b.textContent.indexOf('13. 변경 이력') < 0) return;   /* 처리방침 창만 */
    d.setAttribute('data-fix', '1');
    var w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) { var v = n.nodeValue, o = v; for (var i = 0; i < T.length; i++) if (v.indexOf(T[i][0]) >= 0) v = v.split(T[i][0]).join(T[i][1]); if (v !== o) n.nodeValue = v; }
    var h = b.querySelectorAll('h3');
    /* v885 11항 나라 목록 아래 — 일부 기능을 끈 나라 (functions/api/geo-registry.js LIMIT 와 같게) */
    var L = b.querySelectorAll('li');
    for (var k = 0; k < L.length; k++) if (L[k].textContent.indexOf('⏳ 그 밖의 나라·지역은 서비스 준비 중') === 0) {
      var x = document.createElement('li'); x.textContent = '🚫 파키스탄·네팔·라오스·이라크에서는 로그인 기능을 쓸 수 있지만, 그곳에 있는 동안 게시판·여행 커뮤니티·라이브·세계 배틀·친구방·포도야 친구·채팅·통역톡 방은 쓸 수 없습니다. 예전에 쓴 글은 🛡️ 개인정보 보호 센터에서 내려받거나 계정 삭제로 지울 수 있습니다.';
      L[k].parentNode.insertBefore(x, L[k]);
      var il = document.createElement('li'); il.innerHTML = '🇮🇳 인도에서는 로그인 기능을 쓸 수 있지만, 그곳에 있는 동안 게시판·여행 커뮤니티·세계 배틀·포도야 친구와 🧠 기억하기는 쓸 수 없습니다. 친구방·라이브·채팅·통역톡 방은 쓸 수 있습니다. 예전에 저장한 기억은 그곳에서도 보고 지울 수 있습니다. 인도에서 가입한 분의 정보는 2027년 5월 13일부터 지우거나 탈퇴한 뒤에도 인도 규칙에 따라 1년 보관한 뒤 자동으로 지웁니다. <a href="/india/" target="_blank" rel="noopener">인도 이용자 고지문 (English · हिन्दी · 한국어)</a>'; L[k].parentNode.insertBefore(il, L[k]);   /* v899 */
      var nl = document.createElement('li'); nl.textContent = '📍 우크라이나에서는 로그인 기능을 쓸 수 있지만, 그곳에 있는 동안 현재 위치를 쓰는 기능은 꺼 둡니다. 기기 위치도, 접속 주소로 어림한 위치도 쓰지 않습니다. 도시 이름을 적어서 찾는 것과, 위치를 폰 안에서만 쓰는 🆘 SOS·🩺 건강 카드는 그대로 쓸 수 있습니다.'; L[k].parentNode.insertBefore(nl, L[k]);   /* v897 */
      var qc = document.createElement('li'); qc.textContent = '🍁 캐나다 퀘벡 주에 사는 분에게는 서비스를 제공하지 않습니다. 퀘벡 주에서는 로그인 기능을 닫아 두고, 캐나다의 다른 곳에서는 로그인할 때 퀘벡 주에 살지 않는지 확인합니다. 예전에 가입한 분은 🛡️ 개인정보 보호 센터에서 내 데이터 다운로드와 계정 삭제를 할 수 있습니다.';   /* v893 */
      L[k].parentNode.insertBefore(qc, L[k]); break;
    }
    common(b, h);   /* v886 */
    for (var q = 0; q < h.length; q++) if (h[q].textContent.indexOf('11. 해외 이용자') === 0) {   /* v889 책임 주체는 하나 */
      var pc = document.createElement('p'); pc.innerHTML = '<b>🧑‍💼 책임지는 곳은 하나입니다.</b> 어느 나라에서 쓰든 개인정보를 책임지는 곳은 대한민국의 커버포(coverfo)이고, 연락처는 9항과 같습니다. 이 처리방침(공통)에 나라별 부속서를 더해 적용합니다.'; h[q].parentNode.insertBefore(pc, h[q].nextSibling);
    }
    for (var a = 0; a < h.length; a++) if (h[a].textContent.indexOf('12. ') === 0) annex(b, h[a]);   /* v884 */
    for (var j = 0; j < h.length; j++) if (h[j].textContent.indexOf('13. 변경 이력') === 0) {
      var p = h[j].nextElementSibling, u = p && p.nextElementSibling;
      if (p && u && u.tagName === 'UL' && p.textContent.indexOf('2027년 1월 4일 시행') === 0) LOG.forEach(function (t) { var li = document.createElement('li'); li.textContent = t; u.appendChild(li); });
      if (p && u && u.tagName === 'UL') { var p6 = p.cloneNode(true), u6 = u.cloneNode(false); p6.innerHTML = p6.innerHTML.replace('2027년 1월 4일', '2027년 1월 6일'); LOG6.forEach(function (t) { var li = document.createElement('li'); li.textContent = t; u6.appendChild(li); });
        var p8 = p.cloneNode(true), u8 = u.cloneNode(false); p8.innerHTML = p8.innerHTML.replace('2027년 1월 4일', '2027년 1월 8일'); LOG8.forEach(function (t) { var li = document.createElement('li'); li.textContent = t; u8.appendChild(li); });   /* v892 */
        [p8, u8, p6, u6].forEach(function (e) { p.parentNode.insertBefore(e, p); }); }   /* v884 */
    }
  }
  function start() {
    var b = document.getElementById('cf-doc-body'); if (!b) return false;
    new MutationObserver(function () { fix(b); }).observe(b, { childList: true }); fix(b); return true;
  }
  if (!start()) { var k = 0, t = setInterval(function () { if (start() || ++k > 60) clearInterval(t); }, 250); }
})();
