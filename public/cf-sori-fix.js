/* coverfo 🔇 소리 앱 틱 소리 끄기 — public/cf-sori-fix.js (v914 · 홈에서만)
   © 2026 coverfo All Rights Reserved
   소리 앱: 🎙 를 누른 순간부터 폰 음성 인식의 '틱' 소리를 끈 채로 붙잡아 둔다.
      앱(MicOnce)은 듣기 준비 0.4초 뒤에 소리를 되돌려서, 틱이 늦게 울리는 폰에서는 새어 나올 수 있다 → 앱에 이미 있는 CoverfoApp.beepMute 를 이어서 부른다.
      음성 인식을 켜고 끄는 코드는 건드리지 않는다. 웹(크롬)에서는 아무것도 하지 않는다.
   결제·충전 코드는 건드리지 않음 */
(function () {
  'use strict';
  if (window.cfSoriFix) return;
  var loop = 0, left = 0;
  function app() { var a = window.CoverfoApp; return a && typeof a.beepMute === 'function' ? a : null; }
  function mute(ms) { try { app().beepMute(ms); } catch (e) {} }
  function hold() { clearInterval(loop); left = 13; mute(1500); loop = setInterval(function () { if (--left <= 0) { clearInterval(loop); loop = 0; return; } mute(1500); }, 300); }
  function ended() { clearInterval(loop); loop = 0; mute(1500); }   /* 끝날 때 나는 틱 */
  var was = false;
  function mic(e) { return e.target && e.target.closest ? e.target.closest('button[data-cf-mic]') : null; }
  if (app() || /CoverfoSori/i.test(navigator.userAgent || '')) {
    window.addEventListener('pointerdown', function (e) { if (app() && mic(e)) { if (mic(e).classList.contains('cf-mic-rec')) mute(1500); else hold(); } }, true);
    new MutationObserver(function () {
      var b = document.querySelector('button[data-cf-mic]'), on = !!(b && b.classList.contains('cf-mic-rec')); if (on === was) return; was = on; if (!app()) return; if (on) hold(); else ended();
    }).observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['class'] });
  }

  window.cfSoriFix = { hold: hold };
})();
