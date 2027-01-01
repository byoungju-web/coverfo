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
// ▶ v889 여는 나라(OPEN)·막는 나라(TODO)·끄는 기능(LIMIT)·묶음(GROUPS)은 geo-config.js 한 파일로 옮김 · 여기에는 할 일 이름·대리인·끝낸 일·감독기관과 상태 계산만

import { OPEN, TODO, LIMIT } from './geo-config.js';   // v889 나라 설정표
export { OPEN, TODO, LIMIT };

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

/* v897 📍 위치 기능을 끈 나라에서 온 요청인가 (서버가 접속 위치나 기기 위치를 쓰지 않게) */
export function noLoc(request) { try { return isOff(request.cf && request.cf.country, 'location'); } catch { return false; } }
export const NOLOC_MSG = '지금 계신 나라에서는 현재 위치를 쓰지 않아요. 도시나 동네 이름을 함께 적어 주세요 (예: 키이우 맛집).';
export const MEM_MSG = '지금 계신 나라에서는 🧠 기억하기를 쓸 수 없어요. 예전에 저장한 기억은 볼 수 있고 지울 수 있어요.';   /* v899 */
export function noMem(request) { try { return isOff(request.cf && request.cf.country, 'memory'); } catch { return false; } }
/* v885 끈 기능 (목록은 geo-config.js LIMIT) */
export function isOff(cc, feat) { return offOf(cc).includes(feat); }
/* v936 설정표에서 끈 것 + 🛑 안전 스위치로 잠시 끈 위치 (switch.js 가 요청마다 읽어 둔 값) */
export function offOf(cc) { const c = String(cc || '').toUpperCase(), l = LIMIT[c] || [], s = globalThis.__cfSw; return s && (s.loc['*'] || s.loc[c]) && !l.includes('location') ? [...l, 'location'] : l; }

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
  UA: ['Ukrainian Parliament Commissioner for Human Rights (우크라이나 의회 인권위원)', 'https://ombudsman.gov.ua'],   /* v896 */
  SC: ['Information Commission of Seychelles', 'https://www.infocom.sc'],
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
