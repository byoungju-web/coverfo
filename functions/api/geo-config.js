// functions/api/geo-config.js — coverfo 🗂️ 나라 설정표 (v889 · 파일 하나로 관리)
// © 2026 coverfo All Rights Reserved
//
// ▶ 나라마다 다른 것은 모두 이 파일에서 바꾼다. 다른 파일(geo-registry.js 상태 계산 · geo-policy.js 안내·동의 · _middleware.js 막기)은 이 표를 읽기만 한다.
//     나라를 열기 · 닫기      → 2) OPEN  ↔  3) TODO (이유와 할 일을 함께 적음)
//     기능 끄기               → 4) LIMIT
//     나이 · 동의 · 기억 처음 상태 → 5) GROUPS
//     나라별로 알릴 글(부속서) → geo-annex.js
//     긴급번호 · 통화 · 지도 · 말   → 10) LIFE (v907)
//     택시 · 배달 · 숙소 · 쇼핑 여는 곳 → 11) LINK (v908 · v909)
//     기차 · 버스 예매              → 12) RIDE (v909)
//     공식 대사관 목록              → 13) EMB (v916)
//     공식 날씨 · 재난 사이트       → 14) WX · DZ (v918)
//     나라 이름                     → 10) LIFE 의 n (앱 안에서 다르게 부르면 name)
// ▶ 바꾸면 처리방침 11항 나라 목록과 13항 변경 이력(public/cf-doc-fix.js)도 같은 커밋으로 고친다.

/* 1) 모든 나라 공통 — 여기 적은 것은 실제 동작과 같아야 한다 (기능을 만들지 않은 것을 켜 두지 않기) */
export const COMMON = {
  controller: '커버포 (coverfo) · 대한민국',   /* 책임 주체는 하나 — 나라마다 법인을 만들지 않음 */
  minAge: 18,              /* 만 나이. 13·14세로 낮출 수 없음: Google Gemini API 약관이 만 18세 미만이 쓰는 서비스에 쓰는 것을 막음 */
  voiceStorage: false,     /* 음성 녹음을 서버에 저장 */
  aiTraining: false,       /* 이용자 내용을 AI 학습에 사용 */
  saleShare: false,        /* 개인정보 판매·공유 */
  ads: false,              /* 맞춤 광고 */
  locationAsk: true,       /* 위치는 처음 쓸 때 따로 동의 */
  replyDays: 10,           /* 문의·권리 요청에 답하는 날 수 */
};

/* 2) ✅ 확인해서 연 나라 (할 일 없음) — 묶음은 geo-policy.js geoPack 이 정함 */
export const OPEN = [
  'KR',
  'US', 'PR', 'GU', 'VI', 'AS', 'MP',
  'JP', 'SG', 'MY', 'PH', 'BN', 'IN', 'MN', 'LA', 'AM',
  'MX', 'GT', 'BZ', 'SV', 'HN', 'NI', 'CR', 'PA', 'CO', 'BO', 'CL', 'AR', 'UY', 'PY', 'DO', 'GY', 'SR',
  'CA', 'TW', 'HK', 'KH', 'NP', 'PK', 'MV', 'BT', 'QA', 'KW', 'IL', 'IQ',
  'AU', 'NZ', 'PG', 'FJ', 'TL', 'PW', 'TT', 'BS', 'DM', 'UA', 'ZA', 'SC', 'NA',
];

/* 3) ⏳ 준비 중(막은 나라) — [할 일, 이유(v807~v819 에 확인한 내용), 열 때 쓸 묶음(없으면 공통 기본)] */
export const TODO = {
  ID: [['register', 'review'], 'v883 다시 준비 중: 외국 서비스도 전자시스템(PSE) 등록 의무(장관령 5/2020) + 시행규정 GR 33/2026(2026-07-16): 이용자 동의만으로 하는 국외 이전은 좁은 예외', 'id'],
  AE: [['age', 'review'], 'v883 다시 준비 중: 아동 디지털 안전법(2027-01-01까지 준수) + 소셜미디어 규정(2027-06-30까지): 해외 서비스에도 적용, 나이 자기 신고는 인정 안 됨'],
  VN: [['dpia'], '국외 이전 영향평가 제출 전'],
  CN: [['review'], '중국 개인정보보호법(PIPL) 확인 전'],
  TH: [['review', 'rep'], '현지 대리인 규정 확인 전 (PDPA 제5조: 해외 회사에도 적용)', 'sea'],
  BR: [['age', 'rep'], 'ECA Digital(2026-03-17 시행): 믿을 수 있는 나이 확인 + 브라질 법률 대리인', 'latam'],
  TR: [['rep', 'register'], 'KVKK: 튀르키예 현지 대리인 + VERBIS 등록'],
  SA: [['rep', 'register'], 'PDPL: 대리인 지정 + SDAIA 관리자 등록'],
  EG: [['rep', 'register', 'permit'], '시행령(2025-11): 현지 대리인 + 면허, 국외 이전도 면허·허가'],
  BH: [['review'], '현지 대리인 요구 자료가 있고 국외 이전은 승인 나라만'],
  OM: [['review'], '정보보호책임자 의무가 해외 회사에도 적용되는지 확인 전 (2026-02-05 완전 시행)'],
  NG: [['review'], "'주요 관리자' 등록 기준 확인 전"],
  KE: [['review'], '등록 면제 여부 확인 전'],
  KZ: [['local'], '개인정보를 카자흐스탄 안에 저장하라는 규정 (해외 회사 적용 여부 불분명)'],
  LK: [['review'], '2027-01-01 시행, 국외 이전 기준 확인 전'],
  'CA-QC': [['dpia'], 'Law 25: 퀘벡 밖으로 넘기기 전 개인정보 영향평가'],
  JO: [['permit'], '국외 이전은 같은 수준 보호 나라·예외로만 (표준계약 인정 안 됨)'],
  GH: [['register'], '처리 전 당국 등록 (외국 회사 포함)'],
  TZ: [['register'], '수집 전 등록 · 정보보호책임자 · 분기 보고'],
  BD: [['review'], '2025-11 시행, 국외 이전 세부 조건 확인 전'],
  UZ: [['review'], '국외 이전 인정 나라 49곳에 대한민국·미국이 있는지 확인 전'],
  MA: [['permit'], '국외 이전 전 당국 허가 (형사처벌)'],
  PE: [['rep'], 'v891 준비 중으로: 새 시행규정(DS 016-2024-JUS, 2025-03-30 시행)이 페루 사람에게 서비스하는 해외 회사에도 적용 — 페루 대리인 지정 필요 · 유출 48시간 안 신고'],
  EC: [['rep', 'register'], 'v891 준비 중으로: LOPDP 시행령 제3조 — 해외 회사는 에콰도르에 사는 대리인(apoderado especial) 지정 필요 (가끔 하는 처리만 예외) · 국외 이전은 국가 등록부에 먼저 등록'],
  TN: [['register', 'permit'], 'v889 준비 중으로: 기본법 2004-63 — 처리 전 신고 + 국외 이전은 당국(INPDP)의 사전 허가 (해외 클라우드 포함, 형사처벌) · 새 법안도 국회에 있음'],
  ZM: [['register', 'local'], 'v889 준비 중으로: 등록 의무 + 국내 저장 규정이 있음 (해외 회사 적용은 불분명 → 확인될 때까지 닫아 둠)'],
  MM: [['review'], '사이버보안법 이용 기록 3년 보관·제출 조항 범위 불분명'],
  LB: [['register'], '처리 전 경제통상부 신고'],
  DZ: [['register', 'permit'], '처리 전 신고 + 국외 이전 허가 (형사처벌)'],
  ET: [['local', 'permit'], '국내 저장 규정 · 국외 이전 제한'],
  UG: [['register'], '해외 회사도 등록 의무'],
  RW: [['local', 'permit'], '국내 저장 원칙, 해외 저장·이전은 허가'],
  SN: [['register', 'permit'], '처리 전 신고 + 국외 이전 허가'],
  CI: [['permit'], '국외 이전 사전 허가'],
  RS: [['rep'], '제44조 현지 대리인'],
  MK: [['rep'], '현지 대리인'],
  AL: [['rep', 'register'], '법 124/2024: 현지 대리인 + 당국 통지'],
  JM: [['register'], '처리 전 등록·연회비 (현지 장비를 쓰면 대리인)'],
  ME: [['rep'], '새 법(2027-03-19 적용) 현지 대리인 — 미리 막음'],
  BA: [['rep'], '2025-10 시행, 현지 대리인'],
  MD: [['review'], '법 195/2024(2026-08-23 시행), GDPR 전체 반영'],
  GE: [['rep', 'register'], '처리 전 특별 대리인 지정·등록'],
  AZ: [['register'], '처리 전 정보시스템 정부 등록'],
  BB: [['permit'], 'GDPR형, 국외 이전은 적정 보호 나라만'],
  MU: [['register'], '모든 관리자 등록 의무 (형사처벌)'],
  BW: [['local'], '2025-01 시행, 해외 회사 적용, 국외 이전 때 국내 사본 보관'],
  MO: [['register', 'permit'], '처리 시작 8일 안 신고 · 국외 이전 사전 허가'],
  KG: [['register'], '자료 보유자 등록 의무 (외국 회사 절차 불명확)'],
  MC: [['rep'], '법 1.565 제25조 대리인 (모나코 또는 EU)'],
  VE: [['sanction'], '제재 대상'],
  KP: [['sanction'], '제재 대상'], IR: [['sanction'], '제재 대상'], SY: [['sanction'], '제재 대상'], CU: [['sanction'], '제재 대상'],
  RU: [['sanction'], '제재 대상'], BY: [['sanction'], '제재 대상'],
};

/* 4) 🚫 v885 열려 있지만 일부 기능을 끈 나라 — 외국 소셜미디어의 등록·현지 담당자 규정이 있거나 기준이 분명하지 않은 곳
   location = 📍 현재 위치 (막는 곳: public/cf-loc.js 와 functions/api/near-world.js · tour.js · talk-live.js) — v897 우크라이나: 위치·이동 경로가 감독기관에 알려야 하는 위험 정보 목록에 있음
   board = 게시판·여행 커뮤니티·세계 배틀·포도야 친구만 (친구방·라이브·채팅·통역톡 방은 열림 · 막는 곳: functions/_middleware.js) — v899 인도
   memory = 🧠 기억하기: 새로 저장·답에 쓰기를 멈춤, 보기·지우기는 열어 둠 (막는 곳: functions/api/memory.js · podoya.js · talk-live.js) — v899 인도
   community = 게시판·여행 커뮤니티·라이브·세계 배틀·친구방·포도야 친구·채팅·통역톡 방 (막는 곳: functions/_middleware.js)
   ▶ 다시 켜려면 여기서 그 나라를 빼고 geo-annex.js 의 '쓸 수 없는 기능' 줄과 처리방침 11항·13항(public/cf-doc-fix.js)을 고친다 */
export const LIMIT = {
  PK: ['community'], NP: ['community'], LA: ['community'], IQ: ['community'],
  UA: ['location'],
  IN: ['board', 'memory'],   /* v899 인도: 2027-05-13 부터 처리한 개인정보를 1년 보관하는 규칙(DPDP Rules 8(3)) → 게시판과 기억하기를 닫아 보관할 것을 줄임. 친구방·라이브·채팅·통역톡 방은 열어 둠 (대표님 결정 2026-12-29) */
};

/* 5) 나라 묶음 — 묶음마다 다른 규칙. cc 가 빈 묶음: base = 위에 없는 열린 나라 · gdpr = 유럽(geo-registry.js EUROPE)
   xfer 국외 이전 동의를 로그인 때 따로 받음 · memDefault 기억하기 처음 상태 · consentVer 동의 문구 판(바꾸면 다시 물어봄) */
const cc = (s) => s.split(' ').filter(Boolean);
const M = { minAge: COMMON.minAge, memDefault: false };
export const GROUPS = {
  kr: { ...M, icon: '🇰🇷', name: '한국', cc: cc('KR'), consentVer: '2026-12-23', law: '개인정보 보호법' },
  us: { ...M, icon: '🇺🇸', name: '미국', cc: cc('US PR GU VI AS MP'), consentVer: '2026-12-23', law: 'COPPA · 주별 개인정보법(CCPA/CPRA 등)' },
  /* v892 캐나다·카리브 — 국외 이전 동의를 로그인 때 따로 받음 (벨리즈·가이아나·수리남은 위 중남미 묶음에서 이미 받음) */
  ca: { ...M, icon: '🇨🇦', name: '캐나다', cc: cc('CA'), consentVer: '2026-12-29', law: 'PIPEDA (캐나다)', xfer: true },
  jp: { ...M, icon: '🇯🇵', name: '일본', cc: cc('JP'), consentVer: '2026-12-24', law: '個人情報保護法 (APPI)', xfer: true },
  latam: { ...M, icon: '🌎', name: '중남미', cc: cc('MX GT BZ SV HN NI CR PA CO EC PE BO CL AR UY PY DO GY SR'), consentVer: '2026-12-24', law: '중남미 각 나라 개인정보보호법 (멕시코 LFPDPPP · 칠레 법 21.719 · 아르헨티나 법 25.326 · 콜롬비아 법 1581 등)', xfer: true },
  carib: { ...M, icon: '🏝️', name: '바하마·트리니다드토바고·도미니카연방', cc: cc('BS TT DM'), consentVer: '2026-12-29', law: '나라마다 다름 — 아래 나라별 부속서', xfer: true },
  anz: { ...M, icon: '🦘', name: '태평양 (호주·뉴질랜드·피지·팔라우·파푸아뉴기니)', cc: cc('AU NZ FJ PW PG'), consentVer: '2026-12-28', law: 'Privacy Act 1988 (호주) · Privacy Act 2020 (뉴질랜드) · 다른 세 나라는 아래 나라별 부속서', xfer: true },
  sea: { ...M, icon: '🌏', name: '싱가포르·말레이시아·필리핀·브루나이', cc: cc('SG MY PH BN'), consentVer: '2026-12-24', law: 'PDPA (싱가포르·말레이시아) · Data Privacy Act (필리핀) · PDPO 2025 (브루나이)', xfer: true },
  id: { ...M, icon: '🇮🇩', name: '인도네시아', cc: cc('ID'), consentVer: '2026-12-24', law: 'UU PDP (인도네시아)', xfer: true },
  in: { ...M, icon: '🇮🇳', name: '인도', cc: cc('IN'), consentVer: '2026-12-24', law: 'DPDP Act 2023 · DPDP Rules 2025 (인도)', xfer: true },
  mnla: { ...M, icon: '🏔️', name: '몽골·라오스·아르메니아', cc: cc('MN LA AM'), consentVer: '2026-12-24', law: '몽골 개인정보보호법 · 라오스 전자데이터보호법 · 아르메니아 개인정보보호법', xfer: true },
  asme: { ...M, icon: '🏙️', name: '대만·홍콩·서남아시아·중동 등', cc: cc('TW HK KH NP PK MV BT QA KW IL IQ TL'), consentVer: '2026-12-28', law: '나라마다 다름 — 아래 나라별 부속서', xfer: true },
  za: { ...M, icon: '🇿🇦', name: '남아프리카공화국', cc: cc('ZA'), consentVer: '2026-12-28', law: 'POPIA (남아프리카공화국)', xfer: true },
  /* v896 우크라이나 · 세이셸·나미비아 — 국외 이전 동의를 로그인 때 따로 받음 */
  ua: { ...M, icon: '🇺🇦', name: '우크라이나', cc: cc('UA'), consentVer: '2026-12-29', law: '우크라이나 개인정보보호법 (No. 2297-VI)', xfer: true },
  af: { ...M, icon: '🌍', name: '세이셸·나미비아', cc: cc('SC NA'), consentVer: '2026-12-29', law: '세이셸 Data Protection Act, 2023 · 나미비아는 아래 나라별 부속서', xfer: true },
  base: { ...M, icon: '🌐', name: '공통 기본', cc: cc(''), consentVer: '2026-12-23', law: '' },
  gdpr: { ...M, icon: '🇪🇺', name: '유럽', cc: cc(''), consentVer: '2026-12-23', law: 'GDPR · UK GDPR · 스위스 FADP' },
};
export function groupOf(c) { for (const k of Object.keys(GROUPS)) if (GROUPS[k].cc.includes(c)) return k; return ''; }

/* 7) v890 🔗 커넥션 허브 — 새 앱 연결 받기. false = 새 연결만 막음 (이미 연결한 앱 쓰기 · 끊기 · 탈퇴 때 자동 삭제는 그대로)
   다시 열 때: Composio 를 Pro 로 올리고 DPA 를 수락한 뒤 true 로 → public/cf-podoya.js · cf-doc-fix.js · privacy-center 의 '준비 중' 글도 같은 커밋으로 되돌리기 */
export const HUB_CONNECT = false;
export const HUB_MSG = '🔗 새 앱 연결은 잠시 준비 중이에요. 이미 연결한 앱은 그대로 쓰거나 끊을 수 있어요.';

/* 6) 맡기는 회사와의 계약(DPA) — 운영자 화면에만. st: ok = 약관에 들어 있음(2026-12-28 공식 문서 확인) · todo = 운영자가 직접 확인할 것 · hold = 계약 전이라 새로 맡기지 않음
   train = 이용자 내용을 학습에 쓰지 않는다는 조항 */
export const VENDORS = [
  { n: 'Supabase', w: '계정·크레딧 저장 (서울)', st: 'ok', train: '', t: '이용약관에 DPA가 들어 있음. 서명한 사본이 필요하면 대시보드 → 조직 → Legal Documents 에서 요청' },
  { n: 'Cloudflare', w: '웹 호스팅·파일', st: 'ok', train: '', t: '셀프서비스 약관에 DPA가 들어 있음' },
  { n: 'Anthropic', w: 'AI 답', st: 'ok', train: '학습 안 함', t: '상업용 약관에 DPA가 들어 있음 (API에 적용)' },
  { n: 'OpenAI', w: 'AI 답·소리 비서', st: 'ok', train: '기본으로 학습 안 함', t: '서비스 계약에 DPA가 들어 있음 (API에 적용). 데이터 공유 꺼짐 (2026-12-29 운영자 확인)' },
  { n: 'Google Gemini', w: 'AI 답·그림·소리 비서', st: 'ok', train: '유료라서 학습 안 함', t: '유료 키 (2026-12-29 운영자 확인). 키를 새로 만들면 결제가 켜진 프로젝트에서 만들 것 — 무료 키는 학습에 쓰일 수 있음' },
  { n: 'Brave Software', w: '검색', st: 'ok', train: '', t: '검색어만 보냄. Brave 는 검색어를 개인정보로 보지 않아 DPA 대상에서 뺌 · 기록 90일 (2026-12-29 공식 문서 확인)' },
  { n: 'Composio', w: '커넥션 허브', st: 'hold', train: '', t: '무료(Hobby) 요금제라 DPA 를 수락할 수 없음 → v890 에서 새 연결을 막음. 다시 열려면 Pro 로 올리고 Billing 에서 DPA 수락' },
  { n: '토스페이먼츠', w: '결제', st: 'todo', train: '', t: '"개인(신용)정보처리위탁 계약서" 양식은 확인함 (2026-12-29) · 내 계약에 포함됐는지는 확인 전' },
];

/* 8) v894 📅 법 시행일 달력 — 운영자 화면에만. d 가 '' 이면 날짜가 아직 없는 것 · about: '쯤'(관보 날짜로 셈한 것) '늦어도'(그날까지는 시행)
   화면이 90일 전부터 '지금 준비'로 보여 준다. 끝낸 것은 줄을 지우고 geo-annex.js 의 법 이름과 watch 를 고친다 */
export const LAW_CAL_CHECKED = '2026-12-29';
export const LAW_CAL = [
  { d: '2027-03-19', cc: 'ME', t: '새 개인정보 보호법 적용 (현지 대리인 의무)', todo: '이미 준비 중으로 닫아 둠 — 할 일 없음', idle: true },
  { d: '2027-05-13', cc: 'IN', t: 'DPDP 법의 주요 의무 시행', todo: '전문가에게 보관 범위(AI 질문·고친 글의 예전 내용)·언어·대신할 사람 확인 방법 확인 (기능은 v899~v901 에서 모두 넣음)' },
  { d: '2027-06-23', about: '쯤', cc: 'MV', t: '개인정보 보호법 시행 (2026-12-23 비준, 관보에 실린 날부터 6개월)', todo: '관보에 실린 날짜 확인 · 국외 이전과 신고 의무 확인' },
  { d: '2027-10-15', cc: 'CL', t: 'Ley 21.719 시행 (Ley 21.855 로 정한 날짜)', todo: '해외 회사에도 적용 → 부속서 법 이름 바꾸기 · 대리인과 신고 의무 확인' },
  { d: '2027-11-27', cc: 'PY', t: 'Ley 7593/2025 시행 (관보에 실린 날부터 24개월)', todo: '시행 규정이 나왔는지 확인 · 감독기관과 신고 의무 확인' },
  { d: '2028-07-17', about: '늦어도', cc: 'JP', t: 'APPI 개정법 시행 (2026-07-17 공포, 2년 안)', todo: '시행일이 정해지면 날짜 고치기 · 과징금과 16세 미만 규정 확인' },
  { d: '', cc: 'GY', t: 'Data Protection Act 2023 — 시행 명령을 기다리는 중', todo: '시행되면 바로 준비 중으로 (현지 대리인 · 등록 의무)', hot: true },
  { d: '', cc: 'BZ', t: 'Data Protection Act, 2021 — 시행 여부가 자료마다 다름', todo: '시행이 확인되면 대리인 의무를 보고 닫을지 결정', hot: true },
  { d: '', cc: 'PG', t: 'Data Governance and Data Protection Bill 2026 — 초안 (2026년 8월 의견 받음)', todo: '국외 이전 제한 · 국내 저장 조항이 있음 → 통과되면 준비 중으로 바꿀지 바로 결정', hot: true },
  { d: '', cc: 'UA', t: '새 개인정보 보호법안 No. 8153 — 1차 통과(2024-11-20), 2차 심의 준비 중', todo: '해외 회사의 현지 대리인 조항이 있음 → 통과되면 시행 전에 대리인을 정하거나 준비 중으로', hot: true },
  { d: '', cc: 'NA', t: 'Data Protection Bill — 의회 제출, 2027년 2월 심의 예정', todo: '2027년 2월에 확인 · 통과되면 해외 회사 적용 · 대리인 · 등록 조항 확인', hot: true },
  { d: '', cc: 'BS', t: 'Data Protection Act, 2025 — 시행일 미정', todo: '등록 대상이면 준비 중으로 · 유출 72시간 신고 넣기' },
  { d: '', cc: 'CA', t: 'Bill C-36 — 하원 심의 중', todo: '통과되면 PIPEDA 부속서 고치기' },
  { d: '', cc: 'TW', t: '개인정보 보호법 개정 (2025-11-11 공포) — 시행일 미정', todo: '시행일과 새 위원회 신고 방법 확인' },
  { d: '', cc: 'HK', t: '유출 48시간 신고 의무 — 2027년 상반기 법안 예정', todo: '법안이 나오면 부속서에 넣기' },
  { d: '', cc: 'TT', t: 'Data Protection Act 민간 부문(제4편) — 시행 전', todo: '시행되면 부속서 고치기' },
  { d: '', cc: 'SR', t: '개인정보 보호법안 — 국회에 있음', todo: '통과되면 대리인 · 국외 이전 확인' },
  { d: '', cc: 'FJ', t: '개인정보 보호법 준비 중 (2025-10 국가 정책 승인)', todo: '법안이 나오면 등록 · 국외 이전 조항 확인' },
  { d: '', cc: 'PW', t: '사이버보안법안 — 상원 통과(2025-10), 시행 여부 미확인', todo: '시행됐는지와 개인정보 조항 확인' },
  { d: '', cc: 'KH', t: '개인정보 보호법 초안', todo: '통과되면 대리인 · 국외 이전 확인' },
];

/* 10) v907 🌐 나라별 생활 정보 — 화면은 이 표를 GET /api/country 로 읽는다 (functions/api/country.js). 새 나라는 한 줄만 더하면 됨
   n 이름(국기 + 이름) · name 앱에서 다르게 부를 때만 · lang 주로 쓰는 말 · money 통화 · map 지도(없으면 LIFE_BASE) ·
   sos 긴급번호: m 구급 · p 경찰 · f 소방 (단추에 쓰는 번호) · list 화면에 모두 보이는 번호 [번호, 이름, a구급 p경찰 f소방 t관광] · memo 주의할 점 · say 문장 카드의 말
       src 확인한 곳: K 각국 정부·외교부 안내 · G 영국 정부 여행안내 · T 공개된 목록 2곳(정부 안내로는 확인 전) · H 예전 건강 화면에 있던 번호(다시 확인 전) · at 따로 확인한 날
   ▶ 사실만 적는다. 확인하지 못한 것은 넣지 않는다. 고치면 LIFE_CHECKED 날짜도 고친다 (180일이 지나면 운영자 할 일에 뜸)
   ▶ 나이·동의·막기는 여기에 적지 않는다 — 위 1)~5) 에서만 */
export const LIFE_CHECKED = '2026-12-26';
export const LIFE_BASE = { map: 'google' };
export const LIFE = {
  KR: { n: "🇰🇷 한국", name: "대한민국", lang: 'ko', money: 'KRW', map: 'kakao', sos: { m: '119', p: '112', f: '119', say: 'EN', src: 'K', list: [["112", "경찰", "p"], ["119", "구급 · 소방", "a"], ["1330", "관광 통역 안내", "t"]], memo: "1330 은 외국인용 관광 안내 · 통역이에요" } },
  JP: { n: "🇯🇵 일본", lang: 'ja', money: 'JPY', sos: { m: '119', p: '110', f: '119', say: 'JA', src: 'K', list: [["110", "경찰", "p"], ["119", "구급 · 소방", "a"]] } },
  CN: { n: "🇨🇳 중국", lang: 'zh', money: 'CNY', sos: { m: '120', p: '110', f: '119', say: 'ZH', src: 'K', list: [["110", "경찰", "p"], ["120", "구급", "a"], ["119", "소방", "f"]] } },
  TW: { n: "🇹🇼 대만", lang: 'zh', money: 'TWD', sos: { m: '119', p: '110', f: '119', say: 'ZH', src: 'K', list: [["110", "경찰", "p"], ["119", "구급 · 소방", "a"]] } },
  HK: { n: "🇭🇰 홍콩", lang: 'zh', money: 'HKD', sos: { m: '999', p: '999', f: '999', say: 'EN', src: 'K', list: [["999", "경찰 · 구급 · 소방", "p"]] } },
  TH: { n: "🇹🇭 태국", lang: 'th', money: 'THB', sos: { m: '1669', p: '191', f: '199', say: 'TH', src: 'K', list: [["191", "경찰", "p"], ["1669", "구급", "a"], ["199", "소방", "f"], ["1155", "관광경찰 (영어)", "t"]], memo: "말이 안 통하면 1155 관광경찰(영어 가능 · 24시간)" } },
  VN: { n: "🇻🇳 베트남", lang: 'vi', money: 'VND', sos: { m: '115', p: '113', f: '114', say: 'VI', src: 'K', list: [["113", "경찰", "p"], ["115", "구급", "a"], ["114", "소방", "f"]], memo: "긴급번호는 베트남어로만 받는 경우가 많아요 — 영사콜센터 통역을 같이 쓰세요" } },
  PH: { n: "🇵🇭 필리핀", lang: 'en', money: 'PHP', sos: { m: '911', p: '911', f: '911', say: 'EN', src: 'K', list: [["911", "경찰 · 구급 · 소방", "p"]] } },
  SG: { n: "🇸🇬 싱가포르", lang: 'en', money: 'SGD', sos: { m: '995', p: '999', f: '995', say: 'EN', src: 'K', list: [["999", "경찰", "p"], ["995", "구급 · 소방", "a"]] } },
  MY: { n: "🇲🇾 말레이시아", lang: 'ms', money: 'MYR', sos: { m: '999', p: '999', f: '994', say: 'EN', src: 'K', list: [["999", "경찰 · 구급", "p"], ["994", "소방", "f"]] } },
  ID: { n: "🇮🇩 인도네시아", lang: 'id', money: 'IDR', sos: { m: '112', p: '110', f: '112', say: 'ID', src: 'K', list: [["112", "통합 긴급", "p"], ["110", "경찰", "p"], ["118", "구급", "a"]], memo: "지역에 따라 112 가 안 될 수 있어요 — 110 · 118 도 함께" } },
  US: { n: "🇺🇸 미국", lang: 'en', money: 'USD', sos: { m: '911', p: '911', f: '911', say: 'EN', src: 'K', list: [["911", "경찰 · 구급 · 소방", "p"]] } },
  CA: { n: "🇨🇦 캐나다", lang: 'en', money: 'CAD', sos: { m: '911', p: '911', f: '911', say: 'EN', src: 'K', list: [["911", "경찰 · 구급 · 소방", "p"]] } },
  GB: { n: "🇬🇧 영국", lang: 'en', money: 'GBP', sos: { m: '999', p: '999', f: '999', say: 'EN', src: 'K', list: [["999", "경찰 · 구급 · 소방", "p"], ["112", "통합 긴급", "a"]] } },
  FR: { n: "🇫🇷 프랑스", lang: 'fr', money: 'EUR', sos: { m: '112', p: '112', f: '112', say: 'FR', src: 'K', list: [["112", "통합 긴급", "p"], ["15", "구급 (SAMU)", "a"], ["17", "경찰", "p"], ["18", "소방", "f"]] } },
  DE: { n: "🇩🇪 독일", lang: 'de', money: 'EUR', sos: { m: '112', p: '110', f: '112', say: 'EN', src: 'K', list: [["112", "구급 · 소방", "a"], ["110", "경찰", "p"]] } },
  ES: { n: "🇪🇸 스페인", lang: 'es', money: 'EUR', sos: { m: '112', p: '112', f: '112', say: 'ES', src: 'K', list: [["112", "통합 긴급", "p"]] } },
  IT: { n: "🇮🇹 이탈리아", lang: 'it', money: 'EUR', sos: { m: '112', p: '112', f: '112', say: 'EN', src: 'K', list: [["112", "통합 긴급", "p"]] } },
  AU: { n: "🇦🇺 호주", lang: 'en', money: 'AUD', sos: { m: '000', p: '000', f: '000', say: 'EN', src: 'K', list: [["000", "경찰 · 구급 · 소방", "p"], ["112", "휴대폰 긴급", "a"]] } },
  NZ: { n: "🇳🇿 뉴질랜드", lang: 'en', money: 'NZD', sos: { m: '111', p: '111', f: '111', say: 'EN', src: 'K', list: [["111", "경찰 · 구급 · 소방", "p"]] } },
  PR: { n: "🇵🇷 푸에르토리코", lang: 'es', money: 'USD', sos: { m: '911', p: '911', f: '911', say: 'ES', src: 'T', list: [["911", "경찰 · 구급 · 소방", "p"]] } },
  GU: { n: "🇬🇺 괌", lang: 'en', money: 'USD', sos: { m: '911', p: '911', f: '911', say: 'EN', src: 'T', list: [["911", "경찰 · 구급 · 소방", "p"]] } },
  VI: { n: "🇻🇮 미국령 버진아일랜드", lang: 'en', money: 'USD', sos: { m: '911', p: '911', f: '911', say: 'EN', src: 'T', list: [["911", "경찰 · 구급 · 소방", "p"]] } },
  AS: { n: "🇦🇸 아메리칸사모아", lang: 'en', money: 'USD', sos: { m: '911', p: '911', f: '911', say: 'EN', src: 'T', list: [["911", "경찰 · 구급 · 소방", "p"]] } },
  MP: { n: "🇲🇵 사이판 · 북마리아나", name: "사이판", lang: 'en', money: 'USD', sos: { m: '911', p: '911', f: '911', say: 'EN', src: 'T', list: [["911", "경찰 · 구급 · 소방", "p"]] } },
  IN: { n: "🇮🇳 인도", lang: 'hi', money: 'INR', sos: { m: '112', p: '112', f: '112', say: 'EN', src: 'G', at: '2026-12-30', list: [["112", "통합 긴급", "p"], ["100", "경찰", "p"], ["101", "소방", "f"]], memo: "구급은 112 로 요청하세요" } },
  MN: { n: "🇲🇳 몽골", lang: 'mn', money: 'MNT', sos: { m: '103', p: '102', f: '101', say: 'EN', src: 'G', list: [["102", "경찰", "p"], ["103", "구급", "a"], ["101", "소방", "f"]] } },
  LA: { n: "🇱🇦 라오스", lang: 'lo', money: 'LAK', sos: { m: '1195', p: '1191', f: '1190', say: 'EN', src: 'G', list: [["1191", "경찰", "p"], ["1195", "구급", "a"], ["1190", "소방", "f"]] } },
  AM: { n: "🇦🇲 아르메니아", lang: 'hy', money: 'AMD', sos: { m: '911', p: '911', f: '911', say: 'EN', src: 'G', at: '2026-12-30', list: [["911", "통합 긴급", "p"], ["102", "경찰", "p"], ["103", "구급", "a"], ["101", "소방", "f"]] } },
  BN: { n: "🇧🇳 브루나이", lang: 'ms', money: 'BND', sos: { m: '991', p: '993', f: '995', say: 'EN', src: 'G', at: '2026-12-30', list: [["993", "경찰", "p"], ["991", "구급", "a"], ["995", "소방", "f"]] } },
  KH: { n: "🇰🇭 캄보디아", lang: 'km', money: 'KHR', sos: { m: '119', p: '117', f: '118', say: 'EN', src: 'G', list: [["117", "경찰", "p"], ["119", "구급", "a"], ["118", "소방", "f"]] } },
  NP: { n: "🇳🇵 네팔", lang: 'ne', money: 'NPR', sos: { m: '102', p: '100', f: '101', say: 'EN', src: 'G', list: [["100", "경찰", "p"], ["102", "구급", "a"], ["101", "소방", "f"], ["1144", "관광경찰 (영어)", "t"]] } },
  PK: { n: "🇵🇰 파키스탄", lang: 'ur', money: 'PKR', sos: { m: '1122', p: '15', f: '1122', say: 'EN', src: 'G', list: [["15", "경찰", "p"], ["1122", "구급 · 소방", "a"]] } },
  MV: { n: "🇲🇻 몰디브", lang: 'dv', money: 'MVR', sos: { m: '102', p: '119', f: '118', say: 'EN', src: 'G', list: [["119", "경찰", "p"], ["102", "구급", "a"], ["118", "소방", "f"]], memo: "119 는 경찰이에요 — 구급은 102" } },
  BT: { n: "🇧🇹 부탄", lang: 'dz', money: 'BTN', sos: { m: '112', p: '113', f: '110', say: 'EN', src: 'G', list: [["113", "경찰", "p"], ["112", "구급", "a"], ["110", "소방", "f"]], memo: "112 는 구급이에요 — 경찰은 113" } },
  AE: { n: "🇦🇪 아랍에미리트", lang: 'ar', money: 'AED', sos: { m: '998', p: '999', f: '997', say: 'EN', src: 'T', list: [["999", "경찰", "p"], ["998", "구급", "a"], ["997", "소방", "f"]] } },
  QA: { n: "🇶🇦 카타르", lang: 'ar', money: 'QAR', sos: { m: '999', p: '999', f: '999', say: 'EN', src: 'T', list: [["999", "경찰 · 구급 · 소방", "p"]] } },
  KW: { n: "🇰🇼 쿠웨이트", lang: 'ar', money: 'KWD', sos: { m: '112', p: '112', f: '112', say: 'EN', src: 'T', list: [["112", "경찰 · 구급 · 소방", "p"]] } },
  IL: { n: "🇮🇱 이스라엘", lang: 'he', money: 'ILS', sos: { m: '101', p: '100', f: '102', say: 'EN', src: 'G', at: '2026-12-30', list: [["100", "경찰", "p"], ["101", "구급", "a"], ["102", "소방", "f"]] } },
  IQ: { n: "🇮🇶 이라크", lang: 'ar', money: 'IQD', sos: { m: '911', p: '911', f: '911', say: 'EN', src: 'G', list: [["911", "통합 긴급 (연방 지역)", "p"], ["104", "쿠르드 지역 경찰", "p"], ["112", "쿠르드 지역 구급", "a"], ["115", "쿠르드 지역 소방", "f"]], memo: "지역마다 달라요 — 쿠르드 지역(에르빌 등)은 104 · 112 · 115, 그 밖은 911" } },
  TL: { n: "🇹🇱 동티모르", lang: 'pt', money: 'USD', sos: { m: '112', p: '112', f: '112', say: 'EN', src: 'T', list: [["112", "경찰 · 구급 · 소방", "p"]] } },
  MX: { n: "🇲🇽 멕시코", lang: 'es', money: 'MXN', sos: { m: '911', p: '911', f: '911', say: 'ES', src: 'T', list: [["911", "경찰 · 구급 · 소방", "p"]] } },
  GT: { n: "🇬🇹 과테말라", lang: 'es', money: 'GTQ', sos: { m: '122', p: '110', f: '122', say: 'ES', src: 'G', at: '2026-12-30', list: [["110", "경찰", "p"], ["122", "구급 · 소방", "a"], ["123", "시립 구급 · 소방", "a"]] } },
  BZ: { n: "🇧🇿 벨리즈", lang: 'en', money: 'BZD', sos: { m: '911', p: '911', f: '911', say: 'EN', src: 'T', list: [["911", "경찰 · 구급 · 소방", "p"]] } },
  SV: { n: "🇸🇻 엘살바도르", lang: 'es', money: 'USD', sos: { m: '911', p: '911', f: '911', say: 'ES', src: 'G', at: '2026-12-30', list: [["911", "경찰 · 통합 긴급", "p"], ["132", "구급", "a"], ["913", "소방", "f"]] } },
  HN: { n: "🇭🇳 온두라스", lang: 'es', money: 'HNL', sos: { m: '911', p: '911', f: '911', say: 'ES', src: 'G', at: '2026-12-30', list: [["911", "통합 긴급", "p"], ["198", "소방", "f"]] } },
  NI: { n: "🇳🇮 니카라과", lang: 'es', money: 'NIO', sos: { m: '911', p: '911', f: '911', say: 'ES', src: 'G', list: [["911", "경찰 · 구급 · 소방", "p"]] } },
  CR: { n: "🇨🇷 코스타리카", lang: 'es', money: 'CRC', sos: { m: '911', p: '911', f: '911', say: 'ES', src: 'T', list: [["911", "경찰 · 구급 · 소방", "p"]] } },
  PA: { n: "🇵🇦 파나마", lang: 'es', money: 'PAB', sos: { m: '911', p: '911', f: '911', say: 'ES', src: 'T', list: [["911", "경찰 · 구급 · 소방", "p"]] } },
  EC: { n: "🇪🇨 에콰도르", lang: 'es', money: 'USD', sos: { m: '911', p: '911', f: '911', say: 'ES', src: 'T', list: [["911", "경찰 · 구급 · 소방", "p"]] } },
  PY: { n: "🇵🇾 파라과이", lang: 'es', money: 'PYG', sos: { m: '911', p: '911', f: '911', say: 'ES', src: 'T', list: [["911", "경찰 · 구급 · 소방", "p"]] } },
  DO: { n: "🇩🇴 도미니카공화국", lang: 'es', money: 'DOP', sos: { m: '911', p: '911', f: '911', say: 'ES', src: 'T', list: [["911", "경찰 · 구급 · 소방", "p"]] } },
  CO: { n: "🇨🇴 콜롬비아", lang: 'es', money: 'COP', sos: { m: '123', p: '123', f: '119', say: 'ES', src: 'G', at: '2026-12-30', list: [["123", "통합 긴급", "p"], ["125", "구급", "a"], ["119", "소방", "f"]] } },
  PE: { n: "🇵🇪 페루", lang: 'es', money: 'PEN', sos: { m: '106', p: '105', f: '116', say: 'ES', src: 'G', list: [["105", "경찰", "p"], ["106", "구급", "a"], ["116", "소방", "f"]] } },
  BO: { n: "🇧🇴 볼리비아", lang: 'es', money: 'BOB', sos: { m: '118', p: '110', f: '119', say: 'ES', src: 'G', list: [["110", "경찰", "p"], ["118", "구급", "a"], ["119", "소방", "f"]], memo: "119 는 소방이에요 — 구급은 118" } },
  CL: { n: "🇨🇱 칠레", lang: 'es', money: 'CLP', sos: { m: '131', p: '133', f: '132', say: 'ES', src: 'G', at: '2026-12-30', list: [["133", "경찰", "p"], ["131", "구급", "a"], ["132", "소방", "f"]] } },
  AR: { n: "🇦🇷 아르헨티나", lang: 'es', money: 'ARS', sos: { m: '107', p: '911', f: '100', say: 'ES', src: 'G', at: '2026-12-30', list: [["911", "경찰 · 통합 긴급", "p"], ["107", "구급", "a"], ["100", "소방", "f"]] } },
  UY: { n: "🇺🇾 우루과이", lang: 'es', money: 'UYU', sos: { m: '911', p: '911', f: '911', say: 'ES', src: 'G', at: '2026-12-30', list: [["911", "통합 긴급", "p"], ["105", "구급", "a"], ["104", "소방", "f"]] } },
  GY: { n: "🇬🇾 가이아나", lang: 'en', money: 'GYD', sos: { m: '913', p: '911', f: '912', say: 'EN', src: 'G', list: [["911", "경찰", "p"], ["913", "구급", "a"], ["912", "소방", "f"]] } },
  SR: { n: "🇸🇷 수리남", lang: 'nl', money: 'SRD', sos: { m: '113', p: '115', f: '110', say: 'EN', src: 'G', list: [["115", "경찰 · 통합 긴급", "p"], ["113", "구급", "a"], ["110", "소방", "f"]] } },
  PG: { n: "🇵🇬 파푸아뉴기니", lang: 'en', money: 'PGK', sos: { m: '111', p: '112', f: '110', say: 'EN', src: 'G', at: '2026-12-30', list: [["112", "경찰", "p"], ["111", "구급", "a"], ["110", "소방", "f"]], memo: "112 는 경찰이에요 — 구급은 111" } },
  FJ: { n: "🇫🇯 피지", lang: 'en', money: 'FJD', sos: { m: '911', p: '911', f: '911', say: 'EN', src: 'G', at: '2026-12-30', list: [["911", "통합 긴급", "p"], ["917", "경찰", "p"], ["910", "소방", "f"]] } },
  PW: { n: "🇵🇼 팔라우", lang: 'en', money: 'USD', sos: { m: '911', p: '911', f: '911', say: 'EN', src: 'G', list: [["911", "경찰 · 구급 · 소방", "p"]] } },
  TT: { n: "🇹🇹 트리니다드토바고", lang: 'en', money: 'TTD', sos: { m: '811', p: '999', f: '990', say: 'EN', src: 'G', at: '2026-12-30', list: [["999", "경찰", "p"], ["811", "구급", "a"], ["990", "소방", "f"]] } },
  BS: { n: "🇧🇸 바하마", lang: 'en', money: 'BSD', sos: { m: '911', p: '911', f: '911', say: 'EN', src: 'T', list: [["911", "경찰 · 구급 · 소방", "p"], ["919", "경찰 (또 다른 번호)", "p"]] } },
  DM: { n: "🇩🇲 도미니카 연방", lang: 'en', money: 'XCD', sos: { m: '999', p: '999', f: '999', say: 'EN', src: 'G', list: [["999", "경찰 · 구급 · 소방", "p"]] } },
  UA: { n: "🇺🇦 우크라이나", lang: 'uk', money: 'UAH', sos: { m: '112', p: '112', f: '112', say: 'EN', src: 'T', list: [["112", "통합 긴급", "p"]] } },
  ZA: { n: "🇿🇦 남아프리카공화국", lang: 'en', money: 'ZAR', sos: { m: '10177', p: '10111', f: '10177', say: 'EN', src: 'G', at: '2026-12-30', list: [["10111", "경찰", "p"], ["10177", "구급", "a"], ["112", "휴대폰 긴급", "p"]] } },
  TN: { n: "🇹🇳 튀니지", lang: 'ar', money: 'TND', sos: { m: '190', p: '197', f: '198', say: 'FR', src: 'T', list: [["197", "경찰", "p"], ["190", "구급", "a"], ["198", "소방", "f"]] } },
  ZM: { n: "🇿🇲 잠비아", lang: 'en', money: 'ZMW', sos: { m: '992', p: '991', f: '993', say: 'EN', src: 'G', list: [["991", "경찰", "p"], ["992", "구급", "a"], ["993", "소방", "f"]] } },
  SC: { n: "🇸🇨 세이셸", lang: 'en', money: 'SCR', sos: { m: '999', p: '999', f: '999', say: 'EN', src: 'G', at: '2026-12-30', list: [["999", "통합 긴급", "p"], ["151", "구급", "a"], ["133", "경찰", "p"]] } },
  NA: { n: "🇳🇦 나미비아", lang: 'en', money: 'NAD', sos: { m: '10111', p: '10111', f: '10111', say: 'EN', src: 'G', list: [["10111", "경찰 · 구급 · 소방", "p"], ["112", "휴대폰 긴급", "p"]] } },
  MO: { n: "🇲🇴 마카오", lang: 'zh', money: 'MOP', sos: { m: '999', p: '999', f: '999', say: 'EN', src: 'H', list: [["999", "경찰 · 구급 · 소방", "p"]] } },
  IE: { n: "🇮🇪 아일랜드", lang: 'en', money: 'EUR', sos: { m: '112', p: '112', f: '112', say: 'EN', src: 'H', list: [["112", "통합 긴급", "p"]] } },
  NL: { n: "🇳🇱 네덜란드", lang: 'nl', money: 'EUR', sos: { m: '112', p: '112', f: '112', say: 'EN', src: 'H', list: [["112", "통합 긴급", "p"]] } },
  BE: { n: "🇧🇪 벨기에", lang: 'nl', money: 'EUR', sos: { m: '112', p: '112', f: '112', say: 'FR', src: 'H', list: [["112", "통합 긴급", "p"]] } },
  AT: { n: "🇦🇹 오스트리아", lang: 'de', money: 'EUR', sos: { m: '112', p: '112', f: '112', say: 'EN', src: 'H', list: [["112", "통합 긴급", "p"]] } },
  PT: { n: "🇵🇹 포르투갈", lang: 'pt', money: 'EUR', sos: { m: '112', p: '112', f: '112', say: 'EN', src: 'H', list: [["112", "통합 긴급", "p"]] } },
  GR: { n: "🇬🇷 그리스", lang: 'el', money: 'EUR', sos: { m: '112', p: '112', f: '112', say: 'EN', src: 'H', list: [["112", "통합 긴급", "p"]] } },
  CZ: { n: "🇨🇿 체코", lang: 'cs', money: 'CZK', sos: { m: '112', p: '112', f: '112', say: 'EN', src: 'H', list: [["112", "통합 긴급", "p"]] } },
  PL: { n: "🇵🇱 폴란드", lang: 'pl', money: 'PLN', sos: { m: '112', p: '112', f: '112', say: 'EN', src: 'H', list: [["112", "통합 긴급", "p"]] } },
  HU: { n: "🇭🇺 헝가리", lang: 'hu', money: 'HUF', sos: { m: '112', p: '112', f: '112', say: 'EN', src: 'H', list: [["112", "통합 긴급", "p"]] } },
  SE: { n: "🇸🇪 스웨덴", lang: 'sv', money: 'SEK', sos: { m: '112', p: '112', f: '112', say: 'EN', src: 'H', list: [["112", "통합 긴급", "p"]] } },
  DK: { n: "🇩🇰 덴마크", lang: 'da', money: 'DKK', sos: { m: '112', p: '112', f: '112', say: 'EN', src: 'H', list: [["112", "통합 긴급", "p"]] } },
  FI: { n: "🇫🇮 핀란드", lang: 'fi', money: 'EUR', sos: { m: '112', p: '112', f: '112', say: 'EN', src: 'H', list: [["112", "통합 긴급", "p"]] } },
  NO: { n: "🇳🇴 노르웨이", lang: 'no', money: 'NOK', sos: { m: '113', p: '112', f: '110', say: 'EN', src: 'T', at: '2026-12-30', list: [["112", "경찰", "p"], ["113", "구급", "a"], ["110", "소방", "f"]] } },
  CH: { n: "🇨🇭 스위스", lang: 'de', money: 'CHF', sos: { m: '144', p: '117', f: '118', say: 'EN', src: 'K', at: '2026-12-30', list: [["117", "경찰", "p"], ["144", "구급", "a"], ["118", "소방", "f"]] } },
  TR: { n: "🇹🇷 튀르키예", lang: 'tr', money: 'TRY', sos: { m: '112', p: '112', f: '112', say: 'EN', src: 'H', list: [["112", "통합 긴급", "p"]] } },
};

/* 11) v908 🔗 나라별 택시 · 배달 · 숙소 여는 곳 — 화면(public/cf-quick.js)이 GET /api/country?go=1 로 읽는다
   taxi  uber · grab · kakaot(한국) · none(공개 링크 없음 → 앱에서 직접) · 또는 아래 APPS.taxi 의 이름      ← 한 나라에 앱 하나 (Uber 약관: 경쟁사와 한 화면에 묶지 않음)
         칸이 없으면 → 택시 앱을 권하지 않고 구글 지도 길찾기
   food  ubereats · doordash · grabfood:나라 · wolt:나라세글자 · glovo:나라 · korea(한국 배달 화면) · none · 또는 APPS.food 의 이름. 여럿이면 [먼저 여는 곳, 이름을 말하면 여는 곳]
         칸이 없으면 → 구글 지도에서 배달 가게 찾기
   stay  없으면 LINK_BASE (Hotels.com) · 'off' 로 적으면 그 나라에서 숙소 연결을 끔
   shop  없으면 LINK_BASE (구글 쇼핑) · 'off' 로 적으면 그 나라에서 쇼핑 연결을 끔 · 한국 쿠팡과 중국은 화면 규칙이 따로 있음
   taxiNote  열 때 같이 보여 줄 짧은 말
   ▶ 앱 · 공식 사이트를 여는 것까지만. 요금 · 시간표를 가져오거나 대신 부르지 않는다. 확인한 공개 주소만 적는다 (https 만)
   ▶ 제재 대상 나라는 3) TODO 에서 막힌다 — 여기에 적어도 열리지 않는다
   ▶ 2026-12-30 Uber Eats 음식 배달이 끝난 홍콩 · 브라질 · 사우디 · 아랍에미리트는 뺐다 (지도로 연다)
   ▶ 2026-12-30 (v909) Uber Eats 공식 화면의 나라 목록에 있는 칠레 · 코스타리카 · 도미니카공화국 · 엘살바도르 · 과테말라 · 파나마 · 푸에르토리코를 더함.
     아르헨티나는 PedidosYa 가 먼저이고, 'uber eats' 라고 말하면 Uber Eats */
export const LINK_CHECKED = '2026-12-25';   /* 택시 앱을 확인한 날 (v841~v844) */
export const LINK_BASE = { stay: 'hotels', shop: 'google' };
export const LINK = {
  KR: { taxi: 'kakaot', food: 'korea', shop: 'coupang' },
  US: { taxi: 'uber', food: ['doordash', 'ubereats'] },
  PR: { taxi: 'uber', food: 'ubereats' },
  GU: { taxi: 'stroll' },
  JP: { taxi: 'uber', food: 'ubereats' },
  SG: { taxi: 'grab', food: 'grabfood:sg' },
  MY: { taxi: 'grab', food: 'grabfood:my' },
  PH: { taxi: 'grab', food: 'grabfood:ph' },
  BN: { taxi: 'dart' },
  IN: { taxi: 'uber', food: 'zomato' },
  MN: { taxi: 'ubcab' },
  LA: { taxi: 'loca' },
  AM: { taxi: 'gg' },
  MX: { taxi: 'uber', food: 'ubereats' },
  GT: { taxi: 'uber', food: 'ubereats' },
  SV: { taxi: 'uber', food: 'ubereats' },
  HN: { taxi: 'uber' },
  CR: { taxi: 'uber', food: 'ubereats' },
  PA: { taxi: 'uber', food: 'ubereats' },
  CO: { taxi: 'uber' },
  BO: { taxi: 'uber' },
  CL: { taxi: 'uber', food: 'ubereats' },
  AR: { taxi: 'uber', food: ['pedidosya', 'ubereats'] },
  UY: { taxi: 'uber' },
  PY: { taxi: 'uber' },
  DO: { taxi: 'uber', food: 'ubereats' },
  GY: { taxi: 'guyway', taxiNote: '조지타운에서 쓸 수 있어요. ' },
  SR: { taxi: 'ulstrel' },
  CA: { taxi: 'uber', food: ['doordash', 'ubereats'] },
  TW: { taxi: 'uber', food: 'ubereats' },
  HK: { taxi: 'uber' },
  KH: { taxi: 'grab' },
  NP: { taxi: 'uber' },
  PK: { taxi: 'indrive' },
  MV: { taxi: 'avasride', taxiNote: '말레·훌루말레에서 쓸 수 있어요. ' },
  BT: { taxi: 'drukride' },
  QA: { taxi: 'uber' },
  KW: { taxi: 'uber' },
  IL: { taxi: 'gett' },
  IQ: { taxi: 'baly', taxiNote: '이동 전에 외교부 여행경보를 꼭 확인해 주세요. ' },
  AU: { taxi: 'uber', food: ['doordash', 'ubereats'] },
  NZ: { taxi: 'uber', food: 'ubereats' },
  UA: { taxi: 'uber' },
  ZA: { taxi: 'uber', food: 'ubereats' },
  SC: { taxi: 'koek' },
  NA: { taxi: 'lefa', taxiNote: '빈트후크와 그 주변에서 쓸 수 있어요. ' },
  /* 아래는 아직 준비 중이거나 유럽 대기인 나라 — 열면 그대로 쓰인다 */
  AE: { taxi: 'uber' },
  AT: { taxi: 'uber' },
  BE: { taxi: 'uber', food: 'ubereats' },
  BG: { food: 'glovo:bg' },
  BR: { taxi: 'uber' },
  CH: { taxi: 'uber', food: 'ubereats' },
  CN: { taxi: 'none', food: 'none', shop: 'none' },
  DE: { taxi: 'uber', food: 'ubereats' },
  EC: { taxi: 'uber' },
  ES: { taxi: 'uber', food: 'ubereats' },
  FR: { taxi: 'uber', food: 'ubereats' },
  GB: { taxi: 'uber', food: 'ubereats' },
  GR: { taxi: 'uber', food: 'wolt:grc' },
  HR: { taxi: 'uber', food: 'wolt:hrv' },
  HU: { taxi: 'uber', food: 'wolt:hun' },
  ID: { taxi: 'grab', food: 'grabfood:id' },
  IE: { taxi: 'uber', food: 'ubereats' },
  IT: { taxi: 'uber', food: 'ubereats' },
  MD: { food: 'glovo:md' },
  MM: { taxi: 'grab' },
  NL: { taxi: 'uber', food: 'ubereats' },
  PE: { taxi: 'uber' },
  PL: { taxi: 'uber', food: 'ubereats' },
  RS: { food: 'wolt:srb' },
  SA: { taxi: 'uber' },
  SE: { taxi: 'uber', food: 'ubereats' },
  SI: { food: 'wolt:svn' },
  SK: { taxi: 'uber', food: 'wolt:svk' },
  TH: { taxi: 'grab', food: 'grabfood:th' },
  TR: { taxi: 'uber', food: 'yemeksepeti' },
  VN: { taxi: 'grab', food: 'grabfood:vn' },
  ZM: { taxi: 'indrive', taxiNote: '루사카에서 쓸 수 있어요. ' },
};
export const APPS = {
  taxi: {
    loca: { n: 'LOCA', ios: 'https://apps.apple.com/app/id1374380531', and: 'https://play.google.com/store/apps/details?id=com.loca.passenger', web: 'https://play.google.com/store/apps/details?id=com.loca.passenger' },
    dart: { n: 'Dart', ios: 'https://apps.apple.com/app/id1351551803', and: 'https://play.google.com/store/apps/details?id=com.dartbrunei.darttaxi.rider', web: 'https://www.dartbrunei.com/' },
    avasride: { n: 'Avas Ride', ios: 'https://apps.apple.com/app/id1447876849', and: 'https://play.google.com/store/apps/details?id=avas.ride.taxi.maldives.passenger', web: 'https://avasride.com/' },
    drukride: { n: 'DrukRide', ios: 'https://apps.apple.com/app/id1276150974', and: 'https://www.drukride.com/', web: 'https://www.drukride.com/' },
    stroll: { n: 'Stroll', ios: 'https://apps.apple.com/app/id1571713681', and: 'https://play.google.com/store/apps/details?id=stroll.guam.customer', web: 'https://www.stroll.international/' },
    indrive: { n: 'inDrive', ios: 'https://apps.apple.com/app/id780125801', and: 'https://play.google.com/store/apps/details?id=sinet.startup.inDriver', web: 'https://play.google.com/store/apps/details?id=sinet.startup.inDriver' },
    baly: { n: 'Baly', ios: 'https://apps.apple.com/app/id1590560595', and: 'https://play.google.com/store/apps/details?id=app.baly.passenger', web: 'https://play.google.com/store/apps/details?id=app.baly.passenger' },
    ubcab: { n: 'UBCab', ios: 'https://apps.apple.com/app/id863109199', and: 'https://play.google.com/store/search?c=apps&q=UBCab', web: 'https://play.google.com/store/search?c=apps&q=UBCab' },
    gg: { n: 'gg', ios: 'https://apps.apple.com/app/id852874923', and: 'https://play.google.com/store/search?c=apps&q=gg%20Transportation%20Service', web: 'https://play.google.com/store/search?c=apps&q=gg%20Transportation%20Service' },
    gett: { n: 'Gett', ios: 'https://apps.apple.com/app/id412802326', and: 'https://gett.com/il/', web: 'https://gett.com/il/' },
    lefa: { n: 'LEFA', ios: 'https://apps.apple.com/app/id1327371047', and: 'https://play.google.com/store/search?c=apps&q=LEFA%20Namibia', web: 'https://play.google.com/store/search?c=apps&q=LEFA%20Namibia' },
    guyway: { n: 'GuyWay', ios: 'https://www.guyway.gy/get-app?store=ios', and: 'https://www.guyway.gy/get-app?store=android', web: 'https://guyway.gy/' },
    ulstrel: { n: 'Ulstrel Taxi', ios: 'https://apps.apple.com/app/id6449247967', and: 'https://play.google.com/store/search?c=apps&q=Ulstrel%20Taxi', web: 'https://play.google.com/store/search?c=apps&q=Ulstrel%20Taxi' },
    koek: { n: 'KOEK', ios: 'https://koek.sc/seychelles-taxi-app', and: 'https://koek.sc/seychelles-taxi-app', web: 'https://koek.sc/seychelles-taxi-app' },
  },
  food: {
    zomato: { n: 'Zomato', web: 'https://www.zomato.com/' },
    yemeksepeti: { n: 'Yemeksepeti', web: 'https://www.yemeksepeti.com/' },
    pedidosya: { n: 'PedidosYa', web: 'https://www.pedidosya.com.ar/' },
  },
};

/* 12) v909 🚄🚌 나라별 기차 · 버스 예매 — 화면(public/cf-quick.js)이 GET /api/country?go=1 로 함께 읽는다
   train      [주소, 이름, 안내]  공식 예매 화면. 주소가 기기마다 다르면 { ios, and, web }, 이름이 다르면 { app, web } · 안내 칸을 아예 빼면 안내 없이 연다
   trainMore  'eu' 유럽 기차 창(Trainline 함께) · 'sea' 동남아 기차 창(12Go 함께)
   trainInfo  예매는 안 되지만 시간표 · 문의를 볼 수 있는 공식 화면
   trainNone  예매할 기차가 없을 때 보여 줄 말 · true 면 아래 NO_TRAIN
   bus        [주소, 이름, 안내] · 주소를 비우면 안내만 하고 지도로
   칸이 없으면 → 구글 지도 대중교통
   ▶ 공식 화면을 여는 것까지만. 요금 · 시간표를 긁어 오거나 예매를 대신하지 않는다. 확인한 주소만 적는다
   ▶ 한국(코레일 · 코버스 · 티머니)은 화면 규칙이 따로 있어 여기에 적지 않는다 */
export const RIDE_CHECKED = '2026-12-26';
export const NO_TRAIN = '이 나라에서는 예매할 수 있는 기차를 찾지 못했어요.';
const MANY = '여러 버스 회사 표를 함께 파는 예매 사이트예요.';
const TICA = ['https://ticabus.com/', 'Tica Bus', '중앙아메리카 나라 사이를 오가는 국제 버스예요. 열린 화면에서 \'Comprar Boleto\'를 눌러 주세요. 한 나라 안에서만 다니는 버스는 여기에 없을 수 있어요.'];
export const RIDE = {
  US: { train: ['https://www.amtrak.com/', 'Amtrak'], bus: ['https://www.greyhound.com/', 'Greyhound', '그레이하운드와 FlixBus 노선을 함께 예매해요.'] },
  PR: { trainNone: true },
  GU: { trainNone: true },
  VI: { trainNone: true },
  AS: { trainNone: true },
  MP: { trainNone: true },
  JP: { train: ['https://smart-ex.jp/', '신칸센 EX'], bus: ['https://willer-travel.com/ko/', 'WILLER', '일본 고속버스·야간버스를 한국어 화면으로 예매해요.'] },
  SG: { train: ['https://online.ktmb.com.my/Home/Shuttle', 'KTMB 셔틀 (조호르바루행)', '우드랜즈에서 말레이시아 조호르바루로 가는 셔틀이에요. RTS 새 노선이 열리면 6개월 안에 끝날 예정이에요. '], trainMore: 'sea', bus: ['https://www.redbus.sg/', 'redBus', '싱가포르에서 말레이시아 등으로 가는 국제 버스예요. 시내버스는 예매 없이 타요.'] },
  MY: { train: ['https://www.ktmb.com.my/', 'KTMB'], trainMore: 'sea', bus: ['https://www.redbus.my/', 'redBus', MANY] },
  PH: { trainNone: '필리핀 국철(PNR)은 온라인 예매가 없고 역 창구에서 표를 사요.', bus: ['https://www.victoryliner.com/', 'Victory Liner', '마닐라와 루손섬 북부(바기오 쪽) 노선이에요. 인터넷에서는 일부 편만 팔아요.'] },
  BN: { trainNone: true },
  IN: { train: ['https://www.irctc.co.in/', 'IRCTC'], bus: ['https://www.redbus.in/', 'redBus', MANY] },
  MN: { trainNone: '몽골 기차 예매는 연결하지 않아요. 역에서 확인해 주세요.', bus: ['https://eticket.transdep.mn/?language=en', '몽골 도로교통센터', '몽골 시외·장거리 버스를 영어 화면에서 예매해요.'] },
  LA: { train: [{ ios: 'https://apps.apple.com/app/id6444795307', and: 'https://play.google.com/store/search?c=apps&q=LCR%20Ticket', web: 'https://apps.apple.com/app/id6444795307' }, 'LCR Ticket (라오스-중국철도 앱)', '라오스 전화번호가 있어야 가입된다는 후기가 있어요. 안 되면 12Go나 역 창구를 이용해 주세요. '], trainMore: 'sea', bus: ['https://12go.asia/en/travel/laos', '12Go', '라오스 버스·기차 표를 파는 예매 사이트예요. 버스(Bus)인지 확인하고 골라 주세요.'] },
  AM: { trainNone: '아르메니아 기차 예매는 연결하지 않아요. 역에서 확인해 주세요.' },
  MX: { train: ['https://www.trenmaya.gob.mx/', 'Tren Maya', '남동부 마야 열차만 예매돼요. \'Compra Tus Boletos\'를 눌러 주세요. '], bus: ['https://www.ado.com.mx/', 'ADO', '멕시코시티와 남부·동남부(칸쿤·메리다·오악사카 쪽) 노선이 중심이에요. 북부·서부는 다른 회사 버스일 수 있어요.'] },
  GT: { trainNone: true, bus: TICA },
  BZ: { trainNone: true },
  SV: { trainNone: true, bus: TICA },
  HN: { trainNone: true, bus: TICA },
  NI: { trainNone: true, bus: TICA },
  CR: { trainInfo: [{ ios: 'https://apps.apple.com/app/id1632487842', and: 'https://play.google.com/store/search?c=apps&q=Incofer%20CR', web: 'https://apps.apple.com/app/id1632487842' }, 'Incofer (코스타리카철도 앱)', '산호세 주변 통근 열차예요. 앱에서 시간표와 요금을 볼 수 있어요.'], bus: TICA },
  PA: { trainNone: '파나마는 파나마시티–콜론 열차와 시내 지하철이 있지만, 확인된 온라인 예매 화면이 없어요.', bus: TICA },
  CO: { train: ['https://turistren.com.co/', 'Turistren (관광열차)', '보고타–시파키라 관광열차예요. 주말과 공휴일에 다니고, 온라인 표는 Tuboleta에서 팔아요. '], bus: ['https://www.redbus.co/', 'redBus', MANY] },
  BO: { trainNone: '볼리비아는 산타크루스–푸에르토키하로 열차가 있지만, 철도 회사 사이트에서 승객 온라인 예매를 찾지 못했어요. 산타크루스 비모달 터미널에서 확인해 주세요.', bus: ['https://www.ticketsbolivia.com/', 'Tickets Bolivia', MANY] },
  CL: { train: ['https://ventaonline.trencentral.cl/', 'EFE 칠레철도', '산티아고–치얀 등 EFE 중부 열차예요. '], bus: ['https://www.flixbus.cl/', 'FlixBus', ''] },
  AR: { train: ['https://webventas.sofse.gob.ar/', 'Trenes Argentinos', '회원 가입을 해야 살 수 있어요. '], bus: ['https://www.centraldepasajes.com.ar/', 'Central de Pasajes', '여러 버스 회사의 장거리 표를 함께 파는 예매 사이트예요.'] },
  UY: { bus: ['https://www.urubus.com.uy/es/', 'URUBUS', MANY] },
  PY: { trainNone: '파라과이는 엔카르나시온과 아르헨티나 포사다스를 오가는 국경 열차만 있고, 확인된 온라인 예매 화면이 없어요.', bus: ['https://www.nsa.com.py/', 'NSA', '파라과이 버스 회사 한 곳(NSA)의 예매 화면이에요. 다른 회사 노선은 여기에 없을 수 있어요.'] },
  DO: { trainNone: true, bus: ['https://caribetours.com.do/', 'Caribe Tours', '도미니카공화국 버스 회사 한 곳의 화면이에요. 조금 내려가면 \'Reservas tu viaje\' 칸이 있어요.'] },
  GY: { trainNone: true },
  SR: { trainNone: true },
  CA: { train: ['https://www.viarail.ca/', 'VIA Rail'], bus: ['https://www.flixbus.ca/', 'FlixBus', '캐나다와 미국을 오가는 노선이 있어요.'] },
  TW: { train: ['https://www.thsrc.com.tw/', '台灣高鐵'], bus: ['https://booking.ubus.com.tw/', '統聯客運 (UBus)', '대만 고속버스 회사 한 곳(유버스)의 중국어 예매 화면이에요. 다른 회사 노선은 여기에 없을 수 있어요.'] },
  HK: { train: ['https://www.highspeed.mtr.com.hk/en/ticket/ticket-purchase-channels.html', '홍콩 고속철 예매 안내', '중국 본토로 가는 고속철은 중국철도 12306에서 예매해요. 이 화면에 12306 연결이 있어요. '], bus: ['https://i.hzmbus.com/', 'HZMBus (강주아오 대교 버스)', '홍콩에서 마카오·주하이로 가는 버스예요. 위쪽에서 English를 고를 수 있어요. 홍콩 시내버스는 예매 없이 타요.'] },
  KH: { trainMore: 'sea', bus: ['https://www.redbus.com.kh/', 'redBus', MANY] },
  NP: { trainNone: '네팔은 남부의 짧은 노선만 있고, 확인된 온라인 예매 화면이 없어요.', bus: ['https://bussewa.com.np/', 'BusSewa', '네팔 여러 버스 회사 표를 함께 파는 예매 사이트예요.'] },
  PK: { train: [{ ios: 'https://apps.apple.com/app/id6446243993', and: 'https://play.google.com/store/search?c=apps&q=RABTA%20Pakistan%20Railways', web: 'https://www.pakrail.gov.pk/' }, { app: 'RABTA (파키스탄철도 앱)', web: '파키스탄철도' }, ''], bus: ['https://daewoo.com.pk/', 'Daewoo Express', ''] },
  MV: { trainNone: true },
  BT: { trainNone: true },
  QA: { trainNone: '카타르는 지하철 같은 시내 철도만 있어 예매할 기차가 없어요.' },
  KW: { trainNone: true },
  IL: { trainInfo: ['https://www.rail.co.il/', '이스라엘철도', '시간표를 볼 수 있어요. 대부분 예약 없이 표를 사서 타요.'], bus: ['https://www.egged.co.il/en/information-for-passengers/tickets-information', 'Egged', '에일라트 등 좌석을 예약하는 노선 안내 화면이에요. 목록에 없는 노선은 여기서 예약할 수 없어요.'] },
  IQ: { trainNone: '이라크 기차는 온라인 예매가 없어 역에서 표를 사요. 운행이 자주 바뀌니 먼저 확인해 주세요.' },
  AU: { train: ['https://transportnsw.info/regional-bookings/', 'NSW TrainLink', '시드니가 있는 뉴사우스웨일스 중심의 지역 열차예요. 다른 주는 노선이 적어요. '], bus: ['https://transportnsw.info/regional-bookings/', 'NSW TrainLink', '뉴사우스웨일스주(시드니)와 그 주변의 장거리 버스·기차예요. 다른 주는 다른 회사 버스일 수 있어요.'] },
  NZ: { train: ['https://www.greatjourneysnz.com/scenic-trains/', 'Great Journeys NZ', '장거리 관광열차예요. '], bus: ['https://www.intercity.co.nz/', 'InterCity', ''] },
  PG: { trainNone: true },
  FJ: { trainNone: true },
  TL: { trainNone: true },
  PW: { trainNone: true },
  TT: { trainNone: true },
  BS: { trainNone: true },
  DM: { trainNone: true },
  UA: { train: ['https://booking.uz.gov.ua/', '우크라이나철도 (UZ)', '전쟁 중이에요. 우리나라 외교부 여행경보를 먼저 확인해 주세요. '], bus: ['https://www.flixbus.ua/', 'FlixBus', '우크라이나 안과 이웃 나라로 가는 노선이에요. 운행이 자주 바뀔 수 있으니 출발 전에 꼭 다시 확인해 주세요.'] },
  ZA: { trainNone: '남아공 장거리 열차는 지금 운행을 멈춘 상태예요 (2027년 일부 재개 계획).', bus: ['https://www.intercape.co.za/', 'Intercape', ''] },
  SC: { trainNone: true },
  NA: { trainNone: '나미비아 승객 열차는 2021년부터 멈춘 상태로 확인돼요.', bus: ['https://www.intercape.co.za/', 'Intercape', '나미비아 안과 남아공 등 이웃 나라로 가는 노선이에요.'] },
  /* 아래는 아직 준비 중이거나 유럽 대기인 나라 */
  AE: { train: ['https://www.etihadrail.ae/', 'Etihad Rail', ''], bus: ['https://bus.rta.ae/opentickets.html', 'RTA (두바이)', '두바이와 아부다비·알아인을 잇는 시외버스예요. 다른 구간은 여기에 없을 수 있어요.'] },
  AT: { train: ['https://www.oebb.at/', 'ÖBB'], trainMore: 'eu' },
  BE: { train: ['https://www.belgiantrain.be/', 'SNCB'], trainMore: 'eu' },
  BG: { train: ['https://www.bdz.bg/', 'БДЖ'] },
  CH: { train: ['https://www.sbb.ch/', 'SBB'], trainMore: 'eu' },
  CN: { train: ['https://www.12306.cn/', '12306'] },
  CZ: { trainMore: 'eu' },
  DE: { train: ['https://www.bahn.de/', 'DB'], trainMore: 'eu' },
  DK: { trainMore: 'eu' },
  EC: { trainNone: '에콰도르는 알라우시의 관광열차(나리스 델 디아블로)만 있고 자주 멈춰요. 현지에서 운행을 확인해 주세요.', bus: ['https://www.vamospasajes.com/', 'Vamos', '에콰도르 시외버스 예매 사이트예요. 결제는 WhatsApp으로 이어질 수 있어요.'] },
  ES: { train: ['https://www.renfe.com/', 'Renfe'], trainMore: 'eu' },
  FR: { train: ['https://www.sncf-connect.com/', 'SNCF'], trainMore: 'eu' },
  GB: { train: ['https://www.thetrainline.com/', 'Trainline'], trainMore: 'eu' },
  GR: { train: ['https://www.hellenictrain.gr/', 'Hellenic Train'] },
  HR: { train: ['https://www.hzpp.hr/', 'HŽPP'] },
  HU: { train: ['https://jegy.mav.hu/', 'MÁV'] },
  ID: { train: ['https://www.kai.id/', 'KAI'], trainMore: 'sea', bus: ['https://www.redbus.id/', 'redBus', MANY] },
  IE: { trainMore: 'eu' },
  IT: { train: ['https://www.trenitalia.com/', 'Trenitalia'], trainMore: 'eu' },
  MD: { train: ['https://www.cfm.md/', 'CFM'] },
  MM: { trainMore: 'sea' },
  NL: { train: ['https://www.ns.nl/', 'NS'], trainMore: 'eu' },
  NO: { trainMore: 'eu' },
  PE: { train: ['https://www.perurail.com/', 'PeruRail', '마추픽추·쿠스코·티티카카 열차예요. 마추픽추 입장권은 따로 사야 해요. 같은 구간에 Inca Rail(incarail.com)도 있어요. '], bus: ['https://www.redbus.pe/', 'redBus', MANY] },
  PL: { train: ['https://www.intercity.pl/', 'PKP Intercity'], trainMore: 'eu' },
  PT: { trainMore: 'eu' },
  RS: { train: ['https://srbvoz.rs/', 'Srbijavoz'] },
  SA: { train: ['https://www.sar.com.sa/', 'SAR'] },
  SE: { train: ['https://www.sj.se/', 'SJ'], trainMore: 'eu' },
  SI: { train: ['https://potniski.sz.si/', 'SŽ'] },
  SK: { train: ['https://www.zssk.sk/', 'ZSSK'] },
  TH: { train: ['https://www.dticket.railway.co.th/', 'SRT 태국철도'], trainMore: 'sea' },
  TN: { train: ['http://www.sncft.com.tn/', '튀니지철도 (SNCFT)', '회원 가입을 해야 살 수 있어요. \'Billets en ligne\'을 찾아 눌러 주세요. '], bus: ['', '', '튀니지 시외버스(SNTRI)는 인터넷 예매 화면을 확인하지 못해 연결하지 않았어요. 표는 버스 터미널 매표소에서 사 주세요.'] },
  TR: { train: ['https://ebilet.tcddtasimacilik.gov.tr/', 'TCDD'] },
  VN: { train: ['https://dsvn.vn/', '베트남철도'], trainMore: 'sea' },
  ZM: { trainInfo: ['https://tazarasite.com/reservations-and-related-passenger-train-enquiries', 'TAZARA 열차 문의', '온라인 판매가 없어 역에 문의해야 해요. 이 화면에 역 연락처가 있어요.'], bus: ['https://www.intercape.co.za/', 'Intercape', '리빙스턴에서 나미비아 쪽으로 가는 국제 노선이에요. 잠비아 안에서만 다니는 버스는 여기에 없을 수 있어요.'] },
};

/* 13) v916 🏛 나라별 공식 대사관·영사관 목록 — [그 나라 정부의 주소, 기관 이름] · 화면(public/cf-nat.js)이 읽는다
   ▶ 정부 사이트에서 직접 확인한 것만 적는다. 없는 나라는 화면이 지도에서 찾기로 연다. EU 는 유럽연합 나라 국민이 함께 쓰는 공식 화면
   ▶ 호주(사이트가 확인을 막음) · 필리핀(2017년 목록만 찾음)은 확인하지 못해 넣지 않았다 */
export const EMB_CHECKED = '2026-12-31';
export const EMB = {
  KR: ['https://www.mofa.go.kr/www/wpge/m_21503/sm_21504/index.do', '대한민국 외교부'],
  US: ['https://www.usembassy.gov/', '미국 국무부'],
  CA: ['https://travel.gc.ca/offices', '캐나다 정부'],
  MX: ['https://portales.sre.gob.mx/directorio/embajadas-de-mexico-en-el-exterior', '멕시코 외교부'],
  CO: ['https://cancilleria.gov.co/node/11106', '콜롬비아 외교부'],
  AR: ['https://www.cancilleria.gob.ar/es/representaciones', '아르헨티나 외교부'],
  JP: ['https://www.mofa.go.jp/about/emb_cons/mofaserv.html', '일본 외무성'],
  TW: ['https://www.mofa.gov.tw/OverseasOffice.aspx?n=168&sms=87', '대만 외교부'],
  SG: ['https://mfa.gov.sg/Overseas-Missions', '싱가포르 외교부'],
  MY: ['https://www.kln.gov.my/web/guest/overseas-missions', '말레이시아 외교부'],
  IN: ['https://www.mea.gov.in/emergency-no-missionspost', '인도 외교부'],
  NZ: ['https://www.safetravel.govt.nz/new-zealand-embassy-locator', '뉴질랜드 정부'],
  ZA: ['https://dirco.gov.za/?p=2870', '남아프리카공화국 외교부'],
  GB: ['https://www.gov.uk/world', '영국 정부'],
  EU: ['https://consular-protection.ec.europa.eu/find-embassy-consulate_en', '유럽연합'],
};

/* 14) v918 ⛈ 나라별 공식 날씨 · 재난 사이트 — [주소, 기관 이름] · 화면(public/cf-life.js)이 읽는다
   ▶ 여는 것까지만. 경보 내용을 가져오거나 대신 알리지 않는다 (늦거나 틀리면 위험해서)
   ▶ WX = 기상 기관: 세계기상기구(WMO) 회원 기관 목록과 각 정부 사이트에서 확인. 옛 주소는 지금 주소로 바꿈
      열어 보지 못하고 목록·검색으로만 확인한 곳: AR SG US(접속 확인 화면) · MY QA CA DO SV(응답이 늦음) · TW HN AM PK(정부 문서·검색)
      넣지 않은 곳(화면은 WMO_MAP 을 연다): LA SR(주소가 안 열림) · NI IQ TL(공식 주소를 찾지 못함) · 아직 열지 않은 나라
   ▶ DZ = 재난 안내: 정부 사이트에서 확인한 곳만 */
export const WX_CHECKED = '2026-12-31';
export const WMO_MAP = ['https://severeweather.wmo.int/', '세계기상기구 (WMO)'];
const NWS = '미국 기상청 (NWS)';
export const WX = {
  KR: ['https://www.weather.go.kr/w/index.do', '기상청'], US: ['https://www.weather.gov/', NWS],
  PR: ['https://www.weather.gov/sju/', NWS + ' 산후안'], VI: ['https://www.weather.gov/sju/', NWS + ' 산후안'],
  GU: ['https://www.weather.gov/gum/', NWS + ' 괌'], MP: ['https://www.weather.gov/gum/', NWS + ' 괌'], PW: ['https://www.weather.gov/gum/', NWS + ' 괌'], AS: ['https://www.weather.gov/ppg/', NWS + ' 파고파고'],
  JP: ['https://www.jma.go.jp/jma/indexe.html', '일본 기상청'], TW: ['https://www.cwa.gov.tw/', '대만 중앙기상서'], HK: ['https://www.weather.gov.hk/en/index.html', '홍콩 천문대'],
  SG: ['https://www.weather.gov.sg/', '싱가포르 기상청'], MY: ['http://www.met.gov.my/', '말레이시아 기상청'], PH: ['https://www.pagasa.dost.gov.ph/', '필리핀 기상청 (PAGASA)'], BN: ['https://www.met.gov.bn/', '브루나이 기상청'],
  KH: ['https://mowram.gov.kh/', '캄보디아 수자원기상부'], MN: ['https://namem.gov.mn/', '몽골 기상환경청'], IN: ['https://mausam.imd.gov.in/', '인도 기상청 (IMD)'], NP: ['https://www.dhm.gov.np/', '네팔 수문기상청'],
  PK: ['https://www.pmd.gov.pk/en/', '파키스탄 기상청'], MV: ['https://v2.meteorology.gov.mv/', '몰디브 기상청'], BT: ['https://www.nchm.gov.bt/', '부탄 수문기상센터'], AM: ['http://www.meteomonitoring.am/', '아르메니아 수문기상센터'],
  QA: ['http://qweather.gov.qa/Index.aspx', '카타르 기상청'], KW: ['https://www.met.gov.kw/', '쿠웨이트 기상센터'], IL: ['https://ims.gov.il/en', '이스라엘 기상청'],
  AU: ['https://www.bom.gov.au/', '호주 기상청 (BOM)'], NZ: ['https://www.metservice.com/', '뉴질랜드 MetService'], PG: ['https://www.pngmet.gov.pg/', '파푸아뉴기니 기상청'], FJ: ['https://www.met.gov.fj/', '피지 기상청'],
  CA: ['https://weather.gc.ca/canada_e.html', '캐나다 기상청'], MX: ['https://smn.conagua.gob.mx/es/', '멕시코 기상청 (SMN)'], GT: ['https://insivumeh.gob.gt/', '과테말라 INSIVUMEH'], BZ: ['https://www.nms.gov.bz/', '벨리즈 기상청'],
  SV: ['https://www.marn.gob.sv/', '엘살바도르 환경부'], HN: ['https://cenaos.copeco.gob.hn/', '온두라스 CENAOS'], CR: ['https://www.imn.ac.cr/web/imn/inicio', '코스타리카 기상청 (IMN)'], PA: ['https://www.imhpa.gob.pa/es/', '파나마 IMHPA'],
  CO: ['https://www.ideam.gov.co/', '콜롬비아 IDEAM'], BO: ['https://senamhi.gob.bo/', '볼리비아 SENAMHI'], CL: ['https://www.meteochile.gob.cl/PortalDMC-web/index.xhtml', '칠레 기상청'], AR: ['https://www.smn.gov.ar/', '아르헨티나 기상청 (SMN)'],
  UY: ['https://www.inumet.gub.uy/', '우루과이 INUMET'], PY: ['https://www.meteorologia.gov.py/', '파라과이 기상청'], DO: ['https://indomet.gob.do/', '도미니카공화국 INDOMET'], GY: ['https://hydromet.gov.gy/', '가이아나 수문기상청'],
  TT: ['https://www.metoffice.gov.tt/', '트리니다드토바고 기상청'], BS: ['https://met.gov.bs/', '바하마 기상청'], DM: ['https://www.weather.gov.dm/', '도미니카 연방 기상청'],
  UA: ['https://www.meteo.gov.ua/', '우크라이나 수문기상센터'], ZA: ['https://www.weathersa.co.za/', '남아프리카공화국 기상청'], SC: ['https://www.meteo.sc/', '세이셸 기상청'], NA: ['http://www.meteona.com/', '나미비아 기상청'],
};
const READY = ['https://www.ready.gov/', '미국 정부 Ready'];
export const DZ = {
  KR: ['https://www.safekorea.go.kr/', '국민재난안전포털'], US: READY, PR: READY, GU: READY, VI: READY, AS: READY, MP: READY,
  NZ: ['https://getready.govt.nz/', '뉴질랜드 정부 Get Ready'], AM: ['https://rescue.mia.gov.am/en/', '아르메니아 구조국'],
};
