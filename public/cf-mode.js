/* coverfo 📱 로컬 모드 · 🔌 연결 모드 화면 — public/cf-mode.js (v910)
   · ask(): 연결이 필요할 때 뜨는 동의 창 · toast(): 거절한 뒤의 짧은 안내 · panel(): 두 모드 고르기 · home(): 홈 입력칸 위 단추와 설정 줄
   · 판단과 막기는 cf-gate.js. 여기는 화면만 */
(function () {
  'use strict';
  if (window.cfModeUi) return;
  var css = document.createElement('style'); css.id = 'cf-mode-css';
  css.textContent = '.cf-md{position:fixed;inset:0;z-index:2147483300;background:rgba(20,12,48,.5);display:flex;align-items:flex-end;justify-content:center;font-family:inherit}' +
    '.cf-md .b{box-sizing:border-box;width:100%;max-width:480px;max-height:92vh;max-height:92dvh;overflow-y:auto;background:#fff;color:#1c1440;border-radius:24px 24px 0 0;padding:22px 20px calc(20px + env(safe-area-inset-bottom));font-size:15px;line-height:1.6;text-align:left;word-break:keep-all}' +
    '.cf-md h2{margin:0 0 6px;font-size:20px;line-height:1.35;font-weight:800}.cf-md p{margin:6px 0 0}.cf-md .s{font-size:13.5px;color:#574d78}.cf-md ul{margin:10px 0 0;padding-left:19px;list-style:disc}.cf-md li{margin-top:4px}.cf-md a{color:#5b3df5;text-decoration:underline}' +
    '.cf-md button{font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}.cf-md .r{display:flex;gap:10px;margin-top:16px}.cf-md .r button,.cf-md .go{flex:1;min-height:52px;border:0;border-radius:15px;background:#efeaff;color:#4a2fd0;font-weight:700;font-size:15.5px;line-height:1.25;padding:6px 8px}.cf-md .r .y{flex:1.4;background:#5b3df5;color:#fff}' +
    '.cf-md .go{display:block;width:100%;margin-top:12px}' +
    '.cf-md .m{display:block;width:100%;margin-top:10px;padding:14px;border:2px solid #e3dcf8;border-radius:18px;background:#fff;color:#1c1440;text-align:left;font-size:14px;line-height:1.55}.cf-md .m b{font-size:16.5px}.cf-md .m.on{border-color:#5b3df5;background:#f7f4ff}.cf-md .m i{float:right;font-style:normal;font-weight:800;font-size:13px;color:#5b3df5}.cf-md .m span{display:block;margin-top:3px;color:#3e3560}' +
    '.cf-md button:focus-visible,#cf-mode-b:focus-visible{outline:3px solid #b9a9ff;outline-offset:2px}' +
    '#cf-mode-b{position:absolute;z-index:3;box-sizing:border-box;height:34px;padding:0 13px;border:1px solid #d9d0f7;border-radius:999px;background:#fff;color:#2a2340;font:700 13px/1 inherit;font-family:inherit;letter-spacing:-.02em;white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent}#cf-mode-b.link{color:#0b6b45;border-color:#bfe6d2}' +
    '#cf-mode-t{position:fixed;left:12px;right:12px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:2147483250;max-width:480px;margin:0 auto;display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:16px;background:#1c1440;color:#fff;font-size:14px;line-height:1.45;font-weight:600}#cf-mode-t span{flex:1}#cf-mode-t button{flex:none;min-height:42px;padding:0 14px;border:0;border-radius:12px;background:#fff;color:#1c1440;font:700 14px/1.2 inherit;font-family:inherit;cursor:pointer}';
  (document.head || document.documentElement).appendChild(css);

  function sheet(label, html) {
    var d = document.createElement('div'), back = document.activeElement; d.className = 'cf-md'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', label);
    d.innerHTML = '<div class="b">' + html + '</div>'; document.body.appendChild(d);
    d.shut = function () { d.remove(); window.removeEventListener('keydown', esc, true); try { back && back.focus({ preventScroll: true }); } catch (e) {} };
    function esc(e) { if (e.key === 'Escape') { e.stopPropagation(); if (d.cancel) d.cancel(); } if (e.key === 'Tab') { var f = d.querySelectorAll('button,a[href]'); if (!f.length) return; if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); } } }
    window.addEventListener('keydown', esc, true); d.addEventListener('click', function (e) { if (e.target === d && d.cancel) d.cancel(); });
    return d;
  }
  function openLocal() { try { (window.top || window).location.href = '/local/'; } catch (e) { location.href = '/local/'; } }
  /* 준비 중인 나라인지 — 이미 받아 둔 답이 있으면 그것을 씀 */
  function geo() { var g = window.__cfGeo || (window.__cfGeo = fetch('/api/geo-policy', { cache: 'no-store' }).then(function (r) { return r.json(); })['catch'](function () { return null; })); return Promise.race([g, new Promise(function (ok) { setTimeout(function () { ok(null); }, 2500); })]); }

  function ask() {
    return geo().then(function (g) {
      return new Promise(function (done) {
        var wait = g && g.status && g.status !== 'ok', d;
        if (wait) {
          d = sheet('로컬 모드 안내', '<h2>📱 이 지역에서는 로컬 모드로 쓸 수 있어요</h2><p>지금 계신 곳에서는 연결 기능을 아직 준비하고 있어요. 쓴 내용은 보내지 않았어요.</p><p class="s">타이머·메모·일정·계산·긴급번호는 폰 안에서 그대로 쓸 수 있어요.</p><div class="r"><button type="button" class="n">닫기</button><button type="button" class="y">📱 로컬 화면 열기</button></div>');
          d.querySelector('.y').onclick = function () { d.shut(); done(false); openLocal(); };
        } else {
          d = sheet('연결 모드 동의', '<h2>🔌 연결 모드로 바꿀까요?</h2><p>지금은 📱 로컬 모드예요. 이 기능은 쓴 내용을 서버로 보내야 답을 받을 수 있어요.</p><ul><li><b>보내는 것</b>: 내가 쓴 글과 말, 고른 사진, 허락한 위치</li><li><b>쓰는 곳</b>: AI 답변, 장소 검색, 예약, 번역, 뉴스</li><li><b>받는 곳</b>: coverfo 서버와 AI·지도·검색 회사 (한국·미국 등)</li></ul><p class="s">한 번만 물어봐요. 홈의 모드 단추에서 언제든 다시 바꿀 수 있어요. <a href="/privacy" target="_blank" rel="noopener">처리방침 보기</a></p><div class="r"><button type="button" class="n">로컬 그대로</button><button type="button" class="y">동의하고 연결</button></div>');
          d.querySelector('.y').onclick = function () { d.shut(); done(true); };
        }
        d.cancel = d.querySelector('.n').onclick = function () { d.shut(); done(false); };
        d.querySelector('.y').focus({ preventScroll: true });
      });
    });
  }
  var tt = 0;
  function toast() {
    var t = document.getElementById('cf-mode-t'); if (t) t.remove(); clearTimeout(tt);
    t = document.createElement('div'); t.id = 'cf-mode-t'; t.setAttribute('role', 'status'); t.innerHTML = '<span>📱 로컬 모드라서 보내지 않았어요.</span><button type="button">연결하기</button>';
    t.querySelector('button').onclick = function () { t.remove(); window.cfMode.ask('toast'); };
    document.body.appendChild(t); tt = setTimeout(function () { t.remove(); }, 6000);
  }
  function panel() {
    var on = window.cfMode.get(), d = sheet('모드 고르기', '<h2>어떻게 쓸까요?</h2>' +
      '<button type="button" class="m" data-m="local"><i></i><b>📱 로컬 모드</b><span>타이머, 메모, 일정, 계산, 긴급번호, 앱 열기</span><span>내가 쓴 내용을 서버로 보내지 않아요. 가입하지 않아도 돼요.</span></button>' +
      '<button type="button" class="m" data-m="link"><i></i><b>🔌 연결 모드</b><span>AI 답변, 장소 검색, 예약, 번역, 뉴스</span><span>동의한 뒤에만 쓴 내용을 서버로 보내요.</span></button>' +
      '<button type="button" class="go">📱 로컬 화면 열기</button><p class="s">로컬 모드에서도 화면을 그릴 때 필요한 나라 코드와 화면 글자 번역은 받아 와요. 로컬 화면에서는 그것도 하지 않아요.</p>');
    function mark() { on = window.cfMode.get(); Array.prototype.forEach.call(d.querySelectorAll('.m'), function (b) { var y = b.getAttribute('data-m') === on; b.classList.toggle('on', y); b.setAttribute('aria-pressed', y ? 'true' : 'false'); b.querySelector('i').textContent = y ? '✓ 지금' : ''; }); }
    mark(); d.cancel = d.shut; d.querySelector('.go').onclick = openLocal;
    d.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.m') : null, m = b && b.getAttribute('data-m'); if (!m) return;
      if (m === on) { d.shut(); return; }
      if (m === 'link') { d.shut(); window.cfMode.ask('panel'); return; }
      window.cfMode.set('local'); mark(); setTimeout(d.shut, 350);
    });
    d.querySelector('.m.on').focus({ preventScroll: true });
  }

  /* ── 홈 ── */
  var btn = null, line = null;
  function box() { return document.querySelector('.v4-inwrap textarea') || document.querySelector('textarea[placeholder*="시켜만"]'); }
  function name() { return window.cfMode.get() === 'link' ? '🔌 연결 모드' : '📱 로컬 모드'; }
  function paint() {
    if (btn) { btn.textContent = name(); btn.classList.toggle('link', window.cfMode.get() === 'link'); btn.setAttribute('aria-label', name() + ' · 눌러서 바꾸기'); }
    if (line) line.querySelector('small').textContent = '지금 ' + name();
  }
  /* 입력칸(둥근 흰 칸)의 오른쪽 위 빈자리. 빈자리가 모자라거나 다른 것이 있으면 보이지 않게 하고 설정 줄만 둔다 */
  function place() {
    var t = box(); if (!t || document.hidden) return;
    var c = t, w = innerWidth; for (var i = 0; i < 6 && c && c !== document.body; i++, c = c.parentElement) { var s = getComputedStyle(c), r0 = c.getBoundingClientRect(); if (parseFloat(s.borderTopLeftRadius) >= 14 && r0.width > Math.min(w, 760) * .7) break; }
    if (!c || c === document.body || !c.parentElement) return;
    var h = c.parentElement; if (!btn) { btn = document.createElement('button'); btn.type = 'button'; btn.id = 'cf-mode-b'; btn.onclick = function (e) { e.preventDefault(); e.stopPropagation(); panel(); }; paint(); }
    if (btn.parentNode !== h) { if (getComputedStyle(h).position === 'static') h.style.position = 'relative'; h.appendChild(btn); }
    var r = c.getBoundingClientRect(), p = h.getBoundingClientRect(); if (!r.width) return;
    btn.style.top = Math.round(r.top - p.top - h.clientTop - 42) + 'px'; btn.style.right = Math.round(p.right - r.right + 4) + 'px';
    if (r.top - 44 < 0 || r.top > innerHeight) return;   /* 화면 밖이면 전 상태 그대로 */
    if (document.querySelector('.cf-md,.cf-sheet,#cfpg.on')) return;   /* 창이 덮고 있는 동안은 그대로 */
    btn.style.visibility = 'hidden'; var x = r.right - 60, free = [r.top - 40, r.top - 10].every(function (y) { var e = document.elementFromPoint(x, y); return !e || e.contains(c) || e === h; });
    btn.style.visibility = free ? '' : 'hidden';
  }
  function setting() {
    if (line) return; var l = document.querySelector('.sb-f[data-cf-doc="lbs"]'); if (!l) return;
    var c = document.createElement('style'); c.textContent = '#cf-sb.v4-me .sb-sub>#cf-mode-s{order:33}'; document.head.appendChild(c);
    line = document.createElement('button'); line.type = 'button'; line.className = 'sb-f'; line.id = 'cf-mode-s';
    line.innerHTML = '<span>📱</span><span>로컬 · 연결 모드 <small style="color:#6d4fc2;font-weight:700"></small></span><span class="sb-r">›</span>'; line.onclick = function (e) { e.preventDefault(); panel(); };
    l.parentNode.insertBefore(line, l.nextSibling); paint();
  }
  /* 로컬 화면에서 넘어온 말: 동의한 뒤 홈 입력칸에서 쓴 것처럼 실행 */
  function handoff() {
    var t = ''; try { t = sessionStorage.getItem('cf_ask') || ''; sessionStorage.removeItem('cf_ask'); if (!t && sessionStorage.getItem('cf_ask_open')) { sessionStorage.removeItem('cf_ask_open'); if (window.cfMode.get() === 'local') window.cfMode.ask('hand'); } } catch (e) {} if (!t) return;
    window.cfMode.ask('hand').then(function (y) { if (!y) return; var n = 0, i = setInterval(function () { if (window.cfTry && box() && window.cfPaHome) { clearInterval(i); window.cfTry.run(t); } else if (++n > 60) clearInterval(i); }, 200); });
  }
  function home() { handoff(); place(); setting(); setInterval(function () { place(); setting(); }, 700); }
  window.addEventListener('cfmode', paint); window.addEventListener('storage', function (e) { if (e.key === 'cf_mode') paint(); });
  window.cfModeUi = { ask: ask, toast: toast, panel: panel, home: home };
})();
