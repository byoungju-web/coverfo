/* coverfo 맨 위(헤더) — v651
   ① 이름: coverfo → podoya, 왼쪽 그림 → 🍇 포도 아이콘 (글자색은 v649 그대로: 앞 분홍 · 뒤 초록)
   ② 오른쪽에 🌐 화면 언어 — 설정의 '화면 언어'와 같은 목록(자동 · 한국어 · 다른 언어 27가지).
      고르면 설정과 똑같이 cf-ui-lang.js 의 set() 을 부른다 (답변 언어도 같이 바뀜 · 한국어로 돌아가면 새로 고침).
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
    ".cf-hlang:focus-within{outline:3px solid #7c3aed;outline-offset:2px}";
  (document.head || document.documentElement).appendChild(css);

  var t = 0;
  function apply() { var h = document.querySelector("header"); if (!h) return; try { brand(h); } catch (e) {} try { langBox(h); var b = document.getElementById("cf-hlang"); if (b) place(h, b); } catch (e) {} }
  function soon() { if (t) return; t = setTimeout(function () { t = 0; apply(); }, 250); }
  function start() {
    apply();
    try { new MutationObserver(soon).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
    window.addEventListener("resize", soon);
  }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
