/* coverfo 🎙 마이크 비켜 주기 — public/cf-mic-free.js (v874 · 소리 앱 안에서만)
   소리 앱에서 "소리야" 이름 듣기를 켜 두면 앱이 마이크를 계속 잡고 있다. 그 상태로 🎙 를 누르면 폰 음성 인식이 말을 못 듣는다.
   → 🎙 를 쓰는 동안만 이름 듣기를 쉬게 하고(CoverfoApp.wakeSet), 끝나면 원래대로 다시 켠다.
   이름 듣기가 꺼져 있거나 웹(크롬)이면 아무것도 하지 않는다. 틱 소리 끄기(beepMute)와 듣기 코드는 그대로. */
(function () {
  'use strict';
  if (window.cfMicFree) return;
  var KEY = 'cf_mic_wake', paused = false, pass = false, t0 = 0, watch = 0;
  function app() { var a = window.CoverfoApp; return a && typeof a.wakeState === 'function' && typeof a.wakeSet === 'function' ? a : null; }
  function wake() { try { var j = JSON.parse(app().wakeState() || '{}'); return j && j.v2 && !j.store ? j : null; } catch (e) { return null; } }
  function set(on) { try { app().wakeSet(JSON.stringify({ on: on, name: '', token: '', v: 2 })); } catch (e) {} }
  function mark(v) { try { if (v) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch (e) {} }
  function talking() { try { return !!(app().isRunning && app().isRunning()); } catch (e) { return false; } }
  function btn() { return document.querySelector('button[data-cf-mic]'); }
  function pause() { if (paused) return true; var w = app() && wake(); if (!w || !w.on || talking()) return false; paused = true; mark(true); set(false); return true; }
  function resume() { clearInterval(watch); watch = 0; if (!paused) return; if (document.hidden) { paused = false; return; }   /* 화면이 안 보일 때 켜면 폰이 막음 → 돌아왔을 때 back() 이 켠다 */ paused = false; mark(false); set(true); }
  /* 듣기가 끝나고 1.5초 조용하면 다시 켠다 (이어 듣기로 잠깐 꺼졌다 켜지는 것은 기다림 · 길어도 40초) */
  function guard() {
    clearInterval(watch); t0 = Date.now(); var off = 0;
    watch = setInterval(function () {
      var b = btn(), on = !!(b && b.classList.contains('cf-mic-rec')), n = Date.now();
      if (on) { off = 0; if (n - t0 > 40000) resume(); return; }
      if (!off) off = n; else if (n - off > 1500) resume();
    }, 250);
  }
  window.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('button[data-cf-mic]') : null;
    if (!b || pass || !app() || b.classList.contains('cf-mic-rec')) return;
    if (paused || !pause()) return;
    e.preventDefault(); e.stopImmediatePropagation();
    setTimeout(function () { pass = true; try { b.click(); } finally { pass = false; } guard(); }, 450);   /* 이름 듣기가 마이크를 놓을 시간 */
  }, true);
  /* 크롬에서 넘어온 🎙(앱이 직접 듣기) — 앱이 "듣는 중"을 알려 오면 비켜 준다 */
  function hook() {
    var f = window.cfMicState; if (typeof f !== 'function' || f.__free) return !!f;
    window.cfMicState = function (st) { if (st === 'listen' && app() && pause()) guard(); return f.apply(this, arguments); };
    window.cfMicState.__free = 1; return true;
  }
  var n = 0, h = setInterval(function () { if (hook() || ++n > 80) clearInterval(h); }, 200);
  /* 쉬게 해 둔 채 화면이 바뀌었으면 돌아왔을 때 다시 켠다 */
  function back() { try { if (!paused && app() && localStorage.getItem(KEY)) { mark(false); var w = wake(); if (w && !w.on) set(true); } } catch (e) {} }
  document.addEventListener('visibilitychange', function () { if (document.hidden) { if (paused) resume(); } else setTimeout(back, 800); });
  setTimeout(back, 2500);
  window.cfMicFree = { on: function () { return paused; } };
})();
