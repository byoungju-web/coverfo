/* coverfo 입력칸 아래 '눌러 보는 예시' 한 줄 — public/cf-try.js (v861)
   · 자리: 홈 입력칸과 말로열기 줄 사이 (#cf-talk .tk-card 안, .tk-head 바로 위)
   · 예시 3개씩 2.5초마다 바뀐다 · 누르고 있는 동안 · 다른 창이 떠 있거나 화면이 안 보일 때는 멈춘다
   · 누르면 그 말을 홈 입력칸에 쓰고 Enter 를 친 것과 같은 길로 실행 (빠른 실행 · 크레딧 없는 것만)
   · 지금 있는 나라에서 열 수 없는 것(그 나라 기차 없음 등)은 빼고 보여 준다
   · 돈·전화가 걸린 것(송금 · AI 전화 · 전화 · 긴급 SOS)은 실수로 눌리지 않게 넣지 않는다
   · [전체 ›] = ⚡ 실행 비서 창의 '기능 21가지' (v865 · cf-run.js 가 없으면 말로열기 창) */
(function () {
  'use strict';
  if (window.cfTry) return;
  var EVERY = 2500, SETTLE = 250;
  /* 그림 · 보이는 말 · 실행하는 말 */
  var ALL = [
    ['🚻', '화장실 찾아줘', '화장실 찾아줘'], ['🚕', '공항 가는 택시', '공항 가는 택시'], ['🌤', '오늘 날씨', '오늘 날씨'],
    ['🏧', 'ATM 찾아줘', 'ATM 찾아줘'], ['🍽', '근처 맛집', '근처 맛집'], ['🚄', '기차 예매', '기차 예매'],
    ['⛽', '주유소 찾아줘', '주유소 찾아줘'], ['🎟', '입장권 예약', '입장권 예약'], ['🎵', '신나는 노래', '신나는 노래 재생'],
    ['💱', '환전소 찾아줘', '환전소 찾아줘'], ['🏨', '숙소 예약', '숙소 예약'], ['🚌', '버스 예매', '버스 예매'],
    ['🅿️', '주차장 찾아줘', '주차장 찾아줘'], ['✈️', '항공권 예약', '항공권 예약'], ['🛵', '치킨 배달', '치킨 배달 주문'],
    ['🛒', '운동화 최저가', '운동화 최저가'], ['🚗', '렌터카 예약', '렌터카 예약'], ['💊', '근처 약국', '근처 약국']
  ];
  function q(s, r) { return (r || document).querySelector(s); }
  function box() { return q('.v4-inwrap textarea[placeholder*="시켜만"]') || q('textarea[placeholder*="시켜만"]'); }
  function country() { try { return window.cfQuick.country(); } catch (e) { return ''; } }
  function usable(t) {
    try {
      if (window.cfStepWant && window.cfStepWant(t)) return false;
      var k = window.cfQuick.classify(t); if (!k) return false;
      var b = window.cfQuick.build(k, country()); return !!(b && b.u && !b.none);
    } catch (e) { return false; }
  }

  var css = document.createElement('style'); css.id = 'cf-try-css';
  css.textContent =
    '#cf-talk #cf-try{display:flex!important;align-items:center;gap:var(--ty-g,6px);width:100%;box-sizing:border-box;height:34px;margin:10px 0 12px;padding:0;overflow:hidden}' +
    '#cf-talk #cf-try .ty-g{display:flex;gap:var(--ty-g,6px);min-width:0;flex:1 1 auto;animation:cfTryIn .22s ease-out}#cf-talk #cf-try .ty-g[hidden]{display:none!important}' +
    '#cf-talk #cf-try button{all:unset;box-sizing:border-box;-webkit-tap-highlight-color:transparent;cursor:pointer;font-family:inherit;touch-action:manipulation}' +
    '#cf-talk #cf-try .ty-b{display:flex;align-items:center;gap:3px;min-width:0;flex:0 1 auto;height:32px;padding:0 var(--ty-p,9px);border-radius:999px;background:#fff;border:1px solid #d9d0f7;color:#2a2340;font-size:var(--ty-f,12.5px);font-weight:600;letter-spacing:-.03em;white-space:nowrap}' +
    '#cf-talk #cf-try .ty-b i{flex:none;font-style:normal}#cf-talk #cf-try .ty-b span{min-width:0;overflow:hidden;text-overflow:ellipsis}' +
    '#cf-talk #cf-try .ty-b:active{background:#efe9ff}#cf-talk #cf-try button:focus-visible{outline:2px solid #6d3df0;outline-offset:-2px}' +
    '#cf-talk #cf-try .ty-all{flex:none;height:32px;line-height:32px;padding:0 2px;color:#5b2ec6;font-size:var(--ty-f,12.5px);font-weight:800;letter-spacing:-.03em;white-space:nowrap}' +
    '@media(min-width:700px){#cf-talk #cf-try .ty-b,#cf-talk #cf-try .ty-all{font-size:14px}#cf-talk #cf-try .ty-b{padding:0 13px}#cf-talk #cf-try .ty-g{flex:0 1 auto}}' +
    '@keyframes cfTryIn{from{opacity:0}to{opacity:1}}@media(prefers-reduced-motion:reduce){#cf-talk #cf-try .ty-g{animation:none}}';
  (document.head || document.documentElement).appendChild(css);

  var row = null, groups = [], cur = 0, at = 0, changed = 0, holding = false, forC = null, downBtn = null;

  function build() {
    var c = country(), L = ALL.filter(function (x) { return usable(x[2]); });
    forC = c;
    if (L.length < 3) return false;
    while (L.length % 3) L.push(L[L.length % 3]);   /* 마지막 묶음도 3개로 */
    row.textContent = ''; groups = []; cur = 0;
    for (var i = 0; i < L.length; i += 3) {
      var g = document.createElement('div'); g.className = 'ty-g'; g.hidden = i > 0;
      for (var j = i; j < i + 3; j++) {
        var b = document.createElement('button'), ic = document.createElement('i'), s = document.createElement('span');
        b.type = 'button'; b.className = 'ty-b'; b.setAttribute('data-say', L[j][2]); ic.textContent = L[j][0]; ic.setAttribute('aria-hidden', 'true'); s.textContent = L[j][1];
        b.appendChild(ic); b.appendChild(s); g.appendChild(b);
      }
      groups.push(g); row.appendChild(g);
    }
    var a = document.createElement('button'); a.type = 'button'; a.className = 'ty-all'; a.textContent = '전체 ›'; a.setAttribute('aria-label', '기능 21가지 전체 보기'); row.appendChild(a);
    at = Date.now(); changed = 0;
    return true;
  }
  /* 좁은 폰 · 긴 번역에서도 글자가 잘리지 않게 여섯 묶음 모두 들어가는 크기로 줄인다 (묶음마다 크기가 달라지지 않게 한 번에) */
  var STEP = [[12.5, 9, 6], [12.5, 7, 5], [12, 6, 5], [11.5, 6, 4], [11, 5, 4], [10.5, 4, 3]], step = 0, fitW = 0;
  function size(n) { step = n; row.style.setProperty('--ty-f', STEP[n][0] + 'px'); row.style.setProperty('--ty-p', STEP[n][1] + 'px'); row.style.setProperty('--ty-g', STEP[n][2] + 'px'); }
  function cut(g) { var l = g.querySelectorAll('span'); for (var i = 0; i < l.length; i++) if (l[i].scrollWidth > l[i].clientWidth) return true; return false; }
  function fit() {
    if (!row.isConnected || !row.clientWidth) return;
    fitW = row.clientWidth; size(0);
    groups.forEach(function (g, i) { if (i !== cur) groups[cur].hidden = true; g.hidden = false; while (step < STEP.length - 1 && cut(g)) size(step + 1); g.hidden = true; });
    groups[cur].hidden = false;
  }
  function show(n) { groups[cur].hidden = true; cur = n % groups.length; groups[cur].hidden = false; while (step < STEP.length - 1 && cut(groups[cur])) size(step + 1); at = changed = Date.now(); }

  /* 홈 입력칸에 쓰고 Enter — 사람이 친 것과 같은 길. 쓰던 글이 있으면 되돌려 놓는다 */
  function put(b, t) { try { Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(b, t); } catch (e) { b.value = t; } b.dispatchEvent(new Event('input', { bubbles: true })); }
  var busy = 0;
  function run(t) {
    var b = box(); if (!b || Date.now() - busy < 800) return; busy = Date.now();
    var old = b.value, im = b.getAttribute('inputmode');
    b.setAttribute('inputmode', 'none');   /* 자판이 올라오지 않게 */
    put(b, t);
    try { b.focus({ preventScroll: true }); } catch (e) {}
    b.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true }));
    try { b.blur(); } catch (e) {}
    setTimeout(function () { if (im == null) b.removeAttribute('inputmode'); else b.setAttribute('inputmode', im); if (b.value === t) put(b, old === t ? '' : old); }, 700);
  }
  function openAll() {
    if (window.cfRun21) { window.cfRun21.open(); return; }   /* v865 ⚡ 실행 비서의 '기능 21가지' (cf-run.js) */
    if (typeof window.cfFnOpen === 'function') { window.cfFnOpen(); return; }
    var k = q('#cf-talk .tk-head .tk-kinds'); if (k) k.click();
  }

  function make() {
    row = document.createElement('div'); row.id = 'cf-try'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', '눌러 보는 예시');
    row.addEventListener('pointerdown', function (e) {
      holding = true; var b = e.target.closest ? e.target.closest('.ty-b') : null; downBtn = b;
      /* 막 바뀐 순간(0.25초 안)에 눌렀으면 바뀌기 전에 보고 누른 것으로 본다 */
      if (b && changed && Date.now() - changed < SETTLE) { var p = groups[(cur + groups.length - 1) % groups.length]; downBtn = p.children[Array.prototype.indexOf.call(b.parentNode.children, b)] || b; }
    });
    ['pointerup', 'pointercancel'].forEach(function (n) { window.addEventListener(n, function () { if (holding) { holding = false; at = Date.now(); } }, true); });
    row.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (e.target.closest('.ty-all')) { openAll(); return; }
      var b = e.target.closest('.ty-b'); if (!b) return;
      var d = downBtn && e.detail ? downBtn : b; downBtn = null; at = Date.now(); run(d.getAttribute('data-say'));
    });
  }
  function place() {
    var h = q('#cf-talk .tk-card .tk-head'); if (!h || !box() || !window.cfQuick || !window.cfPaHome) return false;
    if (!row) make();
    if (forC === null || forC !== country()) { if (!build()) { if (row.parentNode) row.parentNode.removeChild(row); return true; } }
    if (groups.length && h.previousElementSibling !== row) h.parentNode.insertBefore(row, h);
    if (groups.length && row.clientWidth !== fitW) fit();
    return true;
  }
  /* 다른 창이 위에 떠 있으면 줄이 가려진다 → 멈춘다 */
  function seen() {
    if (document.hidden || !row || !row.isConnected) return false;
    var r = row.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) return false;
    var e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!(e && (row.contains(e) || e.contains(row)));
  }
  function tick() {
    if (!place() || groups.length < 2) return;
    if (holding || !seen()) { at = Date.now(); return; }
    if (Date.now() - at >= EVERY) show(cur + 1);
  }
  window.cfTry = { run: run };
  function start() { place(); setInterval(tick, 250); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
