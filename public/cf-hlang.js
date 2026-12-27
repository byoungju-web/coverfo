/* coverfo 맨 위(헤더) — v651
   ① 이름: coverfo → podoya, 왼쪽 그림 → 🍇 포도 아이콘 (글자색은 v649 그대로: 앞 분홍 · 뒤 초록)
   ② 오른쪽에 🌐 화면 언어 — 설정의 '화면 언어'와 같은 목록(자동 · 한국어 · 다른 언어 27가지).
      고르면 설정과 똑같이 cf-ui-lang.js 의 set() 을 부른다 (답변 언어도 같이 바뀜 · 한국어로 돌아가면 새로 고침).
   ③ v652 헤더 줄: 포도 아이콘·podoya 를 메뉴 단추 바로 옆(왼쪽)으로 · 로그인 단추는 오른쪽 끝
   ④ v652 홈 입력칸 모양: 위 = 입력칸 + 보내기(종이비행기) · 점선 · [＋][사진][마이크] · 아래 = [무엇이든 물어보기][앱 생성하기 · 3D · 영상]
      (색은 그대로 · 단추가 하는 일도 그대로 — 보내기는 입력칸 Enter 와 같은 길)
   ⑤ v678 보내기(종이비행기) 단추는 지움 — 🎙 말하기는 바로 실행(비서·장소 목록·앱 열기), '무엇이든 물어보기'는 chat (2026-12-12 결정).
      키보드 Enter 는 지금처럼 🎙 와 같은 길
   ⑥ v681 🎙 자리에 🟣 소리 아이콘 (누르기 = 소리 대화 · 길게 = 빠른 받아쓰기) · 아래 4칸의 소리 칸은 위로 옮겨서 3칸
   ⑦ v684 소리 아이콘 옆에 ➤ 보내기 — 입력칸에 쓴 글을 소리에게 (말한 것처럼 · window.cfSoriAsk) 보내 소리 대화로 이어 감
      · 아래 칸은 말로열기 · 릴레이 · 마켓 · 📱 실용앱 4칸
   ⑧ v685 ➤ 보내기는 소리 아이콘과 같은 크기(36px) · 소리 아이콘 오른쪽에 가는 🎙 마이크 표시(움직이지 않음)
      — 마이크 표시는 소리 단추(#cf-live-btn) 안에 넣어서, 누르면 소리 아이콘과 똑같이 열림 (길게 누르기도 같음)
   ⑨ v686 소리 아이콘과 ➤ 보내기 사이를 조금 더 띄움 (2px → 12px)
   헤더는 React 가 그리므로, 그려진 뒤에 찾아서 바꾸고 다시 그려지면 또 바꾼다. */
(function () {
  if (window.__cfHlang) return; window.__cfHlang = 1;
  var LANG2 = [["en","English"],["ja","日本語"],["zh","中文(简体)"],["zh-TW","中文(繁體)"],["th","ไทย"],["vi","Tiếng Việt"],["id","Bahasa Indonesia"],["ms","Bahasa Melayu"],["tl","Filipino"],["km","ខ្មែរ"],["my","မြန်မာ"],["ne","नेपाली"],["uz","Oʻzbek"],["mn","Монгол"],["hi","हिन्दी"],["ur","اردو"],["bn","বাংলা"],["es","Español"],["pt","Português"],["fr","Français"],["de","Deutsch"],["it","Italiano"],["nl","Nederlands"],["pl","Polski"],["ru","Русский"],["tr","Türkçe"],["ar","العربية"]];
  var ALL = [["auto", "자동 (Auto)"], ["ko", "한국어"]].concat(LANG2);
  function U() { return window.cfUiLang || null; }
  function pick() { var u = U(); try { return u ? u.pick() : (localStorage.getItem("cf_ui") || "auto"); } catch (e) { return "auto"; } }
  function label(v) { for (var i = 0; i < ALL.length; i++) if (ALL[i][0] === v) return ALL[i][1]; return v; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function brand(h) {
    var w = h.querySelector("span.leading-none.flex.items-baseline");
    if (!w) return;
    var s = w.children; if (s.length < 2) return;
    if (s[0].textContent !== "podo") s[0].textContent = "podo";
    if (s[1].textContent !== "ya") s[1].textContent = "ya";
    if (w.getAttribute("aria-label") !== "podoya") w.setAttribute("aria-label", "podoya");
    var ic = w.previousElementSibling;
    if (ic && !ic.querySelector("img")) ic.innerHTML = '<img src="/pa/podo.png" alt="" width="34" height="34" style="width:100%;height:100%;display:block;border-radius:10px">';
  }
  function fill(sel, txt) {
    var p = pick(), has = false;
    sel.innerHTML = ALL.map(function (x) { var on = x[0] === p; if (on) has = true; return '<option value="' + x[0] + '"' + (on ? " selected" : "") + ">" + esc(x[1]) + "</option>"; }).join("") + (has ? "" : '<option value="' + esc(p) + '" selected>' + esc(p) + "</option>");
    txt.textContent = label(p);
    sel.setAttribute("aria-label", "화면 언어 · Language: " + label(p)); if (sel.parentNode) sel.parentNode.title = label(p);
    var c = txt.nextSibling; if (c) c.textContent = p === "auto" ? "Auto" : String(p).toUpperCase();
  }
  function langBox(h) {
    if (h.querySelector("#cf-hlang")) return;
    if (!h.querySelector("#cf-auth")) return;
    var box = document.createElement("label"); box.className = "cf-hlang"; box.id = "cf-hlang"; box.setAttribute("data-cf-noui", "1");
    box.innerHTML = '<span class="g" aria-hidden="true">🌐</span><span class="t"></span><span class="c"></span><span class="v" aria-hidden="true">▾</span>';
    var sel = document.createElement("select"); sel.setAttribute("aria-label", "화면 언어 · Language"); box.appendChild(sel);
    var txt = box.querySelector(".t");
    fill(sel, txt);
    sel.addEventListener("change", function () { var u = U(); var v = sel.value; if (u && u.set) u.set(v); else { try { localStorage.setItem("cf_ui", v); localStorage.setItem("cf-answer-lang", v); } catch (e) {} location.reload(); return; } fill(sel, txt); place(h, box); });
    h.appendChild(box);   /* React 가 그리는 줄 안에 끼우면 다시 그릴 때 순서가 뒤섞여서, 헤더 맨 끝에 붙이고 자리는 계산으로 잡는다 */
    place(h, box);
  }
  /* 자리: 로그인 단추가 보이면 그 왼쪽, 없으면 오른쪽 끝. 이름(podoya)과 겹치면 말 이름 대신 짧게(KO · EN) */
  function place(h, box) {
    var hr = h.getBoundingClientRect(), right = 20, auth = h.querySelector("#cf-auth");
    if (auth) { var ar = auth.getBoundingClientRect(); if (ar.width > 2 && ar.height > 2) right = Math.max(20, hr.right - ar.left + 6); }
    box.style.right = right + "px";
    box.classList.remove("sm");
    function hit(el) { if (!el) return false; var r = el.getBoundingClientRect(), b = box.getBoundingClientRect(); return r.width > 0 && b.left < r.right + 6 && b.right > r.left - 6; }
    var w = h.querySelector("span.leading-none.flex.items-baseline"), wi = w && w.parentNode, mb = h.querySelector("#cf-menu-btn");
    if (hit(wi) || hit(mb)) box.classList.add("sm");
  }

  var css = document.createElement("style"); css.id = "cf-hlang-css";
  css.textContent = ".cf-hlang{position:absolute;top:50%;transform:translateY(-50%);z-index:2;display:inline-flex;align-items:center;gap:5px;height:38px;padding:0 12px;border-radius:999px;background:#fbf9ff;border:1px solid rgba(91,46,166,.18);box-shadow:0 1px 3px rgba(60,30,120,.08);font-size:14px;font-weight:800;color:#1f1b33;white-space:nowrap;cursor:pointer;flex:0 0 auto;max-width:150px}" +
    ".cf-hlang .g{font-size:17px;line-height:1}.cf-hlang .t{overflow:hidden;text-overflow:ellipsis;min-width:0}.cf-hlang .v{font-size:11px;color:#8a84a3}" +
    ".cf-hlang select{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;font-size:16px;border:0}" +
    ".cf-hlang .c{display:none;font-size:12.5px}.cf-hlang.sm{padding:0 7px;gap:2px}.cf-hlang.sm .t{display:none}.cf-hlang.sm .c{display:inline}" +
    ".cf-hlang:focus-within{outline:3px solid #7c3aed;outline-offset:2px}" +
    ".cf-hlang,.cf-hlang.sm{width:40px;height:40px;padding:0;gap:0;justify-content:center}.cf-hlang .g{font-size:20px}.cf-hlang .t,.cf-hlang .c,.cf-hlang .v{display:none!important}" +   /* v657 🌐 마크만 (나라 말 이름은 안 보임 · 누르면 목록) */
    /* ③ 헤더 줄: 메뉴 · 로고를 왼쪽에 붙이고 로그인은 오른쪽 끝 (React 가 그린 순서와 상관없이) */
    "header>div:first-child{justify-content:flex-start!important;gap:8px!important}" +
    "header>div:first-child>#cf-menu-btn{order:0}header>div:first-child>div.flex.items-center.gap-3{order:1}" +
    "header>div:first-child>#cf-auth{order:3;margin-left:auto}header>div:first-child>div:not(.gap-3):not(#cf-auth){order:4}" +
    /* ④ 홈 입력칸 */
    ".v4-inwrap.cf-in2 textarea{padding-right:12px!important}" +   /* v678 보내기 단추 자리 비움 */
    ".v4-inwrap.cf-in2 .relative>.absolute.right-0.top-0{display:none!important}" +
    ".v4-inwrap .cf-send{position:absolute;top:-6px;right:-6px;z-index:2;width:44px;height:44px;border:0;border-radius:50%;background:#d9d2f1;color:#fff;display:grid;place-items:center;cursor:pointer;transition:background .15s}" +
    ".v4-inwrap .cf-send.on{background:#7c3aed}.v4-inwrap .cf-send svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}" +
    ".v4-inwrap.cf-in2 .relative+div.flex{flex-direction:column!important;align-items:stretch!important;gap:6px!important;margin-top:4px!important;padding-top:0;border-top:0}" +
    "html body .v4-inwrap.cf-in2 textarea[placeholder*='시켜만']{min-height:50px!important}" +
    ".v4-inwrap.cf-in2 .relative+div.flex>div:first-child{gap:8px!important;flex-wrap:wrap}" +
    ".v4-inwrap.cf-in2 button[data-cf-icon]{width:34px!important;min-width:34px;height:34px!important;padding:0;border-radius:999px;display:inline-flex!important;align-items:center;justify-content:center}" +
    ".v4-inwrap.cf-in2 button[data-cf-icon] svg{width:17px!important;height:17px!important}" +
    ".v4-inwrap.cf-in2 button[title='파일 첨부']{padding:0;width:34px!important}" +
    ".v4-inwrap.cf-in2 .cf-action-row{display:grid!important;grid-template-columns:1fr 1fr;gap:10px;width:100%;margin:0!important}" +
    ".v4-inwrap.cf-in2 .cf-action-row>.cf-action-btn{width:100%!important;min-height:48px;margin:0!important;justify-content:center;text-align:center;flex-wrap:wrap}" +
    ".v4-inwrap.cf-in2 .cf-action-row>.cf-action-btn[style*='display: none']{display:none!important}" +
    ".v4-inwrap.cf-in2 .cf-action-btn.ask .low-tag{display:none}" +
    /* ⑥ v681 🎙 대신 소리 아이콘 · 아래 4칸은 3칸으로 */
    ".v4-inwrap.cf-sori-in button[data-cf-mic],.v4-inwrap.cf-sori-in button[title='음성 입력']{display:none!important}" +
    ".v4-inwrap #cf-live-btn{width:auto!important;height:42px!important;min-width:42px;gap:0;padding:0!important;margin:0!important;border:0!important;background:transparent!important;box-shadow:none!important;border-radius:12px!important;display:inline-flex!important;align-items:center;justify-content:center;cursor:pointer;position:relative;flex:none}" +
    ".v4-inwrap #cf-live-btn>span{display:none!important}" +
    ".v4-inwrap #cf-live-btn>i{display:flex;width:40px;height:40px;align-items:center;justify-content:center;font-style:normal}" +
    ".v4-inwrap #cf-live-btn svg.tk-sori{width:36px!important;height:36px!important}" +
    ".v4-inwrap #cf-live-btn>b.cf-mic-mark{display:inline-flex;align-items:center;justify-content:center;width:12px;height:40px;margin:0 2px 0 -2px;color:#7c5cff;animation:none!important;transform:none!important;pointer-events:none}" +
    ".v4-inwrap #cf-live-btn>b.cf-mic-mark svg{width:11px;height:20px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;animation:none!important}" +
    "body.cf-sori-up #cf-talk .tk-card .tk-head[data-cf-fn]{grid-template-columns:repeat(4,minmax(0,1fr))!important}" +
    /* ⑦ v684 소리 옆 ➤ 보내기 */
    ".v4-inwrap .cf-sori-send{width:36px;height:36px;min-width:36px;margin:0 0 0 12px;padding:0;border:0;border-radius:50%;background:linear-gradient(135deg,#8b6bff,#5b3ce6);color:#fff;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex:none;box-shadow:0 4px 12px -4px rgba(91,60,230,.55);-webkit-tap-highlight-color:transparent;transition:opacity .15s,transform .15s}" +
    ".v4-inwrap .cf-sori-send:active{transform:scale(.93)}.v4-inwrap .cf-sori-send.off{opacity:.38}" +
    ".v4-inwrap .cf-sori-send svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;margin-left:-2px}" +
    ".cf-bub{display:inline-flex;margin-right:6px}.cf-bub svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}";
  (document.head || document.documentElement).appendChild(css);

  /* ④ 홈 입력칸 */
  var BUB = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>';
  function hinput() {
    var w = document.querySelector(".v4-inwrap"); if (!w) return;
    var box = w.querySelector('textarea[placeholder*="시켜만"]'); if (!box || !box.parentNode) return;
    var rel = box.parentNode;
    var oldSend = rel.querySelector(".cf-send"); if (oldSend) oldSend.parentNode.removeChild(oldSend);   /* v678 보내기 단추 지움 */
    w.classList.add("cf-in2");
    if (!box.__cfFit) { box.__cfFit = 1; try { box.rows = 1; box.style.height = "auto"; box.style.height = Math.max(34, box.scrollHeight) + "px"; } catch (e) {} }   /* v654 입력칸 높이 다시 맞춤 (낮아진 최소 높이) */
    var ask = w.querySelector(".cf-action-btn.ask");
    if (ask && !ask.querySelector(".cf-bub")) { var i = document.createElement("span"); i.className = "cf-bub"; i.innerHTML = BUB; ask.insertBefore(i, ask.firstChild); }
    /* ⑥ v681 입력칸 🎙 자리에 🟣 소리 아이콘 — 아래 칸(말로열기·릴레이·마켓·소리)의 소리 단추(#cf-live-btn)를 그대로 옮겨 옴
       누르기 = 소리 대화(지금처럼) · 0.6초 길게 누르기 = 빠른 받아쓰기(숨긴 🎙) — 단추가 하는 일은 landing 의 #cf-live-btn 처리 그대로
       소리 앱(안드로이드)도 같은 coverfo 화면을 쓰므로 똑같이 바뀐다 */
    var mic = w.querySelector("button[data-cf-mic]") || w.querySelector('button[title="음성 입력"]');
    var live = document.getElementById("cf-live-btn");
    if (mic && live && mic.parentNode) {
      if (mic.nextSibling !== live) mic.parentNode.insertBefore(live, mic.nextSibling);
      w.classList.add("cf-sori-in"); document.body.classList.add("cf-sori-up");
    }
    /* ⑧ v685 소리 아이콘 오른쪽 가는 마이크 표시 (단추 안 · 누르면 소리와 같음) */
    if (live && w.contains(live) && !live.querySelector("b.cf-mic-mark")) {
      var mk = document.createElement("b"); mk.className = "cf-mic-mark"; mk.setAttribute("aria-hidden", "true"); mk.innerHTML = MIC; live.appendChild(mk);
    }
    /* ⑦ v684 ➤ 보내기 — 소리 아이콘 바로 옆 · 쓴 글을 소리에게 보내 소리 대화로 (글이 없으면 입력칸으로) */
    if (live && live.parentNode && w.contains(live)) {
      var snd = w.querySelector(".cf-sori-send");
      if (!snd) {
        snd = document.createElement("button"); snd.type = "button"; snd.className = "cf-sori-send off";
        snd.title = "소리에게 보내기"; snd.setAttribute("aria-label", "입력한 글을 소리에게 보내기");
        snd.innerHTML = SEND;
        snd.addEventListener("click", function (e) {
          e.preventDefault(); e.stopPropagation();
          var bx = w.querySelector('textarea[placeholder*="시켜만"]'); if (!bx) return;
          var tx = String(bx.value || "").trim();
          if (!tx) { try { bx.focus(); } catch (x) {} return; }
          if (typeof window.cfSoriAsk !== "function") return;
          try { var vs = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set; vs.call(bx, ""); bx.dispatchEvent(new Event("input", { bubbles: true })); bx.blur(); } catch (x) {}
          sendOn(snd, bx);
          window.cfSoriAsk(tx);
        });
      }
      if (live.nextSibling !== snd) live.parentNode.insertBefore(snd, live.nextSibling);
      if (!box.__cfSendOn) { box.__cfSendOn = 1; box.addEventListener("input", function () { sendOn(snd, box); }); }
      sendOn(snd, box);
    }
  }
  var MIC = '<svg viewBox="0 0 11 20"><rect x="3" y="1" width="5" height="10" rx="2.5"/><path d="M1 9a4.5 4.5 0 0 0 9 0M5.5 13.5V19"/></svg>';
  var SEND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M12 5l7 7-7 7"/></svg>';
  function sendOn(b, bx) { try { b.classList.toggle("off", !String(bx.value || "").trim()); } catch (e) {} }

  var t = 0;
  function apply() { try { hinput(); } catch (e) {} var h = document.querySelector("header"); if (!h) return; try { brand(h); } catch (e) {} try { langBox(h); var b = document.getElementById("cf-hlang"); if (b) place(h, b); } catch (e) {} try { hinput(); } catch (e) {} }
  function soon() { if (t) return; t = setTimeout(function () { t = 0; apply(); }, 250); }
  function start() {
    apply();
    try { new MutationObserver(soon).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
    window.addEventListener("resize", soon);
  }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
/* v859 소리 정리(cf-sori-tidy.js) 불러오기 — [말로 다음 화면] 단추 감추기 · 아이콘 누르면 끝 · 30초 */
(function () {
  if (window.cfSoriTidy || document.getElementById("cf-sori-tidy")) return;
  var s = document.createElement("script"); s.id = "cf-sori-tidy"; s.async = true; s.src = "/cf-sori-tidy.js?v=859";
  (document.head || document.documentElement).appendChild(s);
})();
/* v861 입력칸 아래 '눌러 보는 예시' 한 줄(cf-try.js) 불러오기 */
(function () {
  if (window.cfTry || document.getElementById("cf-try-js")) return;
  var s = document.createElement("script"); s.id = "cf-try-js"; s.async = true; s.src = "/cf-try.js?v=865";
  (document.head || document.documentElement).appendChild(s);
})();

/* v864 홈 AI 묶음 4칸(해·달·별·구름 · cf-four.js) 불러오기 */
(function () {
  if (window.cfFour || document.getElementById("cf-four-js")) return;
  var s = document.createElement("script"); s.id = "cf-four-js"; s.async = true; s.src = "/cf-four.js?v=866";
  (document.head || document.documentElement).appendChild(s);
})();

/* v865 ⚡ 실행 비서 창 '기능 21가지'(cf-run.js) 불러오기 */
(function () {
  if (window.cfRun21 || document.getElementById("cf-run-js")) return;
  var s = document.createElement("script"); s.id = "cf-run-js"; s.async = true; s.src = "/cf-run.js?v=867";
  (document.head || document.documentElement).appendChild(s);
})();

/* v866 🚇 한국의 지하철·버스 길찾기(cf-transit.js) 불러오기 */
(function () {
  if (window.cfTransit || document.getElementById("cf-transit-js")) return;
  var s = document.createElement("script"); s.id = "cf-transit-js"; s.async = true; s.src = "/cf-transit.js?v=866";
  (document.head || document.documentElement).appendChild(s);
})();
