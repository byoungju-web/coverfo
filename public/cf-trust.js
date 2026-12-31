/* coverfo 🛡️ 내 정보 한눈에 (신뢰 대시보드) — public/cf-trust.js (v915)
   © 2026 coverfo All Rights Reserved
   자리: 홈 아래 '내 정보' 탭(/myinfo/) 맨 위 #cf-trust — 홈에서 한 번에 닿음. 자세한 것은 🛡️ 개인정보 보호 센터로 이어 준다.
   · 켜진 권한: 마이크 · 위치(폰의 실제 상태 + 이 폰의 동의) · 일정(연결한 캘린더)
   · 서버에 있는 정보: /api/my-data {op:"counts"} 가 센 진짜 줄 수만. 세지 못한 것은 '확인 못 함' — '없음'이라고 하지 않는다
   · 지우기: 🎙 음성 메모 글(/api/my-data {op:"vnote_clear"}) · 📍 위치 이용 기록(동의 철회와 함께 · cf-loc.js cfLocWithdraw)
   · 연결: 텔레그램(/api/tg) · 연결한 앱(/api/hub) 끊기 · 계정 삭제는 원래 있던 계정 탈퇴 창을 연다
   · 로컬 모드에서는 묻지 않은 채 서버를 부르지 않는다 (권리에 쓰는 /api/my-data 만 예외 — cf-gate.js KEEP)
   · 결제·로그인 코드는 건드리지 않음 (결제 기록은 줄 수만 셈) */
(function () {
  'use strict';
  var R = document.getElementById('cf-trust'); if (!R || window.cfTrust) return;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function LS(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; }
  var P = null; try { P = window.parent !== window ? window.parent : null; if (P) P.location.pathname; } catch (e) { P = null; }
  var app = /CoverfoSori/i.test(navigator.userAgent || '');
  var GEO = null, TOK = null, C = null, CERR = '', TG = null, APPS = null, LERR = '', PM = { microphone: '', geolocation: '' }, ASK = null, MSG = {}, busy = '';

  var css = document.createElement('style');
  css.textContent = '#cf-trust{display:block;margin:16px 0 22px}#cf-trust h2{margin:0 2px 3px;font-size:18px;letter-spacing:-.02em}#cf-trust .ld{margin:0 2px 11px;font-size:13px;line-height:1.5;color:var(--sub)}' +
    '#cf-trust .c{background:#fff;border-radius:20px;padding:14px 14px 4px;margin:0 0 10px;box-shadow:0 10px 26px -22px rgba(60,40,150,.55)}#cf-trust .c>h3{margin:0 0 8px;font-size:13.5px;color:var(--pri)}' +
    '#cf-trust .r{display:flex;align-items:center;gap:10px;width:100%;min-height:52px;padding:8px 0;border:0;border-top:1px solid #efebff;background:none;color:var(--ink);text-align:left;font-size:14.5px;line-height:1.4;text-decoration:none}#cf-trust .r>i{flex:0 0 24px;font-style:normal;font-size:18px;text-align:center}#cf-trust .r>span{flex:1;min-width:0;font-weight:700;word-break:keep-all;overflow-wrap:anywhere}#cf-trust .r small{display:block;font-size:12.5px;font-weight:400;color:var(--sub)}' +
    '#cf-trust .p{flex:none;padding:4px 10px;border-radius:999px;background:#efedf6;color:#575070;font-size:12.5px;font-weight:800;white-space:nowrap}#cf-trust .p.g{background:#e2f6ea;color:#0b6b3f}#cf-trust .n{flex:none;font-size:13.5px;font-weight:800;color:var(--pri);white-space:nowrap}' +
    '#cf-trust .b{flex:none;min-height:40px;padding:0 13px;border:1.5px solid var(--line);border-radius:13px;background:#fff;color:var(--ink);font-size:13px;font-weight:800}#cf-trust .b.d{background:#b42318;border-color:#b42318;color:#fff}#cf-trust .b[disabled]{opacity:.5}' +
    '#cf-trust .q{margin:0 0 10px;padding:12px;border-radius:14px;background:#fff6f4;font-size:13.5px;line-height:1.55;word-break:keep-all}#cf-trust .q div{display:flex;gap:8px;margin-top:10px}#cf-trust .q .b{flex:1}#cf-trust .m{margin:0 0 10px 34px;font-size:13px;line-height:1.5;color:var(--ok)}#cf-trust .m.e{color:var(--err)}' +
    '#cf-trust .j{min-height:36px;padding:0;border:0;background:none;color:var(--pri);font-size:13px;font-weight:800}#cf-trust summary::after{content:"▾";margin-left:5px}#cf-trust details[open]>summary::after{content:"▴"}#cf-trust details{border-top:1px solid #efebff;font-size:13px}#cf-trust summary{min-height:44px;display:flex;align-items:center;cursor:pointer;font-weight:800;color:var(--pri)}#cf-trust details p{margin:0 0 10px;line-height:1.6;color:var(--sub);word-break:keep-all}';
  document.head.appendChild(css);

  /* ── 자료 ── */
  function session() {
    try { var c = window.__cfSbClient || (P && P.__cfSbClient); if (c && c.auth && c.auth.getSession) return c.auth.getSession().then(function (r) { var s = r && r.data && r.data.session; return s ? s.access_token : ''; }, function () { return ''; }); } catch (e) {}
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('sb-') === 0 && k.indexOf('-auth-token') > 0) { var v = JSON.parse(localStorage.getItem(k) || 'null'), t = v && (v.access_token || (v.currentSession && v.currentSession.access_token)); if (t) return Promise.resolve(t); } } } catch (e) {}
    return Promise.resolve('');
  }
  function post(u, b) { return fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + TOK }, body: JSON.stringify(b) }).then(function (r) { return r.json()['catch'](function () { return {}; }).then(function (j) { if (r.status === 401) throw new Error('로그인이 끝났어요. 다시 로그인해 주세요.'); if (!r.ok || j.error) throw new Error(j.error || '잠시 뒤 다시 해 주세요.'); return j; }); }); }
  function local() { return !!(window.cfMode && window.cfMode.get() === 'local'); }
  function counts() {
    C = null; CERR = ''; draw();
    return post('/api/my-data', { op: 'counts', part: 0 }).then(function (a) {
      var T = Object.assign({}, a.counts), L = []; for (var i = 1; i < a.parts; i++) L.push(post('/api/my-data', { op: 'counts', part: i }));
      return Promise.all(L).then(function (x) { x.forEach(function (y) { Object.assign(T, y.counts); }); C = T; });
    })['catch'](function (e) { CERR = e && e.message || '세지 못했어요'; }).then(draw);
  }
  function links() {
    if (local()) { LERR = '📱 로컬 모드라서 확인하지 않았어요'; draw(); return; }
    LERR = '';
    post('/api/tg', { op: 'status' }).then(function (j) { TG = j.ready === false ? { off: 1 } : { on: !!j.linked }; }, function () { TG = { err: 1 }; }).then(draw);
    post('/api/hub', { op: 'apps' }).then(function (j) { APPS = (j.apps || []).filter(function (a) { return a && a.connected; }); }, function () { APPS = { err: 1 }; }).then(draw);
  }
  function perms() { Object.keys(PM).forEach(function (n) { try { navigator.permissions.query({ name: n }).then(function (p) { PM[n] = p.state; p.onchange = function () { PM[n] = p.state; draw(); }; draw(); }, function () {}); } catch (e) {} }); }

  /* ── 상태 ── */
  function off(k) { return !!(GEO && GEO.off && GEO.off.indexOf(k) >= 0); }
  function micOn() { var v = LS('cf_mic_ok') || '', us = window.cfConsent && window.cfConsent.needUs && window.cfConsent.needUs(); return !us && PM.microphone !== 'denied' && v !== 'off' && (!!v || PM.microphone === 'granted'); }
  function locOn() { return !off('location') && PM.geolocation !== 'denied' && !!(window.cfLocConsented && window.cfLocConsented()); }
  function sum(L) { var n = 0; for (var i = 0; i < L.length; i++) { var v = C[L[i]]; if (v == null) return null; n += v; } return n; }
  /* 묶음: [그림, 이름, 설명, 표, 가는 곳] — 여기에 없는 표는 모두 '그 밖의 설정·기록'에 더한다 (빠뜨리지 않게) */
  var G = [
    ['💬', 'AI와 나눈 대화', '이 폰에만 저장해요', ['cf_chats']],
    ['🧠', '기억', '내가 켰을 때만 저장해요', ['cf_memory'], 'mem'],
    ['🎙', '음성 메모 글', '녹음 파일은 없고 받아쓴 글만 있어요', ['vnote'], '/vnote/'],
    ['📍', '위치 이용 기록', '언제 어떤 기능에서 썼는지만 · 좌표 없음 · 1년', ['cf_loc_log']],
    ['⏰', '알림 · 택배 · 배달 기록', '', ['cf_remind', 'cf_mroutine', 'cf_parcel', 'cf_deliver']],
    ['✍️', '내가 쓴 글 · 채팅', '채팅은 30일 뒤 저절로 지워져요', ['cf_chat_msgs', 'cf_tr_msgs', 'cf_wf_msgs', 'cf_wlive_msgs', 'cf_ticket_comments', 'cf_trip_posts', 'cf_trip_comments']],
    ['👣', '발자취 · 사진 분석 · 만든 기록', '발자취와 사진 분석은 90일 뒤 지워져요', ['cf_trail', 'cf_lens', 'cf_engine_history', 'cf_relay_made', 'cf_share']]
  ], LAW = [
    ['🧾', '결제 · 환불 기록', '전자상거래법에 따라 5년', ['cf_orders', 'cf_refunds']],
    ['🔑', '접속 기록', '통신비밀보호법에 따라 3개월 · 무엇을 했는지는 없음', ['cf_access_log']],
    ['📝', '내가 한 동의', '언제 무엇에 동의했는지', ['cf_consent']]
  ], ACC = ['profiles', 'cf_credits', 'cf_free_month', 'cf_me'];
  function others() { var u = {}; G.concat(LAW).forEach(function (g) { g[3].forEach(function (t) { u[t] = 1; }); }); ACC.forEach(function (t) { u[t] = 1; }); return Object.keys(C).filter(function (t) { return !u[t]; }); }
  function rest() { return sum(others()); }
  function restLow() { return sum(others().filter(function (t) { return C[t] != null; })); }   /* 세지 못한 표가 있으면 센 것만 '이상'으로 */

  /* ── 그리기 ── */
  function pill(t, g) { return '<b class="p' + (g ? ' g' : '') + '">' + t + '</b>'; }
  function row(i, t, s, r, act) { var a = act ? 'button type="button" data-t="' + act + '"' : 'div'; return '<' + a + ' class="r"><i aria-hidden="true">' + i + '</i><span>' + t + (s ? '<small>' + s + '</small>' : '') + '</span>' + r + '</' + (act ? 'button' : 'div') + '>'; }
  function btn(k, t) { return '<button type="button" class="b" data-t="' + k + '"' + (busy === k ? ' disabled' : '') + '>' + (busy === k ? '하는 중…' : t) + '</button>'; }
  function num(L) { var n = sum(L); return n == null ? pill('확인 못 함') : n ? '<b class="n">' + n.toLocaleString('ko-KR') + '개</b>' : pill('없음', 1); }
  function under(k) { return (ASK && ASK.k === k ? '<div class="q" role="alertdialog" aria-label="확인">' + ASK.t + '<div><button type="button" class="b" data-t="no">취소</button><button type="button" class="b d" data-t="yes">' + ASK.y + '</button></div></div>' : '') + (MSG[k] ? '<p class="m' + (MSG[k][1] ? ' e' : '') + '" role="status">' + esc(MSG[k][0]) + '</p>' : ''); }
  function draw() {
    var h = '<h2>🛡️ 내 정보 한눈에</h2><p class="ld">켜진 것과 서버에 있는 것을 보고, 바로 끄고 지울 수 있어요. <button type="button" class="j" data-t="down">🧠 내 비서 기억으로 ↓</button></p>', m = micOn(), l = locOn();
    h += '<div class="c"><h3>지금 켜진 권한</h3>' +
      row('🎙', '마이크', app ? '소리 앱에서는 폰 설정에서 켜고 꺼요' : PM.microphone === 'denied' ? '폰에서 막아 두었어요 · 푸는 방법 보기' : m ? '말로 시킬 때만 들어요 · 누르면 꺼져요' : '듣지 않아요 · 누르면 켜요', app ? '<b class="n">방법 ›</b>' : pill(m ? '켜짐' : '꺼짐', m), 'mic') + under('mic') +
      row('📍', '위치', off('location') ? '지금 계신 나라에서는 쓰지 않아요' : PM.geolocation === 'denied' ? '폰에서 막아 두었어요 · 푸는 방법 보기' : l ? '찾을 때만 쓰고 좌표는 저장하지 않아요 · 누르면 꺼져요' : '쓰지 않아요 · 누르면 켜요', pill(l ? '켜짐' : '꺼짐', l), 'loc') + under('loc') +
      cal() + '</div>';
    h += '<div class="c"><h3>서버에 있는 내 정보</h3>';
    if (TOK === null) h += '<div class="r"><span>확인하는 중…</span></div>';
    else if (!TOK) h += row('👤', '로그인하지 않았어요', '로그인하면 내 계정에 저장된 것을 세어서 보여 드려요.', pill('로그인 필요'));
    else if (CERR) h += '<div class="r"><span>확인하지 못했어요<small>' + esc(CERR) + '</small></span>' + btn('again', '다시 확인') + '</div>';
    else if (!C) h += '<div class="r"><span>세는 중…</span></div>';
    else {
      h += row('👤', '계정 · 크레딧', '탈퇴하면 바로 지워져요', '<b class="n">있음</b>');
      G.forEach(function (g) { var n = sum(g[3]), s = g[2]; if (g[3][0] === 'cf_chats' && n) s = '예전에 서버에 저장된 대화예요 · 지금은 이 폰에만 저장해요'; h += row(g[0], g[1], s, num(g[3]), g[4] && n ? g[4] : ''); });
      var o = rest(), low = o == null ? restLow() : 0; h += row('🗂', '그 밖의 설정 · 기록', '친구, 좋아요, 기능 설정 등', o == null ? (low ? '<b class="n">' + low.toLocaleString('ko-KR') + '개 이상</b>' : pill('확인 못 함')) : o ? '<b class="n">' + o.toLocaleString('ko-KR') + '개</b>' : pill('없음', 1));
      h += '<details' + (openLaw ? ' open' : '') + '><summary>법에 따라 보관하는 것</summary>' + LAW.map(function (g) { return row(g[0], g[1], g[2], num(g[3])); }).join('') + '</details>';
    }
    h += row('🎧', '녹음 파일 · 위치 좌표', '처음부터 저장하지 않아요', pill('없음', 1)) + row('🤖', 'AI 학습에 사용', '유료 API라서 학습에 쓰이지 않아요 · 답을 만들 때만 보내요', pill('안 써요', 1), '/privacy-center/') +
      '<details data-d="n"' + (openN ? ' open' : '') + '><summary>이 숫자에 대해</summary><p>coverfo 데이터베이스와 음성 메모 저장소에서 내 계정으로 저장된 것을 지금 센 숫자예요. AI 전화로 받은 결과는 통화 서버에 7일만 있어서 이 숫자에 들어 있지 않아요. 지운 정보는 자동 백업에 최대 7일 남을 수 있어요.</p></details></div>';
    var v = C ? sum(['vnote']) : null, w = C ? sum(['cf_loc_log']) : null;
    h += '<div class="c"><h3>바로 지우기</h3>' +
      '<div class="r"><i aria-hidden="true">🎙</i><span>음성 기록<small>' + (!TOK ? '로그인하면 지울 수 있어요' : v == null ? '음성 메모 글' : v ? '음성 메모 글 ' + v + '개' : '지울 음성 메모 글이 없어요') + '</small></span>' + (TOK && v !== 0 ? btn('delv', '지우기') : '') + '</div>' + under('delv') +
      '<div class="r"><i aria-hidden="true">📍</i><span>위치 기록<small>' + (TOK && w ? '이용 기록 ' + w + '개 · 좌표 없음' : l ? '이 폰의 위치 동의' : '지울 위치 기록이 없어요') + '</small></span>' + (w || l || (TOK && w == null) ? btn('dell', '지우기') : '') + '</div>' + under('dell') +
      '<details data-d="p"' + (openP ? ' open' : '') + '><summary>이 폰에만 있는 대화</summary><p>AI 대화 글과 소리 대화 글은 서버에 없고 이 폰에만 있어요. AI 대화는 홈의 <b>☰ → 내 대화</b>에서 지우고, 소리 대화는 소리 창의 <b>📜 대화 목록</b>에서 볼 수 있어요.</p></details></div>';
    h += '<div class="c"><h3>연결 · 계정</h3>' + conn() +
      row('📥', '내 데이터 다운로드', '서버에 있는 내 정보를 파일로', '<b class="n">열기 ›</b>', '/privacy-center/') + row('🛡️', '자세히 보기', '나라별 기준 · 보관 기간 · 받는 회사', '<b class="n">열기 ›</b>', '/privacy-center/') +
      row('🚪', '계정 삭제', '계정과 데이터를 지우고 남은 크레딧을 환불해요', '<b class="n">열기 ›</b>', 'gone') + '</div>';
    R.innerHTML = h;
  }
  var openLaw = false, openN = false, openP = false;
  R.addEventListener('toggle', function (e) { var d = e.target, k = d.getAttribute && d.getAttribute('data-d'); if (k === 'n') openN = d.open; else if (k === 'p') openP = d.open; else openLaw = d.open; }, true);
  function isCal(a) { return /cal/i.test(String(a.app || '')) || /캘린더|calendar/i.test(nm(a)); }
  function nm(a) { return String(a.name || a.label || a.title || a.app || ''); }
  function cal() {
    if (TOK === '') return row('📅', '일정', '연결한 캘린더가 없어요', pill('꺼짐'));
    if (LERR) return row('📅', '일정', LERR, pill('확인 안 함'));
    if (!APPS) return row('📅', '일정', '확인하는 중…', pill('…'));
    if (APPS.err) return row('📅', '일정', '캘린더 연결을 확인하지 못했어요', pill('확인 못 함'));
    var c = APPS.filter(isCal); return row('📅', '일정', c.length ? esc(c.map(nm).join(', ')) + ' 연결됨 · 아래에서 끊을 수 있어요' : '연결한 캘린더가 없어요', pill(c.length ? '켜짐' : '꺼짐', c.length));
  }
  function conn() {
    if (TOK === '') return row('🔗', '연결된 계정', '로그인하면 볼 수 있어요', '');
    if (LERR) return row('🔗', '연결된 계정', LERR, '');
    var h = '';
    if (!TG || !APPS) h += row('🔗', '연결된 계정', '확인하는 중…', '');
    if (TG && TG.on) h += '<div class="r"><i aria-hidden="true">📨</i><span>텔레그램<small>일정 알림을 받아요</small></span>' + btn('tg', '연결 끊기') + '</div>';
    else if (TG && TG.err) h += row('📨', '텔레그램', '확인하지 못했어요', '');
    h += under('tg');
    if (APPS && APPS.err) h += row('🔗', '연결한 앱', '확인하지 못했어요', '');
    else if (APPS) APPS.forEach(function (a, i) { h += '<div class="r"><i aria-hidden="true">' + (isCal(a) ? '📅' : '🔗') + '</i><span>' + esc(nm(a)) + '<small>포도야가 이 앱을 쓸 수 있어요</small></span>' + btn('ap' + i, '연결 끊기') + '</div>' + under('ap' + i); });
    if (MSG.ap) h += under('ap');
    if (TG && APPS && !TG.on && !TG.err && !APPS.err && !APPS.length) h += row('🔗', '연결된 계정', '텔레그램이나 다른 앱과 연결하지 않았어요', pill('없음', 1));
    return h;
  }

  /* ── 누르기 ── */
  function done(k, t, bad) { busy = ''; MSG[k] = [t, bad]; draw(); }
  function ask(k, t, y, f) { MSG = {}; ASK = { k: k, t: t, y: y, f: f }; draw(); var b = R.querySelector('.q .b'); if (b) b.focus(); }
  function go(u) { location.href = u; }
  function outer(what, arg, url) { try { if (P && P.cfAfterPageClose) { P.cfAfterPageClose(what, arg); return; } } catch (e) {} go(url); }
  function mic() {
    if (app || PM.microphone === 'denied') { go('/privacy-center/'); return; }
    var K = window.cfConsent;
    if (micOn()) { if (K && K.micOff) K.micOff(); else LS('cf_mic_ok', 'off'); done('mic', '마이크를 껐어요.'); return; }
    if (!K || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { done('mic', '홈의 마이크 단추를 누르면 켤 수 있어요.', 1); return; }
    K.micAsk().then(function (y) {
      if (!y) return; LS('cf_mic_ok', K.ver); if (PM.microphone === 'granted') { done('mic', '마이크를 켰어요.'); return; }
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (s) { s.getTracks().forEach(function (t) { t.stop(); }); PM.microphone = 'granted'; done('mic', '마이크를 켰어요.'); }, function () { K.micOff(); done('mic', '폰에서 마이크를 허용하지 않아 켜지 못했어요.', 1); });
    });
  }
  function locOff(k) {
    busy = k; ASK = null; draw();
    window.cfLocWithdraw().then(function (j) {
      if (TOK && !(j && j.deleted)) { done(k, '이 폰의 위치 동의는 껐지만 서버 기록은 지우지 못했어요. 잠시 뒤 다시 해 주세요.', 1); return; }
      if (C) C.cf_loc_log = 0; done(k, TOK ? '위치 기록을 지우고 위치 동의를 껐어요.' : '이 폰의 위치 동의를 껐어요.');
    }, function () { done(k, '서버 기록을 지우지 못했어요. 잠시 뒤 다시 해 주세요.', 1); });
  }
  function loc() {
    if (off('location')) return; if (PM.geolocation === 'denied') { go('/privacy-center/'); return; }
    if (!window.cfLocWithdraw || !window.cfLocChat) return;
    if (locOn()) { ask('loc', '위치를 끄면 서버에 있는 내 위치 이용 기록도 함께 지워져요.', '끄고 지우기', function () { locOff('loc'); }); return; }
    window.cfLocChat().then(function () { if (locOn()) done('loc', '위치를 켰어요. 처음 찾을 때 폰이 한 번 더 물어볼 수 있어요.'); else draw(); });
  }
  function delV() {
    busy = 'delv'; ASK = null; draw(); var n = 0;
    (function next(i) {
      post('/api/my-data', { op: 'vnote_clear' }).then(function (j) { n += j.deleted || 0; if (j.more && i < 60) { next(i + 1); return; } if (C) C.vnote = j.more ? null : 0; done('delv', j.more ? n + '개를 지웠어요. 남은 것이 있으니 한 번 더 눌러 주세요.' : '음성 메모 글 ' + n + '개를 지웠어요.'); },
        function (e) { done('delv', (n ? n + '개를 지우고 멈췄어요. ' : '') + (e && e.message || '지우지 못했어요.'), 1); if (n) counts(); });
    })(0);
  }
  R.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-t]') : null; if (!b || busy) return; var t = b.getAttribute('data-t');
    if (t === 'no') { ASK = null; draw(); return; }
    if (t === 'yes') { var f = ASK && ASK.f; if (f) f(); return; }
    MSG = {};
    if (t === 'down') { var mn = document.getElementById('main'); if (mn) mn.scrollIntoView({ behavior: 'smooth' }); return; }
    if (t === 'mic') { ASK = null; mic(); } else if (t === 'loc') { ASK = null; loc(); } else if (t === 'again') counts();
    else if (t === 'mem') outer('mem', '', '/');
    else if (t === 'gone') { try { sessionStorage.setItem('cf_qc_pass', String(Date.now())); if (GEO && GEO.status !== 'ok') sessionStorage.setItem('cf_rights', '1'); } catch (x) {} outer('doc', 'withdraw', '/#withdraw'); }
    else if (t.charAt(0) === '/') go(t);
    else if (t === 'delv') ask('delv', '음성 메모와 회의록 글을 모두 지워요. 되돌릴 수 없어요.' + (GEO && GEO.country === 'IN' ? ' 인도에서 가입한 분의 글은 인도 규칙에 따라 2027년 5월 13일부터 1년 동안 따로 보관한 뒤 지워요.' : ''), '모두 지우기', delV);
    else if (t === 'dell') ask('dell', '위치 이용 기록을 지우면 위치 동의도 함께 꺼져요. 다시 쓰려면 위치를 켜면 돼요.', '지우고 끄기', function () { locOff('dell'); });
    else if (t === 'tg') ask('tg', '텔레그램 연결을 끊으면 일정 알림이 오지 않아요.', '연결 끊기', function () { busy = 'tg'; ASK = null; draw(); post('/api/tg', { op: 'off' }).then(function () { TG = { on: false }; done('tg', '텔레그램 연결을 끊었어요.'); }, function (x) { done('tg', x.message, 1); }); });
    else if (/^ap\d+$/.test(t)) { var a = APPS[+t.slice(2)]; ask(t, '<b>' + esc(nm(a)) + '</b> 연결을 끊어요. 지금은 새 연결을 받지 않아서, 다시 열릴 때까지 연결할 수 없어요.', '연결 끊기', function () { busy = t; ASK = null; draw(); post('/api/hub', { op: 'disconnect', app: a.app }).then(function () { APPS = APPS.filter(function (x) { return x !== a; }); done('ap', nm(a) + ' 연결을 끊었어요.'); }, function (x) { done(t, x.message, 1); }); }); }
  });

  window.cfTrust = { draw: draw };
  draw(); perms();
  fetch('/api/geo-policy', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) { GEO = j; draw(); }, function () {});
  session().then(function (t) { TOK = t || ''; draw(); if (TOK) { counts(); links(); } });
  window.addEventListener('cfmode', function () { if (TOK) links(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && !ASK && !busy) { perms(); draw(); } });
  /* 동의 파일들은 늦게 올 수 있음 → 오면 한 번 더 그림 */
  var n = 0, iv = setInterval(function () { if ((window.cfConsent && window.cfLocConsented) || ++n > 40) { clearInterval(iv); if (!ASK) draw(); } }, 200);
})();
