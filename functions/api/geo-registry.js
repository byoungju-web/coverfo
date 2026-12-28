// functions/api/geo-registry.js — coverfo 🌍 나라별 진출 관리 대장 (v840 · 글로벌 개인정보 관리 시스템)
// © 2026 coverfo All Rights Reserved
//
// 한 곳에서 관리한다: 나라마다 "열려면 해야 할 일(요건)"과 "끝낸 일"을 적어 두면
//   · 할 일이 남아 있으면 그 나라는 '준비 중'(유럽 대리인만 남았으면 '유럽 대기'), 다 끝나면 자동으로 '열림'
//   · 지정한 대리인 이름·주소는 처리방침 11항 '지금 계신 나라 추가 고지'와 보호 센터에 자동으로 공개됨 (GDPR 제27조·FADP 제14조: 대리인 공개 의무)
//   · geo-policy.js 의 GEO_OK·GEO_PAUSE·GEO_BLOCK 은 이 대장에서 계산됨 (v839 까지 손으로 적던 목록과 똑같은 결과 — v840 시험으로 확인)
//
// ▶ 나라를 여는 방법 (예: 유럽)
//   1) 대리인 계약 → 아래 REP.eu 에 { name, addr, email, since } 를 적는다
//   2) 처리방침 11항 나라 목록·13항 변경 이력을 고치고 (10항: 시행 7일 전 알림) 같은 커밋으로 올린다
//   → 그 나라의 남은 할 일이 없으면 자동으로 열림 · 보호 센터 '🌍 나라별 준비 현황'(운영자만)에서 확인
// ▶ 대리인이 아닌 일(등록·허가·영향평가 등)을 끝냈으면 DONE 에 그 나라와 일을 적는다: DONE.TR = { rep: {...}, register: 'VERBIS 등록 2027-01-10' }
// ▶ 새로 확인해서 열 나라는 OPEN 에 더하고 묶음(PACK)을 정한다 · 막을 나라는 TODO 에 이유와 함께 더한다

/* 해야 할 일 종류 (보호 센터·운영자 화면에 이 이름으로 보임) */
export const NEED = {
  rep_eu: 'EU 대리인 지정 (GDPR 제27조)',
  rep_uk: '영국 대리인 지정 (UK GDPR 제27조)',
  rep_ch: '스위스 대리인 필요 여부 확인 (FADP 제14조 네 가지 조건) → 필요하면 지정',
  rep_local: '그 지역 법의 대리인 필요 여부 확인 → 필요하면 지정',
  rep: '현지 대리인 지정',
  register: '감독기관 등록·신고',
  permit: '국외 이전 허가 받기',
  dpia: '영향평가서 작성·제출',
  local: '국내 저장 규정 검토 (해당되면 그 나라 안 서버 필요)',
  age: '믿을 수 있는 나이 확인 (자기 신고가 아닌 방법)',
  review: '그 나라 법 확인 (전문가 검토)',
  sanction: '제재 대상 — 열지 않음',
};
/* 대리인 — 지정하면 여기에 적는다 (이름·주소는 공개됨 · 개인 휴대폰 번호 같은 것은 적지 않음) */
export const REP = {
  eu: null,   // 예: { name: 'OO Representative Ltd.', addr: 'Dublin, Ireland', email: 'eu-rep@…', since: '2027-01-15' }
  uk: null,
  ch: null,
};
/* 대리인 말고 끝낸 일 — DONE.나라코드 = { 일: '무엇을 언제' } (rep 는 { name, addr, email, since }) */
export const DONE = {};

/* ✅ 확인해서 연 나라 (할 일 없음) — 묶음은 geo-policy.js geoPack 이 정함 */
export const OPEN = [
  'KR',
  'US', 'PR', 'GU', 'VI', 'AS', 'MP',
  'JP', 'SG', 'MY', 'PH', 'BN', 'IN', 'MN', 'LA', 'AM',
  'MX', 'GT', 'BZ', 'SV', 'HN', 'NI', 'CR', 'PA', 'CO', 'EC', 'PE', 'BO', 'CL', 'AR', 'UY', 'PY', 'DO', 'GY', 'SR',
  'CA', 'TW', 'HK', 'KH', 'NP', 'PK', 'MV', 'BT', 'QA', 'KW', 'IL', 'IQ',
  'AU', 'NZ', 'PG', 'FJ', 'TL', 'PW', 'TT', 'BS', 'DM', 'UA', 'ZA', 'TN', 'ZM', 'SC', 'NA',
];
/* 🇪🇺 유럽 — 대리인만 남은 곳 ('유럽 대기': 그곳에 있는 동안 로그인 기능 멈춤 · 다른 곳에선 그대로) */
/* 순서: EU 27 · EEA 3 · 영국 · 스위스 · EU 해외 영토 · 영국 왕실령·지브롤터 (v839 까지의 목록 순서 그대로) */
export const EUROPE = {};
['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE',
  'IS', 'LI', 'NO'].forEach((c) => { EUROPE[c] = ['rep_eu']; });
EUROPE.GB = ['rep_uk'];
EUROPE.CH = ['rep_ch'];
['GF', 'GP', 'MQ', 'RE', 'YT', 'MF', 'AX'].forEach((c) => { EUROPE[c] = ['rep_eu']; });
['GI', 'IM', 'JE', 'GG'].forEach((c) => { EUROPE[c] = ['rep_local']; });
const EUROPE_NEEDS = new Set(['rep_eu', 'rep_uk', 'rep_ch', 'rep_local']);

/* 🚫 v885 열려 있지만 일부 기능을 끈 나라 — 외국 소셜미디어의 등록·현지 담당자 규정이 있거나 기준이 분명하지 않은 곳
   community = 게시판·여행 커뮤니티·라이브·세계 배틀·친구방·포도야 친구·채팅·통역톡 방 (막는 곳: functions/_middleware.js)
   ▶ 다시 켜려면 여기서 그 나라를 빼고 geo-annex.js 의 '쓸 수 없는 기능' 줄과 처리방침 11항·13항(public/cf-doc-fix.js)을 고친다 */
export const LIMIT = {
  PK: ['community'], NP: ['community'], LA: ['community'], IQ: ['community'],
};
export function isOff(cc, feat) { const l = LIMIT[String(cc || '').toUpperCase()]; return !!(l && l.includes(feat)); }

/* ⏳ 준비 중 — [할 일, 이유(v807~v819 에 확인한 내용), 열 때 쓸 묶음(없으면 공통 기본)] */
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

/* 그 나라 법 이름 (묶음 이름과 다를 때 — 새로 연 나라의 추가 고지에 씀) */
export const LAW = {
  TH: 'PDPA B.E. 2562 (2019) (태국)',
  ZA: 'Protection of Personal Information Act (POPIA)',
  BR: 'LGPD · ECA Digital (브라질)',
};

/* 끝낸 일인지 — 대리인(rep_eu·rep_uk·rep_ch)은 REP, 나머지는 DONE */
export function isDone(cc, need) {
  if (need === 'sanction') return false;
  if (need === 'rep_eu') return !!(REP.eu && REP.eu.name);
  if (need === 'rep_uk') return !!(REP.uk && REP.uk.name);
  if (need === 'rep_ch') return !!(REP.ch && REP.ch.name) || !!(DONE.CH && DONE.CH.rep_ch);   /* 확인 결과 '필요 없음'이면 DONE.CH.rep_ch = '필요 없음 확인 (날짜)' */
  const d = DONE[cc];
  return !!(d && d[need]);
}
export function needsOf(cc) {
  const c = String(cc || '').toUpperCase();
  if (EUROPE[c]) return EUROPE[c].slice();
  if (TODO[c]) return TODO[c][0].slice();
  return OPEN.includes(c) ? [] : null;   /* null = 대장에 없는 나라 (아직 확인 안 함 → 준비 중) */
}
/* 나라 상태: ok(열림) · pause(유럽 대리인만 남음) · block(준비 중·제재) · '' 은 ok (Cloudflare 가 나라를 못 알려 준 요청) */
export function regStatus(cc) {
  const c = String(cc || '').toUpperCase();
  if (!c) return 'ok';
  const n = needsOf(c);
  if (n === null) return 'block';
  if (n.includes('sanction')) return 'block';
  const left = n.filter((k) => !isDone(c, k));
  if (!left.length) return 'ok';
  return left.every((k) => EUROPE_NEEDS.has(k)) ? 'pause' : 'block';
}
/* v846 📍 설정 '지금 있는 나라'에서 고를 수 있는 129개 나라 — '나라별 준비 현황' 화면을 이 목록과 같게 보여 주는 데만 쓴다.
   로그인을 열고 막는 규칙에는 쓰지 않음 (규칙은 위 OPEN·EUROPE·TODO 그대로 · 목록 밖 나라도 규칙은 계속 적용됨)
   ▶ 홈 설정의 나라 목록을 바꾸면 여기도 같이 바꾼다 (마지막 두 줄 17개는 public/cf-quick.js 맨 아래 ADD 와 같음) */
export const PICK = [
  'KR',
  'CN', 'VN', 'JP', 'TH', 'SG', 'IN', 'PH', 'MY', 'ID', 'TW', 'MO', 'HK', 'PK', 'BD', 'LK', 'NP', 'KH', 'LA', 'MM', 'MN', 'UZ', 'KZ', 'TR', 'AE',
  'GB', 'IE', 'DE', 'AT', 'CH', 'FR', 'BE', 'ES', 'IT', 'NL', 'PT', 'PL', 'SE', 'DK', 'FI', 'NO', 'HU', 'BG', 'MD', 'GR', 'CZ', 'SK', 'HR', 'RS', 'SI', 'BA', 'AL', 'MK',
  'US', 'MX', 'CO', 'AR', 'CL', 'PE', 'BR', 'AU', 'NZ', 'ZA', 'SA', 'EG',
  'CA', 'GU', 'MP', 'PR', 'CR', 'PA', 'UY', 'EC', 'LU', 'EE', 'LV', 'LT', 'RO', 'IS', 'MT', 'CY', 'ME', 'GE', 'AM', 'AZ', 'KG',
  'QA', 'KW', 'OM', 'BH', 'JO', 'IL', 'MA', 'TN', 'KE', 'NG', 'GH', 'TZ', 'BN', 'MV',
  'MC', 'SC', 'BT', 'NA', 'RW', 'JM', 'BS', 'GT', 'FJ', 'PW', 'MU', 'DO',
  'UA', 'ZM', 'BO', 'PY', 'GY', 'SR', 'BZ', 'SV', 'HN', 'NI',
  'TT', 'DM', 'VI', 'AS', 'PG', 'TL', 'IQ',
];
/* 대장에 적힌 모든 나라 코드 */
export function allCodes() { return [...new Set([...OPEN, ...Object.keys(EUROPE), ...Object.keys(TODO)])]; }
/* 열 때 쓸 묶음 (TODO 세 번째 칸) — 열렸을 때만 geo-policy.js 가 씀 */
export function packHint(cc) { const t = TODO[String(cc || '').toUpperCase()]; return (t && t[2]) || ''; }

/* 감독기관 (그 나라 이용자가 불만을 제기할 수 있는 곳 — 공식 주소를 확인한 곳만) */
export const AUTH = {
  KR: ['개인정보보호위원회 · 개인정보침해신고센터 118', 'https://privacy.kisa.or.kr'],
  JP: ['個人情報保護委員会 (Personal Information Protection Commission)', 'https://www.ppc.go.jp'],
  SG: ['Personal Data Protection Commission (PDPC)', 'https://www.pdpc.gov.sg'],
  PH: ['National Privacy Commission', 'https://privacy.gov.ph'],
  MY: ['Jabatan Perlindungan Data Peribadi (JPDP)', 'https://www.pdp.gov.my'],
  AU: ['Office of the Australian Information Commissioner (OAIC)', 'https://www.oaic.gov.au'],
  NZ: ['Office of the Privacy Commissioner', 'https://www.privacy.org.nz'],
  CA: ['Office of the Privacy Commissioner of Canada', 'https://www.priv.gc.ca'],
  HK: ['Office of the Privacy Commissioner for Personal Data (PCPD)', 'https://www.pcpd.org.hk'],
  /* v884 아시아·중동 (공식 누리집을 확인한 곳 · 라오스는 이름만) */
  TW: ['個人資料保護委員會籌備處 (개인정보보호위원회 준비처)', 'https://www.pdpc.gov.tw'],
  BN: ['Authority for Info-communications Technology Industry (AITI)', 'https://pdp.aiti.gov.bn'],
  IN: ['Data Protection Board of India', 'https://dpbi.gov.in'],
  MN: ['National Human Rights Commission of Mongolia', 'https://nhrcm.gov.mn'],
  LA: ['Ministry of Technology and Communications (기술통신부)', ''],
  BT: ['Bhutan InfoComm and Media Authority (BICMA)', 'https://www.bicma.gov.bt'],
  QA: ['National Cyber Security Agency (NCSA) · 개인정보 담당', 'https://assurance.ncsa.gov.qa'],
  IL: ['Privacy Protection Authority', 'https://www.gov.il/he/departments/the_privacy_protection_authority'],
  US: ['California Privacy Protection Agency (캘리포니아 주민)', 'https://cppa.ca.gov'],
  ZA: ['Information Regulator (South Africa)', 'https://inforegulator.org.za'],
  GB: ['Information Commissioner\u2019s Office (ICO)', 'https://ico.org.uk'],
  CH: ['Federal Data Protection and Information Commissioner (FDPIC)', 'https://www.edoeb.admin.ch'],
  EU: ['그 나라 개인정보 감독기관 (EDPB 회원 기관 목록)', 'https://www.edpb.europa.eu/about-edpb/about-edpb/members_en'],
};
export function authOf(cc) {
  const c = String(cc || '').toUpperCase();
  if (AUTH[c]) return AUTH[c];
  if (EUROPE[c] && EUROPE[c][0] === 'rep_eu') return AUTH.EU;
  return null;
}
/* 그 나라에 해당하는 대리인 (지정했을 때만) */
export function repOf(cc) {
  const c = String(cc || '').toUpperCase();
  const n = EUROPE[c] ? EUROPE[c][0] : '';
  if (n === 'rep_eu') return REP.eu && REP.eu.name ? REP.eu : null;
  if (n === 'rep_uk') return REP.uk && REP.uk.name ? REP.uk : null;
  if (n === 'rep_ch') return REP.ch && REP.ch.name ? REP.ch : null;
  const d = DONE[c];
  return d && d.rep && d.rep.name ? d.rep : null;
}
/* 공개해도 되는 대리인 목록 (처리방침 11항 대리인 줄) */
export function repList() {
  const out = [];
  if (REP.eu && REP.eu.name) out.push(Object.assign({ region: 'EU·EEA' }, REP.eu));
  if (REP.uk && REP.uk.name) out.push(Object.assign({ region: '영국' }, REP.uk));
  if (REP.ch && REP.ch.name) out.push(Object.assign({ region: '스위스' }, REP.ch));
  Object.keys(DONE).forEach((c) => { const r = DONE[c] && DONE[c].rep; if (r && r.name) out.push(Object.assign({ region: c }, r)); });
  return out.map((r) => ({ region: r.region, name: String(r.name || ''), addr: String(r.addr || ''), email: String(r.email || ''), since: String(r.since || '') }));
}
