/* coverfo 🏛 내 나라 대사관 — public/cf-nat.js (v916) © 2026 coverfo All Rights Reserved
   · 국적은 이용자가 직접 고른 것만, 이 폰(localStorage cf_nat)에만 둔다. 서버로 보내지 않고 짐작한 값을 저장하지 않는다
   · v917 고르기 전에는 폰의 언어 설정(예: 한국어-한국)으로 내 나라를 본다. 저장하지 않고, '내 나라가 달라요'로 바꾼다
   · 공식 사이트 주소는 functions/api/geo-config.js 13) EMB 한 곳 (확인한 정부 사이트만). 없는 나라는 지도에서 찾기
   · 쓰는 곳: /life/ (이 나라 생활) · /world/help/ (긴급 도움) */
(function () {
  'use strict';
  if (window.cfNat) return;
  var KEY = 'cf_nat', EU = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE'.split(' ');
  var PART = { PR: 1, GU: 1, VI: 1, AS: 1, MP: 1 };                    /* 미국령 — 국적은 미국 */
  function C() { return window.cfCountry || {}; }
  function life() { return C().life || {}; }
  function get() { try { var v = localStorage.getItem(KEY) || ''; return /^([A-Z]{2})$/.test(v) ? v : ''; } catch (e) { return ''; } }
  function set(v) { try { if (/^[A-Z]{2}$/.test(v || '')) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY); return true; } catch (e) { return false; } }
  /* v917 내 나라 = 고른 나라 → 폰이나 고른 화면 말이 한국어면 한국 → 폰 언어의 나라 (여러 나라가 쓰는 말만 있고 나라가 없으면 비움) */
  function mine() {
    var v = get(); if (v) return v;
    try {
      var l = navigator.language || '', p = window.cfUiLang && window.cfUiLang.pick ? window.cfUiLang.pick() : '';
      if (/^ko\b/i.test(l) || p === 'ko') return 'KR';
      var o = new Intl.Locale(l), r = o.region || (/^(en|es|pt|fr|ar|zh)$/.test(o.language) ? '' : o.maximize().region) || '';
      if (PART[r]) r = 'US'; return list().indexOf(r) >= 0 ? r : '';
    } catch (e) { return ''; }
  }
  function flag(c) { return String.fromCodePoint(0x1F1E6 + c.charCodeAt(0) - 65, 0x1F1E6 + c.charCodeAt(1) - 65); }
  function dn(l, c) { try { return new Intl.DisplayNames([l], { type: 'region' }).of(c) || c; } catch (e) { return c; } }
  function name(c) { return c === 'XX' ? '목록에 없는 나라' : life()[c] ? life()[c].n : flag(c) + ' ' + dn('ko', c); }
  function plain(c) { return name(c).replace(/^[^\p{L}]+/u, ''); }
  function list() {
    var m = {}; Object.keys(life()).concat(EU).forEach(function (c) { if (/^[A-Z]{2}$/.test(c) && !PART[c]) m[c] = 1; });
    return Object.keys(m).sort(function (a, b) { return plain(a).localeCompare(plain(b), 'ko'); }).concat('XX');
  }
  /* [주소, 이름] 또는 null */
  function site(n) { var e = C().emb || {}; var v = e[n] || (EU.indexOf(n) >= 0 ? e.EU : null); return v && /^https:\/\//.test(v[0]) ? v : null; }
  function host(s) { try { return new URL(s[0]).hostname.replace(/^www\./, ''); } catch (e) { return ''; } }
  function map(n, host) {
    var who = !n || n === 'XX' ? 'embassy' : n === 'TW' ? 'Taipei Economic and Cultural Office' : dn('en', n === 'HK' ? 'CN' : n) + ' embassy';
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(who + (/^[A-Z]{2}$/.test(host || '') && host !== 'XX' ? ' in ' + dn('en', host) : ' near me'));
  }
  function options(sel) { return '<option value="">나라 고르기</option>' + list().map(function (c) { return '<option value="' + c + '"' + (c === sel ? ' selected' : '') + '>' + name(c).replace(/[<>&"]/g, '') + '</option>'; }).join(''); }
  window.cfNat = { mine: mine, flag: flag, get: get, set: set, list: list, name: name, plain: plain, site: site, host: host, map: map, options: options };
})();
