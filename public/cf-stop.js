/* coverfo 🛑 안전 스위치 화면 쪽 — public/cf-stop.js (v937)
   © 2026 coverfo All Rights Reserved
   운영자가 예약 연결을 껐거나 나이 다시 확인을 켠 나라에서만 들어온다 (평소에는 이 파일을 부르지 않음).
   · 🔗 예약 연결: 택시 · 배달 · 숙소/항공/렌터카 · 기차/버스 · 쇼핑 가운데 꺼 둔 종류의 회사 화면으로 나가는 것만 멈추고 알려 준다. 지도·길찾기·전화·긴급번호는 그대로
   · 🔞 나이 다시 확인: 로그인한 분에게 한 번만 다시 묻는다. '아니요'면 내 데이터 받기와 계정 삭제만 안내하고, 그 답은 서버로 보내지 않는다
   넣는 곳: functions/_middleware.js (화면을 열 때) · cf-ui-lang.js (열어 둔 화면으로 돌아왔을 때) · 값은 functions/api/switch-stop.js */
(function () {
  'use strict';
  if (window.cfStop) return;
  var S = window.__cfStop || { l: [], u: {}, a: '', m: 18 };
  var NAME = { taxi: '택시', food: '배달', stay: '숙소·항공·렌터카', train: '기차·버스 예매', shop: '쇼핑' };
  /* 여러 나라에서 쓰는 회사 (나라별 회사는 S.u) */
  var H = {
    taxi: /(^|\.)(uber\.com|lyft\.com|bolt\.eu|indrive\.com|kakaomobility\.com)$|^(www\.)?grab\.com$|^t\.kakao\.com$/,
    food: /(^|\.)(ubereats\.com|doordash\.com|baemin\.com|coupangeats\.com|yogiyo\.co\.kr|wolt\.com|glovoapp\.com|glovo\.com|foodpanda\.[a-z.]+|zomato\.com|swiggy\.com|pedidosya\.[a-z.]+|yemeksepeti\.com)$|^food\.grab\.com$/,
    stay: /(^|\.)(hotels\.com|expedia\.[a-z.]+|booking\.com|agoda\.com|airbnb\.[a-z.]+|trip\.com|yanolja\.com|goodchoice\.kr|yeogi\.com|myrealtrip\.com|skyscanner\.[a-z.]+|rentalcars\.com|hostelworld\.com)$/,
    train: /(^|\.)(korail\.com|letskorail\.com|srail\.kr|srail\.or\.kr|kobus\.co\.kr|txbus\.t-money\.co\.kr|bustago\.or\.kr|thetrainline\.com|12go\.asia|redbus\.[a-z.]+|flixbus\.[a-z.]+|12306\.cn)$/,
    shop: /(^|\.)(coupang\.com|amazon\.[a-z.]+|11st\.co\.kr|gmarket\.co\.kr|auction\.co\.kr|shopee\.[a-z.]+|lazada\.[a-z.]+|ssg\.com|aliexpress\.[a-z.]+|temu\.com)$|^shopping\.naver\.com$/
  };
  var PK = { 'com.grabtaxi.passenger': 'taxi', 'com.ubercab': 'taxi', 'com.kakao.taxi': 'taxi', 'com.ubercab.eats': 'food', 'com.sampleapp': 'food', 'com.coupang.mobile.eats': 'food', 'com.fineapp.yogiyo': 'food', 'com.coupang.mobile': 'shop', 'com.korail.talk': 'train', 'kr.co.srail.newapp': 'train' };
  var IOS = { id981110422: 'taxi', id647268330: 'taxi' }, SCH = { uber: 'taxi', grab: 'taxi', kakaot: 'taxi', lyft: 'taxi', ubereats: 'food', baemin: 'food', coupangeats: 'food', coupang: 'shop', agoda: 'stay', booking: 'stay', korailtalk: 'train' };
  function off(k) { return (S.l || []).indexOf(k) >= 0; }
  /* 이 주소는 어느 예약 종류인가 ('' = 예약이 아님) */
  function kind(u) {
    u = String(u || ''); var m, k, i, L;
    for (k in S.u || {}) { L = S.u[k]; for (i = 0; i < L.length; i++) if (L[i].indexOf('http') === 0 && u.indexOf(L[i]) === 0) return k; }
    if (/^intent:/i.test(u)) { m = /package=([\w.]+)/.exec(u); if (m && PK[m[1]]) return PK[m[1]]; m = /S\.browser_fallback_url=([^;]+)/.exec(u); try { return m ? kind(decodeURIComponent(m[1])) : ''; } catch (e) { return ''; } }
    var x; try { x = new URL(u, location.href); } catch (e) { return ''; }
    if (SCH[x.protocol.replace(':', '')]) return SCH[x.protocol.replace(':', '')];
    if (!/^https?:$/.test(x.protocol) || x.origin === location.origin) return '';
    var h = x.hostname.toLowerCase(), q = x.searchParams.get('q') || '';
    if (h === 'play.google.com') { m = x.searchParams.get('id'); return m ? PK[m] || '' : /카카오 ?T|택시|taxi/i.test(q) ? 'taxi' : /코레일|SRT|고속버스|티머니|버스|korail/i.test(q) ? 'train' : /배달|배민|이츠/.test(q) ? 'food' : ''; }
    if (h === 'apps.apple.com') { m = /id\d+/.exec(x.pathname); return m ? IOS[m[0]] || (m[0] === 'id1483433931' || m[0] === 'id6444795307' ? 'train' : '') : ''; }
    if (/^(www\.)?google\.[a-z.]+$/.test(h)) return /^\/travel/.test(x.pathname) ? 'stay' : x.searchParams.get('tbm') === 'shop' || x.searchParams.get('udm') === '28' ? 'shop' : '';
    for (k in S.u || {}) { L = S.u[k]; for (i = 0; i < L.length; i++) if (L[i] === h) return k; }
    for (k in H) if (H[k].test(h)) return k;
    return '';
  }
  function bad(u) { var k = kind(u); return k && off(k) ? k : ''; }
  function msg(k) { return '지금은 ' + NAME[k] + ' 연결을 잠시 쉬어요. 지도와 길찾기는 그대로 쓸 수 있어요.'; }
  var T = 0;
  function tell(k) {
    var d = document.getElementById('cf-stop-t'); if (!d) { d = document.createElement('div'); d.id = 'cf-stop-t'; d.setAttribute('role', 'alert'); d.style.cssText = 'position:fixed;left:14px;right:14px;bottom:calc(92px + env(safe-area-inset-bottom));z-index:2147483400;max-width:460px;margin:0 auto;padding:14px 16px;border-radius:16px;background:#1c1440;color:#fff;font-size:15px;font-weight:600;line-height:1.5;box-shadow:0 10px 30px rgba(20,12,48,.3);word-break:keep-all'; (document.body || document.documentElement).appendChild(d); }
    d.textContent = '🛑 ' + msg(k); d.hidden = false; clearTimeout(T); T = setTimeout(function () { d.hidden = true; }, 5000);
  }
  window.addEventListener('click', function (e) { var a = e.target && e.target.closest ? e.target.closest('a[href]') : null, k = a && bad(a.href); if (k) { e.preventDefault(); e.stopImmediatePropagation(); tell(k); } }, true);
  var W = window.open;
  window.open = function (u) {
    var k = u ? bad(u) : ''; if (k) { tell(k); return null; }
    var w = W.apply(window, arguments);
    if (!w || (u && String(u) !== 'about:blank')) return w;
    /* 빈 창을 먼저 열고 나중에 주소를 넣는 화면(선물·냉장고 …): 넣기 직전에 막음 */
    try { return new Proxy(w, { get: function (o, n) { if (n === 'location') return new Proxy({}, { set: function (_, p, v) { if (p === 'href') go(v); return true; }, get: function (_, p) { return p === 'replace' || p === 'assign' ? go : o.location[p]; } }); var v = o[n]; return typeof v === 'function' ? v.bind(o) : v; }, set: function (o, n, v) { if (n === 'location') go(v); else o[n] = v; return true; } }); } catch (e) { return w; }
    function go(v) { var b = bad(v); if (b) { try { w.close(); } catch (e) {} tell(b); } else w.location.href = v; }
  };
  /* 이 화면 자체가 넘어가는 것 (지원하는 브라우저에서) */
  try { if (window.navigation && navigation.addEventListener) navigation.addEventListener('navigate', function (e) { var k = e.destination && bad(e.destination.url); if (k && e.cancelable) { e.preventDefault(); tell(k); } }); } catch (e) {}
  /* 입력칸에 말한 것: 창을 열지 않고 글로 알려 줌 */
  function quick() {
    var q = window.cfQuick; if (!q || q.__stop || !q.decide || !q.build) return !!(q && q.__stop); q.__stop = 1;
    var fix = function (r) { var k = r && r.u && !r.none ? bad(r.u) : ''; return k ? { u: '', w: r.w, none: msg(k) } : r; }, D = q.decide, B = q.build;
    q.decide = function (t, cb, o) { return D.call(q, t, function (r) { cb(fix(r)); }, o); }; q.build = function () { return fix(B.apply(q, arguments)); }; return true;
  }
  var n = 0, qt = setInterval(function () { if (quick() || ++n > 40) clearInterval(qt); }, 250);

  /* ── 🔞 나이 다시 확인 ── */
  var KEY = 'cf_age_re';
  function LS(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; }
  function session() { try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('sb-') === 0 && /-auth-token$/.test(k)) { var v = JSON.parse(localStorage.getItem(k) || 'null'), s = v && (v.access_token ? v : v.currentSession); if (s && s.access_token) return s; } } } catch (e) {} return null; }
  function mark(s) { return S.a + ':' + String((s && s.user && s.user.id) || ''); }
  function send(s, m) { if (s.expires_at && s.expires_at * 1000 < Date.now()) return; if (LS(KEY + '_rec') === m) return; fetch('/api/geo-policy', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + s.access_token }, body: JSON.stringify({ op: 'consent', kind: 'age' }) }).then(function (r) { return r.json(); }).then(function (j) { if (j && j.saved) LS(KEY + '_rec', m); })['catch'](function () {}); }
  function age() {
    if (!S.a || /^\/(privacy-center|privacy|terms|refund|india|manage|admin|health|world\/help)(\/|$)/.test(location.pathname)) return;
    try { if (window.top !== window) return; } catch (e) { return; }
    var s = session(); if (!s || document.getElementById('cf-age-re')) return;
    var m = mark(s); if (LS(KEY) === m) { send(s, m); return; }
    var d = document.createElement('div'), A = S.m || 18, B = 'flex:1;min-height:52px;border:0;border-radius:15px;font:inherit;font-weight:700;font-size:15.5px;cursor:pointer;'; d.id = 'cf-age-re'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', '나이 확인');
    d.style.cssText = 'position:fixed;inset:0;z-index:2147483300;background:rgba(20,12,48,.55);display:flex;align-items:flex-end;justify-content:center;font-family:inherit';
    function box(h, p, x, y) { d.innerHTML = '<div style="width:100%;max-width:480px;max-height:92vh;overflow:auto;box-sizing:border-box;background:#fff;color:#1c1440;border-radius:24px 24px 0 0;padding:24px 20px calc(20px + env(safe-area-inset-bottom));font-size:15.5px;line-height:1.6;word-break:keep-all"><h2 style="margin:0 0 8px;font-size:20px;font-weight:800;color:#1c1440">' + h + '</h2>' + p + '<div style="display:flex;gap:10px;margin-top:18px"><button type="button" data-n style="' + B + 'background:#efeaff;color:#4a2fd0">' + x + '</button><button type="button" data-y style="' + B + 'background:#5b3df5;color:#fff">' + y + '</button></div></div>'; }
    function ask() {
      box('나이를 다시 확인해요', 'coverfo는 만 ' + A + '세부터 쓸 수 있어요. 지금 만 ' + A + '세 이상인가요?<div lang="en" style="margin-top:8px;font-size:13px;color:#5a5078">Are you ' + A + ' or older?</div>', '아니요 · No', '네 · Yes');
      d.querySelector('[data-y]').onclick = function () { LS(KEY, m); d.remove(); send(s, m); }; d.querySelector('[data-n]').onclick = no;
    }
    function no() {
      box('아직은 쓸 수 없어요', 'coverfo는 만 ' + A + '세부터 쓸 수 있어요. 내 데이터를 받거나 계정을 삭제할 수 있어요. 긴급번호는 언제나 쓸 수 있어요.<div lang="en" style="margin-top:8px;font-size:13px;color:#5a5078">You can still download your data or delete your account.</div><div style="margin-top:10px"><a href="/world/help/" style="color:#b42318;font-weight:700">🆘 긴급번호 보기</a></div>', '잘못 눌렀어요', '내 데이터와 계정');
      d.querySelector('[data-n]').onclick = ask; d.querySelector('[data-y]').onclick = function () { location.href = '/privacy-center/'; };
    }
    ask(); document.body.appendChild(d); try { d.querySelector('[data-y]').focus({ preventScroll: true }); } catch (e) {}
  }
  function start() { age(); var c = 0, t = setInterval(function () { age(); if (++c > 60) clearInterval(t); }, 5000); }   /* 화면을 연 채로 로그인한 때 */
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  window.cfStop = { kind: kind, blocked: bad, set: function (v) { S = v || { l: [], u: {}, a: '', m: 18 }; var d = document.getElementById('cf-age-re'); if (d && !S.a) d.remove(); if (document.body) age(); } };
})();
