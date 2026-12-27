/* coverfo 🚇 지하철·버스 길찾기 (한국) — public/cf-transit.js (v866)
   · "지하철로 강남역 가는 법" · "버스로 서울역 가줘" · "대중교통으로 잠실에서 홍대까지" · "지하철 길찾기" → 자동차 내비가 아니라 카카오맵의 대중교통 길찾기
   · 여는 곳: 카카오맵 공식 URL Scheme  kakaomap://route?ep=위도,경도&by=publictransit  (앱이 없으면 카카오맵 웹의 같은 주소)
     출발지를 비워 두면 카카오맵이 현재 위치로 잡는다 — coverfo 는 위치를 받지도 넘기지도 않는다
   · 도착지 이름 → 좌표는 길안내와 같은 /api/geo (카카오 장소 검색). 결과는 저장하지 않는다. 노선·시간·요금은 카카오맵이 보여 준다
   · 이용자가 붙인 이름("집" · "회사")은 길안내와 같은 목록(cf_navi_places)에서 찾는다
   · 한국 밖은 전과 같이 Google Maps 대중교통(cf-quick.js transit) · 개인정보가 든 말은 cf-quick.js 가 먼저 막는다 */
(function () {
  'use strict';
  if (window.cfTransit) return;
  var E = encodeURIComponent, w = null, seq = 0;
  var ASK = /^\s*(지하철|전철|버스|대중\s*교통)(\s*(이나|·|,|과|와|하고)\s*(지하철|버스))?\s*(으로|로)?\s*(길\s*찾기|길\s*안내|가는\s*(길|법|방법)|경로)\s*(좀)?\s*(알려\s*(줘|주세요)?|찾아\s*(줘|주세요)?|해\s*(줘|주세요)?|보여\s*(줘|주세요)?)?\s*[.!?~]*\s*$/;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function Q() { return window.cfQuick || {}; }
  function kr() { try { var c = Q().country(); return !c || c === 'KR'; } catch (e) { return true; } }
  function droid() { return /Android/i.test(navigator.userAgent || ''); }
  function phone() { return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || ''); }

  /* 이 말이 지하철·버스 길찾기인가 → {to, from} · 아니면 null (도착지가 없으면 to 가 빈 글자) */
  function want(text) {
    var t = String(text || '').trim(); if (!t || t.length > 80 || !kr()) return null;
    if (ASK.test(t)) return { to: '', from: '' };
    try {
      if (!Q().isTransit || !Q().isTransit(t)) return null;
      var k = Q().classify(t); if (k && k.kind !== 'navi') return null;   /* 버스 예매 · 정류장 찾기 등은 그대로 */
      var b = Q().build({ kind: 'navi', q: t }, 'KR'); if (b && b.none) return null;   /* 개인정보 안내는 원래 화면이 */
      return Q().transitWhere(t);
    } catch (e) { return null; }
  }
  function nick(q) {
    try { var n = q.replace(/\s+/g, '').toLowerCase(), L = JSON.parse(localStorage.getItem('cf_navi_places') || '[]'); for (var i = 0; i < L.length; i++) if (L[i] && L[i].al && L[i].q && String(L[i].al).replace(/\s+/g, '').toLowerCase() === n) return L[i].q; } catch (e) {}
    return q;
  }
  function geo(q) { return fetch('/api/geo?q=' + E(nick(q)), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { return j && j.ok && isFinite(j.lat) && isFinite(j.lng) ? j : null; })['catch'](function () { return null; }); }
  function url(to, from) {
    var p = 'route?' + (from ? 'sp=' + from.lat + ',' + from.lng + '&' : '') + 'ep=' + to.lat + ',' + to.lng + '&by=publictransit', web = 'http://m.map.kakao.com/scheme/' + p;
    if (droid()) return 'intent://' + p + '#Intent;scheme=kakaomap;package=net.daum.android.map;S.browser_fallback_url=' + E(web) + ';end';
    if (phone()) return web;
    /* PC: 이동수단까지 정하는 공식 주소는 출발지가 있어야 한다 → 없으면 도착지만 넣어 연다 */
    var nm = function (x) { return E(String(x.name || '').replace(/[,/]/g, ' ')) + ',' + x.lat + ',' + x.lng; };
    return from ? 'https://map.kakao.com/link/by/traffic/' + nm(from) + '/' + nm(to) : 'https://map.kakao.com/link/to/' + nm(to);
  }

  var css = document.createElement('style'); css.id = 'cf-tr-css';
  css.textContent =
    '#cf-tr{position:fixed;inset:0;z-index:2147483000;display:none;color:#1b1630}#cf-tr.on{display:block}html:has(#cf-tr.on),html:has(#cf-tr.on) body{overflow:hidden!important}#cf-tr .t-bg{position:absolute;inset:0;background:rgba(20,16,40,.45)}' +
    '#cf-tr .t-p{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(92vw,440px);max-height:88vh;overflow:auto;box-sizing:border-box;background:#fff;border-radius:22px;padding:16px}' +
    '#cf-tr .t-h{display:flex;align-items:center;justify-content:space-between;font-size:18px}#cf-tr .t-h button{border:0;background:#f3f0ff;color:#1b1630;border-radius:999px;width:42px;height:42px;font-size:16px;cursor:pointer}' +
    '#cf-tr label{display:block;margin:12px 2px 6px;font-size:13.5px;font-weight:800;color:#4b36b8}#cf-tr form{display:flex;gap:8px}#cf-tr input{flex:1;min-width:0;height:48px;box-sizing:border-box;border:1.5px solid #d9d0f7;border-radius:14px;padding:0 12px;font:inherit;font-size:16px;color:#1b1630;background:#fff}' +
    '#cf-tr .t-s{flex:none;border:0;border-radius:14px;padding:0 16px;background:#6c4dff;color:#fff;font:inherit;font-size:15px;font-weight:800;cursor:pointer}' +
    '#cf-tr .t-r{margin:12px 2px 0;font-size:14.5px;line-height:1.5;color:#4d4868;word-break:keep-all}#cf-tr .t-r b{font-size:19px;color:#1b1630}' +
    '#cf-tr .t-go{display:block;margin:12px 0 0;padding:15px 12px;border-radius:16px;background:#fee500;color:#191600;text-align:center;text-decoration:none;font-size:16px;font-weight:900}#cf-tr .t-n{margin:10px 2px 0;font-size:12.5px;line-height:1.5;color:#6b6585;word-break:keep-all}#cf-tr :focus-visible{outline:3px solid rgba(47,91,255,.5);outline-offset:1px}';
  (document.head || document.documentElement).appendChild(css);

  function close() { seq++; if (w) w.classList.remove('on'); }
  function show() {
    if (!w || !w.isConnected) {
      w = document.createElement('div'); w.id = 'cf-tr'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', '지하철·버스 길찾기');
      w.innerHTML = '<div class="t-bg" data-x="1"></div><div class="t-p"><div class="t-h"><b>🚇 지하철·버스 길찾기</b><button type="button" data-x="1" aria-label="닫기">✕</button></div>' +
        '<label for="cf-tr-q">어디로 가세요?</label><form action="#"><input id="cf-tr-q" maxlength="60" autocomplete="off" enterkeyhint="search" placeholder="예) 강남역"><button type="submit" class="t-s">찾기</button></form>' +
        '<div class="t-r" role="status"></div><p class="t-n">노선·시간·요금은 카카오맵이 보여 줘요. 출발지는 카카오맵이 현재 위치로 잡아요.</p></div>';
      document.body.appendChild(w);
      w.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-x]')) close(); });
      w.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); var v = w.querySelector('input').value.trim(); if (v) { try { w.querySelector('input').blur(); } catch (x) {} go(v, ''); } });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && w.classList.contains('on')) close(); });
    }
    w.classList.add('on');
  }
  function msg(h) { w.querySelector('.t-r').innerHTML = h; }
  function go(to, from) {
    var my = ++seq; show(); w.querySelector('input').value = to; msg('📍 위치 확인 중…');
    Promise.all([geo(to), from ? geo(from) : null]).then(function (r) {
      if (my !== seq) return;
      if (!r[0] || (from && !r[1])) { msg('‘' + esc(!r[0] ? to : from) + '’ 위치를 찾지 못했어요. 역이나 건물 이름으로 다시 써 주세요.'); return; }
      var u = url(r[0], r[1]);
      msg((from ? esc(r[1].name || from) : '현재 위치') + ' → <b data-cf-noui="1">' + esc(r[0].name || to) + '</b>' + (r[0].addr ? '<br>📍 ' + esc(r[0].addr) : '') + '<a class="t-go" href="' + esc(u) + '">🚇 카카오맵에서 지하철·버스 보기</a>');
      if (phone()) try { location.href = u; } catch (e) {}   /* 폰이 막으면 노란 단추를 누르면 된다 */
    });
  }
  /* 도착지를 알면 바로, 모르면 물어보는 창 */
  function open(to, from) {
    if (to) { go(to, from || ''); return; }
    seq++; show(); w.querySelector('input').value = ''; msg(''); setTimeout(function () { try { w.querySelector('input').focus(); } catch (e) {} }, 60);
  }
  function hook() {
    var f = window.cfPaHome; if (typeof f !== 'function' || f.__tr) return !!f;
    var g = function (t) { var r = want(t); if (r) { open(r.to, r.from); return true; } return f.apply(this, arguments); };
    g.__tr = 1; window.cfPaHome = g; return true;
  }
  window.cfTransit = { open: open, close: close, want: want };
  if (!hook()) { var n = 0, iv = setInterval(function () { if (hook() || ++n > 60) clearInterval(iv); }, 250); }
})();
