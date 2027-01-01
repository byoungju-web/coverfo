// functions/api/geo-policy.js — coverfo 🌍 나라별 개인정보 규칙 (v807 · 글로벌 1차 · v808 2차: ② GDPR 계열 · ③ 미국 묶음 · v809 3차: ④ 일본 · ⑤ 동남아 · v810 4차: ⑦ 인도 · ⑧ 중남미)
// © 2026 coverfo All Rights Reserved
//
// 접속한 나라(Cloudflare 가 알려 주는 request.cf.country)로 그 나라에서 로그인 기능을 쓸 수 있는지 정한다.
//   ok     : 쓸 수 있음 (한국 묶음 · 그 밖의 나라는 공통 기본)
//   pause  : 🇪🇺 유럽(EU·EEA·영국·스위스 등) — 대리인 지정 전까지 그곳에 있는 동안 로그인 기능(AI·기억·저장·결제) 멈춤 (B 방식)
//            → 한국 등 다른 곳으로 돌아가면 그대로 씀 · 로그인 없이 보는 정보는 씀
//   block  : 베트남(국외이전 영향평가 전) · 중국 · 태국(현지 대리인 규정 확인 전) · 제재 대상국 → 가입·로그인 안 됨
// 나라 이름을 들며 안 된다고 하지 않는다 (AI 전화와 같은 방식) — "지금 계신 지역에서는 … 준비 중이에요"
// 나중에 대리인 지정·서류 제출이 끝나면 아래 목록에서 그 나라를 빼면 열린다.
//
// GET /api/geo-policy → { ok, country, status, pack, msg, rule:{ minAge, memDefault, consentVer, law, gpc } }   (로그인 없이 · 저장 안 함)
//
// v831 가입 나이는 모든 묶음 만 18세 (Gemini API 약관: 만 18세 미만이 쓰거나 쓸 가능성이 큰 앱에는 쓸 수 없음)
// v808 규칙 묶음 (나라 → 묶음은 PACK_OF · 묶음 내용은 PACKS — 나라 추가는 한 줄)
//   kr   ① 한국 개인정보보호법 — 만 18세 이상 · 기억하기 처음 꺼짐(켤 때 동의 기록)
//   gdpr ② EU·EEA GDPR · 영국 UK GDPR · 스위스 FADP — 만 18세 이상 · 기억하기 처음 꺼짐 · 동의(근거: 동의) 기록 · 이동권 등 권리
//        ※ 지금은 GEO_PAUSE(대리인 지정 전) 라 로그인 기능이 멈춰 있음 — 대리인 지정 후 GEO_PAUSE 에서 빼면 이 묶음이 바로 적용됨
//   us   ③ 미국 — COPPA(13세 미만 금지)보다 엄격한 coverfo 기준 만 18세 · 판매·공유 안 함 · 브라우저 GPC 신호를 '판매·공유 거부'로 존중
//   jp   ④ 일본 개인정보보호법(APPI) — 외국(대한민국·미국 등)에 있는 곳에 넘길 때 받는 나라 이름·그 나라 제도·받는 곳의 보호조치를 알리고 미리 동의(제28조)
//        → 로그인 창의 '국외 이전 동의' 칸 + 이미 로그인한 분은 한 번 동의 카드 (xfer)
//   sea  ⑤ 동남아(싱가포르·말레이시아·필리핀) — 처리 목적 알림·동의 · 국외 이전 안내와 동의 (xfer)
//   id   ⑤ 인도네시아 PDP 법 — 국외 이전은 (적정성·보호조치가 없으면) 정보주체 동의 (xfer)
//        ※ 태국은 현지 대리인 규정 확인 전까지 GEO_BLOCK · 베트남도 GEO_BLOCK
//   in   ⑦ 인도 DPDP 법 — 18세 미만은 '확인된 부모 동의'가 필요(Rule 10) → coverfo 는 그 확인을 할 수 없어서 만 18세 이상만
//        · 따로 보이는 알림 + 목적별 동의 + 쉬운 철회 (2027-05-13 부터 본격 시행) · 국외 이전은 정부가 막은 나라만 아니면 됨 → 동의 칸(xfer)으로 알림·동의
//   latam ⑧ 중남미(멕시코·칠레·아르헨티나·콜롬비아·페루·우루과이 등) — 미성년자 보호가 나라마다 달라 만 18세 이상 · 국외 이전 동의 (xfer)
//        ※ 브라질은 GEO_BLOCK — ECA Digital(2026-03-17 시행)이 미성년자가 쓸 수 있는 서비스에 '자기 신고가 아닌 믿을 수 있는 나이 확인'과
//          브라질 법률 대리인을 요구 → 둘 다 준비 전까지 가입·로그인 안 됨
//        ※ v812 튀르키예는 GEO_BLOCK — KVKK 가 해외 회사에도 터키 현지 대리인 지정 + VERBIS 등록을 요구 → 준비 전까지 가입·로그인 안 됨
//        ※ v812 사우디아라비아는 GEO_BLOCK — PDPL 이 해외 회사에도 적용, 대리인 지정 + SDAIA 관리자 등록 → 준비 전까지 가입·로그인 안 됨
//        ※ v813 이집트는 GEO_BLOCK — 시행령(2025-11)이 해외 회사에 현지 대리인 + 면허를 요구, 국외 이전도 면허·허가 필요
//        ※ v813 바레인은 GEO_BLOCK — 현지 대리인 요구 자료가 있고 국외 이전은 승인 나라만 → 확인 전까지
//        ※ v813 오만은 GEO_BLOCK — 2026-02-05 완전 시행, 정보보호책임자 의무가 해외 회사에도 적용되는지 확인 전까지
//        ※ v813 나이지리아는 GEO_BLOCK — '주요 관리자' 등록 기준 확인 전까지 · 케냐는 GEO_BLOCK — 등록 면제 여부 확인 전까지
//        ※ v814 카자흐스탄은 GEO_BLOCK — 개인정보를 카자흐스탄 안에 저장하라는 규정(해외 회사 적용 여부 불분명) · 스리랑카는 GEO_BLOCK — 2027-01-01 시행, 국외 이전 기준 확인 전
//        ※ v814 캐나다 퀘벡 주만 GEO_BLOCK ('CA-QC') — Law 25 가 퀘벡 밖으로 넘기기 전 개인정보 영향평가를 요구 → 평가서 만들 때까지. 나머지 캐나다는 공통 기본
//        ※ v815 요르단(국외 이전이 같은 수준 보호 나라·예외로만, 표준계약 인정 안 됨) · 가나(처리 전 당국 등록, 외국 회사 등록) · 탄자니아(수집 전 등록·정보보호책임자·분기 보고)
//          · 방글라데시(2025-11 시행, 국외 이전 세부 조건 확인 전) · 우즈베키스탄(인정 나라 49곳에 대한민국·미국 포함 여부 확인 전)
//          · 모로코(국외 이전 전 당국 허가, 형사처벌) · 미얀마(사이버보안법 이용 기록 3년 보관·제출 조항 범위 불분명) → 모두 GEO_BLOCK
//        ※ v816 레바논(처리 전 경제통상부 신고) · 알제리(처리 전 신고 + 국외 이전 허가, 형사처벌) · 에티오피아(국내 저장 규정·국외 이전 제한)
//          · 우간다(해외 회사도 등록 의무 — 2025 구글 결정) · 르완다(국내 저장 원칙, 해외 저장·이전은 허가) · 세네갈(처리 전 신고 + 국외 이전 허가)
//          · 코트디부아르(국외 이전 사전 허가) → 모두 GEO_BLOCK. 이라크(종합 법 없음)는 공통 기본
//        ※ v817 세르비아(제44조 현지 대리인) · 북마케도니아(현지 대리인) · 알바니아(법 124/2024 현지 대리인 + 당국 통지) · 자메이카(처리 전 등록·연회비, 현지 장비면 대리인) → GEO_BLOCK
//          · 트리니다드토바고(법 일부만 시행)·바하마(2003년 법은 현지 장비일 때만, 2025년 새 법 시행되면 다시 확인)·파푸아뉴기니·피지·동티모르(종합 법 없음)는 공통 기본
//        ※ v817 브루나이(BN)는 sea 묶음 — PDPO 2025(2026-01-01 시행)가 해외 회사에도 적용, 국외 이전은 비슷한 보호 법이 있는 곳만 → 국외 이전 동의 (xfer)
//        ※ v818 몬테네그로(새 법 2027-03-19 적용, 현지 대리인 → 미리 막음) · 보스니아(2025-10 시행, 현지 대리인) · 몰도바(법 195/2024, 2026-08-23 시행, GDPR 전체 반영)
//          · 조지아(처리 전 특별 대리인 지정·등록) · 아제르바이잔(처리 전 정보시스템 정부 등록) · 바베이도스(GDPR형, 국외 이전은 적정 보호 나라만)
//          · 모리셔스(모든 관리자 등록 의무·형사처벌) · 보츠와나(2025-01 시행, 해외 회사 적용, 국외 이전 때 국내 사본 보관) → GEO_BLOCK
//          · 도미니카연방(종합 법 없음)은 공통 기본 · 아르메니아는 mnla 묶음(국외 이전은 이용자 동의)
//        ※ v819 마카오(처리 시작 8일 안 신고, 적정 보호 나라 목록이 없어 국외 이전은 사전 허가) · 키르기스스탄(자료 보유자 등록 의무, 외국 회사 등록 절차 불명확)
//          · 모나코(법 1.565 제25조 대리인 — 모나코 또는 EU) · 베네수엘라(화면 나라 선택 HSANC 가 제재 대상으로 빼 둔 나라 — 서버도 같게) → GEO_BLOCK
//          · 몰디브·부탄·나미비아(종합 법 없음)·세이셸(등록 의무 없음)·팔라우(종합 법 확인 안 됨)는 공통 기본
//   mnla ⑨ 몽골 개인정보보호법(국외 이전은 조약 또는 이용자 동의) · 라오스 전자데이터보호법(국외 이전은 동의 + 받는 곳의 보호) — 만 18세 · 국외 이전 동의 (xfer)
//        ※ v883 인도네시아(PSE 등록 의무 · GR 33/2026 국외 이전) · 아랍에미리트(아동 디지털 안전법·소셜미디어 규정의 나이 확인)는 다시 GEO_BLOCK (열림 64 → 62) — 이유는 geo-registry.js TODO
//   asme ⑩ v884 아시아·중동(대만·홍콩·캄보디아·네팔·파키스탄·몰디브·부탄·카타르·쿠웨이트·이스라엘·이라크·동티모르) — 만 18세 · 국외 이전 동의 (xfer)
//        → 한국 뺀 아시아·중동 20개국(jp 1 · sea 4 · in 1 · mnla 몽골·라오스 2 · asme 12) 모두 국외 이전 동의를 받음 · 나라별 글은 geo-annex.js
//   anz  ⑫ v889 호주·뉴질랜드 (v895 피지·팔라우·파푸아뉴기니 더함) — 만 18세 · 국외 이전 동의 (뉴질랜드 IPP 12: 이용자의 명시적 동의가 근거 중 하나)
//        ※ v897 우크라이나 현재 위치 끔 · 남아공·아르메니아 부속서 → 열린 나라 모두 부속서 있음
//        ※ v901 인도: 대신할 사람 정하기 · 유출 안내문 띄우기(functions/api/india.js) · 음성 메모 1년 보관
//        ※ v900 인도: 인도에서 가입한 사람만 1년 보관(sql/v900_india_hold.sql) · 운영자 유출 신고 도구(public/cf-breach.js)
//        ※ v899 인도: 따로 된 고지문(public/cf-in.js) · 게시판과 기억하기 끔 (친구방·라이브·채팅·통역톡 방은 열림)
//        ※ v896 우크라이나·세이셸·나미비아 부속서와 국외 이전 동의 → '알림'만 하는 곳은 한국·미국·미국령뿐
//        ※ v895 태평양 세 나라(피지·팔라우·파푸아뉴기니) 부속서와 국외 이전 동의
//        ※ v894 부속서 묶음 북미·스페인어권·카리브 · 운영자 📅 법 시행일 달력 (geo-config.js LAW_CAL)
//        ※ v893 캐나다: 로그인 때 '퀘벡 주에 살지 않아요' 확인 · 미국: 마이크 동의 기록 (public/cf-consent.js)
//        ※ v892 캐나다·바하마·트리니다드토바고·도미니카연방도 국외 이전 동의를 따로 받음 + 부속서 7개 (캐나다·카리브 주변)
//        ※ v891 페루·에콰도르(해외 회사도 현지 대리인 지정 의무)는 준비 중으로 (열림 60 → 58)
//        ※ v889 튀니지(처리 전 신고 + 국외 이전 사전 허가)·잠비아(등록·국내 저장)는 준비 중으로 (열림 62 → 60)
//   base 공통 기본 — 만 18세 · 기억하기 처음 꺼짐
//
// POST /api/geo-policy { op:'consent', kind:'xfer' }  (Authorization: Bearer 로그인키) → cf_consent 에 국외 이전 동의 기록 (표가 없으면 그냥 넘어감)
// v838 POST { op:"consent", kind:"location" } 📍 위치 사용 동의 기록 · { op:"loc_use", svc } 위치 이용 기록(로그인 없어도 · 좌표 없음) · { op:"loc_withdraw" } 위치 동의 철회 = 내 위치 이용 기록 삭제
// v840 🌍 나라 목록(GEO_OK·GEO_PAUSE·GEO_BLOCK)은 geo-registry.js(진출 관리 대장: 나라별 할 일·끝낸 일·대리인)에서 계산 — 대리인·등록 등을 끝내 적으면 그 나라가 자동으로 열림
//   GET ?notice=1 → 지금 계신 나라의 추가 고지(법·권리 쓰는 법·감독기관·대리인) · 공개 대리인 목록   (로그인 없이 · 저장 안 함)
//   GET ?registry=1 (Authorization: 운영자 로그인키, Secret ADMIN_EMAILS) → 나라별 준비 현황(할 일·끝낸 일)
// 다른 파일: functions/_middleware.js (로그인키가 붙은 /api 요청을 막음) · tg.js (텔레그램 미니앱)

import { otpNeed, otpCount, OTP_MSG } from './admin-gate.js';   // v903
import { stopOf } from './switch-stop.js';   // v937
import { swCountry, SW_MSG } from './switch.js';   // v936 🛑
import { PICK, OPEN, EUROPE, TODO, NEED, REP, DONE, LAW, regStatus, needsOf, isDone, allCodes, packHint, authOf, repOf, repList, LIMIT, offOf } from './geo-registry.js';   // v840
import { COMMON, GROUPS, VENDORS, groupOf, LAW_CAL, LAW_CAL_CHECKED, LIFE } from './geo-config.js';   // v889 🗂️ 나라 설정표
import { ANNEX, WATCH, ANNEX_SETS, SUMMARY_EN, CHECKED, annexOf } from './geo-annex.js';   // v884 🌏 나라별 부속서 (v889 5묶음 + 아시아·중동)

/* v840 아래 세 목록은 geo-registry.js 에서 계산됨 (v839 까지 손으로 적던 목록과 같은 결과) — 나라를 열고 막는 것은 geo-registry.js 에서
   GEO_PAUSE: 🇪🇺 유럽(EU·EEA·영국·스위스·해외 영토·왕실령) 중 대리인만 남은 곳 · GEO_BLOCK: 준비 중(할 일 남음)·제재 대상 · GEO_OK: 할 일이 없는 나라 */
export const GEO_PAUSE = new Set(allCodes().filter((c) => regStatus(c) === 'pause'));
export const GEO_BLOCK = new Set(allCodes().filter((c) => regStatus(c) === 'block'));
export const GEO_OK = new Set(allCodes().filter((c) => regStatus(c) === 'ok'));

export const GEO_MSG = '지금 계신 지역에서는 서비스 준비 중이에요. 폰 안에서만 도는 기능(📱 로컬 모드 · 🩺 건강 카드·SOS · 🌍 글로벌 매너 · 📅 내일 시간표)만 쓸 수 있어요.';   // v821 해외 가벼운 모드

export const BOARD_MSG = '지금 계신 지역에서는 게시판·여행 커뮤니티·세계 배틀·포도야 친구를 쓸 수 없어요. 친구방·라이브·채팅·통역톡 방과 다른 기능은 그대로 쓸 수 있어요.';   // v899 게시판만 끈 나라
export const COMM_MSG = '지금 계신 지역에서는 게시판·라이브·친구방·채팅을 쓸 수 없어요. 다른 기능은 그대로 쓸 수 있어요.';   // v885 커뮤니티만 끈 나라

export function geoStatus(cc) {
  return regStatus(cc);   /* v840 geo-registry.js — '' → ok · 대장에 없는 나라 → block · 할 일 남음 → block (유럽 대리인만 남음 → pause) · 다 끝남 → ok */
}
/* 묶음 규칙은 geo-config.js GROUPS (v889 에 옮김) */
export const PACKS = GROUPS;
/* 국외 이전 동의 때 알리는 받는 나라 (개인정보처리방침 3항·12항과 같은 내용) */
export const XFER_TO = ['대한민국', '미국'];
const GDPR_CC = new Set(Object.keys(EUROPE));   /* v840 유럽 전체(대리인 지정으로 열려도) = ② GDPR 계열 */
export function geoPack(cc) {
  const c = String(cc || '').toUpperCase();
  if (GDPR_CC.has(c)) return 'gdpr';
  const g = groupOf(c); if (g) return g;
  if (packHint(c) && PACKS[packHint(c)] && regStatus(c) === 'ok') return packHint(c);   /* v840 준비를 끝내 새로 연 나라 (예: 태국 → sea) */
  return 'base';
}
export function geoRule(cc) { return PACKS[geoPack(cc)] || PACKS.base; }
export function countryOf(request) {
  const c = String((request && request.cf && request.cf.country) || '').toUpperCase();
  /* v814 캐나다 퀘벡 주는 'CA-QC' 로 (Cloudflare 가 주 코드를 regionCode 로 알려 줌) — 막기 판정에만 쓰이고, 동의 기록에는 앞 2글자(CA)만 남음 */
  if (c === 'CA' && String((request && request.cf && request.cf.regionCode) || '').toUpperCase() === 'QC') return 'CA-QC';
  return c;
}

/* v822 🛡️ 개인정보 보호 센터 — 나라별 보호 모드 (위 목록·묶음을 그대로 보여 주기만 함 · 막힌 나라 이름은 내보내지 않음) */
const MODES = Object.keys(GROUPS).map((k) => [k, GROUPS[k].icon, GROUPS[k].name]);
export function geoModes() {
  const out = MODES.map(([pk, icon, name]) => {
    const R = PACKS[pk] || PACKS.base;
    const countries = pk === 'gdpr' ? Object.keys(EUROPE) : [...GEO_OK].filter((c) => geoPack(c) === pk && !GDPR_CC.has(c));
    const gst = pk === 'gdpr' ? (countries.every((c) => regStatus(c) === 'ok') ? 'ok' : 'pause') : 'ok';   /* v840 */
    return { pack: pk, icon, name, status: gst, countries, minAge: R.minAge, memDefault: !!R.memDefault, xfer: !!R.xfer, law: R.law };
  });
  for (let i = out.length - 1; i >= 0; i--) if (out[i].pack !== 'gdpr' && !out[i].countries.length) out.splice(i, 1);   /* v883 지금 열린 나라가 없는 묶음(인도네시아)은 보이지 않게 — 다시 열면 저절로 보임 */
  out.push({ pack: 'wait', icon: '⏳', name: '그 밖의 나라·지역', status: 'block', countries: [], minAge: PACKS.base.minAge, memDefault: false, xfer: false, law: '' });
  return out;
}

export async function onRequestGet({ request, env }) {
  let qs = null; try { qs = new URL(request.url).searchParams; } catch {}
  if (qs && qs.get('notice') === '1') return geoNotice(request);   /* v840 */
  if (qs && qs.get('registry') === '1') return geoRegistry(request, env);   /* v840 */
  if (qs && qs.get('table') === '1') return geoTable(request);   /* v889 */
  if (qs && qs.get('annex') === '1') return geoAnnexAll(request);   /* v884 */
  try { if (new URL(request.url).searchParams.get('modes') === '1') return new Response(JSON.stringify({ ok: true, modes: geoModes() }), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } }); } catch {}   /* v822 */
  const cc = countryOf(request), sw = swCountry(cc), st = sw ? 'block' : geoStatus(cc), pk = geoPack(cc), R = PACKS[pk] || PACKS.base;   /* v936 🛑 운영자가 잠시 쉬게 한 나라 */
  const gpc = (request.headers.get('Sec-GPC') || '') === '1';   /* v808 ③ 브라우저의 '판매·공유 거부' 신호 — coverfo 는 원래 판매·공유를 안 함 */
  return new Response(JSON.stringify({ ok: true, country: cc, status: st, pack: pk, msg: st === 'ok' ? '' : sw ? SW_MSG.cc : GEO_MSG, off: offOf(cc), stop: stopOf(cc) || undefined, rule: { minAge: R.minAge, memDefault: R.memDefault, consentVer: R.consentVer, law: (ANNEX[cc] && ANNEX[cc].law) || R.law, gpc, xfer: !!R.xfer, xferTo: R.xfer ? XFER_TO : [] } }), {
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

/* v809 국외 이전 동의 기록 — 로그인한 분이 동의 칸·카드를 눌렀을 때 화면이 보냄 */
export async function onRequestPost({ request, env }) {
  const J = (o, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
  let b = {};
  try { b = await request.json(); } catch { return J({ error: '잘못된 요청입니다' }, 400); }
  const op = String(b.op || '');
  const LOC_OP = op === 'loc_use' || op === 'loc_withdraw' || (op === 'consent' && b.kind === 'location');   /* v838 📍 위치 */
  if (!LOC_OP && (op !== 'consent' || !['xfer', 'need', 'not_qc', 'mic', 'mic_off', 'in_notice', 'age'].includes(b.kind))) return J({ error: '알 수 없는 요청입니다' }, 400);
  const url = String((env && env.SUPABASE_URL) || '').replace(/\/+$/, ''), svc = (env && env.SUPABASE_SERVICE_ROLE_KEY) || '';
  const tok = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!url || !svc) return J({ error: '서버 설정이 아직 없어요' }, 500);
  let uid = '';
  if (tok) { try { const r = await fetch(url + '/auth/v1/user', { headers: { apikey: svc, Authorization: 'Bearer ' + tok } }); if (r.ok) { const u = await r.json(); uid = u && /^[0-9a-f-]{36}$/i.test(u.id || '') ? u.id : ''; } } catch {} }
  const H = { apikey: svc, Authorization: 'Bearer ' + svc, 'Content-Type': 'application/json', Prefer: 'return=minimal' };
  const cc = countryOf(request), pk = geoPack(cc), R = PACKS[pk] || PACKS.base;

  /* v838 📍 위치정보 이용·제공사실 확인자료 (위치정보법 제16조 제2항 · 위치기반서비스 이용약관 제5조)
     폰에서 위치를 받은 순간 화면(cf-loc.js)이 보냄 → 누가(로그인했으면 계정 번호)·어디서(화면 이름)·어떻게(기기 위치)·언제 만 남김. 좌표는 받지도 남기지도 않음. 1년 뒤 자동 삭제(sql/v838_loc_log.sql) */
  if (op === 'loc_use') {
    if (!uid && !/^(same-origin|same-site)$/.test(request.headers.get('Sec-Fetch-Site') || '')) return J({ ok: false }, 403);   /* 로그인 없이 오는 것은 coverfo 화면에서 온 것만 */
    const place = String(b.svc || '').toLowerCase().replace(/[^a-z0-9/_-]/g, '').slice(0, 40) || 'home';
    let saved = false;
    try { const r = await fetch(url + '/rest/v1/cf_loc_log', { method: 'POST', headers: H, body: JSON.stringify({ user_id: uid || null, service: place, source: 'device' }) }); saved = r.ok; } catch {}
    return J({ ok: true, saved });
  }
  if (!uid) return J({ error: '로그인이 필요합니다', login: true }, 401);
  if (op === 'loc_withdraw') {   /* v838 📍 위치 동의 철회 → 내 위치 이용 기록 바로 삭제 (약관 제6조 · 위치정보법) + 철회 기록 */
    let deleted = false;
    try { const r = await fetch(url + '/rest/v1/cf_loc_log?user_id=eq.' + encodeURIComponent(uid), { method: 'DELETE', headers: H }); deleted = r.ok; } catch {}
    try { await fetch(url + '/rest/v1/cf_consent', { method: 'POST', headers: H, body: JSON.stringify({ user_id: uid, kind: 'location_off', pack: pk, country: cc.slice(0, 2), ver: LOC_VER }) }); } catch {}
    return J({ ok: true, deleted });
  }
  if (op === 'consent' && b.kind === 'need') {   /* v887 로그인 필수 동의 3가지 — 이용약관 · 처리방침 확인 · 계정 기본 정보 (화면 public/cf-consent.js) */
    let saved = false;
    try {
      const r = await fetch(url + '/rest/v1/cf_consent', { method: 'POST', headers: H, body: JSON.stringify(['terms', 'privacy', 'basic'].map((k) => ({ user_id: uid, kind: k, pack: pk, country: cc.slice(0, 2), ver: NEED_VER }))) });
      saved = r.ok;
    } catch {}
    return J({ ok: true, saved, ver: NEED_VER });
  }
  if (op === 'consent' && (b.kind === 'not_qc' || b.kind === 'mic' || b.kind === 'mic_off')) {   /* v893 🍁 퀘벡 주에 살지 않는다는 확인(캐나다) · 🎙 마이크 동의·철회(미국) */
    if (b.kind === 'not_qc' && cc !== 'CA') return J({ ok: true, saved: false });
    if (b.kind === 'mic' && pk !== 'us') return J({ ok: true, saved: false });
    let saved = false;
    try { const r = await fetch(url + '/rest/v1/cf_consent', { method: 'POST', headers: H, body: JSON.stringify({ user_id: uid, kind: b.kind, pack: pk, country: cc.slice(0, 2), ver: V93_VER }) }); saved = r.ok; } catch {}
    return J({ ok: true, saved, ver: V93_VER });
  }
  if (b.kind === 'age') {   /* v937 🔞 나이 다시 확인 — 운영자가 켜 둔 나라에서 '네'를 누른 기록만. '아니요'는 받지도 남기지도 않음 */
    const st = stopOf(cc); if (!st || !st.a) return J({ ok: true, saved: false });
    const v = new Date(Number(st.a.slice(1))).toISOString().slice(0, 16); let saved = false;
    try { const r = await fetch(url + '/rest/v1/cf_consent', { method: 'POST', headers: H, body: JSON.stringify({ user_id: uid, kind: 'age', pack: pk, country: cc.slice(0, 2), ver: v }) }); saved = r.ok; } catch {}
    return J({ ok: true, saved, ver: v });
  }
  if (b.kind === 'in_notice') {   /* v899 🇮🇳 인도 고지문을 본 기록 (어느 말로 봤는지 문구 판에 함께) */
    if (cc !== 'IN') return J({ ok: true, saved: false });
    const v = IN_VER + '/' + (['en', 'hi', 'ko'].includes(b.lang) ? b.lang : 'en'); let saved = false;
    try { const r = await fetch(url + '/rest/v1/cf_consent', { method: 'POST', headers: H, body: JSON.stringify({ user_id: uid, kind: 'in_notice', pack: pk, country: 'IN', ver: v }) }); saved = r.ok; } catch {}
    return J({ ok: true, saved, ver: v });
  }
  const kind = op === 'consent' && b.kind === 'location' ? 'location' : 'xfer';
  const ver = kind === 'location' ? LOC_VER : R.consentVer;
  let saved = false;
  try {
    const r = await fetch(url + '/rest/v1/cf_consent', { method: 'POST', headers: H,
      body: JSON.stringify({ user_id: uid, kind, pack: pk, country: cc.slice(0, 2), ver }) });
    saved = r.ok;
  } catch {}
  return J({ ok: true, saved, pack: pk, ver });
}
const NEED_VER = '2026-12-28';   /* v887 로그인 필수 동의 문구 판 (public/cf-consent.js VER 과 같게) */
const V93_VER = '2026-12-29';   /* v893 퀘벡 거주 확인·미국 마이크 동의 문구 판 (public/cf-consent.js V93 과 같게) */
const IN_VER = '2026-12-30.2';   /* v899 인도 고지문 문구 판 (public/cf-in.js VER · cf-consent.js INV 와 같게) */
const LOC_VER = '2026-12-25';   /* v838 📍 위치 사용 동의 문구 판 (위치기반서비스 이용약관 개정일) */

/* v840 📍 지금 계신 나라의 추가 고지 — 처리방침 11항 위 칸이 보여 줌 (나라 코드는 Cloudflare 가 알려 준 것만 쓰고 저장하지 않음) */
const RIGHTS_HOW = [
  ['열람·내려받기', '🛡️ 개인정보 보호 센터 → 📥 내 데이터 다운로드 (바로 내려받음)'],
  ['정정', '🧠 기억 센터·설정에서 직접 고침'],
  ['삭제', '기억 센터에서 하나씩 지우거나 🚪 계정 삭제 (서버 정보 자동 삭제)'],
  ['동의 철회', '보호 센터에서 기억하기 끄기 · 📍 위치 동의 철회 · 로그아웃 (철회 전 처리에는 영향 없음)'],
  ['그 밖의 요청·문의', '처리방침 9항 개인정보 보호책임자'],
];
function geoNotice(request) {
  const cc = countryOf(request), st = geoStatus(cc), pk = geoPack(cc), R = PACKS[pk] || PACKS.base;
  const a = authOf(cc), r = repOf(cc);
  const out = {
    ok: true, country: cc.slice(0, 2), status: st, pack: pk, law: (ANNEX[cc] && ANNEX[cc].law) || LAW[cc] || R.law || '', minAge: R.minAge,
    xfer: !!R.xfer, xferTo: R.xfer ? XFER_TO : [], rights: annexItems(cc).concat(RIGHTS_HOW),   /* v884 부속서 줄을 먼저 — 처리방침 11항 칸이 이 목록을 그대로 그림 */
    authority: a ? { name: a[0], url: a[1] } : (ANNEX[cc] && ANNEX[cc].none ? { name: ANNEX[cc].none + ' · 회사 문의는 9항', url: '' } : null),
    rep: r ? { name: String(r.name || ''), addr: String(r.addr || ''), email: String(r.email || '') } : null,
    reps: repList(),
  };
  return new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}

/* v884 🌏 나라별 부속서 — 국외 이전 줄은 11항 칸이 따로 보여 주므로 뺌 */
function annexItems(cc) { const x = annexOf(cc); return x ? x.items.filter((i) => i[0] !== '국외 이전' || cc === 'KR') : []; }
/* 21개국 전체 (로그인 없이 · 저장 안 함 · watch 는 내보내지 않음) */
function geoAnnexAll(request) {
  const my = countryOf(request).slice(0, 2);
  const list = Object.keys(ANNEX).filter((c) => regStatus(c) === 'ok').map((c) => {
    const x = ANNEX[c], a = authOf(c), R = geoRule(c);
    return { cc: c, set: x.set || 'asia', law: x.law, items: x.items, xfer: !!R.xfer, minAge: R.minAge, authority: a ? { name: a[0], url: a[1] } : { name: x.none || '', url: '' }, more: x.more || null };
  });
  return new Response(JSON.stringify({ ok: true, country: my, checked: CHECKED, en: SUMMARY_EN, sets: ANNEX_SETS, list }), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}

/* v889 🧭 한눈에 보기 — 공통 규칙 · 지금 계신 나라 · 부속서 묶음별 표 (로그인 없이 · 저장 안 함 · 막힌 나라 이름은 내보내지 않음) */
export function countrySetting(cc) {
  const c = String(cc || '').toUpperCase(), R = geoRule(c), st = geoStatus(c), x = annexOf(c), ok = st === 'ok';
  return { country: c.slice(0, 2), status: st, controller: COMMON.controller, addendum: ok && x ? (x.set || 'asia') : '', law: ok ? ((x && x.law) || LAW[c] || R.law || '') : '', minAge: R.minAge, xfer: ok && !!R.xfer,
    community: ok && !(LIMIT[c] || []).includes('community'), board: ok && !(LIMIT[c] || []).some((x) => x === 'community' || x === 'board'), location: !(LIMIT[c] || []).includes('location'), memDefault: !!R.memDefault,
    voiceStorage: COMMON.voiceStorage, aiTraining: COMMON.aiTraining, saleShare: COMMON.saleShare, ads: COMMON.ads, locationAsk: COMMON.locationAsk, replyDays: COMMON.replyDays };
}
function geoTable(request) {
  const open = [...GEO_OK], by = {};
  open.forEach((c) => { const s = countrySetting(c), k = s.addendum || 'base'; (by[k] = by[k] || []).push([c, s]); });
  const rows = ANNEX_SETS.concat([['base', '🌐', '그 밖의 열린 나라']]).filter((s) => by[s[0]]).map(([k, icon, name]) => {
    const L = by[k];
    return { set: k, icon, name, countries: L.map((x) => x[0]), minAge: Math.max(...L.map((x) => x[1].minAge)), xfer: L.filter((x) => x[1].xfer).length, xferCc: L.filter((x) => x[1].xfer).map((x) => x[0]), off: L.filter((x) => !x[1].board).map((x) => x[0]) };
  });
  return new Response(JSON.stringify({ ok: true, me: countrySetting(countryOf(request)), open: open.length, to: XFER_TO, rows }), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}

/* v840 🌍 운영자 — 나라별 준비 현황 (막힌 나라 이름과 이유가 들어 있어 운영자만) */
async function geoRegistry(request, env) {
  const J = (o, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
  const url = String((env && env.SUPABASE_URL) || '').replace(/\/+$/, ''), svc = (env && env.SUPABASE_SERVICE_ROLE_KEY) || '';
  const admins = String((env && env.ADMIN_EMAILS) || '').toLowerCase().split(',').map((x) => x.trim()).filter(Boolean);
  const tok = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!url || !svc || !tok || !admins.length) return J({ ok: false, error: '운영자만 볼 수 있어요' }, 403);
  let email = '', me = null;
  try { const r = await fetch(url + '/auth/v1/user', { headers: { apikey: svc, Authorization: 'Bearer ' + tok } }); if (r.ok) { const u = await r.json(); me = u; email = String((u && u.email) || '').toLowerCase(); } } catch {}
  if (!email || !admins.includes(email)) return J({ ok: false, error: '운영자만 볼 수 있어요' }, 403);
  const need = otpNeed(request, me); if (need) return J({ ok: false, need, error: OTP_MSG[need] }, 403);   /* v903 🔐 6자리 인증번호 */
  let hold = null;   /* v900 🇮🇳 1년 보관 상태 — 숫자만 (표가 없으면 null) */
  try { const r = await fetch(url + '/rest/v1/rpc/cf_in_status', { method: 'POST', headers: { apikey: svc, Authorization: 'Bearer ' + svc, 'Content-Type': 'application/json' }, body: '{}' }); if (r.ok) hold = await r.json(); } catch {}
  const eng = await import('./country.js');   /* v907 🌐 국가 설정 엔진 (서로 부르는 파일이라 여기서 부름) */
  const pick = new Set(PICK);   /* v846 설정 '지금 있는 나라' 129개 */
  const rows = allCodes().map((c) => {
    const n = needsOf(c) || [];
    const st = regStatus(c);
    const why = ((LIMIT[c] || []).includes('community') ? '🚫 커뮤니티 기능 끔 (게시판·라이브·친구방·채팅) · ' : '') + ((LIMIT[c] || []).includes('location') ? '📍 현재 위치 기능 끔 · ' : '') + ((LIMIT[c] || []).includes('board') ? '🚫 게시판 끔 (친구방·라이브·채팅은 열림) · ' : '') + ((LIMIT[c] || []).includes('memory') ? '🧠 기억하기 끔 · ' : '') + (TODO[c] ? TODO[c][1] : (EUROPE[c] ? 'GDPR 계열 — 해외 회사도 대리인 지정 의무' : (ANNEX[c] && ANNEX[c].watch ? '📅 ' + ANNEX[c].watch : WATCH[c] ? '📅 ' + WATCH[c] : '')));   /* v884 열린 나라의 지켜볼 일 */
    return { cc: c, pick: pick.has(c), status: st, sanction: n.includes('sanction'), pack: st === 'ok' ? geoPack(c) : (packHint(c) || (EUROPE[c] ? 'gdpr' : 'base')), why,
      needs: n.filter((k) => k !== 'sanction').map((k) => ({ key: k, label: NEED[k] || k, done: isDone(c, k) })) };
  });
  const sum = { total: 0, ok: 0, pause: 0, block: 0, sanction: 0, off: 0 };   /* v846 숫자는 설정 목록 나라만 · off 는 목록 밖 */
  rows.forEach((x) => { if (!x.pick) { sum.off++; return; } sum.total++; if (x.sanction) sum.sanction++; else sum[x.status]++; });
  return J({ ok: true, conf: { bad: eng.checkSettings(allCodes().filter((c) => regStatus(c) === 'ok' && c.length === 2)), list: Object.keys(LIFE) }, otp: otpCount(me), hold, sum, rows, reps: repList(), need: NEED, vendors: VENDORS, cal: LAW_CAL, calChecked: LAW_CAL_CHECKED,   /* v894 📅 */
    openSteps: ['할 일을 끝낸다 (대리인 계약·등록·허가 등)', 'geo-registry.js 의 REP 또는 DONE 에 적는다', '처리방침 11항 나라 목록과 13항 변경 이력을 고친다 (10항: 시행 7일 전 알림)', '한 커밋으로 올린다 → 이 표에서 그 나라가 ✅ 열림으로 바뀐 것 확인'] });
}
