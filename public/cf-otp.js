/* coverfo 🔐 운영자 인증번호 — public/cf-otp.js (v903)
   © 2026 coverfo All Rights Reserved
   · 인증 앱(Google OTP 등)의 6자리 번호를 받아 Supabase 의 2단계 확인(TOTP)을 마침. 통과했는지는 서버가 로그인키로 다시 확인 (functions/api/admin-gate.js)
   · 기기는 2대까지. 번호가 어느 기기 것인지 몰라도 차례로 맞춰 봄
   · QR 과 열쇠는 화면에만 보이고 어디에도 저장하지 않음
   쓰는 곳: /manage/ · 관리자 화면 */
(function () {
  'use strict';
  if (window.cfOtp) return;
  var MAX = 2, CL = null;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  /* 로그인 클라이언트: 이 창 → 바깥 홈 → 없으면 만들기 */
  function client() {
    if (CL) return Promise.resolve(CL);
    try { if (window.__cfSbClient) return Promise.resolve(CL = window.__cfSbClient); } catch (e) {}
    try { if (window.parent !== window && window.parent.__cfSbClient) return Promise.resolve(CL = window.parent.__cfSbClient); } catch (e) {}
    return new Promise(function (ok, no) {
      if (window.supabase) return ok();
      var s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js'; s.integrity = 'sha256-hZaWX+kY5lZgChtWjToWj1wNPSKmAIhrtvRKZVXbAec='; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = no; document.head.appendChild(s);
    }).then(function () { return fetch('/api/gen?config=1').then(function (r) { return r.json(); }); }).then(function (c) { return CL = window.supabase.createClient(c.url, c.anonKey); });
  }
  function run(p) { return p.then(function (r) { if (r && r.error) throw r.error; return r && r.data; }); }
  function why(e) {
    var c = String((e && (e.code || e.message)) || ''), s = e && e.status;
    if (s === 429 || /rate|too many/i.test(c)) return '너무 여러 번 눌렀어요. 잠시 뒤에 다시 해 주세요.';
    if (/insufficient_aal|AAL2/i.test(c)) return '이미 등록한 기기가 있어요. 그 기기의 번호를 먼저 넣어 주세요.';
    if (/verification|invalid.*code|totp/i.test(c)) return '번호가 맞지 않아요. 앱에 지금 보이는 번호를 넣어 주세요. 계속 안 되면 폰의 시간이 자동으로 맞춰져 있는지 확인해 주세요.';
    if (/session|jwt|expired|refresh/i.test(c)) return '로그인이 끝났어요. 홈에서 다시 로그인해 주세요.';
    return '잘 되지 않았어요. 인터넷을 확인하고 다시 해 주세요.';
  }
  function factors(c) { return run(c.auth.mfa.listFactors()).then(function (d) { var a = (d && d.all) || []; return { ok: a.filter(function (f) { return f.factor_type === 'totp' && f.status === 'verified'; }), wait: a.filter(function (f) { return f.status !== 'verified'; }) }; }); }
  var I = 'display:block;width:100%;max-width:260px;box-sizing:border-box;margin:8px auto 10px;padding:12px;border:1px solid #c9bff0;border-radius:14px;background:#fff;color:#241A45;font:700 26px/1.2 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.24em;text-align:center',
    B = 'display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:10px 18px;border:0;border-radius:14px;background:#5b3df5;color:#fff;font:700 15px/1.3 inherit;font-family:inherit;font-size:15px;font-weight:700;cursor:pointer;text-decoration:none', B2 = B.replace('#5b3df5;color:#fff', '#efeaff;color:#4a2fd0');
  function form(id) { return '<label for="' + id + '" style="display:block;margin-top:14px;font-weight:700">앱에 보이는 6자리 번호</label><input id="' + id + '" inputmode="numeric" autocomplete="one-time-code" maxlength="7" style="' + I + '"><button type="button" data-go style="' + B + '">확인</button><p data-err role="alert" style="margin:10px 0 0;color:#b42318;font-weight:600"></p>'; }
  /* 6자리가 차면 저절로 확인 */
  function wire(el, send) {
    var i = el.querySelector('input'), b = el.querySelector('[data-go]'), m = el.querySelector('[data-err]'), busy = false;
    function go() {
      var v = i.value.replace(/\D/g, ''); if (busy) return; if (v.length !== 6) { m.textContent = '숫자 6자리를 넣어 주세요.'; i.focus(); return; }
      busy = true; b.disabled = true; b.textContent = '확인하는 중…'; m.textContent = '';
      send(v).then(null, function (e) { busy = false; b.disabled = false; b.textContent = '확인'; m.textContent = why(e); i.value = ''; i.focus(); });
    }
    i.oninput = function () { m.textContent = ''; if (i.value.replace(/\D/g, '').length === 6) go(); }; i.onkeydown = function (e) { if (e.key === 'Enter') go(); }; b.onclick = go; try { i.focus({ preventScroll: true }); } catch (e) {}
  }
  /* 번호 넣기 */
  function ask(el, c, L, done) {
    el.innerHTML = '<div style="text-align:center"><h2 style="margin:4px 0 6px;font-size:19px">🔐 인증번호</h2><p style="margin:0">인증 앱(Google OTP)을 열어 <b>coverfo</b> 번호를 넣어 주세요.<br>한 번 넣으면 12시간 동안 다시 묻지 않아요.</p><p style="margin:6px 0 0;font-size:14px">번호를 넣지 않은 다른 폰·컴퓨터의 coverfo 로그인은 풀릴 수 있어요.</p>' + form('cf-otp-i') + '<details style="margin-top:18px;text-align:left"><summary style="cursor:pointer;font-weight:700">폰을 잃어버렸거나 번호가 없어요</summary><p style="margin:8px 0 0">등록한 다른 기기가 있으면 그 번호를 넣으세요. 없으면 컴퓨터로 Supabase 에서 등록을 지운 뒤 다시 등록해야 해요. 방법은 v903 배포안내의 "폰을 잃어버렸을 때"에 있어요.</p></details></div>';
    wire(el, function (v) {
      var n = 0; return (function next() { return run(c.auth.mfa.challengeAndVerify({ factorId: L[n].id, code: v })).then(done, function (e) { if (++n < L.length && /verification|invalid|totp/i.test(String((e && (e.code || e.message)) || ''))) return next(); throw e; }); })();
    });
  }
  /* 기기 등록 */
  function enroll(el, c, first, done, back) {
    el.innerHTML = '<div style="text-align:center"><h2 style="margin:4px 0 6px;font-size:19px">🔐 ' + (first ? '인증 앱 등록하기' : '기기 하나 더 등록하기') + '</h2><p style="margin:0 0 12px">' + (first ? '처음 한 번만 하면 돼요. 폰에 <b>Google OTP</b>(Google Authenticator) 앱을 먼저 깔아 주세요.' : '집에 두는 태블릿이나 예전 폰에 <b>Google OTP</b> 앱을 깔고 등록하세요.') + '</p>' + (first ? '<p style="margin:0 0 12px;font-size:14px">등록이 끝나면 다른 폰과 컴퓨터의 coverfo 로그인은 풀려요. 거기서는 다시 로그인하면 돼요.</p>' : '') + '<button type="button" data-start style="' + B + '">등록 시작</button>' + (back ? ' <button type="button" data-back style="' + B2 + '">그만두기</button>' : '') + '<p data-err role="alert" style="margin:10px 0 0;color:#b42318;font-weight:600"></p></div>';
    if (back) el.querySelector('[data-back]').onclick = back;
    el.querySelector('[data-start]').onclick = function () {
      var b = this; b.disabled = true;
      factors(c).then(function (f) {
        if (f.ok.length >= MAX) throw { message: 'max' };
        /* 하다가 그만둔 등록은 지우고 새로 */
        return Promise.all(f.wait.map(function (x) { return c.auth.mfa.unenroll({ factorId: x.id })['catch'](function () {}); })).then(function () {
          var used = f.ok.map(function (x) { return x.friendly_name; }), n = 1; while (used.indexOf('기기 ' + n) >= 0) n++;
          return run(c.auth.mfa.enroll({ factorType: 'totp', friendlyName: '기기 ' + n, issuer: 'coverfo' }));
        });
      }).then(function (d) {
        var t = d.totp, uri = /^otpauth:\/\//.test(t.uri || '') ? t.uri : '';
        el.innerHTML = '<div style="text-align:center"><h2 style="margin:4px 0 10px;font-size:19px">🔐 앱에 넣기</h2><p style="margin:0"><b>다른 화면(컴퓨터)에서 보고 있다면</b><br>OTP 앱에서 ＋ → QR 코드 스캔으로 찍으세요.</p><img alt="인증 앱 등록 QR 코드" style="width:210px;height:210px;margin:10px auto;display:block;background:#fff;padding:8px;border-radius:12px;box-sizing:border-box">' +
          '<p style="margin:14px 0 8px"><b>OTP 앱이 이 폰에 있다면</b></p>' + (uri ? '<a data-uri target="_top" style="' + B2 + '">이 폰의 OTP 앱에 넣기</a>' : '') + '<details style="margin-top:12px"><summary style="cursor:pointer;font-weight:700">단추가 안 되면 열쇠를 직접 넣기</summary><p style="margin:8px 0">OTP 앱에서 ＋ → <b>설정 키 입력</b> → 계정 이름은 coverfo, 키는 아래 글자를 넣으세요.</p><code data-key style="display:block;padding:10px;border-radius:12px;background:#f4f1ff;font-size:16px;overflow-wrap:anywhere;user-select:all"></code><button type="button" data-copy style="' + B2 + ';margin-top:8px">열쇠 복사</button></details>' + form('cf-otp-e') + (back ? '<p style="margin:12px 0 0"><button type="button" data-back style="' + B2 + '">그만두기</button></p>' : '') + '</div>';
        el.querySelector('img').src = /^data:image\/svg/.test(t.qr_code) ? t.qr_code : 'data:image/svg+xml;utf-8,' + encodeURIComponent(t.qr_code); if (uri) el.querySelector('[data-uri]').href = uri; el.querySelector('[data-key]').textContent = t.secret;
        el.querySelector('[data-copy]').onclick = function () { var x = this; try { navigator.clipboard.writeText(t.secret).then(function () { x.textContent = '✓ 복사했어요'; }, function () { x.textContent = '길게 눌러 복사하세요'; }); } catch (e) { x.textContent = '길게 눌러 복사하세요'; } };
        if (back) el.querySelector('[data-back]').onclick = function () { c.auth.mfa.unenroll({ factorId: d.id })['catch'](function () {}).then(back); };
        wire(el, function (v) { return run(c.auth.mfa.challengeAndVerify({ factorId: d.id, code: v })).then(done); });
      })['catch'](function (e) { b.disabled = false; el.querySelector('[data-err]').textContent = e && e.message === 'max' ? '기기는 2대까지 등록할 수 있어요.' : why(e); });
    };
  }
  /* 문 앞: 등록이 없으면 등록, 있으면 번호 → done() */
  function gate(el, done) {
    el.innerHTML = '<p style="text-align:center">확인하는 중…</p>';
    return client().then(function (c) { return factors(c).then(function (f) { if (f.ok.length) ask(el, c, f.ok, done); else enroll(el, c, true, done); }); })['catch'](function (e) { el.innerHTML = '<p role="alert" style="text-align:center">' + esc(why(e)) + '</p>'; });
  }
  /* 등록한 기기 보기 · 더하기 · 빼기 */
  function devices(el, done) {
    return client().then(function (c) { return factors(c).then(function (f) {
      var L = f.ok;
      el.innerHTML = L.map(function (x) { var d = new Date(x.created_at); return '<div style="display:flex;align-items:center;gap:10px;padding:11px 0;border-top:1px solid #ECE6F8"><span style="flex:1">📱 <b>' + esc(x.friendly_name || '기기') + '</b><br><small>' + (isNaN(d) ? '' : d.toLocaleDateString('ko-KR') + ' 등록') + '</small></span>' + (L.length > 1 ? '<button type="button" data-rm="' + esc(x.id) + '" style="' + B2 + '">빼기</button>' : '') + '</div>'; }).join('') +
        (L.length < MAX ? '<p style="margin:8px 0">⚠️ 한 대만 등록돼 있어요. 이 폰을 잃어버려도 들어올 수 있게 한 대 더 등록해 두세요.</p><button type="button" data-add style="' + B + '">기기 하나 더 등록</button>' : '<p style="margin:8px 0">✅ 2대가 등록돼 있어요. 바꾸려면 하나를 빼고 새로 등록하세요.</p>') + '<p data-err role="alert" style="color:#b42318;font-weight:600"></p>';
      var again = function () { return devices(el, done); };
      var a = el.querySelector('[data-add]'); if (a) a.onclick = function () { enroll(el, c, false, function () { again(); if (done) done(); }, again); };
      [].forEach.call(el.querySelectorAll('[data-rm]'), function (b) { b.onclick = function () { if (!confirm('이 기기를 뺄까요? 이 기기의 번호는 더 쓸 수 없어요.')) return; b.disabled = true; run(c.auth.mfa.unenroll({ factorId: b.getAttribute('data-rm') })).then(function () { again(); if (done) done(); }, function (e) { b.disabled = false; el.querySelector('[data-err]').textContent = why(e); }); }; });
    }); })['catch'](function (e) { el.innerHTML = '<p role="alert">' + esc(why(e)) + '</p>'; });
  }
  /* 숨긴 관리자 화면용: 서버가 번호를 달라고 했으면 문 앞을 보여 줌 → true */
  function check(token, el) {
    return fetch('/api/admin?summary=1', { headers: { Authorization: 'Bearer ' + token } }).then(function (r) { return r.json(); }).then(function (j) { if (!j || !j.need) return false; el.style.display = 'block'; gate(el, function () { location.reload(); }); return true; }, function () { return false; });
  }
  window.cfOtp = { gate: gate, devices: devices, check: check };
})();
