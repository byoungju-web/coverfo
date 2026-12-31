/* coverfo ⚡ 실행 비서 창 = 🌍 58개국 기능 20가지 — public/cf-run.js (v891)
   · 전의 첫 탭(🧭 찾고·예약·길안내 6단계 설명)은 🎤 말로실행과 겹쳐서 뺐다 (2026-12-27 결정). 두 번째 탭 🎤 말로실행은 그대로
   · 열리는 곳: 홈 ⚡ 실행 비서 단추 · 입력칸 아래 예시 줄의 [전체 ›](cf-try.js) · 말로실행 창의 첫 탭
   · 보라색 단추를 누르면 그 말이 홈 입력칸에서 쓴 것과 같은 길로 실행된다. 전화·송금은 화면만 열리고 이용자가 직접 누른다
   · 🧳 한 번에 준비는 크레딧을 쓰는 일이라 바로 실행하지 않고 입력칸에 써 주기만 한다
   · 나라 수·이름은 public/cf-quick.js 와 맞춘 것 — 기능을 바꾸면 이 표도 같이 고친다 */
(function () {
  'use strict';
  if (window.cfRun21) return;
  /* 순서는 2026-12-27 정한 것 (v867) — 번호는 이 순서대로 저절로 붙는다 */
  /* 맨 뒤 [짧은 이름, 하는 일, 값] = 입력칸 아래 줄(cf-try.js)의 단추 · card = 이 창의 그 칸으로 (골라야 하는 것) · ask = 입력칸에 쓰고 맨 앞에 커서 */
  /* 그림 · 이름 · 한국 · 해외 · 합계 · [단추 글, 하는 일, 값, (해외 단추 글)] …  하는 일: run 실행 · life 홈 칸 · page 화면 · transit 지하철·버스 길찾기 창(cf-transit.js) · put 입력칸에 쓰기 */
  var L = [
    ['📍', '맛집·가볼 곳·약국', '카카오맵', '구글 지도', '58개국', [['근처 맛집', 'run'], ['근처 약국', 'run']], '', ['맛집', 'run', '근처 맛집']],
    ['🧭', '길안내', '카카오맵', '구글 지도 내비', '58개국', [['서울역 길안내', 'run', '', '공항 길안내'], ['목적지 직접 쓰기', 'ask', ' 길안내']], '', ['길안내', 'card']],
    ['🛒', '쇼핑', '쿠팡', '구글 쇼핑', '58개국', [['운동화 쇼핑', 'run'], ['살 것 직접 쓰기', 'ask', ' 쇼핑']], '', ['쇼핑', 'card']],
    ['🥕', '중고', '당근 · 번개장터 · 중고나라', '7개국 eBay · 50개국 구글 검색', '58개국', [['중고 자전거', 'run']], '', ['중고', 'run', '중고거래']],
    ['🛵', '배달', '배달의민족 · 쿠팡이츠 · 요기요', '20개국 배달 앱 · 37개국 구글 지도', '앱 21개국', [['치킨 배달 주문', 'run']], '', ['배달', 'run', '배달 주문']],
    ['🎵', '음악', '유튜브', '유튜브', '58개국', [['신나는 노래 재생', 'run']], '', ['음악', 'run', '음악 틀어줘']],
    ['📞', '전화·문자·카톡', '됨', '됨', '58개국', [['전화', 'life'], ['문자', 'life'], ['카톡', 'life']], '전화와 보내기는 직접 눌러요', ['전화·문자', 'card']],
    ['🤖', 'AI 전화 걸기', '됨', '8개국', '9개국', [['AI 전화 걸기', 'page', '/call/']], '번호를 직접 넣고 요금을 확인한 뒤 눌러야 걸려요', ['AI 전화', 'page', '/call/']],
    ['🚻', '급한 곳 찾기', '카카오맵 · 주유소와 주차장은 목록 창', '구글 지도', '58개국', [['화장실 찾아줘', 'run'], ['ATM 찾아줘', 'run'], ['주유소 찾아줘', 'run']], '', ['급한 곳', 'card']],
    ['🚕', '택시', '카카오T', '45개국 택시 앱 · 12개국 구글 지도', '앱 46개국', [['공항 가는 택시', 'run']], '', ['택시', 'run', '택시 불러줘']],
    ['🚇', '지하철·대중교통', '카카오맵', '구글 지도', '58개국', [['지하철로 강남역 가는 법', 'run', '', '지하철로 공항 가는 법'], ['목적지 직접 쓰기', 'transit']], '자동차 내비가 아니라 대중교통 길찾기가 열려요', ['지하철', 'transit']],
    ['🚌', '버스 예매', '코버스 · 시외버스 티머니 · 티머니GO', '34개국 예매 화면', '35개국', [['버스 예매', 'run']], '', ['버스 예매', 'run', '버스 예매']],
    ['🚄', '기차 예매', '코레일', '20개국 예매·문의 화면', '21개국', [['기차 예매', 'run']], '', ['기차 예매', 'run', '기차 예매']],
    ['🧳', '한 번에 준비', '항공·숙소·렌터카·날씨를 한 화면에 (1크레딧)', '한국과 같음', '58개국', [['내일 제주 1박 여행 준비해줘', 'put', '', '내일 도쿄 1박 여행 준비해줘']], '', ['한 번에 준비', 'card']],
    ['🏨', '숙소', 'Hotels.com', 'Hotels.com', '58개국', [['숙소 예약', 'run']], '', ['숙소', 'run', '숙소 예약']],
    ['✈️', '항공권', '익스피디아', '익스피디아', '58개국', [['항공권 예약', 'run']], '', ['항공권', 'run', '항공권 예약']],
    ['🚗', '렌터카', '익스피디아', '익스피디아', '58개국', [['렌터카 예약', 'run']], '', ['렌터카', 'run', '렌터카 예약']],
    ['🎟', '입장권·투어', 'Klook · KKday', 'Klook · KKday · GetYourGuide · Viator', '58개국', [['입장권 예약', 'run']], '상품이 적은 나라가 있을 수 있어요', ['입장권', 'run', '입장권 예약']],
    ['🌤', '날씨', '기상청', '구글 날씨', '58개국', [['오늘 날씨', 'run']], '', ['날씨', 'run', '오늘 날씨']],
    ['💸', '송금', '토스', '인도 UPI · 56개국 PayPal', '58개국', [['송금', 'run']], '보내기는 그 앱에서 직접 눌러요. PayPal은 나라에 따라 안 될 수 있어요'],
    ['🌏', '이 나라 생활', '됨', '이동·음식·숙소·병원·환전·긴급을 나라별로', '58개국', [['이 나라 생활 열기', 'page', '/life/']], '지금 계신 나라에서 되는 것만 보여요', ['이 나라 생활', 'page', '/life/']],   /* v916 */
    ['🆘', '긴급 SOS', '112 · 119', '나라별 긴급번호', '88곳', [['긴급 번호 알려줘', 'run']], '번호를 직접 눌러야 걸려요', ['긴급 SOS', 'run', '긴급 번호 알려줘']]
  ];
  /* v878 숨긴 기능 (2026-12-28 결정: 송금은 일단 안 보이게) — 다시 보이려면 이 줄에서 이름만 지우면 된다. 번호·개수·입력칸 아래 줄·말로열기·AI에게 시키기도 저절로 맞춰진다 */
  var HIDE = { '송금': 1 };
  L = L.filter(function (x) { return !HIDE[x[1]]; });
  var TITLE = '기능 ' + L.length + '가지';
  var w = null, lastFocus = null;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function kr() { try { var c = window.cfQuick.country(); return !c || c === 'KR'; } catch (e) { return true; } }

  var css = document.createElement('style'); css.id = 'cf-run-css';
  css.textContent =
    'html:has(#cf-rg.on),html:has(#cf-rg.on) body{overflow:hidden!important}' +
    '#cf-rg{position:fixed;inset:0;z-index:2147483000;display:none;color:#1b1630}#cf-rg.on{display:block}#cf-rg .rg-bg{position:absolute;inset:0;background:rgba(20,16,40,.45);touch-action:none}' +
    '#cf-rg .rg-p{position:absolute;left:0;right:0;bottom:0;max-height:92vh;display:flex;flex-direction:column;background:#f7f5ff;border-radius:22px 22px 0 0;max-width:620px;margin:0 auto;overflow:hidden}' +
    '#cf-rg .rg-top{flex:none;padding:14px 16px 8px;background:#fff;border-bottom:1px solid #ece7fa}#cf-rg .rg-h{display:flex;align-items:center;justify-content:space-between;font-size:19px}#cf-rg .rg-x{border:0;background:#f3f0ff;color:#1b1630;border-radius:999px;width:42px;height:42px;font-size:16px;cursor:pointer}' +
    '.cf-xtabs{display:flex;gap:6px;margin:10px 0 4px;background:#f3f0ff;border-radius:14px;padding:4px}.cf-xtabs button{flex:1;border:0;background:none;border-radius:11px;padding:10px 4px;font:inherit;font-size:14px;font-weight:800;color:#5f5880;cursor:pointer}.cf-xtabs button.on{background:#fff;color:#4c1d95;box-shadow:0 2px 8px rgba(80,40,160,.15);cursor:default}' +
    '#cf-rg .rg-b{flex:1 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;padding:10px 12px calc(20px + env(safe-area-inset-bottom))}' +
    '#cf-rg .r-lead{margin:2px 4px 10px;font-size:13.5px;line-height:1.55;color:#5b5675;word-break:keep-all}' +
    '#cf-rg .r-it{background:#fff;border-radius:18px;padding:12px;margin:0 0 9px;box-shadow:0 3px 10px rgba(80,70,160,.08)}' +
    '#cf-rg .r-it.r-on{outline:2.5px solid #8b6cf0;outline-offset:-1px}#cf-rg .r-t{display:flex;align-items:center;gap:8px;font-size:16px;font-weight:800;letter-spacing:-.03em}#cf-rg .r-n{flex:none;width:26px;height:26px;border-radius:50%;background:#efe9ff;color:#5b3fd8;display:grid;place-items:center;font-size:12.5px;font-weight:900;letter-spacing:0}#cf-rg .r-t b{flex:1;min-width:0;font-weight:800;word-break:keep-all}' +
    '#cf-rg .r-c{flex:none;padding:4px 9px;border-radius:999px;background:#e8f7ef;color:#0b6b45;font-size:12px;font-weight:800;letter-spacing:-.02em;white-space:nowrap}' +
    '#cf-rg .r-l{display:flex;gap:8px;margin:7px 0 0;font-size:13.5px;line-height:1.45;color:#4d4868;word-break:keep-all}#cf-rg .r-l i{flex:none;font-style:normal;width:58px;color:#6b6585;font-weight:700}' +
    '#cf-rg .r-w{margin:7px 0 0;font-size:12.5px;line-height:1.45;color:#7a4a00;word-break:keep-all}' +
    '#cf-rg .r-g{display:flex;flex-wrap:wrap;gap:7px;margin:10px 0 0}#cf-rg .r-g button{border:1.5px solid #b9a6f5;background:#faf8ff;color:#4c1d95;border-radius:999px;min-height:40px;padding:6px 14px;font:inherit;font-size:13.5px;font-weight:800;letter-spacing:-.03em;cursor:pointer;touch-action:manipulation}#cf-rg .r-g button:active{background:#e9e2ff}#cf-rg button:focus-visible{outline:3px solid rgba(47,91,255,.5);outline-offset:1px}';
  /* v879 송금을 숨기면 말로열기 목록과 홈 'AI에게 시키기'의 송금 칸, 내 연락처의 [계좌 추가](v880)도 같이 숨긴다 (HIDE 에서 지우면 모두 다시 보임). 입력칸에 쓰거나 말하는 송금은 그대로 된다 */
  if (HIDE['송금']) {
    css.textContent += '#cf-fn-list .fn-it[data-cf-book="pay"],.v17-t[data-v17="life:송금"],#cf-book-ov #bk-addacc{display:none!important}' +
      /* v881 [고치기] 창의 은행·계좌 칸도 — 예전에 저장한 계좌가 있는 사람만 보인다 (보고 지울 수 있게) */
      '#cf-book-ov .bk-box:has(#bk-a[value=""]) :is(#bk-a,#bk-b,label:has(+ #bk-a),label:has(+ #bk-b)){display:none!important}';
    var tries = 0, bookT = setInterval(function () {   /* 📒 내 연락처 설명에서도 송금 말을 뺀다 */
      var e = document.querySelector('#cf-fn-list .fn-it[data-cf-book="1"] .fn-say');
      if (e && e.textContent.indexOf('송금') >= 0) e.textContent = '📒 전화·문자에 쓰는 이름·번호';
      if (e || ++tries > 40) clearInterval(bookT);
    }, 250);
    /* v881 메뉴의 '내 연락처 (전화·문자·송금)' — 메뉴는 열 때마다 새로 그려지므로 누른 뒤에 고친다 */
    var menu = function () {
      var l = document.querySelectorAll('.sb-f[data-cf-book="1"] span');
      for (var i = 0; i < l.length; i++) if (l[i].textContent.indexOf('전화·문자·송금') >= 0) l[i].textContent = l[i].textContent.replace('전화·문자·송금', '전화·문자');
    };
    document.addEventListener('click', function () { setTimeout(menu, 0); setTimeout(menu, 350); }, true);
  }
  (document.head || document.documentElement).appendChild(css);

  function close() { if (w && w.classList.contains('on')) { w.classList.remove('on'); try { if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); } catch (e) {} } }
  function put(t) {
    var b = document.querySelector('textarea[placeholder*="시켜만"]'); if (!b) return;
    var d = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value'); d.set.call(b, t); b.dispatchEvent(new Event('input', { bubbles: true }));
    try { b.scrollIntoView({ block: 'center' }); b.focus(); } catch (e) {}
  }
  function act(k, v) {
    lastFocus = null; close();
    if (k === 'run') { if (window.cfTry && window.cfTry.run) window.cfTry.run(v); else put(v); }
    else if (k === 'transit') { if (window.cfTransit) window.cfTransit.open(''); }
    else if (k === 'put') put(v);
    else if (k === 'ask') { put(v); try { document.querySelector('textarea[placeholder*="시켜만"]').setSelectionRange(0, 0); } catch (e) {} }
    else if (k === 'life') { try { if (window.cfV16) window.cfV16.life(v); } catch (e) {} }
    else if (k === 'page') { if (!(window.cfPageOpen && window.cfPageOpen(v))) location.href = v; }
  }
  function draw() {
    var K = kr(), h = '<p class="r-lead">보라색 단추를 누르면 바로 실행돼요. 홈 입력칸에 말하거나 써도 똑같아요.</p>';
    L.forEach(function (x, i) {
      var B = x[5].filter(function (a) { return a[1] !== 'transit' || (K && window.cfTransit); });   /* v866 한국만 */
      h += '<section class="r-it" data-n="' + i + '"><div class="r-t"><span class="r-n">' + (i + 1) + '</span><span aria-hidden="true">' + x[0] + '</span><b>' + esc(x[1]) + '</b><span class="r-c">' + esc(x[4]) + '</span></div>' +
        '<div class="r-l"><i>🇰🇷 한국</i><span>' + esc(x[2]) + '</span></div><div class="r-l"><i>🌍 해외</i><span>' + esc(x[3]) + '</span></div>' + (x[6] ? '<p class="r-w">' + esc(x[6]) + '</p>' : '') +
        '<div class="r-g">' + B.map(function (a) { var t = !K && a[3] ? a[3] : a[0]; return '<button type="button" data-k="' + a[1] + '" data-v="' + esc(a[2] || t) + '">' + esc(t) + '</button>'; }).join('') + '</div></section>';
    });
    w.querySelector('.rg-b').innerHTML = h; w.querySelector('.rg-b').scrollTop = 0;
  }
  function open(at) {
    if (!w || !w.isConnected) {
      var o = document.getElementById('cf-rg'); if (o) o.parentNode.removeChild(o);   /* 전 창이 먼저 만들어졌으면 바꾼다 */
      w = document.createElement('div'); w.id = 'cf-rg'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', '실행 비서');
      w.innerHTML = '<div class="rg-bg" data-x="1"></div><div class="rg-p"><div class="rg-top"><div class="rg-h"><b>⚡ 실행 비서</b><button type="button" class="rg-x" data-x="1" aria-label="닫기">✕</button></div>' +
        '<div class="cf-xtabs" role="tablist"><button type="button" class="on" role="tab" aria-selected="true">🌍 ' + TITLE + '</button><button type="button" role="tab" aria-selected="false" data-voice="1">🎤 말로실행</button></div></div><div class="rg-b"></div></div>';
      document.body.appendChild(w);
      w.addEventListener('click', function (e) {
        var t = e.target.closest && e.target.closest('[data-x],[data-voice],[data-k]'); if (!t) return;
        if (t.hasAttribute('data-x')) close();
        else if (t.hasAttribute('data-voice')) { close(); if (window.cfVoiceOpen) window.cfVoiceOpen(); }
        else act(t.getAttribute('data-k'), t.getAttribute('data-v'));
      });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    }
    lastFocus = document.activeElement; draw(); w.classList.add('on');
    try { w.querySelector('.rg-x').focus({ preventScroll: true }); } catch (e) {}
    var c = typeof at === 'number' ? w.querySelector('.r-it[data-n="' + at + '"]') : null;
    if (c) { var bd = w.querySelector('.rg-b'); bd.scrollTop = c.offsetTop - bd.offsetTop - 10; c.classList.add('r-on'); }
  }
  /* 🎤 말로실행 창의 첫 탭 이름도 같게 */
  function hookVoice() {
    var f = window.cfVoiceOpen; if (typeof f !== 'function' || f.__r21) return;
    var g = function () { var r = f.apply(this, arguments), b = document.querySelector('#cf-vs [data-rgt]'); if (b) b.textContent = '🌍 ' + TITLE; return r; };
    g.__r21 = 1; window.cfVoiceOpen = g;
  }
  /* v878 입력칸 아래 줄이 쓰는 목록 (번호 순서 그대로) */
  function chips() { return L.map(function (x, i) { var c = x[7]; return { n: i, i: x[0], t: c[0], k: c[1] === 'transit' && !(kr() && window.cfTransit) ? 'card' : c[1], v: c[2] || '' }; }); }
  function tap(c) { if (c.k === 'card') open(c.n); else act(c.k, c.v); }
  window.cfRun21 = { open: function () { open(); }, close: close, chips: chips, tap: tap, title: TITLE };
  window.cfRunGuide = function () { open(); }; hookVoice();
})();
