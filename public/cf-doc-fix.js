/* coverfo 🔒 개인정보 처리방침 문장 바로잡기 — public/cf-doc-fix.js (v885)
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
    ['(🧭 카카오맵을 지금 위치 둘레로 열기 — 2항·13항)', '(🧭 카카오맵을 지금 위치 둘레로 열기 · 📒 내 연락처에서 계좌번호 뺌 · 🗣️ 소리 비서에 쓰는 회사 표기 · 🌍 인도네시아·아랍에미리트를 서비스 준비 중으로 — 1항·2항·3항·6항·11항·12항·13항) · 2027년 1월 6일 시행 (🌏 아시아·중동 21개국 부속서 · 국외 이전 동의를 받는 나라 넓힘 · 네 나라에서 커뮤니티 기능 끔 — 11항·12항·13항)'],
    /* v883 인도네시아·아랍에미리트 준비 중 (functions/api/geo-registry.js 와 같게) */
    ['필리핀·브루나이·인도네시아·캄보디아·', '필리핀·브루나이·캄보디아·'],
    ['몰디브·부탄 · 아랍에미리트·카타르', '몰디브·부탄 · 카타르'],
    ['브루나이·인도네시아·인도·중남미(멕시코', '브루나이·인도·중남미(멕시코'],
    ['제28조, 인도네시아 개인정보보호법, 인도', '제28조, 인도'],
    /* v884 국외 이전 동의를 받는 나라 = 한국 뺀 아시아·중동 20개국 + 중남미 + 아르메니아 (functions/api/geo-policy.js 와 같게) */
    ['12. 일본·동남아·인도·중남미·몽골·라오스·아르메니아 이용자', '12. 아시아(한국 제외)·중동·중남미·아르메니아 이용자'],
    ['일본·싱가포르·말레이시아·필리핀·브루나이·인도·중남미(멕시코', '일본·대만·홍콩·싱가포르·말레이시아·필리핀·브루나이·캄보디아·인도·네팔·파키스탄·몰디브·부탄·카타르·쿠웨이트·이스라엘·이라크·동티모르·중남미(멕시코'],
    ['아르메니아 개인정보보호법 등)', '아르메니아 개인정보보호법 등 · 법에 동의가 꼭 정해져 있지 않은 나라에서도 같은 방법으로 받습니다)'],
    ['일본·동남아·인도·중남미 이용자에게는 12항에 따라', '12항에 적은 나라의 이용자에게는 12항에 따라']
  ];
  /* 13항 변경 이력 '2027년 1월 4일 시행' 묶음에 더할 줄 */
  var LOG = [
    '📒 내 연락처(맨 위 한눈에 보기·6항): 송금 기능을 화면에서 빼면서 은행·계좌번호를 저장하는 칸을 없앰 (이름·전화번호만 이용자 기기에 저장)',
    '🗣️ 소리 비서(1항·3항·6항): 말소리와 대화를 전달받는 음성 인공지능 회사를 실제 쓰는 대로 ' + AI + ' 로 바로잡음 (회사 서버에 녹음을 저장하지 않는 것은 같음)',
    '🌍 쓸 수 있는 나라(11항·12항): 인도네시아·아랍에미리트를 서비스 준비 중으로 바꿈 (외국 서비스 등록 의무와 나이 확인 규정을 갖추기 전까지 · 이용자 보호를 위해 시행일 전에 먼저 적용) · 예전에 가입한 분은 그곳에서도 🛡️ 개인정보 보호 센터에서 내 데이터 다운로드와 계정 삭제를 할 수 있음'
  ];
  var LOG6 = [
    '🌏 나라별 부속서(11항): 아시아·중동 21개국마다 적용되는 법·알려야 할 내용·감독기관을 11항과 🛡️ 개인정보 보호 센터에 넣음 (영어 요약 포함 · 말레이시아는 말레이어 요약도)',
    '✈️ 국외 이전 동의(12항): 동의를 따로 받는 나라에 대만·홍콩·캄보디아·네팔·파키스탄·몰디브·부탄·카타르·쿠웨이트·이스라엘·이라크·동티모르를 더함 (이용자를 더 보호하는 변경이라 시행일 전부터 받음)',
    '🚫 일부 기능을 끈 나라(11항): 파키스탄·네팔·라오스·이라크에 있는 동안 게시판·라이브·친구방·채팅처럼 이용자끼리 글을 주고받는 기능을 쓸 수 없게 함 (외국 소셜미디어의 등록 규정이 있거나 기준이 분명하지 않아 시행일 전에 먼저 적용)'
  ];
  /* v884 🌏 나라별 부속서 — 11항 끝(12항 제목 앞). 글은 서버 한 곳(functions/api/geo-annex.js) */
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function nm(c) { try { return new Intl.DisplayNames(['ko'], { type: 'region' }).of(c) || c; } catch (e) { return c; } }
  function annex(b, before) {
    var d = document.createElement('div'); d.id = 'cf-annex'; d.innerHTML = '<p><b>🌏 나라별 부속서 (아시아·중동)</b></p><p class="cf-ax">불러오는 중…</p>'; before.parentNode.insertBefore(d, before);
    fetch('/api/geo-policy?annex=1', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.ok || !j.list) throw 0;
      var li = function (k, v) { return '<li><b>' + esc(k) + '</b>: ' + v + '</li>'; };
      d.innerHTML = '<p><b>🌏 나라별 부속서 (아시아·중동 ' + j.list.length + '개국)</b><br>공통 내용(1~10항)에 더해 적용돼요. 나라를 누르면 펼쳐져요. (' + esc(j.checked) + ' 확인)</p>' + j.list.slice().sort(function (x, y) { return nm(x.cc).localeCompare(nm(y.cc), 'ko'); }).map(function (x) {
        return '<details style="border-top:1px solid #e9e4f7;padding:9px 0"><summary style="cursor:pointer;font-weight:700">' + esc(nm(x.cc)) + '</summary><ul>' + li('적용되는 법', esc(x.law)) + x.items.map(function (i) { return li(i[0], esc(i[1])); }).join('') +
          li('감독기관', esc(x.authority.name) + (x.authority.url ? ' · <a href="' + esc(x.authority.url) + '" target="_blank" rel="noopener">누리집</a>' : '')) + '</ul>' + (x.more ? '<p lang="' + esc(x.more[0]) + '"><b>' + esc(x.more[1]) + '</b><br>' + esc(x.more[2]) + '</p>' : '') + '</details>';
      }).join('') + '<details style="border-top:1px solid #e9e4f7;padding:9px 0"><summary style="cursor:pointer;font-weight:700">English summary</summary><p lang="en">' + esc(j.en) + '</p></details>';
    }).catch(function () { d.querySelector('.cf-ax').innerHTML = '부속서를 불러오지 못했어요. <a href="/privacy-center/">🛡️ 개인정보 보호 센터</a>에서도 볼 수 있어요.'; });
  }
  function fix(b) {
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
      L[k].parentNode.insertBefore(x, L[k]); break;
    }
    for (var a = 0; a < h.length; a++) if (h[a].textContent.indexOf('12. ') === 0) annex(b, h[a]);   /* v884 */
    for (var j = 0; j < h.length; j++) if (h[j].textContent.indexOf('13. 변경 이력') === 0) {
      var p = h[j].nextElementSibling, u = p && p.nextElementSibling;
      if (p && u && u.tagName === 'UL' && p.textContent.indexOf('2027년 1월 4일 시행') === 0) LOG.forEach(function (t) { var li = document.createElement('li'); li.textContent = t; u.appendChild(li); });
      if (p && u && u.tagName === 'UL') { var p6 = p.cloneNode(true), u6 = u.cloneNode(false); p6.innerHTML = p6.innerHTML.replace('2027년 1월 4일', '2027년 1월 6일'); LOG6.forEach(function (t) { var li = document.createElement('li'); li.textContent = t; u6.appendChild(li); }); p.parentNode.insertBefore(p6, p); p.parentNode.insertBefore(u6, p); }   /* v884 */
    }
  }
  function start() {
    var b = document.getElementById('cf-doc-body'); if (!b) return false;
    new MutationObserver(function () { fix(b); }).observe(b, { childList: true }); fix(b); return true;
  }
  if (!start()) { var k = 0, t = setInterval(function () { if (start() || ++k > 60) clearInterval(t); }, 250); }
})();
