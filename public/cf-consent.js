/* coverfo 📝 동의 화면 — public/cf-consent.js (v887)
   © 2026 coverfo All Rights Reserved
   ① 로그인 창: 필수 동의를 하나씩 따로 (만 18세 · 이용약관 · 처리방침 확인 · 계정 기본 정보) + 접속한 나라 · 정보가 가는 나라 펼쳐 보기
      · 로그인 단추(구글·이메일·비밀번호·코드)를 누를 때 빠진 칸이 있으면 멈추고 어느 칸인지 알려 준다. 나이·국외 이전 칸은 홈의 예전 코드 그대로.
      · 로그인한 뒤 동의 기록을 서버(cf_consent)에 한 번 남긴다 → 🛡️ 보호 센터 '내가 한 동의'에서 보임
   ② 🎙 마이크: 처음 쓸 때 한 번만 왜 쓰는지 알려 주고 [계속]을 눌러야 켠다.
      · 이미 이 폰에서 마이크를 허용해 쓰던 분에게는 나오지 않는다 · 소리 앱(CoverfoSori)은 앱이 직접 물으므로 아무것도 하지 않는다
      · 듣기·틱 소리 끄기 코드는 건드리지 않는다 (누른 것을 잠깐 붙잡았다가 그대로 다시 넘겨 줄 뿐)
   불러오는 곳: cf-ui-lang.js · cf-loc.js (한 번만) */
(function () {
  'use strict';
  if (window.cfConsent) return;
  var VER = '2026-12-28', KEY = 'cf_need_ok', REC = 'cf_need_rec', MIC = 'cf_mic_ok';
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function css() {
    if (document.getElementById('cf-consent-css')) return;
    var s = document.createElement('style'); s.id = 'cf-consent-css';
    s.textContent = '#cf-login.cf-c887{max-height:92vh;max-height:92dvh;overflow-y:auto;overscroll-behavior:contain}' +
      '#cf-login .cf-need{margin-top:9px}#cf-login .cf-need.bad{color:#c0392b!important}' +
      '#cf-login .cf-need a,#cf-login .cf-where a{color:#5b3df5;text-decoration:underline}' +
      '#cf-login .cf-where{margin:10px 0 0;padding:10px 12px;border-radius:12px;background:#f4f1ff;font-size:12.5px;line-height:1.6;color:#3a3158;text-align:left}' +
      '#cf-login .cf-where summary{cursor:pointer;font-weight:700;padding:3px 0}#cf-login .cf-where ul{margin:6px 0 2px;padding-left:17px;list-style:disc}' +
      '#cf-login .cf-allq{display:block;width:100%;margin:10px 0 0;min-height:42px;border:1px solid #d9d0f5;background:#fff;color:#4a2fd0;border-radius:12px;font-weight:700;font-size:13.5px;line-height:1.3;font-family:inherit;cursor:pointer}' +
      '#cf-mic-ask{position:fixed;inset:0;z-index:2147483200;background:rgba(20,12,48,.5);display:flex;align-items:flex-end;justify-content:center;font-family:inherit}' +
      '#cf-mic-ask .b{width:100%;max-width:480px;background:#fff;color:#1c1440;border-radius:24px 24px 0 0;padding:22px 20px calc(20px + env(safe-area-inset-bottom));font-size:15px;line-height:1.6}' +
      '#cf-mic-ask h2{margin:0 0 8px;font-size:19px;font-weight:800}#cf-mic-ask ul{margin:8px 0 0;padding-left:19px;list-style:disc}#cf-mic-ask li{margin-top:4px}#cf-mic-ask .r{display:flex;gap:10px;margin-top:16px}' +
      '#cf-mic-ask button{flex:1;min-height:50px;border:0;border-radius:15px;font-weight:700;font-size:15.5px;line-height:1.2;font-family:inherit;cursor:pointer;background:#efeaff;color:#4a2fd0}#cf-mic-ask button.y{flex:1.6;background:#5b3df5;color:#fff}';
    (document.head || document.documentElement).appendChild(s);
  }
  function session() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf('sb-') === 0 && k.indexOf('-auth-token') > 0) { var v = JSON.parse(localStorage.getItem(k) || 'null'), s = v && (v.access_token ? v : v.currentSession); if (s && s.access_token && (!s.expires_at || s.expires_at * 1000 > Date.now())) return s; }
      }
    } catch (e) {}
    return null;
  }

  /* ── ① 로그인 창 ── */
  var NEED = [
    ['terms', '이용약관에 동의해요', '<a href="/terms" target="_blank" rel="noopener">이용약관 보기</a>'],
    ['privacy', '개인정보 처리방침을 읽고 확인했어요', '<a href="/privacy" target="_blank" rel="noopener">처리방침 보기</a>'],
    ['basic', '계정에 꼭 필요한 정보 처리에 동의해요', '로그인 이메일·이름, 크레딧 기록, 접속 기록 (탈퇴하면 삭제, 법에서 정한 기록만 그 기간 보관)']
  ];
  function memo() { try { var j = JSON.parse(get(KEY) || '{}'); return j && j.v === VER ? j : { v: VER }; } catch (e) { return { v: VER }; } }
  function cname(c) { try { return new Intl.DisplayNames(['ko'], { type: 'region' }).of(c) || c; } catch (e) { return c; } }
  var GEO = null;
  function geo() { return GEO || (GEO = fetch('/api/geo-policy', { cache: 'no-store' }).then(function (r) { return r.json(); })['catch'](function () { return null; })); }
  function dress(box) {
    if (!box || box.querySelector('.cf-need')) return;
    var age = box.querySelector('.cf-age:not(.cf-xfer)'), x = box.querySelector('.cf-xfer'); if (!age) return;
    css(); box.classList.add('cf-c887');
    var sm = age.querySelector('small'); if (sm) sm.textContent = '그보다 어리면 가입할 수 없어요 (필수)';
    var m = memo(), after = age;
    NEED.forEach(function (n) {
      var l = document.createElement('label'); l.className = 'cf-age cf-need'; l.setAttribute('data-need', n[0]);
      l.innerHTML = '<input type="checkbox"' + (m[n[0]] ? ' checked' : '') + '><span>' + n[1] + '<small>(필수) ' + n[2] + '</small></span>';
      l.firstChild.addEventListener('change', function () { var j = memo(); if (this.checked) j[n[0]] = 1; else delete j[n[0]]; put(KEY, JSON.stringify(j)); l.classList.remove('bad'); });
      after.parentNode.insertBefore(l, after.nextSibling); after = l;
    });
    var w = document.createElement('div'); w.className = 'cf-where';
    w.innerHTML = '<div class="cf-w1">📍 접속한 나라를 확인하는 중…</div><details><summary>🌏 정보가 가는 나라 보기</summary><ul><li><b>대한민국</b>: 회사와 계정 데이터베이스(서울)</li><li><b>미국 등</b>: 웹 호스팅, 인공지능, 검색 회사</li><li><b>받지 않겠다면</b>: 로그인하지 않으면 돼요. 로그인 없이 보는 정보는 그대로 쓸 수 있고, 인공지능·저장·결제 기능은 쓸 수 없어요</li></ul><a href="/privacy" target="_blank" rel="noopener">처리방침 3항·12항에서 회사별로 보기</a></details>';
    (x || after).parentNode.insertBefore(w, (x || after).nextSibling);
    var q = document.createElement('button'); q.type = 'button'; q.className = 'cf-allq'; q.textContent = '✓ 위 필수 칸 모두 누르기';
    q.addEventListener('click', function () { [age].concat([].slice.call(box.querySelectorAll('.cf-need'))).forEach(function (l) { var c = l.querySelector('input'); if (c && !c.checked) c.click(); }); q.style.display = 'none'; });
    after.parentNode.insertBefore(q, after.nextSibling);
    if (missing(box).length === 0) q.style.display = 'none';
    [60, 450].forEach(function (t) { setTimeout(function () { if (missing(box).length) box.scrollTop = 0; }, t); });   /* 이메일 칸으로 내려가지 않고 동의 칸부터 보이게 */
    geo().then(function (g) {
      var e = w.querySelector('.cf-w1'), c = g && String(g.country || '').slice(0, 2), s = String(get('cf_country') || '').toUpperCase();
      if (!c) { e.textContent = '📍 접속한 나라를 확인하지 못했어요. 공통 처리방침이 적용돼요.'; return; }
      e.innerHTML = '📍 접속한 나라: <b></b> · 이 나라의 기준이 적용돼요 (<a href="/privacy-center/" target="_blank" rel="noopener">나라별 부속서</a>)'; e.querySelector('b').textContent = cname(c);
      if (/^[A-Z]{2}$/.test(s) && s !== c) { var d = document.createElement('div'); d.textContent = '⚠️ 설정한 나라(' + cname(s) + ')와 달라요. 개인정보 기준과 쓸 수 있는 기능은 접속한 나라를 따라요.'; e.appendChild(d); }
    });
  }
  function missing(box) {
    var a = [], age = box.querySelector('.cf-agein'); if (age && !age.checked) a.push(age.closest('label'));
    [].forEach.call(box.querySelectorAll('.cf-need'), function (l) { if (!l.querySelector('input').checked) a.push(l); });
    var x = box.querySelector('.cf-xfer'), xi = x && x.querySelector('input'); if (xi && x.offsetHeight > 0 && !xi.checked) a.push(x);   /* 국외 이전 동의가 필요한 나라에서만 보이는 칸 */
    return a;
  }
  function gate(e, box) {
    if (!box.querySelector('.cf-need')) return;
    var a = missing(box); if (!a.length) { watchRec(); return; }
    e.preventDefault(); e.stopImmediatePropagation();
    a.forEach(function (l) { l.classList.add('bad'); });
    var m = box.querySelector('.cf-msg'); if (m) { m.className = 'cf-msg err'; m.textContent = '필수 칸 ' + a.length + '개를 먼저 눌러 주세요.'; }
    try { a[0].scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (x) {}
  }
  window.addEventListener('click', function (e) { var b = e.target && e.target.closest ? e.target.closest('#cf-login .cf-google,#cf-login .cf-send') : null; if (b) gate(e, b.closest('#cf-login')); }, true);
  window.addEventListener('keydown', function (e) { if (e.key !== 'Enter' || !e.target || !e.target.closest) return; var b = e.target.closest('#cf-login'); if (b && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox') gate(e, b); }, true);
  /* 로그인한 뒤 한 번 기록 */
  function record() {
    var m = memo(), s = session(); if (!s || !(m.terms && m.privacy && m.basic)) return false;
    var id = String((s.user && s.user.id) || ''), mark = VER + ':' + id; if (get(REC) === mark) return true;
    put(REC, mark);
    fetch('/api/geo-policy', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + s.access_token }, body: JSON.stringify({ op: 'consent', kind: 'need' }) }).then(function (r) { return r.json(); }).then(function (j) { if (!j || !j.saved) put(REC, null); })['catch'](function () { put(REC, null); });
    return true;
  }
  var recT = 0;
  function watchRec() { if (recT) return; var n = 0; recT = setInterval(function () { if (record() || ++n > 100) { clearInterval(recT); recT = 0; } }, 3000); }
  function look() { dress(document.getElementById('cf-login')); }
  function boot() { look(); new MutationObserver(look).observe(document.body, { childList: true }); record(); }
  if (document.body) boot(); else document.addEventListener('DOMContentLoaded', boot);

  /* ── ② 🎙 마이크 첫 설명 ── */
  var inApp = /CoverfoSori/i.test(navigator.userAgent || '') || !!window.CoverfoApp, granted = false, asking = null;
  try { if (navigator.permissions) navigator.permissions.query({ name: 'microphone' }).then(function (p) { granted = p.state === 'granted'; p.onchange = function () { granted = p.state === 'granted'; }; })['catch'](function () {}); } catch (e) {}
  function micOk() { var v = get(MIC); return inApp || v === VER || (granted && v !== 'off'); }
  function tapped() { try { var u = navigator.userActivation; return u ? !!u.isActive : true; } catch (e) { return true; } }
  function micAsk() {
    if (asking) return asking;
    css(); var p = location.pathname, extra = /^\/world\/live/.test(p) ? '방송하는 동안의 소리는 보는 사람에게 전달돼요' : /^\/vnote/.test(p) ? '녹음한 소리는 글로 바꾼 뒤 저장하지 않고, 바꾼 글만 내 계정에 저장해요' : '녹음 파일은 coverfo 서버에 저장하지 않아요';
    return (asking = new Promise(function (done) {
      var d = document.createElement('div'); d.id = 'cf-mic-ask'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', '마이크 사용 안내');
      d.innerHTML = '<div class="b"><h2>🎙 마이크를 쓸게요</h2>말로 시키거나 소리로 대화할 때만 써요.<ul><li>말을 글자로 바꾸는 일은 폰(브라우저)의 음성 인식이, 소리 비서 대화는 인공지능(Google Gemini 또는 OpenAI)이 처리해요</li><li>' + extra + '</li><li>허용하지 않아도 글로 쓰는 기능은 그대로 쓸 수 있어요</li></ul><div class="r"><button type="button" class="n">나중에</button><button type="button" class="y">계속</button></div></div>';
      function end(y) { d.remove(); asking = null; if (y) put(MIC, VER); done(y); }
      d.querySelector('.y').onclick = function () { end(true); }; d.querySelector('.n').onclick = function () { end(false); };
      d.addEventListener('click', function (e) { if (e.target === d) end(false); });
      document.body.appendChild(d); d.querySelector('.y').focus();
    }));
  }
  if (!inApp) {
    /* 홈의 🎙 · 소리 아이콘: 누른 것을 붙잡고, [계속]이면 그대로 다시 누른다 */
    window.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('#cf-live-btn,#cf-live-fab,button[data-cf-mic],button[title="음성 입력"]') : null;
      if (!b || micOk()) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (!asking) micAsk().then(function (y) { if (y) b.click(); });
    }, true);
    /* 다른 화면의 마이크 단추 */
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition, P = SR && SR.prototype, st = P && P.start;
    if (typeof st === 'function') P.start = function () {
      var me = this, a = arguments; if (micOk() || !tapped()) return st.apply(me, a);
      micAsk().then(function (y) {
        if (y) { try { st.apply(me, a); } catch (e) {} return; }
        try { var ev = new Event('error'); ev.error = 'not-allowed'; me.dispatchEvent(ev); me.dispatchEvent(new Event('end')); } catch (e) {}
      });
    };
    var md = navigator.mediaDevices;
    if (location.pathname !== '/' && md && md.getUserMedia) { var gum = md.getUserMedia.bind(md); md.getUserMedia = function (c) { if (!c || !c.audio || micOk() || !tapped()) return gum(c); return micAsk().then(function (y) { if (y) return gum(c); throw new DOMException('Permission denied', 'NotAllowedError'); }); }; }
  }
  window.cfConsent = { ver: VER, micOk: micOk, micAsk: micAsk };
})();
