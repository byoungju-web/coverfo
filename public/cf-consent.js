/* coverfo 📝 동의 화면 — public/cf-consent.js (v910)
   © 2026 coverfo All Rights Reserved
   ① 로그인 창: 필수 동의를 하나씩 따로 (만 18세 · 이용약관 · 처리방침 확인 · 계정 기본 정보) + 접속한 나라 · 정보가 가는 나라 펼쳐 보기
      · 로그인 단추(구글·이메일·비밀번호·코드)를 누를 때 빠진 칸이 있으면 멈추고 어느 칸인지 알려 준다. 나이·국외 이전 칸은 홈의 예전 코드 그대로.
      · 로그인한 뒤 동의 기록을 서버(cf_consent)에 한 번 남긴다 → 🛡️ 보호 센터 '내가 한 동의'에서 보임
   ② 🎙 마이크: 처음 쓸 때 한 번만 왜 쓰는지 알려 주고 [계속]을 눌러야 켠다.
      · 이미 이 폰에서 마이크를 허용해 쓰던 분에게는 나오지 않는다 · 소리 앱(CoverfoSori)은 앱이 직접 물으므로 아무것도 하지 않는다
      · 듣기·틱 소리 끄기 코드는 건드리지 않는다 (누른 것을 잠깐 붙잡았다가 그대로 다시 넘겨 줄 뿐)
   ③ v893 🍁 캐나다에서 접속하면 로그인 창에 '퀘벡 주에 살지 않아요' 칸 (이미 로그인한 분에게는 한 번 묻는 창)
      · 퀘벡에 산다고 하면 내 데이터 다운로드·계정 삭제만 안내 (퀘벡 주에서 접속하는 것은 서버가 이미 막음 — geo-config.js CA-QC)
   ④ v893 🇺🇸 미국(미국령 포함)에서는 폰이 이미 허용했어도 마이크 동의를 한 번 받고 기록(cf_consent kind 'mic')을 남긴다
      · v894 소리 앱(v63부터)은 앱이 직접 동의 창을 보여 주고(UsMic.kt), 여기서는 나라를 알려 주고 동의 기록만 남긴다. 예전 앱은 그대로
   ⑤ v899 🇮🇳 인도에서 접속하면 로그인하기 전에 따로 된 고지문(cf-in.js · 영어·힌디어·한국어)을 보여 주고 항목마다 동의를 받는다. 이미 로그인한 분에게는 이 기기에서 한 번만 보여 준다
   ⑥ v901 🚨 유출 안내문과 👤 대신할 사람의 요청을 로그인한 인도 이용자에게 띄움 (functions/api/india.js)
   불러오는 곳: cf-ui-lang.js · cf-loc.js (한 번만) */
(function () {
  'use strict';
  if (window.cfConsent) return;
  var VER = '2026-12-28', KEY = 'cf_need_ok', REC = 'cf_need_rec', MIC = 'cf_mic_ok';
  var V93 = '2026-12-29', NQ = 'cf_nq', MUS = 'cf_mic_us', US = ' US PR GU VI AS MP ';   /* v893 — 문구를 바꾸면 V93 과 geo-policy.js 의 V93_VER 을 같이 올림 */
  var INV = '2026-12-30.2', INK = 'cf_in_notice';   /* v899 — cf-in.js VER · geo-policy.js IN_VER 과 같게 */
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
      '.cf-sheet{position:fixed;inset:0;z-index:2147483200;background:rgba(20,12,48,.5);display:flex;align-items:flex-end;justify-content:center;font-family:inherit}' +
      '.cf-sheet .b{width:100%;max-width:480px;background:#fff;color:#1c1440;border-radius:24px 24px 0 0;padding:22px 20px calc(20px + env(safe-area-inset-bottom));font-size:15px;line-height:1.6}' +
      '.cf-sheet h2{margin:0 0 8px;font-size:19px;font-weight:800}.cf-sheet ul{margin:8px 0 0;padding-left:19px;list-style:disc}.cf-sheet li{margin-top:4px}.cf-sheet .r{display:flex;gap:10px;margin-top:16px}' +
      '.cf-sheet button{flex:1;min-height:50px;border:0;border-radius:15px;font-weight:700;font-size:15.5px;line-height:1.2;font-family:inherit;cursor:pointer;background:#efeaff;color:#4a2fd0}.cf-sheet button.y{flex:1.6;background:#5b3df5;color:#fff}' +
      '.cf-sheet .b{max-height:92vh;max-height:92dvh;overflow-y:auto}.cf-sheet p{margin:10px 0 0;font-size:13px;line-height:1.5;color:#5a5078}' +
      '#cf-login .cf-qcb{display:block;width:100%;margin:6px 0 0;padding:8px 4px;min-height:40px;border:0;background:none;color:#5b3df5;text-decoration:underline;font-size:12.5px;line-height:1.45;text-align:left;font-family:inherit;cursor:pointer}';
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
  function geo() { return GEO || (GEO = window.__cfGeo || (window.__cfGeo = fetch('/api/geo-policy', { cache: 'no-store' }).then(function (r) { return r.json(); })['catch'](function () { return null; }))); }   /* v897 cf-loc.js 와 나눠 씀 */
  /* v893 접속한 나라를 30분 동안 기억 (누르는 순간 바로 알 수 있게) */
  var CC = ''; try { var c0 = JSON.parse(get('cf_geo_c') || 'null'); if (c0 && Date.now() - c0.t < 18e5) CC = c0.c; } catch (e) {}
  function seeGeo() { return geo().then(function (g) { if (g && g.country) { CC = String(g.country); put('cf_geo_c', JSON.stringify({ c: CC, t: Date.now(), o: g.off || [] })); } return CC; }); }
  function isUS() { return !!CC && US.indexOf(' ' + CC + ' ') >= 0; }
  function send(kind, lang) { var s = session(); if (!s) return Promise.resolve(false); return fetch('/api/geo-policy', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + s.access_token }, body: JSON.stringify({ op: 'consent', kind: kind, lang: lang }) }).then(function (r) { return r.json(); }).then(function (j) { return !!(j && j.saved); })['catch'](function () { return false; }); }
  /* 기기에서 한 동의를 로그인한 계정에 한 번만 기록 */
  var TRY = {};
  function once(kind, key) { if ((TRY[kind] || 0) > 1) return; var s = session(), id = s && String((s.user && s.user.id) || ''); if (!id || get(key) !== V93) return; var k = key + '_rec', m = V93 + ':' + id; if (get(k) === m) return; put(k, m); TRY[kind] = (TRY[kind] || 0) + 1; send(kind).then(function (y) { if (y) TRY[kind] = 0; else put(k, null); }); }
  /* v894 소리 앱: 나라를 알려 주고, 앱에서 동의했으면 같은 기록을 남김 (앱에 이 기능이 없으면 아무것도 안 함) */
  function appMic() { try { var A = window.CoverfoApp; if (!A || typeof A.usMic !== 'function') return; if (CC) A.usMicCountry(CC); var v = String(A.usMic()); if (v === V93) { if (get(MUS) !== V93) { put(MUS, V93); put(MUS + '_rec', null); } if (isUS()) once('mic', MUS); } } catch (e) {} }
  function rec93() { appMic(); inRec(); if (CC === 'CA') once('not_qc', NQ); if (isUS() && !window.CoverfoApp) once('mic', MUS); }

  /* ── ③ 🍁 퀘벡 ── */
  function rights() { put(NQ, 'qc'); try { sessionStorage.setItem('cf_rights', '1'); } catch (e) {} }
  function quebecRow(box, after) {
    if (CC !== 'CA' || box.querySelector('[data-need="nq"]')) return;
    var l = document.createElement('label'); l.className = 'cf-age cf-need'; l.setAttribute('data-need', 'nq');
    l.innerHTML = '<input type="checkbox"' + (get(NQ) === V93 ? ' checked' : '') + '><span>퀘벡 주에 살지 않아요<small>(필수) 퀘벡 주에 사는 분에게는 아직 서비스를 제공하지 않아요<br><span lang="en">I do not live in Quebec</span> · <span lang="fr">Je n’habite pas au Québec</span></small></span>';
    l.firstChild.addEventListener('change', function () { put(NQ, this.checked ? V93 : null); l.classList.remove('bad'); });
    after.parentNode.insertBefore(l, after.nextSibling);
    var b = document.createElement('button'); b.type = 'button'; b.className = 'cf-qcb'; b.textContent = '퀘벡에 살고 예전에 가입했다면: 내 데이터 받기·계정 삭제만 하기';
    b.addEventListener('click', function () { rights(); l.style.display = 'none'; b.disabled = true; b.textContent = '✓ 예전에 가입한 계정으로 로그인하면 내 데이터 받기와 계정 삭제만 할 수 있어요'; });
    l.parentNode.insertBefore(b, l.nextSibling);
  }
  function passed() { if (/^\/(privacy-center|privacy|terms|india)(\/|$)/.test(location.pathname)) return true; try { return Date.now() - Number(sessionStorage.getItem('cf_qc_pass') || 0) < 6e5; } catch (e) { return false; } }
  function quebecAsk() {
    if (CC !== 'CA' || !session() || get(NQ) === V93 || passed() || document.getElementById('cf-qc-ask')) return;
    try { if (window.top !== window) return; } catch (e) { return; }   /* 덮개 안 화면은 바깥 홈이 물음 */
    css(); var d = document.createElement('div'); d.id = 'cf-qc-ask'; d.className = 'cf-sheet'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', '퀘벡 주 거주 확인');
    function end() { d.remove(); }
    function no() {
      d.innerHTML = '<div class="b"><h2>🍁 퀘벡 주는 아직 준비 중이에요</h2>퀘벡 주에 사는 분에게는 아직 서비스를 제공하지 않아요. 예전에 가입했다면 내 데이터를 받거나 계정을 삭제할 수 있어요.<p lang="en">coverfo is not yet offered to residents of Quebec. You can still download your data or delete your account.</p><p lang="fr">coverfo n’est pas encore offert aux résidents du Québec. Vous pouvez télécharger vos données ou supprimer votre compte.</p><div class="r"><button type="button" class="n">잘못 골랐어요</button><button type="button" class="y">🛡️ 내 데이터·계정 삭제</button></div></div>';
      d.querySelector('.n').onclick = ask; d.querySelector('.y').onclick = function () { location.href = '/privacy-center/'; };
    }
    function ask() {
      d.innerHTML = '<div class="b"><h2>🍁 퀘벡 주에 살고 있나요?</h2>캐나다에서 접속해서 한 번만 물어봐요. 퀘벡 주에 사는 분에게는 아직 서비스를 제공하지 않아요.<p><span lang="en">Do you live in Quebec?</span> · <span lang="fr">Habitez-vous au Québec ?</span></p><div class="r"><button type="button" class="n">네 · Yes · Oui</button><button type="button" class="y">아니요 · No · Non</button></div></div>';
      d.querySelector('.n').onclick = function () { rights(); no(); }; d.querySelector('.y').onclick = function () { put(NQ, V93); try { sessionStorage.removeItem('cf_rights'); } catch (e) {} end(); rec93(); };
    }
    if (get(NQ) === 'qc') no(); else ask();
    document.body.appendChild(d);
  }
  /* ── ⑤ 🇮🇳 인도 ── */
  var inJs = null;
  function inLoad() { return inJs || (inJs = new Promise(function (ok, no) { if (window.cfIn) return ok(); var s = document.createElement('script'); s.src = '/cf-in.js?v=901'; s.onload = ok; s.onerror = function () { inJs = null; no(); }; (document.head || document.documentElement).appendChild(s); })); }
  function inOk() { return String(get(INK) || '').indexOf(INV + '/') === 0; }
  function inRec() {
    var s = session(), id = s && String((s.user && s.user.id) || ''); if (!id || CC !== 'IN' || !inOk() || (TRY.in_notice || 0) > 1) return;
    var v = get(INK), m = v + ':' + id; if (get(INK + '_rec') === m) return;
    put(INK + '_rec', m); TRY.in_notice = (TRY.in_notice || 0) + 1; send('in_notice', v.split('/')[1]).then(function (y) { if (y) TRY.in_notice = 0; else put(INK + '_rec', null); });
  }
  function inAgree(box, l) {
    inLoad().then(function () {
      window.cfIn.open('agree', function (g) {
        if (!g) return; put(INK, INV + '/' + g); put(INK + '_rec', null); l.querySelector('input').checked = true; l.classList.remove('bad');
        /* 고지문에서 항목마다 누른 동의를 로그인 창의 같은 칸에 옮김 */
        [box.querySelector('.cf-agein')].concat([].slice.call(box.querySelectorAll('.cf-need:not([data-need="nq"]):not([data-need="in"]) input')), [box.querySelector('.cf-xfer input')]).forEach(function (c) { if (c && !c.checked) c.click(); });
        var q = box.querySelector('.cf-allq'); if (q) q.style.display = 'none'; var m = box.querySelector('.cf-msg'); if (m) { m.className = 'cf-msg'; m.textContent = ''; } box.scrollTop = box.scrollHeight;
      });
    }, function () { var m = box.querySelector('.cf-msg'); if (m) { m.className = 'cf-msg err'; m.textContent = 'Please check your connection and try again. / 인터넷 연결을 확인해 주세요.'; } });
  }
  function inRow(box, before) {
    if (CC !== 'IN' || box.querySelector('[data-need="in"]')) return;
    var l = document.createElement('label'); l.className = 'cf-age cf-need notranslate'; l.setAttribute('data-need', 'in'); l.setAttribute('translate', 'no'); l.setAttribute('data-cf-noui', '');
    l.innerHTML = '<input type="checkbox"' + (inOk() ? ' checked' : '') + '><span><b lang="en">🇮🇳 Read the notice and agree</b><small><span lang="hi">सूचना पढ़ें और सहमति दें</span> · 인도 고지문 읽고 동의하기 (필수)</small></span>';
    l.addEventListener('click', function (e) { e.preventDefault(); inAgree(box, l); });
    before.parentNode.insertBefore(l, before);
    if (!inOk()) inAgree(box, l);
  }
  function inAsk() {
    if (CC !== 'IN' || !session() || inOk() || passed() || document.getElementById('cf-in-ask')) return;
    try { if (window.top !== window) return; } catch (e) { return; }
    inLoad().then(function () { if (!document.getElementById('cf-login')) window.cfIn.open('read', function (g) { put(INK, INV + '/' + g); inRec(); inAlert(); }); }, function () {});
  }
  /* v901 🚨 유출 안내문 · 👤 대신할 사람의 요청 — 인도에서 접속했거나 인도 고지문을 본 기기에서만, 10분에 한 번 물어봄 */
  function inApi(b) { var s = session(); return fetch('/api/india', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (s ? s.access_token : '') }, body: JSON.stringify(b) }).then(function (r) { return r.json(); }); }
  function inAlert() {
    if ((CC !== 'IN' && !get(INK)) || (CC === 'IN' && !inOk() && !passed()) || !session() || document.getElementById('cf-in-ask')) return;   /* 고지문을 먼저 보여 주고 그다음에 */
    try { if (window.top !== window) return; if (Date.now() - Number(sessionStorage.getItem('cf_in_al') || 0) < 6e5) return; sessionStorage.setItem('cf_in_al', String(Date.now())); } catch (e) { return; }
    inApi({ op: 'alert' }).then(function (j) {
      if (!j || !j.ok || !(j.breach || j.claim)) return;
      return inLoad().then(function () {
        if (document.getElementById('cf-in-ask')) { try { sessionStorage.removeItem('cf_in_al'); } catch (e) {} return; }
        function two() { if (j.claim) window.cfIn.tell('claim', j.claim, function (y) { inApi({ op: y ? 'nom_stop' : 'nom_keep' })['catch'](function () {}); }); }
        if (!j.breach) return two();
        window.cfIn.tell('breach', j.breach.body, function () { inApi({ op: 'breach_seen', id: j.breach.id })['catch'](function () {}); two(); });
      });
    })['catch'](function () {});
  }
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
    q.addEventListener('click', function () { [age].concat([].slice.call(box.querySelectorAll('.cf-need:not([data-need="nq"]):not([data-need="in"])'))).forEach(function (l) { var c = l.querySelector('input'); if (c && !c.checked) c.click(); }); q.style.display = 'none'; });
    after.parentNode.insertBefore(q, after.nextSibling);
    if (missing(box).length === 0) q.style.display = 'none';
    quebecRow(box, q); inRow(box, age); seeGeo().then(function () { quebecRow(box, q); inRow(box, age); });   /* v893 — '모두 누르기'에는 넣지 않음: 사실을 직접 확인하는 칸 */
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
    [].forEach.call(box.querySelectorAll('.cf-need'), function (l) { if (!l.querySelector('input').checked && !(l.getAttribute('data-need') === 'nq' && get(NQ) === 'qc')) a.push(l); });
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
  function watchRec() { if (recT) return; var n = 0; recT = setInterval(function () { rec93(); quebecAsk(); if (record() || ++n > 100) { clearInterval(recT); recT = 0; } }, 3000); }
  function look() { dress(document.getElementById('cf-login')); }
  function boot() { look(); new MutationObserver(look).observe(document.body, { childList: true }); record(); rec93(); seeGeo().then(function () { rec93(); quebecAsk(); inAsk(); inAlert(); }); }
  if (document.body) boot(); else document.addEventListener('DOMContentLoaded', boot);

  /* ── ② 🎙 마이크 첫 설명 ── */
  var inApp = /CoverfoSori/i.test(navigator.userAgent || '') || !!window.CoverfoApp, granted = false, asking = null;
  try { if (navigator.permissions) navigator.permissions.query({ name: 'microphone' }).then(function (p) { granted = p.state === 'granted'; p.onchange = function () { granted = p.state === 'granted'; }; })['catch'](function () {}); } catch (e) {}
  function needUs() { return !inApp && isUS() && get(MUS) !== V93; }   /* v893 */
  function local() { return !!(window.cfMode && !inApp && window.cfMode.get() === 'local'); }   /* v910 📱 로컬 모드에서는 말소리를 보내기 전에 연결 모드 동의를 함께 받음 */
  function micOk() { var v = get(MIC); if (needUs() || local()) return false; return inApp || v === VER || (granted && v !== 'off'); }
  function tapped() { try { var u = navigator.userActivation; return u ? !!u.isActive : true; } catch (e) { return true; } }
  function micAsk() {
    if (asking) return asking;
    css(); var us = isUS(), lo = local(), p = location.pathname, extra = /^\/world\/live/.test(p) ? '방송하는 동안의 소리는 보는 사람에게 전달돼요' : /^\/vnote/.test(p) ? '녹음한 소리는 글로 바꾼 뒤 저장하지 않고, 바꾼 글만 내 계정에 저장해요' : '녹음 파일은 coverfo 서버에 저장하지 않아요';
    return (asking = new Promise(function (done) {
      var d = document.createElement('div'); d.id = 'cf-mic-ask'; d.className = 'cf-sheet'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', '마이크 사용 안내');
      d.innerHTML = '<div class="b"><h2>' + (us ? '🎙 마이크 사용에 동의해 주세요' : '🎙 마이크를 쓸게요') + '</h2>말로 시키거나 소리로 대화할 때만 써요.<ul><li>말을 글자로 바꾸는 일은 폰(브라우저)의 음성 인식이, 소리 비서 대화는 인공지능(Google Gemini 또는 OpenAI)이 처리해요</li><li>' + extra + '</li>' + (lo ? '<li><b>지금은 📱 로컬 모드예요.</b> 계속하면 🔌 연결 모드로 바뀌고, 말소리와 말한 내용이 브라우저의 음성 인식 회사(크롬은 Google)와 coverfo 서버로 전달돼요</li>' : '') + (us ? '<li>목소리로 누구인지 알아내지 않고, 목소리 특징(성문)을 만들거나 저장하지 않아요</li><li>다른 사람의 말이 함께 들어간다면 먼저 그분의 동의를 받아 주세요</li><li>동의한 날짜와 나라를 내 계정에 기록하고, 🛡️ 개인정보 보호 센터에서 언제든 끌 수 있어요</li>' : '') + '<li>허용하지 않아도 글로 쓰는 기능은 그대로 쓸 수 있어요</li></ul>' + (us ? '<p lang="en">I agree that my voice is sent to the speech and AI services above to answer me. coverfo does not identify me by my voice or create a voiceprint. I will get consent from others who may be heard.</p>' : '') + '<div class="r"><button type="button" class="n">나중에</button><button type="button" class="y">' + (us ? '동의 · I agree' : '계속') + '</button></div></div>';
      function end(y) { d.remove(); asking = null; if (y) { if (lo) window.cfMode.set('link'); put(MIC, VER); if (us) { put(MUS, V93); put(MUS + '_rec', null); rec93(); } } done(y); }
      d.querySelector('.y').onclick = function () { end(true); }; d.querySelector('.n').onclick = function () { end(false); };
      d.addEventListener('click', function (e) { if (e.target === d) end(false); });
      document.body.appendChild(d); d.querySelector('.y').focus();
    }));
  }
  if (!inApp) {
    /* 홈의 🎙 · 소리 아이콘: 누른 것을 붙잡고, [계속]이면 그대로 다시 누른다 */
    window.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('#cf-live-btn,#cf-live-fab,button[data-cf-mic],button[title="음성 입력"]' + (needUs() ? ',#cf-live-go' : '')) : null;
      if (!b || micOk()) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (!asking) micAsk().then(function (y) { if (y) b.click(); });
    }, true);
    /* 다른 화면의 마이크 단추 */
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition, P = SR && SR.prototype, st = P && P.start;
    if (typeof st === 'function') P.start = function () {
      var me = this, a = arguments; if (micOk() || (!tapped() && !needUs() && !local())) return st.apply(me, a);
      micAsk().then(function (y) {
        if (y) { try { st.apply(me, a); } catch (e) {} return; }
        try { var ev = new Event('error'); ev.error = 'not-allowed'; me.dispatchEvent(ev); me.dispatchEvent(new Event('end')); } catch (e) {}
      });
    };
    var md = navigator.mediaDevices;
    if (location.pathname !== '/' && md && md.getUserMedia) { var gum = md.getUserMedia.bind(md); md.getUserMedia = function (c) { if (!c || !c.audio || micOk() || (!tapped() && !needUs() && !local())) return gum(c); return micAsk().then(function (y) { if (y) return gum(c); throw new DOMException('Permission denied', 'NotAllowedError'); }); }; }
    /* v893 홈은 미국에서만 — 다른 나라에서는 홈의 마이크 여는 길을 바꾸지 않음 */
    else if (md && md.getUserMedia) seeGeo().then(function () { if (!isUS()) return; var g0 = md.getUserMedia.bind(md); md.getUserMedia = function (c) { if (!c || !c.audio || !needUs()) return g0(c); return micAsk().then(function (y) { if (y) return g0(c); throw new DOMException('Permission denied', 'NotAllowedError'); }); }; });
  }
  /* 보호 센터에서 마이크를 끄면 미국 동의도 철회로 기록 */
  function micOff() { put(MIC, 'off'); if (get(MUS)) { put(MUS, null); put(MUS + '_rec', null); send('mic_off'); } }
  window.cfConsent = { ver: VER, micOk: micOk, micAsk: micAsk, needUs: needUs, micOff: micOff, appMic: appMic };
})();
