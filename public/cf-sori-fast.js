/* coverfo 소리 — 누르자마자 듣기 · public/cf-sori-fast.js (v874 · 웹만)
   예전: 소리 아이콘 → 서버·Gemini 연결이 다 끝난 뒤에야 폰 음성 인식을 켬 (몇 초 동안 한 말은 놓침)
   지금: 누른 순간 폰 음성 인식을 켜고, 연결은 홈 코드가 뒤에서 그대로 한다.
     · 연결 전에 한 말은 들고 있다가, 연결되어 홈 코드가 듣기를 켤 때 그 말을 넘겨준다 → 바로 대답
     · 아직 말하는 중이면 듣던 것을 끊지 않고 그대로 이어 준다 (음성 인식을 켜는 횟수가 늘지 않음)
     · 한 마디를 들었으면 연결될 때까지 다시 켜지 않는다
     · v874 '폰 음성 인식' 대신 마이크 소리를 그대로 보내는 폰(cf_live_stt=ai · 틱 소리 없음)은 마이크가 열린 순간부터 소리를 모아 두었다가
       연결되면 모은 것부터 보낸다 (sori-gem.js 가 이어받음 · 폰 안에만 있고 저장하지 않음)
     · 음성 인식이 안 되면 아무것도 하지 않는다 → 홈 코드가 예전 방식대로 처리
   홈 화면 코드·크레딧·서버는 바꾸지 않는다. 소리 앱 안에서는 앱이 직접 듣기 때문에 쉬게 둔다. */
(function () {
  'use strict';
  if (window.cfSoriFast) return;
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var UA = navigator.userAgent || '';
  var IOS = /iP(hone|ad|od)/.test(UA) || (/Macintosh/.test(UA) && (navigator.maxTouchPoints || 0) > 1);
  if (!SR || IOS || !SR.prototype || typeof SR.prototype.start !== 'function') return;
  var P = SR.prototype, start0 = P.start, abort0 = P.abort, stop0 = P.stop;
  var S = null;   /* 지금 미리 듣는 것 */

  function $(id) { return document.getElementById(id); }
  function app() { try { return !!(window.CoverfoApp && typeof window.CoverfoApp.startSori === 'function'); } catch (e) { return false; } }
  function live() { var g = $('cf-live-go'); return !!(g && g.classList.contains('end')); }
  function busy() { var g = $('cf-live-go'); return !!(g && g.disabled); }
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function signed() { try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i) || ''; if (k.indexOf('sb-') === 0 && k.indexOf('-auth-token') > 0) return true; } } catch (e) {} return false; }
  /* 받아쓰기 언어 — 홈의 소리와 같은 규칙 (답변 언어 · 자동이면 폰 언어) */
  function lang() {
    var l = get('cf-answer-lang') || 'auto'; if (l === 'auto') return navigator.language || 'ko-KR';
    return { ko: 'ko-KR', en: 'en-US', ja: 'ja-JP', zh: 'zh-CN', 'zh-TW': 'zh-TW', th: 'th-TH', vi: 'vi-VN', id: 'id-ID', ms: 'ms-MY', tl: 'fil-PH', hi: 'hi-IN', es: 'es-ES', fr: 'fr-FR', de: 'de-DE', it: 'it-IT', pt: 'pt-PT', ru: 'ru-RU', ar: 'ar-SA', tr: 'tr-TR', mn: 'mn-MN' }[l] || l;
  }
  function call(o, k, e) { try { if (o && typeof o[k] === 'function') o[k](e || {}); } catch (x) {} }

  /* ── 화면 글자: 듣는 동안 "마이크를 여는 중 · 연결하는 중" 대신 지금 상태를 보여 준다 ── */
  function say(s, a, b) { s.a = a; s.b = b; paint(s); }
  function paint(s) {
    if (S !== s || !s.a || live()) return;
    var t = $('cf-live-st'), u = $('cf-live-sub'), o = $('cf-live');
    if (t && t.textContent !== s.a) t.textContent = s.a;
    if (u && u.textContent !== s.b) u.textContent = s.b;
    if (o) { if (s.q) o.classList.remove('listen'); else o.classList.add('listen'); }
  }
  function line(cls, text) { var l = $('cf-live-log'); if (!l) return null; var p = document.createElement('p'); p.className = cls; p.textContent = text; l.appendChild(p); l.scrollTop = l.scrollHeight; return p; }

  /* ── 미리 듣기 ── */
  function begin() {
    if (S || app() || live() || !busy() || !signed()) return;
    var s = S = { t0: Date.now(), ear: 0, q: '', rec: null, last: null, spoke: false, to: null, p: null, a: '', b: '' };
    if (!window.cfSoriGem && !$('cf-sori-gem-js')) { var k = document.createElement('script'); k.id = 'cf-sori-gem-js'; k.async = true; k.src = '/sori-gem.js?v=874'; document.head.appendChild(k); }   /* 연결 파일도 미리 */
    s.mo = new MutationObserver(function () {
      if (S !== s) return;
      if (live()) { done(s); return; }
      if (!busy()) { end(s); return; }           /* 로그인·크레딧·연결 실패 → 듣기도 끝 */
      paint(s);
    });
    ['cf-live-go', 'cf-live-st'].forEach(function (id) { var e = $(id); if (e) s.mo.observe(e, { attributes: true, childList: true, characterData: true, subtree: true }); });
    s.kill = setTimeout(function () { if (S === s && !live()) end(s); }, 30000);
    if (!SR || get('cf_live_stt') === 'ai') raw(s); else listen(s);
  }
  /* ── v874 마이크 소리를 그대로 보내는 방식: 홈 코드가 여는 마이크를 받아 연결될 때까지 모은다 ── */
  function raw(s) {
    var md = navigator.mediaDevices, AC = window.AudioContext || window.webkitAudioContext; if (!md || !AC || !window.AudioWorkletNode) { end(s); return; }
    var ctx; try { ctx = new AC(); if (ctx.state === 'suspended') ctx.resume(); } catch (e) { end(s); return; }   /* 누른 순간에 만들어야 폰에서 바로 돈다 */
    var pre = s.pre = { ms: null, ctx: ctx, node: null, q: [], n: 0, close: function () { try { if (pre.node) pre.node.port.onmessage = null; ctx.close(); } catch (e) {} pre.q = []; } };
    if (M && M.p) got(M.p); else if (M) M.cb = got;
    s.back = function () { if (M) M.off(); };
    function got(p) { p.then(function (ms) { if (S === s && !live()) tap(s, pre, ms); }, function () {}); }
  }
  /* 홈 코드가 마이크를 여는 순간을 받는다 — 누르자마자 열기 때문에 누름을 받은 그 자리에서 걸어 두고, 한 번 받으면 바로 푼다 */
  var M = null;
  function arm() {
    var md = navigator.mediaDevices; if (!md || !md.getUserMedia) return; if (M) M.off();
    var own = Object.prototype.hasOwnProperty.call(md, 'getUserMedia'), gum = md.getUserMedia, m = M = { p: null, cb: null };
    var mine = function (c) { m.off(true); var p = gum.call(md, c); m.p = p; if (m.cb) m.cb(p); return p; };
    m.off = function (keep) { if (md.getUserMedia === mine) { if (own) md.getUserMedia = gum; else delete md.getUserMedia; } if (!keep && M === m) M = null; };
    md.getUserMedia = mine;
  }
  function tap(s, pre, ms) {
    var ctx = pre.ctx, u = URL.createObjectURL(new Blob(["class P extends AudioWorkletProcessor{process(i){var c=i[0]&&i[0][0];if(c)this.port.postMessage(c.slice(0));return true;}}registerProcessor('cf-gem-pre',P);"], { type: 'application/javascript' }));
    ctx.audioWorklet.addModule(u).then(function () {
      URL.revokeObjectURL(u); if (S !== s || live()) { pre.close(); return; }
      var node = new AudioWorkletNode(ctx, 'cf-gem-pre'), src = ctx.createMediaStreamSource(ms), g = ctx.createGain(); g.gain.value = 0;
      var max = ctx.sampleRate * 20, low = 1, loud = 0, last = 0, sum = 0, cnt = 0;
      node.port.onmessage = function (e) {
        var f = e.data; pre.q.push(f); pre.n += f.length; while (pre.n > max) pre.n -= pre.q.shift().length;   /* 길어도 20초 */
        if (!s.ear) { s.ear = Date.now(); say(s, '말씀하세요', '지금 듣고 있어요 · 연결은 뒤에서 하고 있어요'); }
        for (var i = 0; i < f.length; i++) sum += f[i] * f[i]; cnt += f.length;
        if (cnt < ctx.sampleRate / 20) return;       /* 0.05초마다 크기 */
        var v = Math.sqrt(sum / cnt), t = Date.now(); sum = cnt = 0; low = Math.min(low * 1.02, Math.max(v, 0.0005));
        if (v > Math.max(low * 4, 0.012)) { loud++; last = t; if (loud === 3) say(s, '듣고 있어요…', '연결은 뒤에서 하고 있어요'); }
        else if (loud >= 3 && t - last > 900) { loud = 0; say(s, '잘 들었어요', '연결되면 바로 대답할게요'); }
      };
      src.connect(node); node.connect(g); g.connect(ctx.destination);
      pre.ms = ms; pre.node = node; pre.src = src; pre.gain = g; window.cfSoriPre = pre;
    }, function () { pre.close(); if (S === s) end(s); });
  }
  function listen(s) {
    if (S !== s || s.q || s.to) return;
    var r; try { r = new SR(); } catch (e) { end(s); return; }
    r.lang = lang(); r.interimResults = true; r.continuous = false; try { r.maxAlternatives = 1; } catch (e) {}
    var txt = '';
    r.onstart = function () { if (!s.ear) s.ear = Date.now(); if (S === s) say(s, '말씀하세요', '지금 듣고 있어요 · 연결은 뒤에서 하고 있어요'); };
    r.onspeechstart = function (e) { s.spoke = true; if (s.to) call(s.to, 'onspeechstart', e); else say(s, '듣고 있어요…', s.b); };
    r.onresult = function (e) {
      s.last = e; if (s.to) { call(s.to, 'onresult', e); return; }
      txt = ''; for (var i = 0; i < e.results.length; i++) txt += e.results[i][0].transcript;
      txt = txt.trim(); if (txt) say(s, '듣고 있어요… ' + (txt.length > 26 ? '…' + txt.slice(-26) : txt), s.b);
    };
    r.onerror = function (e) {
      if (s.to) { call(s.to, 'onerror', e); return; }
      var c = e && e.error || ''; if (c !== 'no-speech' && c !== 'aborted') s.bad = true;
    };
    r.onend = function (e) {
      if (s.rec !== r) return; s.rec = null;
      if (s.to) { var o = s.to; s.to = null; if (S === s) S = null; o.__cfFrom = null; call(o, 'onend', e); return; }
      if (S !== s) return;
      if (txt) { s.q = txt; s.p = line('me', '🙂 ' + txt); if (s.p) s.p.style.opacity = '.6'; say(s, '잘 들었어요', '연결되면 바로 대답할게요'); return; }
      if (s.bad) { end(s); return; }
      s.last = null; s.spoke = false; s.gap = setTimeout(function () { listen(s); }, 120);
    };
    s.rec = r; try { start0.call(r); } catch (e) { s.rec = null; end(s); }
  }
  /* 연결 끝 → 걸린 시간을 기록 칸에 (화면 글자는 이제 홈 코드가) */
  function done(s) {
    if (s.ok) return; s.ok = true; s.a = ''; if (s.back) s.back(); if (s.mo) s.mo.disconnect(); clearTimeout(s.kill);
    var f = function (t) { return (Math.max(0, t - s.t0) / 1000).toFixed(1) + '초'; };
    line('run', '⏱ ' + (s.ear ? '듣기 시작 ' + f(s.ear) + ' · ' : '') + '연결 ' + f(Date.now()));
    if (s.pre) { if (window.cfSoriPre === s.pre) { window.cfSoriPre = null; s.pre.close(); } else if (!s.pre.node) s.pre.close(); s.pre = null; S = null; return; }   /* 이어받지 않은 녹음(다른 엔진)은 닫음 */
    s.kill = setTimeout(function () { if (S === s && !s.to) end(s); }, 5000);   /* 홈 코드가 이어받지 않으면 정리 */
  }
  function end(s) {
    if (S === s) S = null;
    if (s.back) s.back(); if (s.pre) { if (window.cfSoriPre === s.pre) window.cfSoriPre = null; s.pre.close(); s.pre = null; }
    if (s.mo) s.mo.disconnect(); clearTimeout(s.kill); clearTimeout(s.gap);
    if (s.p && s.p.parentNode) s.p.parentNode.removeChild(s.p);
    var o = $('cf-live'); if (o && !live()) o.classList.remove('listen');
    var r = s.rec; s.rec = null; if (r) { r.onend = r.onresult = r.onerror = null; try { abort0.call(r); } catch (e) {} }
  }

  /* ── 홈 코드가 듣기를 켜는 순간(연결된 뒤) → 미리 듣던 것을 넘겨준다 ── */
  P.start = function () {
    var s = S, r = this;
    if (!s || s.rec === r || s.to) return start0.apply(r, arguments);
    if (!live()) { end(s); return start0.apply(r, arguments); }   /* 연결 중에 🎙 등 다른 듣기를 켜면 그쪽이 먼저 */
    done(s); clearTimeout(s.kill); clearTimeout(s.gap);
    if (s.q) {
      S = null; r.__cfFrom = { off: false }; var h = r.__cfFrom, q = s.q, p = s.p, l = $('cf-live-log');
      /* Gemini 는 이미 대화 통로가 열려 있음 · 다른 엔진이면 통로가 열릴 시간을 조금 줌 */
      setTimeout(function () {
        if (p && p.parentNode) p.parentNode.removeChild(p);
        if (h.off) return; r.__cfFrom = null;
        var x = [{ transcript: q, confidence: 1 }]; x.isFinal = true;
        call(r, 'onstart'); call(r, 'onresult', { resultIndex: 0, results: [x] }); call(r, 'onend');
      }, l && l.textContent.indexOf('Gemini Live') >= 0 ? 0 : 1200);
      return;
    }
    if (!s.rec) { S = null; return start0.apply(r, arguments); }   /* 마침 쉬는 틈이면 새로 켬 */
    s.to = r; r.__cfFrom = s;
    setTimeout(function () { if (s.to !== r) return; call(r, 'onstart'); if (s.spoke) call(r, 'onspeechstart'); if (s.last) call(r, 'onresult', s.last); }, 0);
  };
  function cut(name, orig) {
    P[name] = function () {
      var f = this.__cfFrom; if (!f) return orig.apply(this, arguments);
      if ('off' in f) { f.off = true; this.__cfFrom = null; return; }
      if (name === 'abort') { this.__cfFrom = null; f.to = null; end(f); return; }
      if (f.rec) orig.call(f.rec);
    };
  }
  cut('abort', abort0); cut('stop', stop0);

  /* 소리 아이콘 · [대화 시작]을 누르면 — 홈 코드가 연결을 시작했을 때만(단추가 잠김) 듣기를 켠다. 길게 누르기(🎙)는 연결을 시작하지 않으므로 그대로 */
  window.addEventListener('click', function (e) {
    if (window.cfConsent && !window.cfConsent.micOk()) return;   /* v887 마이크 첫 설명을 보는 동안에는 미리 듣지 않음 */
    var b = e.target && e.target.closest ? e.target.closest('#cf-live-btn,#cf-live-go') : null;
    if (!b || live() || busy()) return;
    if (!app() && signed() && (!SR || get('cf_live_stt') === 'ai')) arm();
    setTimeout(function () { begin(); if (!S && M) M.off(); }, 0);
  }, true);
  window.addEventListener('pagehide', function () { if (S) end(S); });
  window.cfSoriFast = { on: function () { return !!S; } };
})();
