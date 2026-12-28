/* coverfo 🔒 개인정보 처리방침 문장 바로잡기 — public/cf-doc-fix.js (v883)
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
    ['(🧭 카카오맵을 지금 위치 둘레로 열기 — 2항·13항)', '(🧭 카카오맵을 지금 위치 둘레로 열기 · 📒 내 연락처에서 계좌번호 뺌 · 🗣️ 소리 비서에 쓰는 회사 표기 · 🌍 인도네시아·아랍에미리트를 서비스 준비 중으로 — 1항·2항·3항·6항·11항·12항·13항)'],
    /* v883 인도네시아·아랍에미리트 준비 중 (functions/api/geo-registry.js 와 같게) */
    ['필리핀·브루나이·인도네시아·캄보디아·', '필리핀·브루나이·캄보디아·'],
    ['몰디브·부탄 · 아랍에미리트·카타르', '몰디브·부탄 · 카타르'],
    ['브루나이·인도네시아·인도·중남미(멕시코', '브루나이·인도·중남미(멕시코'],
    ['제28조, 인도네시아 개인정보보호법, 인도', '제28조, 인도']
  ];
  /* 13항 변경 이력 '2027년 1월 4일 시행' 묶음에 더할 줄 */
  var LOG = [
    '📒 내 연락처(맨 위 한눈에 보기·6항): 송금 기능을 화면에서 빼면서 은행·계좌번호를 저장하는 칸을 없앰 (이름·전화번호만 이용자 기기에 저장)',
    '🗣️ 소리 비서(1항·3항·6항): 말소리와 대화를 전달받는 음성 인공지능 회사를 실제 쓰는 대로 ' + AI + ' 로 바로잡음 (회사 서버에 녹음을 저장하지 않는 것은 같음)',
    '🌍 쓸 수 있는 나라(11항·12항): 인도네시아·아랍에미리트를 서비스 준비 중으로 바꿈 (외국 서비스 등록 의무와 나이 확인 규정을 갖추기 전까지 · 이용자 보호를 위해 시행일 전에 먼저 적용) · 예전에 가입한 분은 그곳에서도 🛡️ 개인정보 보호 센터에서 내 데이터 다운로드와 계정 삭제를 할 수 있음'
  ];
  function fix(b) {
    var d = b.querySelector('.dc-date'); if (!d || d.getAttribute('data-fix')) return;
    if (b.textContent.indexOf('개인정보') < 0 || b.textContent.indexOf('13. 변경 이력') < 0) return;   /* 처리방침 창만 */
    d.setAttribute('data-fix', '1');
    var w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) { var v = n.nodeValue, o = v; for (var i = 0; i < T.length; i++) if (v.indexOf(T[i][0]) >= 0) v = v.split(T[i][0]).join(T[i][1]); if (v !== o) n.nodeValue = v; }
    var h = b.querySelectorAll('h3');
    for (var j = 0; j < h.length; j++) if (h[j].textContent.indexOf('13. 변경 이력') === 0) {
      var p = h[j].nextElementSibling, u = p && p.nextElementSibling;
      if (p && u && u.tagName === 'UL' && p.textContent.indexOf('2027년 1월 4일 시행') === 0) LOG.forEach(function (t) { var li = document.createElement('li'); li.textContent = t; u.appendChild(li); });
    }
  }
  function start() {
    var b = document.getElementById('cf-doc-body'); if (!b) return false;
    new MutationObserver(function () { fix(b); }).observe(b, { childList: true }); fix(b); return true;
  }
  if (!start()) { var k = 0, t = setInterval(function () { if (start() || ++k > 60) clearInterval(t); }, 250); }
})();
