/* coverfo 🔌 연결 문 — public/cf-gate.js (v910)
   © 2026 coverfo All Rights Reserved
   📱 로컬 모드에서는 이용자가 쓴 글·말·사진·위치가 서버로 나가기 전에 여기서 멈추고, 동의(🔌 연결 모드)를 받은 뒤에만 보낸다.
   · 모드: 고른 것이 없으면 → 로그인한 사람은 연결(로그인할 때 이미 동의함), 로그인하지 않은 사람은 로컬
   · 멈추는 것: 내용을 싣는 요청(POST 등) · 검색어나 좌표가 붙은 GET · sendBeacon
   · 그대로 두는 것: 나라 코드·설정처럼 이용자가 쓴 것이 없는 GET, 로그인(Supabase), 결제·크레딧, 내 데이터 다운로드·계정 삭제, 개인정보·약관·운영자 화면, 🆘 SOS·🩺 건강 카드
   · 사람이 막 누른 일이면 물어보고, 홈에서 저절로 나가는 요청이면 조용히 멈춘다(451). 거절하면 1분 동안은 다시 묻지 않고 짧은 안내만.
   · 화면(안내 창·모드 단추·설정 줄)은 cf-mode.js
   넣는 곳: functions/_middleware.js 가 화면의 <head> 맨 앞에 넣고, 빠진 화면은 cf-ui-lang.js 가 부른다 */
(function () {
  'use strict';
  if (window.cfMode || window.__cfLocal) return;
  var P = location.pathname, HOME = P === '/' || P === '/index.html';
  var SKIP = /^\/(local|privacy-center|privacy|terms|refund|pricing|buy|subscribe|gplay|manage|admin|tg|india|health|world\/help)(\/|$)/.test(P);
  var KEEP = /^\/api\/(geo-policy|where|country|shop-ids|my-data|account-delete|india|billing|pay|gplay|wallet|kakao-cb|admin|guard|health)\/?$/;
  var WORDS = /^(q|query|text|kw|keyword|prompt|msg|place|addr|address|lat|lng|lon|x|y)$/i;
  var KEY = 'cf_mode', MSG = '📱 로컬 모드라서 보내지 않았어요. 🔌 연결 모드로 바꾸면 쓸 수 있어요.';
  function LS(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} return null; }
  function signed() { try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('sb-') === 0 && k.indexOf('-auth-token') > 0 && k.indexOf('verifier') < 0 && String(localStorage.getItem(k)).length > 40) return true; } } catch (e) {} return false; }
  /* 저장 모양: link · local:0(로그인 전에 고름) · local:1(로그인한 채로 고름). 로그인 전에 로컬을 골랐다가 로그인하면(로그인 동의) 연결로 본다 */
  function get() { var v = LS(KEY) || ''; if (v === 'link') return 'link'; if (v === 'local:1') return 'local'; return signed() ? 'link' : 'local'; }
  function set(m) { LS(KEY, m === 'link' ? 'link' : 'local:' + (signed() ? 1 : 0)); LS('cf_mode_at', m + ' ' + new Date().toISOString()); no = 0; try { window.dispatchEvent(new CustomEvent('cfmode', { detail: m })); } catch (e) {} }

  var last = 0, no = 0, asking = null, ui = null;
  ['pointerdown', 'pointerup', 'keydown', 'change'].forEach(function (n) { window.addEventListener(n, function (e) { if (e.isTrusted) last = Date.now(); }, true); });
  function acted() { try { if (navigator.userActivation && navigator.userActivation.isActive) return true; } catch (e) {} return Date.now() - last < 10000; }
  function loadUi() { return ui || (ui = new Promise(function (ok, bad) { if (window.cfModeUi) return ok(window.cfModeUi); var s = document.createElement('script'); s.src = '/cf-mode.js?v=910'; s.onload = function () { ok(window.cfModeUi); }; s.onerror = function () { ui = null; bad(new Error('load')); }; (document.head || document.documentElement).appendChild(s); })); }
  /* 물어보기 → true(연결) / false(로컬 그대로) */
  function ask(why) {
    if (get() === 'link') return Promise.resolve(true);
    if (asking) return asking;
    return (asking = loadUi().then(function (u) { return u.ask(why); }).then(function (y) { asking = null; if (y) set('link'); else no = Date.now(); return !!y; }, function () { asking = null; return false; }));
  }
  function decide() {
    if (get() === 'link') return Promise.resolve(true);
    if (HOME && !acted() && !asking) return Promise.resolve(false);
    if (!asking && Date.now() - no < 60000) { loadUi().then(function (u) { u.toast(); }, function () {}); return Promise.resolve(false); }
    return ask('send');
  }
  /* 막아야 하는 요청인가 */
  function stops(url, method) {
    if (SKIP || get() === 'link') return false;
    var u; try { u = new URL(String(url), location.href); } catch (e) { return false; }
    if (!/^https?:$/.test(u.protocol)) return false;
    var m = String(method || 'GET').toUpperCase(), body = m !== 'GET' && m !== 'HEAD' && m !== 'OPTIONS';
    if (u.origin === location.origin) {
      if (KEEP.test(u.pathname)) return false;
      if (body) return true;
      if (u.pathname.indexOf('/api/') !== 0) return false;
      var hit = false; u.searchParams.forEach(function (v, k) { if (v && WORDS.test(k)) hit = true; }); return hit;
    }
    return body && !/(^|\.)supabase\.co$|(^|\.)tosspayments\.com$|^accounts\.google\.com$/.test(u.hostname);
  }
  function refused() { return new Response(JSON.stringify({ ok: false, local: true, error: MSG }), { status: 451, headers: { 'Content-Type': 'application/json; charset=utf-8' } }); }

  if (!SKIP) {
    var F = window.fetch;
    if (F) window.fetch = function (i, o) {
      var me = this === undefined ? window : this, a = arguments, r = i && typeof i === 'object' && 'url' in i ? i : null;
      if (!stops(r ? r.url : i, (o && o.method) || (r && r.method))) return F.apply(me, a);
      return decide().then(function (y) { return y ? F.apply(me, a) : refused(); });
    };
    var X = window.XMLHttpRequest && XMLHttpRequest.prototype;
    if (X) {
      var op = X.open, sd = X.send;
      X.open = function (m, u) { this.__cfg = [u, m]; return op.apply(this, arguments); };
      X.send = function () {
        var x = this, a = arguments, g = x.__cfg; if (!g || !stops(g[0], g[1])) return sd.apply(x, a);
        decide().then(function (y) { if (y) { try { sd.apply(x, a); } catch (e) {} } else { ['error', 'loadend'].forEach(function (n) { try { x.dispatchEvent(new ProgressEvent(n)); } catch (e) {} }); } });
      };
    }
    var B = navigator.sendBeacon;
    if (B) try { navigator.sendBeacon = function (u) { return stops(u, 'POST') ? false : B.apply(navigator, arguments); }; } catch (e) {}
  }
  window.cfMode = { get: get, set: set, ask: ask, stops: stops, signed: signed, ver: '2026-12-31' };
  /* 홈: 모드 단추 · 설정 줄 */
  if (HOME && window.top === window) { var go = function () { loadUi().then(function (u) { u.home(); }, function () {}); }; if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go(); }
})();
