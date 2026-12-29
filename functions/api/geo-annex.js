// functions/api/geo-annex.js — coverfo 🌏 나라별 부속서 (v884 아시아·중동 21개국 · v889 한국·미국·일본·스페인어권·호주뉴질랜드 5묶음 · v892 캐나다 + 카리브와 그 주변 6개국 · v895 피지·팔라우·파푸아뉴기니 · v896 우크라이나·세이셸·나미비아 · v897 남아프리카공화국·아르메니아 → 열린 나라 모두)
// © 2026 coverfo All Rights Reserved
//
// 처리방침(공통)에 더해 나라마다 알려야 할 것을 한 곳에 적는다. 쓰는 곳:
//   · GET /api/geo-policy?notice=1 → 지금 계신 나라의 부속서 (처리방침 11항 맨 위 칸)
//   · GET /api/geo-policy?annex=1  → 21개국 전체 (처리방침 11항 아래 목록 · 🛡️ 보호 센터 '나라별 부속서')
//   · watch 는 이용자에게 내보내지 않음 — 운영자 '나라별 준비 현황'에만 보임
// ▶ 사실만 적는다: coverfo 가 실제로 하는 것 + 확인한 법. 법이 바뀌면 이 파일의 그 나라 줄과 CHECKED 날짜를 고치고 처리방침 13항에 남긴다.
// ▶ 감독기관 이름·주소는 geo-registry.js 의 AUTH. 정해진 기관이 없는 나라는 여기 none 에 적는다.
export const CHECKED = '2026-12-29';

const XFER = ['국외 이전', '정보가 대한민국과 미국 등에서 처리되며, 로그인할 때 따로 동의를 받아요 (받는 곳·보호조치는 12항). 동의하지 않아도 로그인 없이 보는 정보는 쓸 수 있어요'];
const OPTIN = ['내는 것이 의무인지', '법으로 꼭 내야 하는 정보는 없어요. 내지 않으면 그 정보가 필요한 기능만 쓸 수 없어요'];
const NOAD = ['광고·판매', '맞춤 광고에 쓰거나 다른 회사에 팔지 않아요'];
const NOCOMM = ['쓸 수 없는 기능', '이 나라에 있는 동안에는 게시판·라이브·친구방·채팅처럼 이용자끼리 글을 주고받는 기능을 쓸 수 없어요. 다른 기능은 그대로 쓸 수 있고, 예전에 쓴 글은 내 데이터 다운로드와 계정 삭제로 받거나 지울 수 있어요'];   /* v885 geo-registry.js LIMIT 와 같게 */
const NOLAW = (t) => ['법의 상태', t];

/* v889 부속서 묶음 — 화면에 이 순서로 */
export const ANNEX_SETS = [['kr', '🇰🇷', '한국'], ['na', '🗽', '북미'], ['es', '🌎', '스페인어권'], ['carib', '🏝️', '카리브와 그 주변'], ['jp', '🇯🇵', '일본'], ['anz', '🦘', '태평양'], ['asia', '🌏', '아시아·중동'], ['ua', '🇺🇦', '우크라이나'], ['af', '🌍', '아프리카']];   /* v894 미국·캐나다를 북미로 묶고 아메리카 셋을 나란히 */
const SAME = ['권리', '알 권리, 열람, 정정, 삭제, 동의 철회, 내려받기를 🛡️ 개인정보 보호 센터에서 바로 할 수 있어요'];
const ESR = ['권리 (ARCO)', '열람(acceso), 정정(rectificación), 삭제(cancelación·supresión), 반대(oposición)를 🛡️ 개인정보 보호 센터에서 바로 할 수 있어요'];
const NOAUTO = ['자동화된 결정', '인공지능만으로 이용자의 권리에 큰 영향을 주는 결정을 하지 않아요'];
const ESM = ['es', 'Español', 'coverfo (operado por Coverfo, República de Corea) trata su correo de acceso, el registro de créditos y el contenido que usted nos pide procesar, únicamente para prestar el servicio. Los datos se tratan en Corea y Estados Unidos con su consentimiento al iniciar sesión. No vendemos sus datos ni los usamos para publicidad personalizada. Puede descargar o eliminar sus datos en el Centro de Privacidad.'];
const es = (law, auth, x) => ({ set: 'es', law, none: auth, items: [XFER, ESR, NOAD].concat((x && x.items) || []), more: ESM, watch: (x && x.watch) || '' });

export const ANNEX = {
  KR: { set: 'kr', law: '개인정보 보호법 · 위치정보법 · 통신비밀보호법',
    items: [['국외 이전', '개인정보 보호법 제28조의8에 따라 처리방침 3항에 공개하는 방법으로 알려요'],
      ['유출 알림', '유출됐거나 유출됐을 가능성을 알면 72시간 안에 알려요. 위조·변조·훼손도 알림 대상이며, 손해배상 청구·분쟁조정 신청 방법도 함께 안내해요'],
      ['위치정보', '위치기반서비스 이용약관에 따라 따로 동의를 받고, 보호 센터에서 철회할 수 있어요']],
    watch: '' },
  JP: { set: 'jp', law: '個人情報保護法 (APPI)',
    items: [XFER, ['동의 근거', 'APPI 제28조에 따라 받는 나라 이름·그 나라의 제도·받는 곳의 보호조치를 12항에 알려요'], NOAD],
    watch: 'APPI 개정법 2026-07-17 공포 → 2년 안 시행 (과징금·16세 미만 규정): 시행일이 정해지면 다시 확인' },
  TW: { law: '個人資料保護法 (PDPA)',
    items: [['수집 고지 (제8조)', '목적·항목은 1항, 기간은 2항, 이용 지역과 받는 곳은 3항·12항에 있어요'], OPTIN, ['권리 (제3조)', '열람, 사본, 정정, 처리 중지, 삭제를 요구할 수 있어요'], XFER],
    watch: '2025-11-11 공포 개정법·개인정보보호위원회: 시행일 미정 → 정해지면 다시 확인' },
  HK: { law: 'Personal Data (Privacy) Ordinance, Cap. 486 (PDPO)',
    items: [['수집 고지 (PICS)', '목적은 1항, 받는 곳은 3항, 열람·정정을 요구하는 방법은 5항·9항에 있어요'], OPTIN, XFER, NOAD],
    watch: '유출 48시간 안 신고 의무 제안(2026-12-21 입법회 논의) → 2027년 상반기 법안 예정' },
  SG: { law: 'Personal Data Protection Act 2012 (PDPA)',
    items: [XFER, ['동의 철회', '언제든 철회할 수 있어요. 철회하면 그 기능은 쓸 수 없어요'], ['정보보호책임자(DPO)', '9항의 개인정보 보호책임자가 맡아요'], ['유출 신고', '법에서 정한 유출이면 판단한 날부터 3일 안에 PDPC 에 신고해요']],
    watch: '' },
  MY: { law: 'Personal Data Protection Act 2010 (2024 개정)',
    items: [XFER, OPTIN, ['유출 신고', '법에서 정한 유출이면 72시간 안에 감독기관에 신고하고, 피해가 큰 경우 이용자에게도 알려요'], ['고지 언어', '아래에 말레이어·영어 요약이 있어요']],
    more: ['ms', 'Bahasa Melayu', 'coverfo (Korea) memproses e-mel log masuk, rekod kredit dan kandungan yang anda minta diproses, hanya untuk menyediakan perkhidmatan ini. Data diproses di Korea dan Amerika Syarikat dengan persetujuan anda semasa log masuk. Pemberian data adalah sukarela; tanpanya, fungsi berkaitan tidak dapat digunakan. Anda boleh mengakses, membetulkan, memuat turun dan memadam data anda serta menarik balik persetujuan di Pusat Perlindungan Privasi. Hubungi: lihat Perkara 9 dasar privasi.'],
    watch: '이용자 2만 명(민감정보 1만 명)을 넘으면 보호책임자 지정·신고' },
  PH: { law: 'Data Privacy Act of 2012 (RA 10173)',
    items: [XFER, ['권리', '알 권리, 열람, 정정, 삭제·차단, 반대, 이동, 손해배상, 감독기관에 불만 제기'], ['자동화된 결정', '인공지능만으로 이용자의 권리에 큰 영향을 주는 결정을 하지 않아요']],
    watch: 'NPC 등록: 직원 250명 · 민감정보 1,000명 · 위험이 큰 처리 중 하나면 대상 → 이용자가 늘기 전에 다시 확인' },
  BN: { law: 'Personal Data Protection Order, 2025 (PDPO)',
    items: [XFER, ['동의 철회', '언제든 철회할 수 있어요. 철회하면 그 기능은 쓸 수 없어요'], ['정보보호책임자(DPO)', '9항의 개인정보 보호책임자가 맡아요']],
    watch: '국외 이전 세부 규정이 나오면 다시 확인' },
  KH: { law: '전자상거래법 (2019) 등 — 개인정보 보호법은 아직 초안',
    none: '전담 감독기관이 아직 없음',
    items: [NOLAW('개인정보 보호법이 아직 만들어지는 중이에요. 그 전에도 이 처리방침을 똑같이 지켜요'), XFER, NOAD],
    watch: '개인정보 보호법 초안(2026-08 검토 회의): 통과되면 현지 대리인·국외 이전 규정 확인' },
  LA: { law: '전자데이터보호법 No. 25/NA (2017)',
    items: [NOCOMM, XFER, ['권리', '열람, 정정, 전송 중지, 삭제를 요구할 수 있어요'], NOAD],
    watch: '' },
  MN: { law: '개인정보보호법 (2022-05-01 시행)',
    items: [XFER, ['동의 근거', '몽골 밖으로 옮기려면 이용자 동의가 필요해서, 동의 없이는 로그인 기능을 열지 않아요'], ['권리', '열람, 정정, 삭제, 동의 철회, 감독기관에 불만 제기']],
    watch: '' },
  IN: { law: 'Digital Personal Data Protection Act 2023 · Rules 2025',
    items: [['따로 된 고지문', '받는 정보와 목적, 철회와 불만 방법을 한 화면에 모았어요. 영어·힌디어·한국어로 볼 수 있어요: coverfo.com/india/'], ['쓸 수 없는 기능', '인도에 있는 동안에는 게시판·여행 커뮤니티·세계 배틀·포도야 친구와 🧠 기억하기를 쓸 수 없어요. 친구방·라이브·채팅·통역톡 방은 쓸 수 있어요. 예전에 저장한 기억은 보고 지울 수 있고, 예전에 쓴 글은 내 데이터 다운로드와 계정 삭제로 받거나 지울 수 있어요'], XFER, ['동의', '로그인하기 전에 고지문을 보여 드리고 항목마다 동의를 받아요. 철회는 보호 센터에서 할 수 있어요'], ['1년 보관', '인도에서 가입한 분만 해당해요. 2027년 5월 13일부터 인도 규칙에 따라, 지우거나 탈퇴한 정보를 서버만 볼 수 있는 잠긴 곳에 1년 보관한 뒤 자동으로 지워요. 접속 기록과 위치 이용 기록은 그 일이 있던 날부터 1년이에요'], ['유출 신고', '유출을 알게 되면 이용자와 위원회에 지체 없이 알리고, 72시간 안에 위원회에 자세히 보고해요 (2027년 5월 13일부터)'], ['대신할 사람', '내가 세상을 떠나거나 스스로 할 수 없게 되면 권리를 대신 쓸 사람을 정할 수 있어요. 이름과 연락처는 받지 않고 코드를 직접 건네는 방식이에요: coverfo.com/india/nominee/'], ['불만 처리', '10일 안에 답해요 (인도 규칙의 기준은 90일)'], ['감독기관 불만 제기', '이용자 권리와 불만 제기 절차는 2027년 5월 13일부터 시행돼요'], ['결제', '카드번호 전체를 저장하지 않아요. 매달 자동 충전을 쓰면 카드 회사 이름과 끝자리만 남아요']],
    watch: '2027-05-13 주요 의무 시행: 기능은 모두 넣음 (v899~v901) · 전문가 확인 남음' },
  NP: { law: 'Individual Privacy Act, 2075 (2018)',
    none: '전담 감독기관이 없음 (법원에 구제 신청)',
    items: [NOCOMM, ['동의 근거', '이용자 동의로 처리하며, 알린 목적 밖으로 쓰지 않아요'], XFER, NOAD],
    watch: '새 개인정보 보호법 추진 중 · 소셜미디어 등록 지침 확인' },
  PK: { law: '포괄적인 개인정보 보호법은 아직 법안',
    none: '전담 감독기관이 아직 없음',
    items: [NOCOMM, NOLAW('개인정보 보호법이 아직 법안이에요. 그 전에도 이 처리방침을 똑같이 지켜요'), XFER, NOAD],
    watch: '개인정보 보호법안 · 소셜미디어 규제기관(SMPRA) 등록 규정 확인' },
  MV: { law: '개인정보 보호법 (2026-12-23 비준 · 관보에 실린 날부터 6개월 뒤 시행)',
    none: '법이 시행되면 Privacy Commissioner (정보위원회가 겸임)',
    items: [NOLAW('새 법이 비준됐고 시행을 기다리는 중이에요. 그 전에도 이 처리방침을 똑같이 지켜요'), ['권리', '열람, 정정, 삭제, 이용 제한을 지금도 똑같이 할 수 있어요'], XFER],
    watch: '2027년 6월 말쯤부터 시행 예정, 외국 회사에도 적용 → 관보 날짜·국외 이전·신고 의무를 시행 전에 확인' },
  BT: { law: 'Information, Communications and Media Act of Bhutan 2018',
    items: [XFER, ['민감한 정보', '건강·종교 같은 민감한 정보를 따로 모으지 않아요 (1항)'], NOAD],
    watch: '법 개정 검토 중 (개인정보 보호 포함) → 바뀌면 다시 확인' },
  QA: { law: 'Law No. 13 of 2016 (PDPPL)',
    items: [XFER, ['권리', '동의 철회, 반대, 삭제, 정정, 열람을 요구할 수 있어요'], ['민감한 정보', '건강·종교 같은 민감한 정보와 아동의 정보를 모으지 않아요 (1항·8항)'], ['유출 신고', '심각한 피해가 생길 수 있는 유출이면 72시간 안에 감독기관에 신고하고 이용자에게 알려요']],
    watch: '국외 이전 해석이 자료마다 달라 이용자가 늘기 전에 전문가 확인' },
  KW: { law: '일반 개인정보 보호법 없음 (CITRA 규정 26/2024는 허가받은 통신 사업자 대상)',
    none: '전담 감독기관이 없음',
    items: [NOLAW('coverfo 같은 앱에 바로 적용되는 일반 개인정보 보호법은 없어요. 그래도 이 처리방침을 똑같이 지켜요'), XFER, NOAD],
    watch: '' },
  IL: { law: 'Protection of Privacy Law, 5741-1981 (Amendment 13)',
    items: [['수집 고지 (제11조)', '운영자는 대한민국의 커버포(coverfo)이고, 목적은 1항, 받는 곳과 그 목적은 3항에 있어요'], OPTIN, ['권리', '열람과 정정을 요구할 수 있어요'], XFER],
    watch: '이용자 1만 명을 넘거나 큰 규모 처리가 되면 보호책임자 지정·등록 확인' },
  IQ: { law: '포괄적인 개인정보 보호법 없음',
    none: '전담 감독기관이 없음',
    items: [NOCOMM, NOLAW('민간 회사에 적용되는 포괄적인 개인정보 보호법은 아직 없어요. 그래도 이 처리방침을 똑같이 지켜요'), XFER, NOAD],
    watch: '' },
  TL: { law: '동티모르 헌법 제38조 (개인정보 보호)',
    none: '전담 감독기관이 아직 없음',
    items: [NOLAW('개인정보 보호법은 아직 없고 헌법이 열람·정정과 수집 목적을 알 권리를 보장해요'), XFER, NOAD],
    watch: '사이버 법 묶음에 개인정보 보호법 포함 추진 → 통과되면 확인' },
  /* ── v889 미국 ── */
  US: { set: 'na', law: 'COPPA · 주별 개인정보법 (캘리포니아 CCPA/CPRA 등)',
    items: [['판매·공유', '개인정보를 팔거나 맞춤 광고용으로 공유하지 않아요. 브라우저의 GPC(판매·공유 거부) 신호도 존중해요'],
      ['주별 권리', '어느 주에 있든 알 권리, 열람, 정정, 삭제, 내려받기를 똑같이 할 수 있어요. 권리를 썼다고 가격이나 기능에서 불이익을 주지 않아요'],
      ['민감한 정보', '위치는 장소 찾기처럼 요청한 기능에만 쓰고 저장하지 않아요. 건강·종교 같은 민감한 정보를 따로 모으지 않아요'],
      ['마이크·음성', '웹과 소리 앱(이 기능이 들어간 새 판부터)에서 마이크를 처음 쓸 때 따로 동의를 받고 기록해요. 목소리로 누구인지 알아내지 않고, 목소리 특징(성문)을 만들거나 저장하지 않아요'],
      ['어린이', '만 18세 이상만 가입할 수 있어요 (COPPA의 13세보다 엄격해요)'],
      ['유출 신고 (푸에르토리코)', '푸에르토리코 주민의 정보가 유출돼 법에서 정한 신고 대상이면, 알게 된 날부터 10일 안에 소비자보호부(DACO)에 신고하고 이용자에게도 되도록 빨리 알려요'],
      ['유출 알림 (괌·다른 미국령)', '괌 주민에게는 괌 법(9 GCA 제48장)에 따라 지체 없이 알려요. 북마리아나제도와 아메리칸사모아 주민에게도 같은 방법으로 알려요'],
      ['국외 이전', '정보가 대한민국과 미국 등에서 처리돼요 (3항)']],
    watch: '주법은 대부분 이용자 10만 명(캘리포니아는 매출 약 2,662만 달러도)부터 적용 · 텍사스·네브래스카는 인원 기준 없음 → 이용자가 늘면 다시 확인' },
  /* ── v889 호주·뉴질랜드 ── */
  AU: { set: 'anz', law: 'Privacy Act 1988 (Australian Privacy Principles)',
    items: [XFER, ['해외 회사에 맡길 때 (APP 8)', '일을 맡은 해외 회사가 정보를 처리해도 책임지는 곳은 커버포(coverfo)예요'], SAME,
      ['프로그램이 자동으로 하는 일 (APP 1.7)', '공개로 올리거나 친구방에 보내는 사진·영상과 방송 장면을 인공지능이 검사해, 성적이거나 잔혹한 장면이면 올리지 않거나 방송을 멈춰요. 신고가 쌓인 글과 방은 저절로 숨기거나 멈춰요. 쓰는 정보는 올린 장면, 글, 신고 수예요. 사람에 따라 가격이나 가입 자격을 인공지능이 정하지 않아요'],
      ['유출 신고', '유출이 의심되면 30일 안에 조사를 마치고, 심각한 피해가 생길 수 있는 유출이면 감독기관(OAIC)과 이용자에게 되도록 빨리 알려요'], NOAD],
    watch: '연 매출 300만 호주달러 이하 회사는 대체로 적용 제외(예외 있음) → 커지면 다시 확인' },
  NZ: { set: 'anz', law: 'Privacy Act 2020 (Information Privacy Principles)',
    items: [XFER, SAME, ['다른 곳에서 받은 정보 (IPP 3A)', 'Google 로그인을 쓰면 Google에서 이메일과 이름을 받아요. 크레딧을 충전하면 토스페이먼츠에서 결제 결과와 결제수단 종류를 받고, 매달 자동 충전은 카드 회사 이름과 카드 끝자리도 받아요. 이용자가 직접 연결한 앱이 아니면 다른 곳에서 정보를 모으지 않아요'], ['유출 신고', '심각한 피해가 생길 수 있는 유출이면 감독기관과 이용자에게 되도록 빨리 알려요'], NOAD],
    watch: '' },
  /* ── v895 태평양 세 나라 (2026-12-29 확인) ── */
  FJ: { set: 'anz', law: '피지 헌법 제24조 (사생활 권리) — 일반 개인정보 보호법은 준비 중',
    none: '전담 감독기관이 아직 없음',
    items: [NOLAW('일반 개인정보 보호법은 아직 없고, 2025년에 승인된 국가 정책을 바탕으로 준비하고 있어요. 그 전에도 이 처리방침을 똑같이 지켜요'), XFER, SAME, NOAD],
    watch: '법안이 나오면 등록·국외 이전 조항 확인' },
  PW: { set: 'anz', law: '팔라우 헌법의 사생활 보호 조항 — 일반 개인정보 보호법 없음',
    none: '전담 감독기관이 없음',
    items: [NOLAW('일반 개인정보 보호법은 아직 없어요. 그래도 이 처리방침을 똑같이 지켜요'), XFER, SAME, NOAD],
    watch: '사이버보안법안(상원 통과 2025-10)이 시행됐는지 확인' },
  PG: { set: 'anz', law: '파푸아뉴기니 헌법 제49조 (사생활 권리) — 일반 개인정보 보호법은 아직 법안',
    none: '전담 감독기관이 아직 없음',
    items: [NOLAW('일반 개인정보 보호법이 아직 법안이에요. 그 전에도 이 처리방침을 똑같이 지켜요'), XFER, SAME, NOAD],
    watch: '⚠️ Data Governance and Data Protection Bill 2026 초안에 국외 이전 제한·국내 저장 조항이 있음 → 통과되면 준비 중으로 바꿀지 바로 결정' },
  /* ── v896 우크라이나 · 아프리카 (2026-12-29 확인) ── */
  UA: { set: 'ua', law: 'Закон України «Про захист персональних даних» № 2297-VI (우크라이나 개인정보보호법)',
    items: [XFER, ['동의 근거 (제29조)', '우크라이나 밖으로 옮기는 근거로 이용자의 분명한 동의를 받아요'], ['쓸 수 없는 기능', '우크라이나에 있는 동안에는 현재 위치를 쓰는 기능을 꺼 두었어요. 위치를 묻지도 받지도 않아요. 도시 이름을 적으면 장소와 날씨를 찾을 수 있고, 🆘 SOS와 🩺 건강 카드는 위치를 폰 안에서만 써서 그대로 쓸 수 있어요'], SAME, NOAUTO, NOAD],
    more: ['uk', 'Українська', 'coverfo (оператор — Coverfo, Республіка Корея) обробляє вашу адресу електронної пошти для входу, записи про бали застосунку (credits) та вміст, який ви просите нас обробити, лише для надання сервісу. Дані обробляються в Кореї та США за вашою згодою під час входу. Ми не продаємо ваші дані й не використовуємо їх для персоналізованої реклами. Ви можете завантажити або видалити свої дані в Центрі приватності.'],
    watch: '위치·이동 경로가 감독기관에 알려야 하는 위험 정보 목록에 있어 v897 에서 현재 위치를 끔 (해외 회사 적용 여부는 자료마다 다름 — 다시 켜려면 전문가 확인) · 새 법안 No. 8153 통과되면 현지 대리인 조항 확인' },
  ZA: { set: 'af', law: 'Protection of Personal Information Act, 2013 (POPIA)',
    items: [XFER, ['동의 근거 (제72조)', '남아프리카공화국 밖으로 옮기는 근거로 이용자의 동의를 받아요'], SAME, ['유출 신고 (제22조)', '유출을 알게 되면 되도록 빨리 감독기관(Information Regulator)의 온라인 창구와 이용자에게 알려요'], NOAUTO, NOAD],
    watch: '남아공 안의 장비·직원으로 처리하게 되면 POPIA 가 바로 적용됨 → 남아공 안의 정보책임자(Information Officer) 지정·등록 확인' },
  SC: { set: 'af', law: 'Data Protection Act, 2023 (Act 24 of 2023)',
    items: [XFER, SAME, ['유출 신고', '유출을 알게 되면 72시간 안에 감독기관(Information Commission)에 신고하고, 위험이 큰 경우 이용자에게도 알려요 (제43조·제44조)'], NOAUTO, NOAD],
    watch: '해외 회사 적용 범위가 자료마다 다름 (감독기관은 "일정한 경우 적용"이라고 안내) → 국외 이전 세부 규정이 나오면 다시 확인' },
  NA: { set: 'af', law: '나미비아 헌법 제13조 (사생활 권리) — 개인정보 보호법은 아직 법안',
    none: '전담 감독기관이 아직 없음',
    items: [NOLAW('개인정보 보호법이 아직 의회에 있는 법안이에요. 그 전에도 이 처리방침을 똑같이 지켜요'), XFER, SAME, NOAD],
    watch: '2027년 2월 의회 심의 예정 → 통과되면 해외 회사 적용·대리인·등록 조항 확인' },
  /* ── v897 아르메니아 (2026-12-29 확인 · 아시아·중동 묶음에 보임) ── */
  AM: { law: 'Law on Protection of Personal Data, HO-49-N (2015)',
    none: 'Personal Data Protection Agency (아르메니아 법무부)',
    items: [XFER, ['동의 근거 (제27조)', '아르메니아 밖으로 옮기는 근거로 이용자의 동의를 받아요. 대한민국은 아르메니아 감독기관이 정한 적정 보호 나라 목록에 있어요'], SAME, ['유출 알림 (제21조)', '전자 시스템에서 정보가 새 나간 것을 알면 바로 공개로 알리고, 경찰과 감독기관에 신고해요'], NOAD],
    watch: '⚠️ 적정 보호 나라 목록에 미국은 "일부 회사만"으로 적혀 있다고 함 → 미국 회사(호스팅·AI)로 다시 넘기는 것에 감독기관 허가가 필요한지 전문가 확인 (해외 회사 적용 범위도 자료마다 다름)' },
  /* ── v889 스페인어권 (2026-12-28 확인 · 스페인은 유럽이라 준비 중) ── */
  MX: es('Ley Federal de Protección de Datos Personales en Posesión de los Particulares (2025-03-21 시행)', 'Secretaría Anticorrupción y Buen Gobierno (반부패·선정부)', { items: [NOAUTO] }),
  CO: es('Ley 1581 de 2012', 'Superintendencia de Industria y Comercio (SIC)', { watch: '데이터베이스 등록(RNBD) 대상 여부 확인' }),
  AR: es('Ley 25.326', 'Agencia de Acceso a la Información Pública (AAIP)', { watch: '법 개정 논의 중' }),
  CL: es('Ley 19.628 (새 법 Ley 21.719 는 2027-10-15 시행)', '새 법이 시행되면 Agencia de Protección de Datos Personales', { watch: '2027-10-15 Ley 21.719 시행(Ley 21.855 로 미뤄짐), 해외 회사에도 적용 → 시행 전에 다시 확인' }),
  UY: es('Ley 18.331', 'Unidad Reguladora y de Control de Datos Personales (URCDP)', { watch: '처리 시작 뒤 90일 안 통지 의무가 해외 회사에도 적용되는지 확인' }),
  CR: es('Ley 8968', 'Agencia de Protección de Datos de los Habitantes (PRODHAB)', { watch: '데이터베이스 등록 대상 여부 확인' }),
  PA: es('Ley 81 de 2019', 'Autoridad Nacional de Transparencia y Acceso a la Información (ANTAI)'),
  SV: es('Ley para la Protección de Datos Personales (2024)', 'Agencia de Ciberseguridad del Estado (ACE)', { items: [['유출 신고', '유출을 알게 되면 72시간 안에 사이버보안청(ACE)과 검찰총장실(FGR), 그리고 피해를 본 이용자에게 알려요 (제25조)']] }),
  PY: es('Ley 7593/2025 (2027년 11월 27일 시행 예정)', '새 법이 시행되면 Agencia Nacional de Protección de Datos Personales', { items: [NOLAW('새 법이 공포됐고 시행을 기다리는 중이에요. 그 전에도 이 처리방침을 똑같이 지켜요')], watch: '2027-11-27 Ley 7593 시행 → 시행 전에 다시 확인' }),
  DO: es('Ley 172-13', '감독기관 정보를 확인하는 중'),
  NI: es('Ley 787 de Protección de Datos Personales', '감독기관 정보를 확인하는 중'),
  GT: es('일반 개인정보 보호법 없음', '전담 감독기관이 없음', { items: [NOLAW('일반 개인정보 보호법은 아직 없어요. 그래도 이 처리방침을 똑같이 지켜요')] }),
  HN: es('일반 개인정보 보호법 없음', '전담 감독기관이 없음', { items: [NOLAW('일반 개인정보 보호법은 아직 없어요. 그래도 이 처리방침을 똑같이 지켜요')] }),
  BO: es('볼리비아 헌법의 사생활 보호 조항', '감독기관 정보를 확인하는 중', { items: [NOLAW('확인한 자료에서 일반 개인정보 보호법을 찾지 못했어요. 그래도 이 처리방침을 똑같이 지켜요')] }),
  /* ── v892 캐나다 (퀘벡 주는 CA-QC 로 준비 중) ── */
  CA: { set: 'na', law: 'Personal Information Protection and Electronic Documents Act (PIPEDA)',
    items: [XFER, ['다른 나라에서의 처리', '정보가 다른 나라에 있는 동안에는 그 나라 법에 따라 법원이나 정부기관이 볼 수 있어요. 어느 나라에서 처리하든 책임지는 곳은 커버포(coverfo)예요'], SAME, ['유출 신고', '큰 피해가 생길 실제 위험이 있는 유출이면 되도록 빨리 감독기관에 신고하고 이용자에게 알려요'], ['퀘벡 주', '퀘벡 주에 사는 분에게는 아직 서비스를 제공하지 않아요. 그래서 퀘벡 주에서는 로그인 기능을 닫아 두고, 캐나다의 다른 곳에서는 로그인할 때 퀘벡 주에 살지 않는지 확인해요. 예전에 가입한 분은 내 데이터 다운로드와 계정 삭제를 할 수 있어요'], NOAD],
    watch: '모든 유출 기록 24개월 보관 · 새 법안 Bill C-36(2026-06-15 발의, 하원 심의 중) 통과되면 다시 확인' },
  /* ── v892 카리브와 그 주변 (2026-12-29 확인) ── */
  BS: { set: 'carib', law: 'Data Protection (Privacy of Personal Information) Act, 2003 (Ch. 324A)',
    none: 'Office of the Data Protection Commissioner',
    items: [NOLAW('지금은 2003년 법이 적용돼요. 새 법(Data Protection Act, 2025)은 공포됐고 시행일을 기다리는 중이에요'), XFER, SAME, NOAD],
    watch: 'Data Protection Act, 2025 시행일이 정해지면: 해외 회사에도 적용 · 등록 대상 여부 · 유출 72시간 신고 확인 (등록이 필요하면 준비 중으로)' },
  BZ: { set: 'carib', law: 'Data Protection Act, 2021 (Act No. 45 of 2021)',
    none: '법에 정한 기관은 Data Protection Commissioner · 활동을 시작했는지 확인하는 중',
    items: [NOLAW('법은 2021년에 만들어졌지만 시행 명령이 나왔는지는 자료마다 달라 확인하는 중이에요. 그 전에도 이 처리방침을 똑같이 지켜요'), XFER, SAME, NOAUTO, NOAD],
    watch: '시행 여부가 자료마다 다름 (시행은 장관 명령이 필요) · 해외 회사에도 적용되고 법에 대리인 조항이 있음 → 시행이 확인되면 대리인 의무를 보고 준비 중으로 바꿀지 결정' },
  GY: { set: 'carib', law: 'Data Protection Act 2023 (Act No. 18 of 2023)',
    none: 'Data Protection Commissioner (2026년 임명)',
    items: [NOLAW('법은 만들어졌지만 2026년 10월까지 시행 명령이 확인되지 않았어요. 그 전에도 이 처리방침을 똑같이 지켜요'), XFER, SAME, NOAUTO, NOAD],
    watch: '⚠️ 시행 명령이 나오면 바로 준비 중으로: 해외 회사도 가이아나 대리인 지정(제51조) + 등록 의무 · 유출 72시간 신고 → 관보를 자주 확인' },
  SR: { set: 'carib', law: '수리남 헌법 제17조 (사생활 보호) — 개인정보 보호법은 아직 법안',
    none: '전담 감독기관이 아직 없음',
    items: [NOLAW('개인정보 보호법이 아직 국회에 있는 법안이에요. 그 전에도 이 처리방침을 똑같이 지켜요'), XFER, SAME, NOAD],
    more: ['nl', 'Nederlands', 'coverfo (beheerd door Coverfo, Republiek Korea) verwerkt uw e-mailadres voor het inloggen, het overzicht van uw credits (tegoed in de app) en de inhoud die u ons vraagt te verwerken, uitsluitend om de dienst te leveren. De gegevens worden verwerkt in Korea en de Verenigde Staten, met uw toestemming bij het inloggen. Wij verkopen uw gegevens niet en gebruiken ze niet voor gepersonaliseerde reclame. In het Privacycentrum kunt u uw gegevens downloaden of verwijderen.'],
    watch: '개인정보 보호법안(Wet Bescherming Privacy en Persoonsgegevens)이 통과되면 대리인·국외 이전 확인' },
  TT: { set: 'carib', law: 'Data Protection Act, Chap. 22:04 (일부만 시행)',
    none: '법에 정한 기관은 Office of the Information Commissioner · 아직 임명되지 않은 것으로 확인',
    items: [NOLAW('모든 곳에 적용되는 일반 원칙(제6조)은 시행 중이고, 민간 회사에 대한 자세한 규정은 아직 시행 전이에요'), XFER, ['일반 원칙 (제6조)', '목적을 미리 알리고(1항), 동의를 받아, 필요한 만큼만 모으고, 다른 나라에서도 같은 수준으로 보호해요'], SAME, NOAD],
    watch: '민간 부문(제4편)이 시행되면 다시 확인' },
  DM: { set: 'carib', law: '일반 개인정보 보호법 없음 (도미니카연방 헌법의 사생활 보호 조항)',
    none: '전담 감독기관이 없음',
    items: [NOLAW('일반 개인정보 보호법은 아직 없어요. 그래도 이 처리방침을 똑같이 지켜요'), XFER, SAME, NOAD],
    watch: '동카리브 공동 개인정보 보호법안 추진 → 통과되면 확인' },
};
/* 모든 나라 공통 영어 요약 — 부속서마다 아래에 보임 (원문은 한국어) */
export const SUMMARY_EN = 'coverfo (operated by Coverfo, Republic of Korea) processes your login e-mail, credit records and the content you ask us to handle, only to provide the service. Data is processed mainly in Korea and the United States, with your consent at login (users in Korea: disclosed in Section 3 of the policy). Providing data is voluntary; without it the related feature cannot be used. We do not sell your data or use it for targeted advertising. You can view, correct, download and delete your data and withdraw consent in the Privacy Center. You must be 18 or older. Contact: Section 9 of the privacy policy.';

/* v887 부속서가 없는 열린 나라의 지켜볼 일 (운영자 화면에만) */
export const WATCH = {};   /* v897 열린 나라 모두 부속서가 있어 비어 있음 */
const US_T = ['PR', 'GU', 'VI', 'AS', 'MP'];   /* 미국령은 미국 부속서 */
export function annexOf(cc) { const c = String(cc || '').toUpperCase(); return ANNEX[US_T.includes(c) ? 'US' : c] || null; }
