/* coverfo 🛑 안전 스위치 칸 (운영자만) — public/cf-switch.js (v936 · v937 사고별 단추 · 예약 연결 · 나이 다시 확인)
   © 2026 coverfo All Rights Reserved
   · 위: 지금 꺼 둔 것(다시 켜기) · 아래: 나라 · 소리 · 위치 · 업체 · 충전 끄기
   · 끌 때는 한 번 더 확인하고 이유와 시간을 받음. 내용은 서버(functions/api/switch.js)가 운영자 + 인증번호를 확인했을 때만 받아짐
   쓰는 곳: /manage/ 의 🛑 스위치 */
(function () {
  'use strict';
  if (window.cfSwitch) return;
  var EL, O, S = null, OPENED = '';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function call(b) { return O.token().then(function (t) { return fetch('/api/switch', { method: b ? 'POST' : 'GET', cache: 'no-store', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: b ? JSON.stringify(b) : undefined }); }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.error) throw { m: j.need ? '인증번호를 넣은 지 오래됐어요. 이 화면을 새로 고쳐 주세요.' : j.error || '불러오지 못했어요.' }; return j; }); }); }
  var LK = { taxi: '🚕 택시', food: '🛵 배달', stay: '🏨 숙소·항공·렌터카', train: '🚄 기차·버스 예매', shop: '🛍 쇼핑' };
  function when(t) { var d = new Date(t); return isNaN(d) ? '' : d.toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }); }
  var IN = 'width:100%;min-height:46px;margin-top:4px;padding:0 12px;border:1px solid #c9bff0;border-radius:12px;background:#fff;color:#241a45;font:inherit;font-size:16px;box-sizing:border-box';
  var KIND = {
    cc: ['🌍', '나라 쉬기', '그 나라에서 모든 기능이 쉬어요', 'all'],
    voice: ['🎙', '소리 끄기', '말로 대화, 받아쓰기, 음성 메모가 쉬어요. 글은 그대로예요', 'cc*'],
    loc: ['📍', '현재 위치 끄기', '현재 위치를 받지 않아요. 지역 이름을 적으면 그대로 돼요', 'cc*'],
    ven: ['🔌', '업체 연결 끊기', '문제가 생긴 회사로 아무것도 보내지 않아요', 'ven'],
    link: ['🔗', '예약 연결 끊기', '택시, 배달, 숙소, 기차, 쇼핑 회사 화면으로 나가는 것만 멈춰요. 지도는 그대로예요', 'cc*'],
    age: ['🔞', '나이 다시 확인', '로그인한 분에게 만 18세 이상인지 한 번 다시 물어요', 'cc*'],
    pay: ['💳', '충전 멈추기', '새 충전과 새 구독만 멈춰요. 이미 한 결제, 환불, 해지는 그대로예요', '']
  };
  function opts(kind) {
    if (kind === 'link') return '<label style="display:block;margin-top:10px;font-weight:700;font-size:13.5px">무엇을<select data-l style="' + IN + '"><option value="">고르기</option>' + Object.keys(LK).map(function (k) { return '<option value="' + k + '">' + LK[k] + '</option>'; }).join('') + '<option value="all">🔗 예약 연결 전부</option></select></label>' + opts('loc');
    if (kind === 'ven') return '<label style="display:block;margin-top:10px;font-weight:700;font-size:13.5px">업체<select data-w style="' + IN + '"><option value="">고르기</option>' + S.ven.map(function (v) { return '<option value="' + v.k + '">' + esc(v.n) + '</option>'; }).join('') + '</select></label><p class="note" data-vw hidden></p>';
    if (kind === 'pay') return '';
    var L = S.cc.slice().sort(function (a, b) { return O.name(a).localeCompare(O.name(b), 'ko'); });
    return '<label style="display:block;margin-top:10px;font-weight:700;font-size:13.5px">나라<select data-w style="' + IN + '"><option value="">고르기</option>' + (kind === 'cc' ? '' : '<option value="*">🌐 모든 나라</option>') + L.map(function (c) { return '<option value="' + c + '">' + O.flag(c) + ' ' + esc(O.name(c)) + '</option>'; }).join('') + '</select></label><p class="note" data-vw hidden></p>';
  }
  function form(kind) { return opts(kind) + more(kind === 'age' ? '🔞 켜기' : '🛑 끄기', kind === 'age' ? '왜 다시 묻나요' : '왜 끄나요'); }
  function more(btn, ask) {
    return ''+
      '<label style="display:block;margin-top:10px;font-weight:700;font-size:13.5px">' + ask + '<input data-why maxlength="200" placeholder="예: 업체 장애, 법 확인 중" style="' + IN + '"></label>' +
      '<label style="display:block;margin-top:10px;font-weight:700;font-size:13.5px">언제까지<select data-h style="' + IN + '"><option value="1">1시간 뒤 저절로 켜기</option><option value="6">6시간 뒤 저절로 켜기</option><option value="24" selected>하루 뒤 저절로 켜기</option><option value="72">3일 뒤 저절로 켜기</option><option value="168">7일 뒤 저절로 켜기</option><option value="0">내가 켤 때까지</option></select></label>' +
      '<button type="button" class="btn s" data-off style="min-height:48px;margin-top:12px;background:#b42318;color:#fff">' + btn + '</button><p data-err role="alert" style="color:#b42318;font-weight:700;margin:8px 0 0"></p>';
  }
  /* v937 🚨 사고별 단추: [아이콘, 이름, 설명, [값, 이름, 처음에 고름]…, 처음 시간, 그다음 할 일] */
  var CASE = {
    leak: ['🔐', '개인정보 사고', '정보가 샜거나 해킹이 의심될 때', [['signup', '새 가입 멈추기 (직접 켤 때까지)', 1], ['ven:composio', '커넥션 허브 끊기 (메일·캘린더·드라이브)', 1], ['loc:*', '현재 위치 끄기 (모든 나라)', 1], ['voice:*', '소리 끄기 (모든 나라)', 1], ['pay', '새 충전과 새 구독 멈추기', 0]], '0', '신고 기한이 있어요. 끈 다음 🚨 보안 칸의 한국 신고 도우미를 바로 열어 주세요.'],
    vendor: ['🔌', '업체 장애', '한 회사가 멈췄거나 이상할 때', null, '6', '회사 상태 화면에서 복구된 것을 확인하고 다시 켜 주세요.'],
    law: ['⚖️', '법 개정', '한 나라의 법이 바뀌어 확인이 필요할 때', [['cc', '그 나라 전체 쉬기', 0], ['voice', '소리 끄기', 0], ['loc', '현재 위치 끄기', 0], ['link', '예약 연결 전부 끊기', 0], ['age', '나이 다시 확인', 0]], '0', '확인이 끝나면 다시 켜 주세요. 계속 막아야 하면 나라 설정표(geo-config.js)에 적어 달라고 말씀해 주세요.']
  };
  function caseBox(k) {
    var v = CASE[k];
    return '<details data-c="' + k + '" style="border-top:1px solid #ECE6F8;padding:6px 0"' + (OPENED === 'c-' + k ? ' open' : '') + '><summary style="cursor:pointer;min-height:46px;padding:8px 0;box-sizing:border-box"><b style="font-size:16px">' + v[0] + ' ' + v[1] + '</b><br><small style="color:#61587f">' + v[2] + '</small></summary><div style="padding-bottom:12px">' +
      (k === 'vendor' ? opts('ven') : k === 'law' ? opts('cc') : '') +
      (v[3] || []).map(function (x) { return '<label style="display:flex;gap:12px;align-items:center;min-height:46px;cursor:pointer"><input type="checkbox" value="' + x[0] + '"' + (x[2] ? ' checked' : '') + ' style="width:24px;height:24px;accent-color:#5b3df5;flex:none"><span>' + x[1] + '</span></label>'; }).join('') +
      more('🛑 한 번에 끄기', '무슨 일인가요') + '<p class="note" style="margin-top:10px">' + v[5] + '</p></div></details>';
  }
  function cases() {
    [].forEach.call(EL.querySelectorAll('[data-c]'), function (d) {
      var k = d.getAttribute('data-c'), w = d.querySelector('[data-w]'), er = d.querySelector('[data-err]'), b = d.querySelector('[data-off]'), hh = d.querySelector('[data-h]'); hh.value = CASE[k][4];
      if (w) w.addEventListener('change', function () { var t = '', vw = d.querySelector('[data-vw]'); if (k === 'vendor') S.ven.forEach(function (v) { if (v.k === w.value) t = '쉬게 되는 것: ' + v.w; }); else if (w.value && w.value === S.here) t = '⚠️ 지금 계신 나라예요. 전체를 쉬면 이 나라의 모든 손님이 못 써요.'; vw.hidden = !t; vw.textContent = t; });
      b.onclick = function () {
        var why = d.querySelector('[data-why]').value.trim(), V = w ? w.value : '', P = [].filter.call(d.querySelectorAll('input[type=checkbox]'), function (i) { return i.checked; }), sg = false, K = [], N = []; er.textContent = '';
        if (w && !V) { er.textContent = k === 'vendor' ? '업체를 골라 주세요.' : '나라를 골라 주세요.'; return; }
        if (k === 'vendor') { K.push('ven:' + V); N.push(w.options[w.selectedIndex].text); }
        P.forEach(function (i) { var x = i.value; N.push(i.parentNode.textContent); if (x === 'signup') sg = true; else if (k !== 'law') K.push(x); else if (x === 'link') Object.keys(LK).forEach(function (l) { K.push('link:' + l + ':' + V); }); else K.push(x + ':' + V); });
        if (!N.length) { er.textContent = '끌 것을 하나 이상 골라 주세요.'; return; }
        if (why.length < 2) { er.textContent = '무슨 일인지 짧게 적어 주세요.'; return; }
        if (!confirm('🛑 ' + CASE[k][1] + (k === 'law' ? ' · ' + w.options[w.selectedIndex].text : '') + '\n\n' + N.join('\n') + '\n\n지금 끌까요? 회원들도 바로 쓸 수 없어요.\n' + hh.options[hh.selectedIndex].text)) return;
        b.disabled = true;
        var p = K.length ? call({ op: 'many', keys: K, name: CASE[k][1], reason: why, hours: +hh.value }) : Promise.resolve(S);
        p.then(function (j) { if (!sg) return got(j); return O.signup(true).then(function () { got(j); say('새 가입도 멈췄어요. 다시 열 때는 🚨 보안 칸의 긴급 멈춤에서 꺼 주세요.'); }, function () { got(j); say('⚠️ 새 가입은 멈추지 못했어요. 🚨 보안 칸의 긴급 멈춤에서 직접 켜 주세요.'); }); }, function (e) { b.disabled = false; er.textContent = (e && e.m) || '끄지 못했어요. 다시 눌러 주세요.'; });
      };
    });
  }
  function say(t) { var n = EL.querySelector('[data-say]'); if (n) { n.textContent = t; n.hidden = false; } }
  function draw() {
    var L = S.list, h = '';
    if (!S.sql) { EL.innerHTML = '<p class="note">⚠️ <b>아직 준비 전이에요.</b> Supabase → SQL Editor에서 <b>sql/v936_switch.sql</b>을 한 번 실행해 주세요.</p>'; return; }
    h = '<h3 style="margin:14px 0 4px;font-size:16px">지금 꺼 둔 것</h3>' + (S.late ? '<p class="note">⏳ 저장은 됐어요. 적용이 늦어져 5분 안에 반영돼요.</p>' : '') + (L.length ? L.map(function (x) {
      return '<div style="padding:12px 0;border-top:1px solid #ECE6F8"><div style="display:flex;gap:10px;align-items:center"><span style="flex:1;min-width:0"><b>' + esc(x.name) + '</b><br><small style="color:#61587f;overflow-wrap:anywhere">' + esc(x.reason) + ' · ' + (x.until ? esc(when(x.until)) + '에 저절로 켜져요' : '직접 켤 때까지') + '</small></span><button type="button" class="btn s" data-on="' + esc(x.k) + '" style="width:auto;flex:none;min-height:46px;margin:0;padding:0 16px">다시 켜기</button></div></div>';
    }).join('') : '<p class="note">👍 꺼 둔 것이 없어요. 모두 정상이에요.</p>') + '<p class="note" data-say role="status" hidden></p><p data-e0 role="alert" style="color:#b42318;font-weight:700;margin:6px 0 0"></p>' +
      (L.length > 1 ? '<button type="button" class="btn s" data-all style="min-height:46px;margin-top:6px">🟢 모두 다시 켜기</button>' : '') +
      '<h3 style="margin:22px 0 0;font-size:16px">🚨 사고가 났을 때</h3><p class="sub" style="margin:4px 0 6px">필요한 것을 한 번에 꺼요. 누르기 전에 고른 것을 바꿀 수 있어요.</p>' + Object.keys(CASE).map(caseBox).join('') +
      '<h3 style="margin:22px 0 4px;font-size:16px">하나씩 끄기</h3>' + Object.keys(KIND).map(function (k) { var v = KIND[k]; return '<details data-k="' + k + '" style="border-top:1px solid #ECE6F8;padding:6px 0"' + (OPENED === k ? ' open' : '') + '><summary style="cursor:pointer;min-height:46px;padding:8px 0;box-sizing:border-box"><b style="font-size:16px">' + v[0] + ' ' + v[1] + '</b><br><small style="color:#61587f">' + v[2] + '</small></summary><div style="padding-bottom:12px">' + form(k) + '</div></details>'; }).join('') +
      '<p class="note" style="margin-top:14px">항상 열려 있는 것: 긴급번호와 SOS, 내 데이터 받기, 탈퇴, 지우기, 신고, 환불, 구독 해지.<br>AI 전체를 멈추거나 새 가입을 막는 것은 🚨 보안 칸의 긴급 멈춤에 있어요.</p>';
    EL.innerHTML = h;
    [].forEach.call(EL.querySelectorAll('[data-on]'), function (b) { b.onclick = function () { b.disabled = true; call({ op: 'set', k: b.getAttribute('data-on'), on: true }).then(got, function (e) { b.disabled = false; EL.querySelector('[data-e0]').textContent = (e && e.m) || '켜지 못했어요. 다시 눌러 주세요.'; }); }; });
    var al = EL.querySelector('[data-all]'); if (al) al.onclick = function () { if (!confirm('🟢 꺼 둔 ' + L.length + '개를 모두 다시 켤까요?')) return; al.disabled = true; call({ op: 'clear' }).then(got, function (e) { al.disabled = false; EL.querySelector('[data-e0]').textContent = (e && e.m) || '켜지 못했어요. 다시 눌러 주세요.'; }); };
    cases();
    [].forEach.call(EL.querySelectorAll('[data-k]'), function (d) {
      var k = d.getAttribute('data-k'), w = d.querySelector('[data-w]'), vw = d.querySelector('[data-vw]'), er = d.querySelector('[data-err]'), b = d.querySelector('[data-off]');
      if (w) w.onchange = function () { var t = ''; if (k === 'ven') S.ven.forEach(function (v) { if (v.k === w.value) t = '쉬게 되는 것: ' + v.w; }); else if (k === 'cc' && w.value && w.value === S.here) t = '⚠️ 지금 계신 나라예요. 끄면 대표님과 이 나라의 모든 손님이 못 써요. 이 화면에서는 다시 켤 수 있어요.'; vw.hidden = !t; vw.textContent = t; };
      b.onclick = function () {
        var v = w ? w.value : '', l = d.querySelector('[data-l]'), why = d.querySelector('[data-why]').value.trim(), hh = d.querySelector('[data-h]'); er.textContent = '';
        if (l && !l.value) { er.textContent = '무엇을 끌지 골라 주세요.'; return; }
        if (w && !v) { er.textContent = k === 'ven' ? '업체를 골라 주세요.' : '나라를 골라 주세요.'; return; }
        if (why.length < 2) { er.textContent = '이유를 두 글자 이상 적어 주세요.'; return; }
        var n = k === 'pay' ? '새 충전과 새 구독' : w.options[w.selectedIndex].text + (k === 'cc' ? ' 전체' : k === 'voice' ? ' 소리 기능' : k === 'loc' ? ' 현재 위치' : k === 'age' ? ' 나이 다시 확인' : l ? ' ' + l.options[l.selectedIndex].text + (l.value === 'all' ? '' : ' 연결') : ' 연결');
        if (!confirm((k === 'age' ? '🔞 ' : '🛑 ') + n + '\n\n' + (k === 'age' ? '지금 켤까요? 로그인한 분에게 확인 창이 나와요.' : '지금 끌까요? 회원들도 바로 쓸 수 없어요.') + '\n' + hh.options[hh.selectedIndex].text)) return;
        b.disabled = true; OPENED = '';
        if (l && l.value === 'all') { call({ op: 'many', keys: Object.keys(LK).map(function (x) { return 'link:' + x + ':' + v; }), reason: why, hours: +hh.value }).then(got, function (e) { b.disabled = false; er.textContent = (e && e.m) || '끄지 못했어요. 다시 눌러 주세요.'; }); return; }
        call({ op: 'set', k: k === 'pay' ? 'pay' : l ? 'link:' + l.value + ':' + v : k + ':' + v, on: false, reason: why, hours: +hh.value }).then(got, function (e) { b.disabled = false; er.textContent = (e && e.m) || '끄지 못했어요. 다시 눌러 주세요.'; });
      };
    });
  }
  function got(j) { S = j; draw(); if (O.changed) O.changed(S); EL.scrollIntoView({ block: 'nearest' }); }
  window.cfSwitch = { mount: function (el, o) { EL = el; O = o; el.innerHTML = '<p class="note">불러오는 중…</p>'; return call().then(function (j) { S = j; draw(); return j; }, function (e) { el.innerHTML = '<p class="note">' + esc((e && e.m) || '불러오지 못했어요.') + '</p>'; return null; }); } };
})();
