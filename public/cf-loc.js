/* public/cf-loc.js — coverfo 📍 위치 사용 동의 + 위치 이용 기록 (v838)
   © 2026 coverfo All Rights Reserved

   위치기반서비스 이용약관 제4조(이용 전 동의) · 제5조(위치정보 이용·제공사실 확인자료 자동 기록 1년) · 위치정보법 제16조 제2항

   · 이 파일을 넣은 화면에서 navigator.geolocation 으로 위치를 받기 전에, 처음 한 번 "📍 위치 사용 동의" 창을 띄운다.
     [동의하고 내 위치 사용] → 이 기기에 동의 판(VER)을 기억하고, 로그인했으면 서버 동의 기록(cf_consent · kind=location)도 남긴다.
     [취소] → 위치를 쓰지 않는다(화면에는 '권한 거부'와 같은 오류로 알려서, 지역 입력 등 원래 대신 하던 길로 간다).
   · 사람이 누르지 않았는데 저절로 위치를 찾는 경우(예: 홈 날씨 카드)에는 창을 띄우지 않고, 동의 전에는 위치를 쓰지 않는다.
   · 동의한 뒤 위치를 받은 순간 /api/geo-policy {op:"loc_use", svc:화면이름} 를 보낸다 → 누가·어디서·언제만 기록(좌표는 보내지 않음). 같은 화면은 10분에 한 번.
   · 동의 철회: 🛡️ 개인정보 보호 센터 → 📍 위치 정보 (window.cfLocWithdraw)
   · 🆘 SOS(/world/help)·🩺 건강 카드(/health)는 위치를 회사로 보내지 않아(폰에서 지도·문자로만) 이 파일을 넣지 않는다 — 응급 때 창이 막지 않게. */
(function () {
  'use strict';
  if (window.__cfLoc) return;
  window.__cfLoc = 1;
  var G = navigator.geolocation;
  var VER = '2026-12-25', KEY = 'cf_loc_ok';
  function ok() { try { return localStorage.getItem(KEY) === VER; } catch (e) { return false; } }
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
    try { localStorage.removeItem(KEY); } catch (e) {}
    try { for (var i = localStorage.length - 1; i >= 0; i--) { var k = localStorage.key(i); if (k && k.indexOf('cf_loc_last_') === 0) localStorage.removeItem(k); } } catch (e) {}
    return token() ? post({ op: 'loc_withdraw' }) : Promise.resolve({ ok: true, local: true });
  };
  window.cfLocConsented = ok;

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
  function wrapOk(cb) { return function (pos) { logUse(); if (typeof cb === 'function') cb(pos); }; }

  function openDoc() {
    try { if (window.cfDocOpen) { window.cfDocOpen('lbs'); return; } } catch (e) {}
    try { if (window.parent && window.parent !== window && window.parent.cfDocOpen) { window.parent.cfDocOpen('lbs'); return; } } catch (e) {}
    try { window.open('/#lbs', '_blank', 'noopener'); } catch (e) {}
  }

  var asking = null;
  function ask() {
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
        '<p style="margin:0 0 8px">이 기능은 지금 계신 곳(위도·경도)으로 주변 정보를 찾아요.</p>' +
        '<ul style="margin:0 0 10px;padding-left:18px">' +
        '<li>위치는 찾을 때만 쓰고 <b>저장하지 않아요</b></li>' +
        '<li>언제 어떤 기능에서 썼는지만 <b>1년 기록</b>해요 (위치정보법)</li>' +
        '<li>설정 → 🛡️ 개인정보 보호 센터 → 📍 위치 정보에서 언제든 철회할 수 있어요</li>' +
        '</ul>' +
        '<button type="button" data-l="doc" style="background:none;border:0;padding:0;color:#6d4fc2;text-decoration:underline;font-size:13px;cursor:pointer">위치기반서비스 이용약관 보기</button>' +
        '<div style="display:flex;gap:8px;margin-top:14px">' +
        '<button type="button" data-l="no" style="flex:1;min-height:46px;border-radius:12px;border:1px solid #ddd;background:#fff;font-size:15px;cursor:pointer">취소</button>' +
        '<button type="button" data-l="yes" style="flex:2;min-height:46px;border-radius:12px;border:0;background:#6d4fc2;color:#fff;font-size:15px;font-weight:700;cursor:pointer">동의하고 내 위치 사용</button>' +
        '</div></div>';
      function done(y) {
        try { d.remove(); } catch (e) {}
        asking = null;
        if (y) {
          try { localStorage.setItem(KEY, VER); } catch (e) {}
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

  G.getCurrentPosition = function (cb, err, opt) {
    if (ok()) return origGet(wrapOk(cb), err, opt);
    if (!active()) { deny(err); return; }
    ask().then(function (y) { if (y) origGet(wrapOk(cb), err, opt); else deny(err); });
  };

  if (origWatch) {
    var map = {}, seq = 900000;
    G.watchPosition = function (cb, err, opt) {
      if (ok()) return origWatch(wrapOk(cb), err, opt);
      var fake = ++seq;
      if (!active()) { deny(err); return fake; }
      ask().then(function (y) { if (y && map[fake] !== -1) map[fake] = origWatch(wrapOk(cb), err, opt); else deny(err); });
      return fake;
    };
    if (origClear) G.clearWatch = function (id) { if (id in map) { var r = map[id]; map[id] = -1; if (r !== -1 && r != null) origClear(r); return; } map[id] = -1; origClear(id); };
  }
})();
