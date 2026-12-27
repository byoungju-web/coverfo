/* coverfo 소리 정리 — public/cf-sori-tidy.js (v859)
   ① 화면 오른쪽 아래에 떠서 글을 가리던 [🎙 말로 다음 화면] 단추를 감춘다 → 소리 창 안에 안내 글로 보여 준다.
   ② 떠 있는 소리 아이콘(#cf-live-fab)을 누르면 대화를 끝내고 들어간다 (끌어서 옮기기는 그대로).
   ③ 웹: 30초 동안 아무 말이 없으면 스스로 끝내고 들어간다. 소리가 말하거나 일을 하는 중에는 세지 않는다.
      소리 앱은 앱이 직접 30초를 센다(SoriService OFF_MS) → 여기서는 세지 않는다.
   ④ 소리 앱: "소리야" 하고 부르면 다시 나오기 켜기·끄기 (앱이 v2 로 알려 줄 때만 보임).
   홈 화면 코드는 바꾸지 않고, 홈에 이미 있는 단추(#cf-live-go = 대화 끝내기)를 대신 누른다. */
(function () {
  'use strict';
  if (window.cfSoriTidy) return;
  var QUIET = 30000, BUSY_MAX = 180000;
  function $(id) { return document.getElementById(id); }
  function has(el, c) { return !!(el && el.classList.contains(c)); }

  var css = document.createElement('style'); css.id = 'cf-sori-tidy-css';
  css.textContent =
    '.cf-nextvoice-off{display:none!important}' +
    '#cf-live-fab.idle,#cf-live-fab.cf-in{display:none!important}' +
    '#cf-sori-guide{margin:10px 0 0;padding:11px 13px;border-radius:14px;background:#fff8e8;color:#4a3a12;font-size:13.5px;line-height:1.6;text-align:left}' +
    '#cf-sori-guide p{margin:0 0 3px}#cf-sori-guide p:last-child{margin:0}#cf-sori-guide b{color:#5b2ec6}' +
    '#cf-sori-call{display:flex;align-items:center;gap:10px;width:100%;margin:10px 0 0;padding:12px 13px;border:1.5px solid #e4dcf5;border-radius:14px;background:#fff;color:#1f1b33;font:inherit;font-size:13.5px;line-height:1.45;text-align:left;cursor:pointer}' +
    '#cf-sori-call span{flex:1}#cf-sori-call small{display:block;color:#6b6385;font-size:12px}' +
    '#cf-sori-call i{flex:none;font-style:normal;font-weight:800;padding:5px 11px;border-radius:999px;background:#ece9f5;color:#5e5874}' +
    '#cf-sori-call.on i{background:#5b2ec6;color:#fff}';
  (document.head || document.documentElement).appendChild(css);

  /* ── 앱 ── */
  function app() { return window.CoverfoApp || null; }
  function wake() { try { var a = app(); if (!a || !a.wakeState) return null; var j = JSON.parse(a.wakeState() || '{}'); return j && j.v2 && !j.store ? j : null; } catch (e) { return null; } }
  function token() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf('sb-') === 0 && k.indexOf('-auth-token') > 0) {
          var v = JSON.parse(localStorage.getItem(k) || 'null'), s = v && (v.access_token ? v : v.currentSession);
          if (s && s.access_token) return s.access_token;
        }
      }
    } catch (e) {}
    return '';
  }

  /* ① [말로 다음 화면] 단추 감추기 — 글자가 꼭 이것뿐인 단추만 */
  function hideNext() {
    var l = document.querySelectorAll('button:not(.cf-nextvoice-off),a:not(.cf-nextvoice-off),[role="button"]:not(.cf-nextvoice-off)');
    for (var i = 0; i < l.length; i++) {
      var t = l[i].textContent; if (!t || t.length > 40 || t.indexOf('다음') < 0) continue;
      if (t.replace(/[^가-힣]/g, '') === '말로다음화면') l[i].classList.add('cf-nextvoice-off');
    }
  }

  /* v875 안내 글은 소리 창 맨 아래(설명 글 바로 위)로 — 대화 기록과 빨간 [대화 끝내기]가 한 화면에 보이게 */
  function down(ov, go, g) {
    var n = ov.querySelector('.lv-note'), box = go.parentNode; if (n && !box.contains(n)) n = null;
    if (n) { if (n.previousElementSibling !== g) n.parentNode.insertBefore(g, n); } else if (box.lastElementChild !== g) box.appendChild(g);
  }
  /* 소리 창 안내 */
  function name() { var w = wake(); return (w && w.name) || '소리야'; }
  function guide() {
    var ov = $('cf-live'), go = $('cf-live-go'); if (!ov || !go || !go.parentNode) return;
    var g = $('cf-sori-guide');
    if (!g) { g = document.createElement('div'); g.id = 'cf-sori-guide'; }
    down(ov, go, g);
    var w = wake(), back = w && w.on ? '"' + name() + '" 하고 부르거나 소리 단추를 누르면' : '소리 단추를 누르면';
    var key = back;
    if (g.getAttribute('data-k') !== key) {
      g.setAttribute('data-k', key); g.textContent = '';
      [['🎙 말로 다음 화면', ' — 화면을 보다가 그대로 말하면 다음 화면이 열려요. 예) "부산 날씨 알려줘" → "근처 약국 찾아줘"'],
       ['👆 소리 아이콘을 누르면', ' 꺼지고 들어가요. 30초 동안 말이 없어도 들어가요'],
       ['🔄 다시 부르기', ' — ' + back + ' 다시 나와요']].forEach(function (r) {
        var p = document.createElement('p'), b = document.createElement('b'); b.textContent = r[0]; p.appendChild(b); p.appendChild(document.createTextNode(r[1])); g.appendChild(p);
      });
    }
    /* ④ 이름 부르기 켜기·끄기 */
    var c = $('cf-sori-call');
    if (!w) { if (c) c.parentNode.removeChild(c); }
    else {
      if (!c) {
        c = document.createElement('button'); c.type = 'button'; c.id = 'cf-sori-call';
        c.innerHTML = '<span><b></b><small></small></span><i></i>';
        c.addEventListener('click', function () {
          var n = wake(); if (!n) return;
          try { app().wakeSet(JSON.stringify({ on: !n.on, name: '', token: token(), v: 2 })); } catch (e) {}
          setTimeout(guide, 500);
        });
        go.parentNode.insertBefore(c, go.nextSibling);   /* v875 켜기·끄기는 빨간 [대화 끝내기] 바로 아래 */
      }
      c.classList.toggle('on', !!w.on); c.setAttribute('aria-pressed', w.on ? 'true' : 'false');
      set(c.querySelector('b'), '🔔 "' + name() + '" 하고 부르면 다시 나오기');
      set(c.querySelector('small'), 'coverfo 화면이 보일 때만 들어요 · 부르면 대화가 시작돼 크레딧이 들어요');
      set(c.querySelector('i'), w.on ? '켜짐' : '꺼짐');
    }
    /* 예전 설명 글을 지금 동작에 맞게 */
    var tw = document.createTreeWalker(ov, NodeFilter.SHOW_TEXT), n, x;
    while ((n = tw.nextNode())) {
      if (g.contains(n) || (c && c.contains(n)) || inLog(n)) continue;
      x = n.nodeValue;
      if (x.indexOf('누르면 대화가 보여요') >= 0) x = x.replace('누르면 대화가 보여요', '누르면 꺼지고 들어가요');
      if (w && x.indexOf('이름 부르면 시작 · 꺼짐') >= 0) x = x.replace('이름 부르면 시작 · 꺼짐', '이름 부르면 시작 · 위에서 켜고 꺼요');
      if (w && x.indexOf('잘못 반응할 때가 많아 껐어요') >= 0) x = x.replace('잘못 반응할 때가 많아 껐어요', '잘못 반응할 수 있어 처음에는 꺼 두었어요');
      if (x !== n.nodeValue) n.nodeValue = x;
    }
    var f = $('cf-live-fab');
    if (f && f.title !== '누르면 끝내고 들어가기 · 끌어서 옮기기') { f.title = '누르면 끝내고 들어가기 · 끌어서 옮기기'; f.setAttribute('aria-label', '소리 대화 끝내기'); }
  }
  function set(el, t) { if (el && el.textContent !== t) el.textContent = t; }
  function inLog(n) { var a = $('cf-live-log'), b = $('cf-live-list'); return !!((a && a.contains(n)) || (b && b.contains(n))); }

  /* ── 끝내기 ── */
  var wantEnd = 0;
  function live() { return has($('cf-live-go'), 'end'); }
  function end() {
    var f = $('cf-live-fab'); if (f) f.classList.add('cf-in');
    if (live()) { wantEnd = 0; $('cf-live-go').click(); }
    else wantEnd = Date.now() + 15000;            /* 아직 연결하는 중 → 연결되면 바로 끝낸다 */
    setTimeout(function () { try { var a = app(); if (a && a.isRunning && a.isRunning()) a.stopSori(); } catch (e) {} }, 700);
  }

  /* ② 떠 있는 아이콘 누르기 = 끝내기 (8px 넘게 끌면 옮기기) */
  var pd = null;
  function onFab(e) { var f = $('cf-live-fab'); return !!(f && e.target && f.contains(e.target)); }
  window.addEventListener('pointerdown', function (e) { pd = onFab(e) ? { x: e.clientX, y: e.clientY, m: false } : null; }, true);
  window.addEventListener('pointermove', function (e) { if (pd && Math.abs(e.clientX - pd.x) + Math.abs(e.clientY - pd.y) >= 8) pd.m = true; }, true);
  window.addEventListener('pointercancel', function (e) { if (e.isTrusted) pd = null; }, true);
  window.addEventListener('pointerup', function (e) {
    if (!pd || !onFab(e)) { pd = null; return; }
    var m = pd.m; pd = null; if (m) return;
    e.stopImmediatePropagation(); e.preventDefault();
    try { $('cf-live-fab').dispatchEvent(new PointerEvent('pointercancel', { pointerId: e.pointerId })); } catch (x) {}   /* 홈의 끌기 상태 풀기 */
    noClick = Date.now(); at = { x: e.clientX, y: e.clientY }; end();
  }, true);
  var noClick = 0, at = null;
  /* v874 아이콘이 먼저 들어가면 폰이 '누름'을 그 밑의 카드(포도야 비서 등)로 보내서 다른 화면이 열렸다 → 같은 자리의 누름을 막는다 */
  window.addEventListener('click', function (e) { if (Date.now() - noClick < 600 && (onFab(e) || (e.isTrusted && at && Math.abs(e.clientX - at.x) + Math.abs(e.clientY - at.y) < 24))) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);

  /* ③ 30초 */
  var last = Date.now(), lastSt = '', was = false;
  function touch() { last = Date.now(); }
  function tick() {
    var ov = $('cf-live'), f = $('cf-live-fab'); if (!ov) return;
    var on = live();
    if (on && wantEnd) { if (Date.now() < wantEnd) { end(); return; } wantEnd = 0; }
    if (on && !was) { touch(); if (f) f.classList.remove('cf-in'); }
    was = on;
    if (has(ov, 'on')) guide();
    if (!on || app()) return;
    var st = ($('cf-live-st') || {}).textContent || '';
    if (st !== lastSt) { lastSt = st; touch(); }
    if (has(ov, 'speak') || has(f, 'speak')) { touch(); return; }
    var busy = /중(…|\.{2,}|\s*$|이에요|입니다)/.test(st);
    if (Date.now() - last >= (busy ? BUSY_MAX : QUIET)) { end(); setTimeout(function () { if (has(ov, 'on') && !live()) { var x = $('cf-live-x'); if (x) x.click(); } }, 800); }
  }

  var t = 0;
  function soon() { if (t) return; t = setTimeout(function () { t = 0; hideNext(); }, 60); }
  function start() {
    hideNext(); guide();
    try { new MutationObserver(soon).observe(document.body, { childList: true, subtree: true, characterData: true }); } catch (e) {}
    var lg = $('cf-live-log'); if (lg) try { var lt = ''; new MutationObserver(function () { var x = lg.textContent.replace(/[\d.:]+/g, ''); if (x !== lt) { lt = x; touch(); } }).observe(lg, { childList: true, subtree: true, characterData: true }); } catch (e) {}
    var ov = $('cf-live'); if (ov) try { new MutationObserver(function () { if (has(ov, 'on')) guide(); }).observe(ov, { attributes: true, attributeFilter: ['class'] }); } catch (e) {}
    /* 소리 단추로 새로 시작하면 감춘 표시와 끝내기 예약을 푼다 */
    document.addEventListener('click', function (e) { var b = e.target && e.target.closest ? e.target.closest('#cf-live-btn,#cf-live-go') : null; if (b && e.isTrusted) { wantEnd = 0; touch(); var f = $('cf-live-fab'); if (f) f.classList.remove('cf-in'); } }, true);
    setInterval(tick, 1000);
  }
  window.cfSoriTidy = { end: end };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
