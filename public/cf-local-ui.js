/* coverfo 📱 로컬 화면 — public/cf-local-ui.js (v910)
   · 이 화면의 HTML 이 connect-src 'none' 이라, 브라우저가 서버로 보내는 길 자체를 막는다
   · 메모·일정·타이머는 이 폰(localStorage)에만. 앱 열기는 cf-quick.js 의 규칙으로 주소만 만들고, 이용자가 단추를 눌러야 열린다
   · 말로 하기는 폰 안 음성 인식(processLocally)이 되는 브라우저에서만 보인다 */
(function () {
  'use strict';
  var L = 'ko'; try { L = window.cfUiLang.lang() === 'ko' ? 'ko' : 'en'; } catch (e) {} try { var pl = localStorage.getItem('cf_l_lang'); if (pl) L = pl; } catch (e) {}
  var K = {
    ko: { title: '로컬 모드', sub: '여기서 쓴 내용은 이 폰을 떠나지 않아요', how: '이 화면은 서버로 보내는 길을 브라우저가 막아 두었어요. 가입도 인터넷도 필요 없어요.', ph: '예: 3분 타이머, 내일 3시 치과 일정', go: '하기', close: '닫기', timer: '타이머', memo: '메모', plan: '일정', app: '앱 열기', sos: '긴급번호', link: '연결 모드', add: '추가', save: '저장', del: '지우기', undo: '되돌리기', stop: '멈추기', again: '다시', none_t: '맞춰 둔 타이머가 없어요', none_m: '적어 둔 메모가 없어요', none_p: '적어 둔 일정이 없어요', min: '분', done: '시간이 됐어요', timer_n: '이 화면을 켜 두어야 울려요. 화면을 닫으면 울리지 않아요.', memo_p: '메모를 적어 주세요', what: '무슨 일정인가요?', when: '날짜와 시각', allday: '하루 종일', ics: '폰 달력에 넣기', plan_n: '이 화면은 일정을 알려 주지 않아요. 알림이 필요하면 폰 달력에 넣어 주세요.', chk: '시각이 맞는지 보고 저장해 주세요.', saved: '저장했어요', app_n: '눌러서 열면 그 앱이나 사이트로 넘어가고, 찾는 말도 그쪽으로 전달돼요.', open: '열기', no: '폰 안에서는 답할 수 없는 말이에요.', no2: '연결 모드에서는 AI가 답할 수 있어요. 동의하기 전에는 보내지 않아요.', ask: '연결 모드로 물어보기', med: '구급', pol: '경찰', fire: '소방', here: '지금 나라', call_n: '번호를 누르면 전화 화면이 열려요. 거는 것은 직접 눌러 주세요.', t_src: '정부 안내로는 아직 확인하지 못한 번호예요. 현지에서 한 번 더 확인해 주세요.', long: '타이머는 24시간까지 맞출 수 있어요.', zero: '0으로는 나눌 수 없어요.', dday: function (n) { return n === 0 ? '오늘이에요' : n > 0 ? n + '일 남았어요' : -n + '일 지났어요'; }, mic: '말로 하기', mic_on: '듣고 있어요. 다시 누르면 멈춰요.', mic_get: '폰 안 음성 인식 받기', mic_getn: '한 번만 받으면 말도 폰 안에서만 처리해요. 브라우저 회사에서 내려받아요.', mic_ing: '받는 중이에요. 몇 분 걸릴 수 있어요.', mic_no: '이 브라우저는 폰 안 음성 인식을 지원하지 않아서 마이크를 껐어요. 자판의 마이크는 자판 회사 방식으로 처리돼요.', mic_fail: '알아듣지 못했어요. 다시 말하거나 글로 써 주세요.', mic_deny: '마이크가 허용되지 않았어요. 브라우저 설정에서 허용하거나 글로 써 주세요.', money: '통화', lang: '쓰는 말', noinfo: '이 나라 정보는 아직 없어요.', coin: ['앞면', '뒷면'], wipe: '이 화면의 기록 모두 지우기', wipe2: '메모·일정·타이머를 모두 지울까요? 되돌릴 수 없어요.', exp: '파일로 저장', keep: '브라우저 기록을 지우면 함께 지워져요. 중요한 것은 파일로 저장해 주세요.', full: '저장할 자리가 없어요. 오래된 메모를 지워 주세요.', ex: ['3분 타이머', '메모 우유 사기', '내일 오후 3시 치과', '5마일은 몇 km', '뉴욕 지금 몇 시', '45000원의 10%'], help: '타이머, 메모, 일정, 계산, 단위, 날짜, 세계 시각, 긴급번호, 앱 열기를 할 수 있어요.', apps: [['지도', '근처 맛집'], ['길안내', '서울역 길안내', '공항 길안내'], ['택시', '택시 불러줘'], ['음악', '음악 틀어줘'], ['쇼핑', '운동화 쇼핑'], ['날씨', '오늘 날씨'], ['배달', '배달 주문'], ['기차', '기차 예매']], other: 'English' },
    en: { title: 'Local mode', sub: 'What you write here never leaves this phone', how: 'The browser blocks this page from sending anything to a server. No sign-up and no internet needed.', ph: 'e.g. 3 min timer, dentist tomorrow 3pm', go: 'Go', close: 'Close', timer: 'Timer', memo: 'Notes', plan: 'Schedule', app: 'Open apps', sos: 'Emergency', link: 'Connected', add: 'Add', save: 'Save', del: 'Delete', undo: 'Undo', stop: 'Stop', again: 'Again', none_t: 'No timers yet', none_m: 'No notes yet', none_p: 'Nothing scheduled yet', min: 'min', done: "Time's up", timer_n: 'Keep this page open. The timer does not ring after you close it.', memo_p: 'Write a note', what: 'What is it?', when: 'Date and time', allday: 'All day', ics: 'Add to phone calendar', plan_n: 'This page does not send reminders. Add it to your phone calendar to get one.', chk: 'Check the time, then save.', saved: 'Saved', app_n: 'Opening takes you to that app or site, and your search words go with you.', open: 'Open', no: "I can't answer that inside your phone.", no2: 'AI can answer in connected mode. Nothing is sent until you agree.', ask: 'Ask in connected mode', med: 'Ambulance', pol: 'Police', fire: 'Fire', here: 'Current country', call_n: 'Tapping a number opens your phone app. You place the call yourself.', t_src: 'Not yet confirmed with a government source. Please check locally.', long: 'Timers can be up to 24 hours.', zero: 'You cannot divide by zero.', dday: function (n) { return n === 0 ? "That's today" : n > 0 ? n + (n === 1 ? ' day to go' : ' days to go') : -n + (n === -1 ? ' day ago' : ' days ago'); }, mic: 'Speak', mic_on: 'Listening. Tap again to stop.', mic_get: 'Get on-device speech', mic_getn: 'Download once and your voice is processed only on this phone. It comes from your browser maker.', mic_ing: 'Downloading. This can take a few minutes.', mic_no: 'This browser has no on-device speech recognition, so the microphone is off. Your keyboard microphone follows the keyboard maker’s rules.', mic_fail: "I didn't catch that. Try again or type it.", mic_deny: 'Microphone access is off. Allow it in browser settings, or type instead.', money: 'Currency', lang: 'Language', noinfo: 'No information for this country yet.', coin: ['Heads', 'Tails'], wipe: 'Delete everything on this page', wipe2: 'Delete all notes, schedules and timers? This cannot be undone.', exp: 'Save as file', keep: 'Clearing browser data also deletes these. Save important things as a file.', full: 'Storage is full. Delete some old notes.', ex: ['3 min timer', 'note buy milk', 'tomorrow 3pm dentist', '5 miles to km', 'time in Seoul', '15% of 80'], help: 'I can do timers, notes, schedules, sums, units, dates, world time, emergency numbers and opening apps.', apps: [['Map', 'restaurants near me'], ['Directions', 'directions to airport'], ['Taxi', 'taxi to airport'], ['Music', 'play music'], ['Shopping', 'buy running shoes'], ['Weather', 'weather today'], ['Delivery', 'pizza delivery'], ['Train', 'train tickets']], other: '한국어' }
  }[L];
  var $ = function (i) { return document.getElementById(i); }, LIFE = (window.cfCountry && window.cfCountry.life) || {};
  document.documentElement.lang = L; document.title = K.title + ' · coverfo';
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function load(k) { try { var v = JSON.parse(localStorage.getItem('cf_l_' + k) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function store(k, v) { try { localStorage.setItem('cf_l_' + k, JSON.stringify(v)); return true; } catch (e) { say(esc(K.full)); return false; } }
  function cc() { try { return window.cfQuick.country() || 'KR'; } catch (e) { return 'KR'; } }
  function id() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function loc() { return L === 'ko' ? 'ko-KR' : (navigator.language || 'en'); }
  function dstr(d) { return new Intl.DateTimeFormat(loc(), { year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric', month: 'long', day: 'numeric', weekday: 'short' }).format(d); }
  function tstr(d) { return new Intl.DateTimeFormat(loc(), { hour: 'numeric', minute: '2-digit' }).format(d); }
  function n2(v) { return new Intl.NumberFormat(loc(), { maximumFractionDigits: 8 }).format(v); }

  /* ── 틀 ── */
  $('t').textContent = K.title; $('s').textContent = K.sub; $('how').textContent = K.how; $('q').placeholder = K.ph; $('q').setAttribute('aria-label', K.ph); $('go').textContent = K.go; $('x').textContent = K.close; $('lg').textContent = K.other;
  $('x').onclick = function () { location.href = '/'; }; $('lg').onclick = function () { try { localStorage.setItem('cf_l_lang', L === 'ko' ? 'en' : 'ko'); } catch (e) {} location.reload(); };
  var TILE = [['timer', '⏱'], ['memo', '📝'], ['plan', '🗓'], ['app', '📲'], ['sos', '🆘'], ['link', '🔌']], cur = '';
  $('tiles').innerHTML = TILE.map(function (x) { return '<button type="button" data-p="' + x[0] + '"><i aria-hidden="true">' + x[1] + '</i>' + esc(K[x[0]]) + '</button>'; }).join('');
  $('tiles').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; var p = b.getAttribute('data-p'); if (p === 'link') { connect(''); return; } show(cur === p ? '' : p); };
  $('ex').innerHTML = K.ex.map(function (t) { return '<button type="button">' + esc(t) + '</button>'; }).join(''); $('ex').onclick = function (e) { var b = e.target.closest('button'); if (b) run(b.textContent); };
  function say(h) { $('a').innerHTML = h; $('a').hidden = !h; $('ex').hidden = !!h; }
  function big(t, s) { say('<b class="big">' + esc(t) + '</b>' + (s ? '<small>' + esc(s) + '</small>' : '')); }
  function show(p) { cur = p; Array.prototype.forEach.call($('tiles').children, function (b) { b.setAttribute('aria-expanded', b.getAttribute('data-p') === p ? 'true' : 'false'); }); $('p').hidden = !p; $('p').innerHTML = ''; if (p) ({ timer: pTimer, memo: pMemo, plan: pPlan, app: pApp, sos: pSos })[p](); }
  function connect(t) { try { if (t) sessionStorage.setItem('cf_ask', t); else sessionStorage.setItem('cf_ask_open', '1'); } catch (e) {} location.href = '/'; }

  /* ── ⏱ ── */
  var TM = load('timer'), ac = null, wl = null, ring = 0;
  function wake() { if (navigator.wakeLock && TM.some(function (t) { return t.end; })) { if (!wl) navigator.wakeLock.request('screen').then(function (w) { wl = w; w.addEventListener('release', function () { wl = null; }); }, function () {}); } else if (wl) { wl.release(); wl = null; } }
  function sound() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) {} }
  function beep() { try { [0, .25, .5].forEach(function (d) { var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + d; o.frequency.value = 880; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.4, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .2); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + .22); }); } catch (e) {} try { navigator.vibrate && navigator.vibrate([300, 150, 300]); } catch (e) {} }
  function addTimer(s, t) { sound(); TM.push({ id: id(), s: s, end: Date.now() + s * 1000, t: t || '' }); store('timer', TM); wake(); if (cur === 'timer') draw(); else show('timer'); }
  function left(t) { var n = Math.max(0, Math.ceil((t.end - Date.now()) / 1000)), h = Math.floor(n / 3600); return (h ? h + ':' : '') + (h ? p2(Math.floor(n % 3600 / 60)) : Math.floor(n % 3600 / 60)) + ':' + p2(n % 60); }
  function draw() { var u = $('tl'); if (!u) return; u.innerHTML = TM.length ? TM.map(function (t) { return '<li' + (t.end ? '' : ' class="ring"') + '><span><b class="tm" data-i="' + t.id + '">' + (t.end ? left(t) : esc(K.done)) + '</b>' + (t.t ? '<small>' + esc(t.t) + '</small>' : '') + '</span>' + (t.end ? '' : '<button type="button" data-r="' + t.id + '">' + esc(K.again) + '</button>') + '<button type="button" data-d="' + t.id + '">' + esc(t.end ? K.del : K.stop) + '</button></li>'; }).join('') : '<li class="no">' + esc(K.none_t) + '</li>'; }
  function pTimer() {
    $('p').innerHTML = '<div class="q">' + [1, 3, 5, 10, 30].map(function (n) { return '<button type="button" data-m="' + n + '">' + n + esc(K.min) + '</button>'; }).join('') + '</div><ul id="tl"></ul><p class="n">' + esc(K.timer_n) + '</p>'; draw();
    $('p').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; var m = b.getAttribute('data-m'), d = b.getAttribute('data-d'), r = b.getAttribute('data-r'); if (m) addTimer(m * 60, ''); if (d) { TM = TM.filter(function (t) { return t.id !== d; }); store('timer', TM); wake(); draw(); } if (r) { TM.forEach(function (t) { if (t.id === r) t.end = Date.now() + t.s * 1000; }); sound(); store('timer', TM); wake(); draw(); } };
  }
  setInterval(function () {
    var ch = false; TM.forEach(function (t) { if (t.end && t.end <= Date.now()) { t.end = 0; ch = true; } });
    if (ch) { store('timer', TM); wake(); if (cur !== 'timer') show('timer'); else draw(); $('p').scrollIntoView({ block: 'center' }); }
    if (TM.some(function (t) { return !t.end; })) { if (Date.now() - ring > 1600 && (ch || ac)) { ring = Date.now(); beep(); } }
    Array.prototype.forEach.call(document.querySelectorAll('.tm'), function (b) { TM.forEach(function (t) { if (t.id === b.getAttribute('data-i') && t.end) b.textContent = left(t); }); });
  }, 250);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) wake(); });

  /* ── 📝 ── */
  function undo(k, old, again) { say(''); $('a').hidden = false; $('a').innerHTML = '<small>' + esc(K.del) + ' ✓</small> <button type="button" class="b2">' + esc(K.undo) + '</button>'; $('a').querySelector('button').onclick = function () { store(k, old); say(''); again(); }; }
  function addMemo(t) { var m = load('memo'); m.unshift({ id: id(), t: t.slice(0, 5000), at: Date.now() }); return store('memo', m); }
  function pMemo() {
    var m = load('memo');
    $('p').innerHTML = '<form id="mf"><textarea id="mt" rows="2" maxlength="5000" aria-label="' + esc(K.memo_p) + '" placeholder="' + esc(K.memo_p) + '"></textarea><button class="y">' + esc(K.save) + '</button></form><ul>' + (m.length ? m.map(function (x) { return '<li><span class="mm">' + esc(x.t) + '<small>' + esc(dstr(new Date(x.at))) + '</small></span><button type="button" data-d="' + x.id + '">' + esc(K.del) + '</button></li>'; }).join('') : '<li class="no">' + esc(K.none_m) + '</li>') + '</ul>' + foot();
    $('mf').onsubmit = function (e) { e.preventDefault(); var t = $('mt').value.trim(); if (t && addMemo(t)) pMemo(); };
    $('p').onclick = function (e) { var b = e.target.closest('[data-d]'); if (b) { var old = load('memo'); store('memo', old.filter(function (x) { return x.id !== b.getAttribute('data-d'); })); pMemo(); undo('memo', old, function () { show('memo'); }); } tail(e); };
  }
  /* ── 🗓 ── */
  function lv(d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + 'T' + p2(d.getHours()) + ':' + p2(d.getMinutes()); }
  function pPlan(f) {
    f = f && f.d ? f : null; var now = new Date(), d = f ? f.d : new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours() + 1), all = f ? f.all : false, m = load('plan').sort(function (a, b) { return a.d < b.d ? -1 : 1; }), t0 = lv(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
    m = m.filter(function (x) { return x.d >= t0; }).concat(m.filter(function (x) { return x.d < t0; }).reverse());
    $('p').innerHTML = '<form id="pf"><label>' + esc(K.what) + '<input id="pt" maxlength="200" value="' + esc((f && f.t) || '') + '" required></label><label>' + esc(K.when) + '<input id="pd" type="' + (all ? 'date' : 'datetime-local') + '" value="' + (all ? lv(d).slice(0, 10) : lv(d)) + '" required></label><label class="c"><input type="checkbox" id="pa"' + (all ? ' checked' : '') + '> ' + esc(K.allday) + '</label>' + (f ? '<p class="n">' + esc(K.chk) + '</p>' : '') + '<button class="y">' + esc(K.save) + '</button></form><ul>' + (m.length ? m.map(function (x) { var a = new Date(x.d + (x.all ? 'T00:00' : '')); return '<li' + (x.d < t0 ? ' class="old"' : '') + '><span class="mm">' + esc(x.t) + '<small>' + esc(dstr(a) + (x.all ? '' : ' ' + tstr(a))) + '</small></span><button type="button" data-i="' + x.id + '">' + esc(K.ics) + '</button><button type="button" data-d="' + x.id + '">' + esc(K.del) + '</button></li>'; }).join('') : '<li class="no">' + esc(K.none_p) + '</li>') + '</ul><p class="n">' + esc(K.plan_n) + '</p>' + foot();
    $('pa').onchange = function () { var v = $('pd').value, y = this.checked; $('pd').type = y ? 'date' : 'datetime-local'; $('pd').value = y ? v.slice(0, 10) : (v || lv(d).slice(0, 10)).slice(0, 10) + 'T09:00'; };
    $('pf').onsubmit = function (e) { e.preventDefault(); var t = $('pt').value.trim(), v = $('pd').value; if (!t || !v) return; var l = load('plan'); l.push({ id: id(), t: t, d: v, all: $('pa').checked }); if (store('plan', l)) { pPlan(); big('✓ ' + K.saved, t); } };
    $('p').onclick = function (e) { var b = e.target.closest('[data-d]'), i = e.target.closest('[data-i]'), old = load('plan'); if (b) { store('plan', old.filter(function (x) { return x.id !== b.getAttribute('data-d'); })); pPlan(); undo('plan', old, function () { show('plan'); }); } if (i) old.forEach(function (x) { if (x.id === i.getAttribute('data-i')) ics(x); }); tail(e); };
    if (f && !f.t) $('pt').focus();
  }
  function save(name, type, text) {
    var f = null; try { f = new File([text], name, { type: type }); } catch (e) {}
    if (/CoverfoSori/i.test(navigator.userAgent) && f && navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f] })['catch'](function () {}); return; }
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 20000);
  }
  function icsText(x) {
    function z(s) { return String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1'); } function u(d) { return d.toISOString().replace(/[-:]|\.\d+/g, ''); }
    var a = new Date(x.d + (x.all ? 'T00:00' : '')), b = new Date(a.getFullYear(), a.getMonth(), a.getDate() + 1), dd = function (d) { return d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()); };
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//coverfo//local//KO', 'BEGIN:VEVENT', 'UID:' + x.id + '@coverfo.com', 'DTSTAMP:' + u(new Date())].concat(x.all ? ['DTSTART;VALUE=DATE:' + dd(a), 'DTEND;VALUE=DATE:' + dd(b)] : ['DTSTART:' + u(a), 'DTEND:' + u(new Date(+a + 36e5))], ['SUMMARY:' + z(x.t), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + z(x.t), 'TRIGGER:' + (x.all ? 'PT9H' : '-PT10M'), 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', '']).join('\r\n');
  }
  function ics(x) { save('coverfo-' + x.d.slice(0, 10) + '.ics', 'text/calendar;charset=utf-8', icsText(x)); }
  function foot() { return '<p class="n">' + esc(K.keep) + '</p><div class="q"><button type="button" data-exp>' + esc(K.exp) + '</button><button type="button" data-wipe>' + esc(K.wipe) + '</button></div>'; }
  function tail(e) {
    if (e.target.closest('[data-exp]')) save('coverfo-local.txt', 'text/plain;charset=utf-8', '\ufeff' + K.memo + '\n' + load('memo').map(function (x) { return '- ' + x.t; }).join('\n') + '\n\n' + K.plan + '\n' + load('plan').map(function (x) { return '- ' + x.d.replace('T', ' ') + ' ' + x.t; }).join('\n') + '\n');
    if (e.target.closest('[data-wipe]') && confirm(K.wipe2)) { ['memo', 'plan', 'timer'].forEach(function (k) { try { localStorage.removeItem('cf_l_' + k); } catch (x) {} }); TM = []; wake(); show(cur); say(''); }
  }
  /* ── 📲 ── */
  function appOf(t) { try { var k = window.cfQuick.classify(t); if (!k || k.kind === 'plan' || k.kind === 'pay') return null; var b = window.cfQuick.build(k, cc()); return b && (b.u || b.none) ? b : null; } catch (e) { return null; } }
  function okUrl(u) { return /^(https:|tel:|sms:|intent:|geo:|maps:|kakao|youtube|music|comgooglemaps:|nmap:)/i.test(String(u || '')) && !/^https:\/\/([a-z0-9-]+\.)*coverfo\.com/i.test(u); }
  function appCard(b) { if (!b.u || !okUrl(b.u)) { say('<b>' + esc(b.none || K.no) + '</b>'); return; } say('<b class="big">' + esc(b.w) + '</b><small>' + esc((b.note && L === 'ko' ? b.note + ' ' : '') + K.app_n) + '</small><a class="y" rel="noopener noreferrer"' + (/^https:/.test(b.u) ? ' target="_blank"' : '') + '>' + esc(K.open) + '</a>'); $('a').querySelector('a').href = b.u; }
  function pApp() {
    var A = K.apps.map(function (x) { return [x[0], cc() !== 'KR' && x[2] ? x[2] : x[1]]; }).map(function (x) { return [x[0], appOf(x[1])]; }).filter(function (x) { return x[1] && x[1].u && okUrl(x[1].u); });
    $('p').innerHTML = '<div class="g">' + A.map(function (x, i) { return '<a rel="noopener noreferrer" data-n="' + i + '"' + (/^https:/.test(x[1].u) ? ' target="_blank"' : '') + '><b>' + esc(x[0]) + '</b><small>' + esc(x[1].w) + '</small></a>'; }).join('') + '</div><p class="n">' + esc(K.app_n) + '</p>';
    A.forEach(function (x, i) { $('p').querySelector('[data-n="' + i + '"]').href = x[1].u; });
  }
  /* ── 🆘 ── */
  function pSos(c, first) {
    c = LIFE[c] ? c : LIFE[cc()] ? cc() : 'KR'; var s = LIFE[c].sos, N = [['m', '🚑', K.med], ['p', '🚓', K.pol], ['f', '🚒', K.fire]]; if (first) N.sort(function (a, b) { return (b[0] === first) - (a[0] === first); });
    $('p').innerHTML = '<label>' + esc(K.here) + '<select id="sc">' + Object.keys(LIFE).map(function (k) { return [k, window.cfLocal.cname(k, L)]; }).sort(function (a, b) { return a[1].localeCompare(b[1], L); }).map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === c ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select></label><div class="tel">' + N.map(function (x) { return '<a href="tel:' + esc(s[x[0]]) + '"><i aria-hidden="true">' + x[1] + '</i><b>' + esc(s[x[0]]) + '</b><small>' + esc(x[2]) + '</small></a>'; }).join('') + '</div>' + (s.memo && L === 'ko' ? '<p class="n">' + esc(s.memo) + '</p>' : '') + (s.src === 'T' || s.src === 'H' ? '<p class="n">' + esc(K.t_src) + '</p>' : '') + '<p class="n">' + esc(K.call_n) + '</p>';
    $('p').onclick = null; $('sc').onchange = function () { pSos(this.value); };
  }

  /* ── 말한 대로 ── */
  function run(t) {
    t = String(t || '').trim(); if (!t) return; $('q').value = ''; $('q').blur(); var r = window.cfLocal.brain(t, { cc: cc() }), c = r.cc && LIFE[r.cc], d;
    if (r.k === 'timer') { say(''); addTimer(r.s, r.t); return; }
    if (r.k === 'memo') { if (addMemo(r.t)) { show('memo'); big('✓ ' + K.saved, r.t); } return; }
    if (r.k === 'plan') { say(''); show('plan'); pPlan(r); $('p').scrollIntoView({ block: 'nearest' }); return; }
    if (r.k === 'open') { say(''); show(r.p); if (r.p === 'plan' && r.t) $('pt').value = r.t; return; }
    if (r.k === 'sos') { say(''); show('sos'); pSos(r.cc, r.f); return; }
    if (r.k === 'calc') { big(n2(r.v), t); return; }
    if (r.k === 'unit') { big(n2(r.r.to) + ' ' + r.r.b, n2(r.r.from) + ' ' + r.r.a); return; }
    if (r.k === 'dday') { big(K.dday(r.n), dstr(r.d)); return; }
    if (r.k === 'date') { big(dstr(r.d)); return; }
    if (r.k === 'time') { d = new Date(); var o = { weekday: 'short', hour: 'numeric', minute: '2-digit' }; if (r.tz) o.timeZone = r.tz; big(new Intl.DateTimeFormat(loc(), o).format(d), r.city); return; }
    if (r.k === 'money' || r.k === 'lang') { if (!c) { say('<b>' + esc(K.noinfo) + '</b>'); return; } var v = r.k === 'money' ? c.money : c.lang; try { v = new Intl.DisplayNames([L], { type: r.k === 'money' ? 'currency' : 'language' }).of(v) + (r.k === 'money' ? ' (' + v + ')' : ''); } catch (e) {} big(v, window.cfLocal.cname(r.cc, L) + ' · ' + K[r.k]); return; }
    if (r.k === 'coin') { big(K.coin[crypto.getRandomValues(new Uint8Array(1))[0] % 2]); return; }
    if (r.k === 'dice') { var z; do { z = crypto.getRandomValues(new Uint8Array(1))[0]; } while (z > 251); big(String(z % 6 + 1)); return; }
    if (r.k === 'say') { say('<b>' + esc(K[r.id]) + '</b>'); return; }
    if (r.k === 'help') { say('<b>' + esc(K.help) + '</b>'); return; }
    var b = appOf(t); if (b) { appCard(b); return; }
    say('<b>' + esc(K.no) + '</b><small>' + esc(K.no2) + '</small><button type="button" class="y">🔌 ' + esc(K.ask) + '</button>'); $('a').querySelector('button').onclick = function () { connect(t); };
  }
  $('f').onsubmit = function (e) { e.preventDefault(); sound(); run($('q').value); };

  /* ── 🎙 폰 안 음성 인식만 ── */
  (function () {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition, m = $('m'), n = $('mn'), lang = L === 'ko' ? 'ko-KR' : /^en/i.test(navigator.language || '') ? navigator.language : 'en-US', r = null, st = '';
    function off() { m.hidden = true; n.hidden = false; n.textContent = K.mic_no; }
    if (!SR || typeof SR.available !== 'function' || !('processLocally' in SR.prototype)) { off(); return; }
    function ready() { st = 'on'; m.hidden = false; m.textContent = '🎙'; m.setAttribute('aria-label', K.mic); n.hidden = true; }
    function check() { return SR.available({ langs: [lang], processLocally: true }).then(function (a) { if (a === 'available') ready(); else if (a === 'downloadable' || a === 'downloading') { st = 'get'; m.hidden = false; m.textContent = '⬇🎙'; m.setAttribute('aria-label', K.mic_get); n.hidden = false; n.textContent = K.mic_get + ' · ' + K.mic_getn; } else off(); }, off); }
    m.onclick = function () {
      sound();
      if (st === 'get') { st = 'ing'; n.textContent = K.mic_ing; SR.install({ langs: [lang], processLocally: true }).then(function (y) { if (y) ready(); else off(); }, off); return; }
      if (st !== 'on') return; if (r) { r.stop(); return; }
      r = new SR(); r.lang = lang; r.processLocally = true; r.interimResults = false; r.maxAlternatives = 1; var got = '', er = '';
      if (r.processLocally !== true) { r = null; off(); return; }
      r.onresult = function (e) { got = e.results[0][0].transcript; }; r.onerror = function (e) { er = e.error; };
      r.onend = function () { r = null; m.classList.remove('on'); n.hidden = true; if (got) run(got); else if (er && er !== 'aborted') { n.hidden = false; n.textContent = /not-allowed/.test(er) ? K.mic_deny : K.mic_fail; } };
      try { r.start(); m.classList.add('on'); n.hidden = false; n.textContent = K.mic_on; } catch (e) { r = null; }
    };
    check();
  })();
  try { if (navigator.serviceWorker) navigator.serviceWorker.register('/sw.js')['catch'](function () {}); } catch (e) {}
  if (TM.length) show('timer'); wake();
  window.cfLocalUi = { run: run, ics: icsText };
})();
