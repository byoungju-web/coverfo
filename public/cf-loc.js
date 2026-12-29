/* public/cf-loc.js — coverfo 📍 위치 사용 동의 + 위치 이용 기록 (v838 · v897 위치 기능을 끈 나라)
   © 2026 coverfo All Rights Reserved

   위치기반서비스 이용약관 제4조(이용 전 동의) · 제5조(위치정보 이용·제공사실 확인자료 자동 기록 1년) · 위치정보법 제16조 제2항

   · 이 파일을 넣은 화면에서 navigator.geolocation 으로 위치를 받기 전에, 처음 한 번 "📍 위치 사용 동의" 창을 띄운다.
     [동의하고 내 위치 사용] → 이 기기에 동의 판(VER)을 기억하고, 로그인했으면 서버 동의 기록(cf_consent · kind=location)도 남긴다.
     [취소] → 위치를 쓰지 않는다(화면에는 '권한 거부'와 같은 오류로 알려서, 지역 입력 등 원래 대신 하던 길로 간다).
   · 사람이 누르지 않았는데 저절로 위치를 찾는 경우(예: 홈 날씨 카드)에는 창을 띄우지 않고, 동의 전에는 위치를 쓰지 않는다.
   · 동의한 뒤 위치를 받은 순간 /api/geo-policy {op:"loc_use", svc:화면이름} 를 보낸다 → 누가·어디서·언제만 기록(좌표는 보내지 않음). 같은 화면은 10분에 한 번.
   · 동의 철회: 🛡️ 개인정보 보호 센터 → 📍 위치 정보 (window.cfLocWithdraw)
   · v897 위치 기능을 끈 나라(functions/api/geo-config.js LIMIT 'location' — 우크라이나)에서는 동의 창도 띄우지 않고 위치를 받지 않는다 (서버도 같이 막음: near-world · tour · talk-live)
   · 🆘 SOS(/world/help)·🩺 건강 카드(/health)는 위치를 회사로 보내지 않아(폰에서 지도·문자로만) 이 파일을 넣지 않는다 — 응급 때 창이 막지 않게. */
(function () {
  'use strict';
  if (window.__cfLoc) return;
  window.__cfLoc = 1;
  var G = navigator.geolocation;
  var VER = '2026-12-25', KEY = 'cf_loc_ok', MAPKEY = 'cf_loc_map', CHATKEY = 'cf_loc_chat2';   /* v869 CHATKEY: chat 에서 지역 없이 장소를 물을 때 서버로 보내는 것에 동의 · v870 해외(구글) 안내를 더해 새 이름 */
  /* v897 이 나라에서 위치 기능을 껐는가 — null 아직 모름 · 접속한 나라는 서버(Cloudflare)가 알려 줌. 답은 30분 동안 기억 (cf-consent.js 와 같은 요청 하나를 나눠 씀) */
  var OFF = null, NOMSG = '📍 지금 계신 나라에서는 현재 위치를 쓰지 않아요 · 도시 이름을 적어 주세요';
  try { var c0 = JSON.parse(localStorage.getItem('cf_geo_c') || 'null'); if (c0 && c0.o && Date.now() - c0.t < 18e5) OFF = c0.o.indexOf('location') >= 0; } catch (e) {}
  var geoP = (window.__cfGeo || (window.__cfGeo = fetch('/api/geo-policy', { cache: 'no-store' }).then(function (r) { return r.json(); })['catch'](function () { return null; }))).then(function (g) {
    if (g && g.country) { OFF = (g.off || []).indexOf('location') >= 0; try { localStorage.setItem('cf_geo_c', JSON.stringify({ c: String(g.country), t: Date.now(), o: g.off || [] })); } catch (e) {} } else if (OFF === null) OFF = false;
    if (OFF) here = null;
  });
  function ready(cb) { if (OFF !== null) { cb(); return; } var d = 0, go = function () { if (!d) { d = 1; cb(); } }; geoP.then(go, go); setTimeout(go, 3000); }
  window.cfLocOff = function () { return OFF === true; };
  function ok() { if (OFF) return false; try { return localStorage.getItem(KEY) === VER; } catch (e) { return false; } }
  function token() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf('sb-') === 0 && k.indexOf('-auth-token') > 0) {
          var v = JSON.parse(localStorage.getItem(k) || 'null'), s = v && (v.access_token ? v : v.currentSession);
          if (s && s.access_token && (!s.expires_at || s.expires_at * 1000 > Date.now())) return s.access_token;
        }
      }
    } catch (e) {}
    return '';
  }
  function svc() { var p = (location.pathname || '/').replace(/^\/+|\/+$/g, '').toLowerCase(); return (p || 'home').replace(/[^a-z0-9/_-]/g, '').slice(0, 40) || 'home'; }
  function post(body) {
    try {
      var h = { 'Content-Type': 'application/json' }, t = token();
      if (t) h.Authorization = 'Bearer ' + t;
      return fetch('/api/geo-policy', { method: 'POST', headers: h, body: JSON.stringify(body), keepalive: true }).then(function (r) { return r.json().catch(function () { return {}; }); })['catch'](function () { return {}; });
    } catch (e) { return Promise.resolve({}); }
  }
  /* 사람이 막 눌렀는가 (저절로 찾는 위치에는 창을 띄우지 않음) */
  function active() { try { var u = navigator.userActivation; return u ? !!u.isActive : true; } catch (e) { return true; } }

  /* 동의 철회 — 보호 센터에서 부름 */
  window.cfLocWithdraw = function () {
    here = null; try { localStorage.removeItem(KEY); localStorage.removeItem(MAPKEY); localStorage.removeItem(CHATKEY); localStorage.removeItem('cf_loc_chat'); sessionStorage.removeItem('cf_here_cc'); } catch (e) {}
    try { for (var i = localStorage.length - 1; i >= 0; i--) { var k = localStorage.key(i); if (k && k.indexOf('cf_loc_last_') === 0) localStorage.removeItem(k); } } catch (e) {}
    return token() ? post({ op: 'loc_withdraw' }) : Promise.resolve({ ok: true, local: true });
  };
  window.cfLocConsented = ok;
  /* v869 chat 주변 찾기: 동의했으면 바로, 아니면 물어보고 true/false (사람이 막 누른 때만 창을 띄움) */
  window.cfLocChat = function () {
    var act = active();
    return new Promise(function (res) { ready(function () {
      if (OFF) { if (act) tip(NOMSG, null, 4500); res(false); return; }
      var c = false; try { c = localStorage.getItem(CHATKEY) === VER; } catch (e) {}
      if (ok() && c) { res(true); return; }
      if (!act) { res(false); return; }
      ask(ok() ? 'chat' : false).then(res);
    }); });
  };

  /* ── v856 📍 지금 위치 (window.cfHere) — 동의한 뒤에만 · 이 화면의 메모리에만 두고 저장하지도 서버로 보내지도 않는다 ──
     · area(): 한국이면 기상청 지역 번호(가까운 시·군으로 어림) · 30분 넘은 위치는 쓰지 않음
     · 폰 시간대가 실제 위치와 어긋나면(예: 시간대를 한국으로 고정한 채 해외) 접속 나라(/api/where)로 바로잡는다 */
  var here = null;
  var CITY = { 109: '37.57,126.98 37.46,126.7 37.26,127.03 37.9,126.9 37.27,127.44 36.99,127.11 37.83,127.51 37.49,127.49 37.3,127.64 37.01,127.28 37.97,124.7 37.75,126.49 37.89,127.2 38.1,127.07', 105: '37.88,127.73 37.34,127.92 37.75,128.88 38.2,128.59 37.16,128.99 38.15,127.31 37.38,128.66 37.7,127.89 37.18,128.46 37.45,129.17 38.07,128.17 37.49,127.98', 131: '36.64,127.49 36.99,127.93 37.13,128.19 36.31,127.57 36.17,127.78 36.81,127.79 36.86,127.44 36.98,128.37 36.94,127.69 36.49,127.73', 133: '36.35,127.38 36.48,127.29 36.81,127.11 36.78,126.45 36.33,126.61 36.45,127.12 36.19,127.1 36.89,126.65 36.11,127.49 36.08,126.69 36.28,126.91', 146: '35.82,127.15 35.97,126.74 35.95,126.96 35.42,127.39 35.57,126.86 36.01,127.66 35.44,126.7 35.65,127.52 35.73,126.73', 156: '35.16,126.85 34.81,126.39 34.76,127.66 34.95,127.49 35.28,126.51 34.57,126.6 35.2,127.46 34.68,125.44 35.32,126.99 34.94,127.7 34.61,127.28 34.31,126.76 35.3,126.78', 143: '35.87,128.6 36.02,129.34 35.86,129.22 36.57,128.73 36.12,128.34 36.14,128.11 36.41,128.16 36.81,128.62 36.99,129.4 36.59,128.19 35.65,128.73 35.73,128.26 37.48,130.91 36.42,129.37 36.89,128.73 35.92,128.28 35.97,128.94', 159: '35.18,129.08 35.54,129.31 35.23,128.68 35.18,128.11 34.88,128.62 34.85,128.43 35.69,127.91 35.5,128.75 35.57,128.17 35.52,127.73 35.07,127.75 34.84,127.89 35.34,129.04 35.23,128.89 35.54,128.49', 184: '33.5,126.53 33.25,126.56' };
  var ANAME = { 109: '서울·인천·경기', 105: '강원', 131: '충북', 133: '대전·세종·충남', 146: '전북', 156: '광주·전남', 143: '대구·경북', 159: '부산·울산·경남', 184: '제주' };
  function inKr(a, o) { return a > 33 && a < 38.62 && o > 124.5 && o < 131.9 && !(a > 34 && a < 34.75 && o > 129.15 && o < 129.55) && !(a < 35.2 && o > 129.6) && !(a > 37.7 && o < 126.05 && o > 125.0) && !(a > 37.97 && o < 126.7 && o > 124.95); }   /* 대마도·일본·황해도 빼기 */
  function area() {
    if (!ok() || !here || Date.now() - here.at > 1800000 || !inKr(here.lat, here.lng)) return '';
    var best = '', bd = 1e9; Object.keys(CITY).forEach(function (k) { CITY[k].split(' ').forEach(function (p) { var q = p.split(','), y = q[0] - here.lat, x = (q[1] - here.lng) * 0.8, d = x * x + y * y; if (d < bd) { bd = d; best = k; } }); });
    return best;
  }
  function setHere(pos) {
    try {
      var c = pos && pos.coords; if (!c || !isFinite(c.latitude)) return;
      here = { lat: c.latitude, lng: c.longitude, at: Date.now() };
      var L = window.cfUiLang, sv = sessionStorage.getItem('cf_here_cc'), k = inKr(here.lat, here.lng);
      if (sv && (k ? sv !== 'KR' : sv === 'KR')) { sessionStorage.removeItem('cf_here_cc'); sv = ''; }
      var cc = L && L.country ? L.country() : '';
      if (!cc || sv) return;
      if (k && cc !== 'KR') { sessionStorage.setItem('cf_here_cc', 'KR'); if (L.tell) L.tell(); }
      else if (!k && cc === 'KR') fetch('/api/where', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) { if (j && /^[A-Z]{2}$/.test(j.country || '') && j.country !== 'KR') { sessionStorage.setItem('cf_here_cc', j.country); if (L.tell) L.tell(); } })['catch'](function () {});
    } catch (e) {}
  }
  window.cfHere = { area: area, areaName: function () { return ANAME[area()] || ''; }, country: function () { try { return window.cfUiLang.country() || ''; } catch (e) { return ''; } } };

  if (!G || !G.getCurrentPosition) return;
  var origGet = G.getCurrentPosition.bind(G), origWatch = G.watchPosition ? G.watchPosition.bind(G) : null, origClear = G.clearWatch ? G.clearWatch.bind(G) : null;

  function logUse() {
    var s = svc(), k = 'cf_loc_last_' + s;
    try { var last = +localStorage.getItem(k) || 0; if (Date.now() - last < 600000) return; localStorage.setItem(k, String(Date.now())); } catch (e) {}
    post({ op: 'loc_use', svc: s });
  }
  function deny(err) {
    if (typeof err !== 'function') return;
    setTimeout(function () { try { err({ code: 1, message: '위치 사용에 동의하지 않았어요', PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 }); } catch (e) {} }, 0);
  }
  function wrapOk(cb) { return function (pos) { logUse(); setHere(pos); if (typeof cb === 'function') cb(pos); }; }

  function openDoc() {
    try { if (window.cfDocOpen) { window.cfDocOpen('lbs'); return; } } catch (e) {}
    try { if (window.parent && window.parent !== window && window.parent.cfDocOpen) { window.parent.cfDocOpen('lbs'); return; } } catch (e) {}
    try { window.open('/#lbs', '_blank', 'noopener'); } catch (e) {}
  }

  var asking = null;
  function ask(login) {
    if (asking) return asking;
    asking = new Promise(function (res) {
      var d = document.createElement('div');
      d.id = 'cf-loc-ask';
      d.setAttribute('role', 'dialog');
      d.setAttribute('aria-modal', 'true');
      d.setAttribute('aria-labelledby', 'cf-loc-h');
      d.style.cssText = 'position:fixed;inset:0;z-index:2147483600;background:rgba(20,16,40,.55);display:flex;align-items:flex-end;justify-content:center;padding:12px;font-family:system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif';
      d.innerHTML =
        '<div style="background:#fff;color:#1d1b2e;max-width:440px;width:100%;border-radius:18px;padding:18px 18px 14px;box-shadow:0 10px 40px rgba(0,0,0,.25);line-height:1.55;font-size:14px">' +
        '<h2 id="cf-loc-h" style="margin:0 0 8px;font-size:17px">📍 위치 사용 동의</h2>' +
        (login ? '<p style="margin:0 0 8px"><b>로그인했어요.</b> 지금 계신 곳에 맞춰 말·글로 시킨 일을 열어 드릴까요?</p>' : '<p style="margin:0 0 8px">이 기능은 지금 계신 곳(위도·경도)으로 주변 정보를 찾아요.</p>') +
        '<ul style="margin:0 0 10px;padding-left:18px">' +
        '<li>위치는 찾을 때만 쓰고 <b>저장하지 않아요</b></li>' +
        '<li>동의하면 홈을 열 때 지금 위치로 새로 맞춰요. AI에는 <b>나라 이름과 시간대만</b> 가고 위도·경도는 가지 않아요</li>' +
        '<li>"근처 맛집"·"화장실 찾아줘"처럼 주변을 찾을 때는 <b>카카오맵에 지금 위치(약 100m 단위)</b>를 넘겨서 열어요. 이때는 회사 서버를 거치지 않아요</li>' +
        '<li>chat에서 "맛집 알려줘"처럼 지역 없이 물으면 지금 위치(약 100m 단위)를 <b>회사 서버로 보내 한국관광공사(해외는 구글 지도) 자료를 찾고 바로 버려요</b>. AI로는 보내지 않아요</li>' +
        '<li>언제 어떤 기능에서 썼는지만 <b>1년 기록</b>해요 (위치정보법)</li>' +
        '<li>설정 → 🛡️ 개인정보 보호 센터 → 📍 위치 정보에서 언제든 철회할 수 있어요</li>' +
        '</ul>' +
        '<button type="button" data-l="doc" style="background:none;border:0;padding:0;color:#6d4fc2;text-decoration:underline;font-size:13px;cursor:pointer">위치기반서비스 이용약관 보기</button>' +
        '<div style="display:flex;gap:8px;margin-top:14px">' +
        '<button type="button" data-l="no" style="flex:1;min-height:46px;border-radius:12px;border:1px solid #ddd;background:#fff;font-size:15px;cursor:pointer">취소</button>' +
        '<button type="button" data-l="yes" style="flex:2;min-height:46px;border-radius:12px;border:0;background:#6d4fc2;color:#fff;font-size:15px;font-weight:700;cursor:pointer">동의하고 내 위치 사용</button>' +
        '</div></div>';
      if (login === 'map') {   /* v862 위치 사용에는 이미 동의한 사람 — 카카오맵에 넘기는 것만 한 번 묻는다 */
        d.querySelector('h2').textContent = '🧭 카카오맵에 지금 위치를 넘길까요?';
        var ps = d.querySelectorAll('p'); for (var i = 1; i < ps.length; i++) ps[i].remove();
        ps[0].textContent = '그래야 "근처 맛집"·"화장실"이 지금 계신 곳 둘레에서 나와요.';
        d.querySelector('ul').innerHTML = '<li>위치는 <b>약 100m 단위</b>로 줄여서 이 폰의 카카오맵 앱에만 넘겨요</li><li>coverfo 서버나 AI로는 가지 않고 저장하지 않아요</li><li>한 번만 물어요. 설정 → 🛡️ 개인정보 보호 센터 → 📍 위치 정보에서 철회할 수 있어요</li>';
        d.querySelector('[data-l="no"]').textContent = '위치 없이 열기'; d.querySelector('[data-l="yes"]').textContent = '넘기고 열기';
      }
      if (login === 'chat') {   /* v869 위치 사용에는 이미 동의한 사람 — chat 주변 찾기에 쓰는 것만 한 번 묻는다 */
        d.querySelector('h2').textContent = '📍 지금 위치로 찾을까요?';
        var pc = d.querySelectorAll('p'); for (var k = 1; k < pc.length; k++) pc[k].remove();
        pc[0].textContent = '지역을 말하지 않아서, 지금 계신 곳 둘레에서 찾으려고 해요.';
        d.querySelector('ul').innerHTML = '<li>위치를 <b>약 100m 단위</b>로 줄여 coverfo 서버로 보내고, 서버가 한국관광공사(해외는 구글 지도) 자료에서 가까운 곳을 찾아요</li><li>찾은 뒤 <b>바로 버리고 저장하지 않아요</b>. AI로는 보내지 않아요</li><li>한 번만 물어요. 설정 → 🛡️ 개인정보 보호 센터 → 📍 위치 정보에서 철회할 수 있어요</li>';
        d.querySelector('[data-l="yes"]').textContent = '내 위치로 찾기';
      }
      function done(y) {
        try { d.remove(); } catch (e) {}
        asking = null;
        if (y) {
          try { if (login === 'chat') localStorage.setItem(CHATKEY, VER); else if (login === 'map') localStorage.setItem(MAPKEY, VER); else { localStorage.setItem(KEY, VER); localStorage.setItem(MAPKEY, VER); localStorage.setItem(CHATKEY, VER); } } catch (e) {}
          if (token()) post({ op: 'consent', kind: 'location' });
        }
        res(!!y);
      }
      d.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('[data-l]') : null;
        if (!b) { if (e.target === d) done(false); return; }
        var a = b.getAttribute('data-l');
        if (a === 'doc') { openDoc(); return; }
        done(a === 'yes');
      });
      (document.body || document.documentElement).appendChild(d);
      try { d.querySelector('[data-l="yes"]').focus(); } catch (e) {}
    });
    return asking;
  }

  /* ── v862 🧭 카카오맵을 지금 위치 둘레로 열기 ── (한국 · 안드로이드)
     · 카카오맵 앱은 위치를 넘기지 않으면 '마지막으로 보던 지도' 둘레에서 찾는다 → 공식 URL Scheme 의 p(중심 좌표)를 함께 넘긴다
       kakaomap://search?q=맛집&p=위도,경도 (apis.map.kakao.com/android_v2/docs/api-guide/urlscheme)
     · 좌표는 약 100m 단위로 줄여 이 폰에서 카카오맵 앱으로만 간다 (coverfo 서버 · AI 로 보내지 않고 저장하지 않음)
     · 처음 한 번 따로 묻는다(MAPKEY) · 위치를 못 받으면 전처럼 위치 없이 연다 */
  function mapOk() { try { return localStorage.getItem(MAPKEY) === VER; } catch (e) { return false; } }
  function kakaoOpen(q, p) {
    var E = encodeURIComponent, web = 'https://map.kakao.com/?q=' + E(q);
    var u = 'intent://search?q=' + E(q) + (p ? '&p=' + p : '') + '#Intent;scheme=kakaomap;package=net.daum.android.map;S.browser_fallback_url=' + E(web) + ';end';
    tip('🧭 카카오맵 여는 중… (' + (p ? '지금 위치 둘레 · ' : '') + q + ')');
    location.href = u;
    /* 브라우저가 저절로 여는 것을 막았으면 눌러서 열게 한다 */
    setTimeout(function () { if (!document.hidden && document.hasFocus()) tip('🧭 여기를 누르면 카카오맵이 열려요', function () { location.href = u; }, 8000); }, 2000);
  }
  var tipT = 0;
  function tip(t, fn, ms) {
    var d = document.getElementById('cf-near-tip');
    if (!d) { d = document.createElement('button'); d.type = 'button'; d.id = 'cf-near-tip'; d.style.cssText = 'position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:2147483600;max-width:92vw;border:0;border-radius:999px;background:#1d1b2e;color:#fff;padding:12px 18px;font:600 14px/1.4 system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.25)'; document.body.appendChild(d); }
    d.textContent = t; d.style.background = fn ? '#5b2ec6' : '#1d1b2e'; d.style.display = 'block';
    d.onclick = function () { d.style.display = 'none'; if (fn) fn(); };
    clearTimeout(tipT); tipT = setTimeout(function () { d.style.display = 'none'; }, ms || 2600);
  }
  function at(age) { return here && Date.now() - here.at < age && inKr(here.lat, here.lng) ? here.lat.toFixed(3) + ',' + here.lng.toFixed(3) : ''; }
  function kakaoNear(q) {
    var done = false, end = function (p) { if (done) return; done = true; if (p) logUse(); kakaoOpen(q, p); };
    var find = function () {
      if (at(120000)) { end(at(120000)); return; }
      tip('📍 지금 위치를 확인하고 있어요…', null, 5000);
      setTimeout(function () { end(at(1800000)); }, 3600);
      origGet(wrapOk(function () { end(at(1800000)); }), function () { end(at(1800000)); }, { timeout: 3400, maximumAge: 60000, enableHighAccuracy: false });
    };
    if (OFF) { end(''); return; }
    if (ok() && mapOk()) find(); else ask(ok() ? 'map' : false).then(function (y) { if (y) find(); else end(''); });
  }
  /* "근처 맛집" · "화장실" 처럼 곳 이름이 없는 말만 (→ 카카오맵에 넘길 검색어) · "강남역 근처 맛집" · "부산 화장실" 은 '' */
  var NEARW = /^(지금\s*)?(제일\s*|가장\s*)?(내\s*(위치\s*)?(근처|주변)|(이|요)\s*(근처|주변|근방)|여기\s*(근처|주변)?|근처|주변|근방|가까운)(에|의|에서|에\s*있는)?\s+/;
  var KIND = /^(맛집|맛있는\s*집|음식점|식당|밥집|카페|커피숍?|술집|빵집|베이커리|분식집?|치킨집?|피자집?|고기집|국밥집?|횟집|초밥집?|중국집|한식집?|일식집?|양식집?|편의점|마트|슈퍼|시장|은행|atm|현금\s*인출기|병원|응급실|약국|(공중\s*)?화장실|환전소|주유소|주차장|(전기차\s*)?충전소|물품\s*보관함|세탁소|빨래방|미용실|공원|우체국|주민센터|경찰서|pc방|피시방|노래방|찜질방|목욕탕|사우나|영화관|헬스장|동물병원|서점|다이소)$/i;
  function nearQ(q) {
    var t = String(q || '').replace(/\s+/g, ' ').trim(), r = t.replace(NEARW, '').trim();
    if (!r || r.length > 20) return '';
    if (KIND.test(r)) return r;
    return r !== t && !/(근처|주변|역|동|구|시|도)(\s|$)/.test(r) ? r : '';
  }
  function droid() { return /Android/i.test(navigator.userAgent || ''); }
  function inKorea() { try { return window.cfHere.country() === 'KR'; } catch (e) { return false; } }
  /* 지금 위치로 열었으면 true — 아니면 부른 쪽이 전처럼 연다 */
  window.cfKakaoNear = function (q) { var n = droid() && inKorea() ? nearQ(q) : ''; if (!n) return false; kakaoNear(n); return true; };
  /* 홈의 맛집·가볼 곳·말로열기가 함께 쓰는 여는 함수(cfKakaoSearch)도 같은 길로 */
  function hook() {
    var f = window.cfKakaoSearch; if (typeof f !== 'function') return false; if (f.__near) return true;
    var g = function (q) { if (window.cfKakaoNear(q)) return; return f.apply(this, arguments); }; g.__near = 1; window.cfKakaoSearch = g; return true;
  }
  if (!hook()) { var hn = 0, ht = setInterval(function () { if (hook() || ++hn > 40) clearInterval(ht); }, 500); }

  G.getCurrentPosition = function (cb, err, opt) {
    var act = active();
    ready(function () {
      if (OFF) { if (act) tip(NOMSG, null, 4500); deny(err); return; }
      if (ok()) { origGet(wrapOk(cb), err, opt); return; }
      if (!act) { deny(err); return; }
      ask().then(function (y) { if (y) origGet(wrapOk(cb), err, opt); else deny(err); });
    });
  };

  /* v856 홈: 로그인하면 한 번만 물어보고(전에 답했으면 묻지 않음), 동의한 뒤에는 홈을 열거나 돌아올 때 지금 위치로 새로 맞춘다 */
  function top0() { try { return window.top === window && /^\/(index\.html)?$/.test(location.pathname); } catch (e) { return false; } }
  function say(t) { try { var x = document.createElement('div'); x.setAttribute('role', 'status'); x.style.cssText = 'position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:2147483600;background:#1d1b2e;color:#fff;padding:10px 16px;border-radius:14px;font:14px/1.5 system-ui,sans-serif;max-width:88vw;text-align:center'; x.textContent = t; document.body.appendChild(x); setTimeout(function () { x.remove(); }, 4000); } catch (e) {} }
  function refresh(told) {
    if (OFF === null) { ready(function () { if (OFF === null) OFF = false; refresh(told); }); return; }
    if (!ok() || (!told && here && Date.now() - here.at < 300000)) return;
    var go = function () { origGet(wrapOk(function () { if (told) setTimeout(function () { var n = ''; try { n = window.cfUiLang.countryName(window.cfHere.country()); } catch (e) {} var a = window.cfHere.areaName(); say('📍 지금 위치로 맞췄어요' + (n ? ' · ' + n + (a ? ' ' + a : '') : '')); }, 50); }), function () { if (told) say('위치를 받지 못했어요 · 폰 시간대의 나라 기준으로 열어요'); }, { maximumAge: 60000, timeout: 15000 }); };
    if (told) { go(); return; }
    try { navigator.permissions.query({ name: 'geolocation' }).then(function (p) { if (p.state === 'granted') go(); })['catch'](function () {}); } catch (e) {}
  }
  if (top0()) {
    refresh(); document.addEventListener('visibilitychange', function () { if (!document.hidden) refresh(); });
    var seen = 0, tm = setInterval(function () {
      var done = ok(); try { done = done || localStorage.getItem('cf_loc_asked') === VER; } catch (e) { done = true; }
      if (done) { clearInterval(tm); return; }
      if (OFF) { clearInterval(tm); return; } if (OFF === null) return;
      if (document.hidden || !token()) { seen = 0; return; }
      if (++seen < 2 || asking) return;
      var dl = document.querySelectorAll('[aria-modal="true"]'); for (var i = 0; i < dl.length; i++) if (dl[i].offsetParent || dl[i].getClientRects().length) return;
      clearInterval(tm); try { localStorage.setItem('cf_loc_asked', VER); } catch (e) {}
      ask(true).then(function (y) { if (y) refresh(true); });
    }, 2500);
  }

  if (origWatch) {
    var map = {}, seq = 900000;
    G.watchPosition = function (cb, err, opt) {
      var act = active(), fake;
      if (OFF === null) {
        fake = ++seq;
        ready(function () {
          if (map[fake] === -1) return;
          if (OFF) { if (act) tip(NOMSG, null, 4500); deny(err); return; }
          if (ok()) { map[fake] = origWatch(wrapOk(cb), err, opt); return; }
          if (!act) { deny(err); return; }
          ask().then(function (y) { if (y && map[fake] !== -1) map[fake] = origWatch(wrapOk(cb), err, opt); else deny(err); });
        });
        return fake;
      }
      if (ok()) return origWatch(wrapOk(cb), err, opt);
      fake = ++seq;
      if (OFF) { if (act) tip(NOMSG, null, 4500); deny(err); return fake; }
      if (!act) { deny(err); return fake; }
      ask().then(function (y) { if (y && map[fake] !== -1) map[fake] = origWatch(wrapOk(cb), err, opt); else deny(err); });
      return fake;
    };
    if (origClear) G.clearWatch = function (id) { if (id in map) { var r = map[id]; map[id] = -1; if (r !== -1 && r != null) origClear(r); return; } map[id] = -1; origClear(id); };
  }
})();

/* v887 📝 동의 화면(로그인 필수 동의 나눔 · 🎙 마이크 첫 설명) 불러오기 — 한 번만 */
(function () {
  if (window.cfConsent || document.getElementById("cf-consent-js")) return;
  var s = document.createElement("script"); s.id = "cf-consent-js"; s.async = true; s.src = "/cf-consent.js?v=901";
  (document.head || document.documentElement).appendChild(s);
})();
