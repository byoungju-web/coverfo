/* coverfo 🚨 보안 칸 (운영자만) — public/cf-guard.js (v906)
   © 2026 coverfo All Rights Reserved
   · 알림 받는 방법(텔레그램·이메일) · 시험 알림 · 🛑 긴급 멈춤 · 최근 알림 · 📝 한국 신고 도우미(cf-breach-kr.js)
   · 내용은 서버(functions/api/guard.js)가 운영자 + 인증번호를 확인했을 때만 받아짐
   쓰는 곳: /manage/ 의 🚨 보안 */
(function () {
  'use strict';
  if (window.cfGuard) return;
  var EL, O, S = null;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function call(b) { return O.token().then(function (t) { return fetch('/api/guard', { method: b ? 'POST' : 'GET', cache: 'no-store', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: b ? JSON.stringify(b) : undefined }); }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.error) throw { m: j.need ? '인증번호를 넣은 지 12시간이 지났어요. 화면을 닫았다가 다시 열어 주세요.' : j.error || '잘 되지 않았어요. 다시 눌러 주세요.' }; return j; }); }); }
  var TG = { ok: '✅ 텔레그램으로 보냈어요', 'no-bot': '텔레그램 봇이 서버에 없어요', 'no-link': '아직 텔레그램을 연결하지 않았어요. 설정 → 📨 텔레그램 연결에서 연결해 주세요', fail: '⚠️ 텔레그램으로 보내지 못했어요. 봇을 차단했는지 확인해 주세요' };
  var ML = { ok: '✅ 이메일을 보냈어요. 안 보이면 스팸함도 확인하세요', 'no-key': 'Cloudflare에 RESEND_API_KEY가 아직 없어요', 'no-to': '받을 메일 주소가 없어요', 'bad-key': '⚠️ RESEND_API_KEY가 맞지 않아요', 'not-own': '⚠️ Resend에 가입한 메일로만 보낼 수 있어요. ALERT_EMAIL을 Resend에 가입한 메일로 넣어 주세요', limit: '⚠️ 오늘 보낼 수 있는 메일 수를 다 썼어요', fail: '⚠️ 이메일을 보내지 못했어요' };
  function when(t) { var d = new Date(t); return isNaN(d) ? '' : d.toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }); }
  function row(k, ico, name, on, desc, ready) { return '<label class="do" style="cursor:pointer"><span class="i">' + ico + '</span><span class="t"><b>' + name + '</b><small>' + desc + '</small></span><input type="checkbox" data-sw="' + k + '" ' + (on ? 'checked' : '') + (ready === false ? ' disabled' : '') + ' style="width:26px;height:26px;accent-color:#5b3df5;flex:none"></label>'; }
  function draw() {
    var c = S.conf || {}, st = S.stop || {}, live = c.last_scan && Date.now() - new Date(c.last_scan).getTime() < 20 * 6e4;
    var h = '';
    if (!S.ready) h = '<p class="note">⚠️ <b>아직 준비 전이에요.</b> Supabase → SQL Editor에서 <b>sql/v906_guard.sql</b>을 한 번 실행해 주세요.</p>';
    else h = '<p class="note">' + (live ? '✅ <b>5분마다 살피고 있어요</b> · 마지막 ' + esc(when(c.last_scan)) : '⚠️ <b>아직 살피지 않았어요.</b> SQL을 방금 실행했다면 5분 뒤 다시 열어 주세요.') + '<br>' + (S.watch ? '✅ 데이터베이스가 멈춰도 알려 줘요' : '☐ 데이터베이스가 멈췄을 때의 알림은 텔레그램 깨우기 워커가 있어야 와요') + '</p>' +
      '<h3 style="margin:18px 0 0;font-size:16px">알림 받기</h3>' +
      row('tg', '📨', '텔레그램', c.tg_on, !S.bot ? TG['no-bot'] : S.linked ? '연결됐어요' : '설정 → 📨 텔레그램 연결을 먼저 해 주세요') +
      row('mail', '✉️', '이메일', c.mail_on, S.key ? '받는 곳 ' + esc(S.to) : ML['no-key']) +
      '<button type="button" class="btn s" data-test style="min-height:46px;margin-top:6px">🔔 시험 알림 보내기</button><p class="note" data-tr role="status" hidden></p>' +
      '<h3 style="margin:22px 0 0;font-size:16px">🛑 긴급 멈춤</h3><p class="sub" style="margin-top:4px">해킹이 의심될 때만 켜세요. 이미 가입한 회원의 로그인과 결제는 그대로예요.</p>' +
      row('signup', '👥', '새 가입 멈추기', st.signup, st.signup ? '<b style="color:#b42318">지금 멈춰 있어요</b>' : '새 회원이 가입하지 못해요') +
      row('ai', '🤖', 'AI 기능 멈추기', st.ai, st.ai ? '<b style="color:#b42318">지금 멈춰 있어요</b>' : 'AI 답·그림·음성·번역이 멈춰요 (켜고 끄는 데 1분쯤)') +
      '<h3 style="margin:22px 0 4px;font-size:16px">최근 알림</h3>' + ((S.log || []).length ? S.log.map(function (x) { return '<div style="padding:9px 0;border-top:1px solid #ECE6F8;font-size:14px;line-height:1.55"><b>' + esc(x.title) + '</b> <small style="color:#61587f">' + esc(when(x.at)) + '</small>' + (x.body ? '<br><small style="white-space:pre-line;overflow-wrap:anywhere">' + esc(x.body) + '</small>' : '') + '</div>'; }).join('') : '<p class="note">아직 없어요.</p>');
    h += '<details data-kr style="border-top:1px solid #ECE6F8;margin-top:18px;padding:12px 0"><summary style="cursor:pointer;font-weight:800;font-size:16px;min-height:30px">📝 한국 신고 도우미 (24시간 · 72시간)</summary><div></div></details><p data-err role="alert" style="color:#b42318;font-weight:700"></p>';
    EL.innerHTML = h;
    var er = EL.querySelector('[data-err]');
    [].forEach.call(EL.querySelectorAll('[data-sw]'), function (i) { i.onchange = function () {
      var k = i.getAttribute('data-sw'), v = i.checked, b = k === 'tg' || k === 'mail' ? { op: 'conf' } : { op: 'stop' }; b[k] = v;
      if (b.op === 'stop' && v && !confirm(k === 'signup' ? '새 가입을 멈출까요?' : 'AI 기능을 모두 멈출까요? 회원들도 쓸 수 없어요.')) { i.checked = false; return; }
      i.disabled = true; call(b).then(function (j) { S = j; draw(); if (O.changed) O.changed(S); }, function (e) { i.disabled = false; i.checked = !v; er.textContent = (e && e.m) || '잘 되지 않았어요. 다시 눌러 주세요.'; });
    }; });
    var t = EL.querySelector('[data-test]'); if (t) t.onclick = function () { var n = EL.querySelector('[data-tr]'); t.disabled = true; n.hidden = false; n.textContent = '보내는 중…'; call({ op: 'test' }).then(function (j) { t.disabled = false; n.innerHTML = esc(TG[j.tg] || TG.fail) + '<br>' + esc(ML[j.mail] || ML.fail); }, function (e) { t.disabled = false; n.textContent = (e && e.m) || '보내지 못했어요.'; }); };
    var D = EL.querySelector('[data-kr]'); D.ontoggle = function () { if (!D.open || D.getAttribute('data-on')) return; D.setAttribute('data-on', '1'); var box = D.querySelector('div'), go = function () { window.cfBreachKr.mount(box); }; if (window.cfBreachKr) return go(); var s = document.createElement('script'); s.src = '/cf-breach-kr.js?v=906'; s.onload = go; s.onerror = function () { D.removeAttribute('data-on'); box.textContent = '불러오지 못했어요. 닫았다가 다시 열어 주세요.'; }; document.head.appendChild(s); };
  }
  window.cfGuard = { mount: function (el, o) { EL = el; O = o; el.innerHTML = '<p class="note">불러오는 중…</p>'; return call().then(function (j) { S = j; draw(); return j; }, function (e) { el.innerHTML = '<p class="note">' + esc((e && e.m) || '불러오지 못했어요.') + '</p>'; return null; }); } };
})();
