// functions/api/geo-config.js — coverfo 🗂️ 나라 설정표 (v889 · 파일 하나로 관리)
// © 2026 coverfo All Rights Reserved
//
// ▶ 나라마다 다른 것은 모두 이 파일에서 바꾼다. 다른 파일(geo-registry.js 상태 계산 · geo-policy.js 안내·동의 · _middleware.js 막기)은 이 표를 읽기만 한다.
//     나라를 열기 · 닫기      → 2) OPEN  ↔  3) TODO (이유와 할 일을 함께 적음)
//     기능 끄기               → 4) LIMIT
//     나이 · 동의 · 기억 처음 상태 → 5) GROUPS
//     나라별로 알릴 글(부속서) → geo-annex.js
//     긴급번호 · 통화 · 지도 · 말   → 10) LIFE (v907)
//     택시 · 배달 · 숙소 여는 곳     → 11) LINK (v908)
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
   n 이름 · lang 주로 쓰는 말 · money 통화 · map 지도(없으면 LIFE_BASE) ·
   sos 긴급번호: m 구급 · p 경찰 · f 소방 (단추에 쓰는 번호) · list 화면에 모두 보이는 번호 [번호, 이름, a구급 p경찰 f소방 t관광] · memo 주의할 점 · say 문장 카드의 말
       src 확인한 곳: K 각국 정부·외교부 안내 · G 영국 정부 여행안내 · T 공개된 목록 2곳(정부 안내로는 확인 전) · H 예전 건강 화면에 있던 번호(다시 확인 전) · at 따로 확인한 날
   ▶ 사실만 적는다. 확인하지 못한 것은 넣지 않는다. 고치면 LIFE_CHECKED 날짜도 고친다 (180일이 지나면 운영자 할 일에 뜸)
   ▶ 나이·동의·막기는 여기에 적지 않는다 — 위 1)~5) 에서만 */
export const LIFE_CHECKED = '2026-12-26';
export const LIFE_BASE = { map: 'google' };
export const LIFE = {
  KR: { n: "🇰🇷 한국", lang: 'ko', money: 'KRW', map: 'kakao', sos: { m: '119', p: '112', f: '119', say: 'EN', src: 'K', list: [["112", "경찰", "p"], ["119", "구급 · 소방", "a"], ["1330", "관광 통역 안내", "t"]], memo: "1330 은 외국인용 관광 안내 · 통역이에요" } },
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
  MP: { n: "🇲🇵 사이판 · 북마리아나", lang: 'en', money: 'USD', sos: { m: '911', p: '911', f: '911', say: 'EN', src: 'T', list: [["911", "경찰 · 구급 · 소방", "p"]] } },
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
   taxiNote  열 때 같이 보여 줄 짧은 말
   ▶ 앱 · 공식 사이트를 여는 것까지만. 요금 · 시간표를 가져오거나 대신 부르지 않는다. 확인한 공개 주소만 적는다 (https 만)
   ▶ 제재 대상 나라는 3) TODO 에서 막힌다 — 여기에 적어도 열리지 않는다
   ▶ 2026-12-30 Uber Eats 음식 배달이 끝난 홍콩 · 브라질 · 사우디 · 아랍에미리트는 뺐다 (지도로 연다) */
export const LINK_CHECKED = '2026-12-25';   /* 택시 앱을 확인한 날 (v841~v844) */
export const LINK_BASE = { stay: 'hotels' };
export const LINK = {
  KR: { taxi: 'kakaot', food: 'korea' },
  US: { taxi: 'uber', food: ['doordash', 'ubereats'] },
  PR: { taxi: 'uber' },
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
  GT: { taxi: 'uber' },
  SV: { taxi: 'uber' },
  HN: { taxi: 'uber' },
  CR: { taxi: 'uber' },
  PA: { taxi: 'uber' },
  CO: { taxi: 'uber' },
  BO: { taxi: 'uber' },
  CL: { taxi: 'uber' },
  AR: { taxi: 'uber', food: 'pedidosya' },
  UY: { taxi: 'uber' },
  PY: { taxi: 'uber' },
  DO: { taxi: 'uber' },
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
  CN: { taxi: 'none', food: 'none' },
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
