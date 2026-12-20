/* coverfo 카카오 상표 ® 표시 — public/cf-kmark.js (v782)
   · 근거: 카카오디벨로퍼스 운영정책 제3장 제18조 ② "회원이 카카오의 상표를 사용하고자 하는 경우 카카오의 상표에 첨자 ®을 붙여 사용하여야 합니다."
   · 화면에 보이는 글자에서 카카오맵·카카오내비·카카오톡·카카오T·카카오 바로 뒤에 ® 를 붙인다 (이미 붙어 있으면 그대로).
   · 화면 글자(텍스트)만 바꾸고 프로그램 안의 말·AI 에게 보내는 지시문·입력칸·주소는 건드리지 않는다.
   · 카카오뱅크·카카오페이처럼 다른 회사 이름, '카카오계정' 같은 붙은 말은 건드리지 않는다.
   · 화면 언어를 다른 말로 바꿔 번역된 글자(cf-ui-lang.js 가 바꾼 것)는 건드리지 않는다 (번역과 서로 바꾸며 도는 일을 막음). */
(function () {
  if (window.__cfKmark) return; window.__cfKmark = 1;
  /* 카카오 뒤에 올 수 있는 것: 글자 끝 · 빈칸 · 문장부호 · 조사 (에서·의·가·로·와·는·를·도·에·만·처럼) */
  var RE = /(카카오맵|카카오내비|카카오톡|카카오T|카카오(?=$|[^가-힣A-Za-z0-9]|에서|에게|의|가|로|와|는|를|도|에|만|처럼))(?!®)/g;
  var TEST = /카카오/;
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, SELECT: 1, OPTION: 1, CODE: 1, PRE: 1, NOSCRIPT: 1, TITLE: 1 };
  function skip(el) {
    if (!el) return true;
    if (SKIP[el.nodeName]) return true;
    try { if (el.closest && el.closest(".cm-editor, .cm-content, [contenteditable=true], [contenteditable=''], pre, code")) return true; } catch (e) {}
    return false;
  }
  function fix(n) {
    var v = n.nodeValue;
    if (!v || !TEST.test(v) || n.__ko || skip(n.parentNode)) return;
    var w = v.replace(RE, "$1®");
    if (w !== v) n.nodeValue = w;
  }
  function scan(root) {
    if (!root) return;
    if (root.nodeType === 3) { fix(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1 && skip(root)) return;
    try {
      var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, list = [];
      while ((n = w.nextNode())) list.push(n);
      list.forEach(fix);
    } catch (e) {}
  }
  var pend = [], tm = null;
  function flush() { tm = null; var a = pend; pend = []; a.forEach(scan); }
  function start() {
    scan(document.body);
    try {
      new MutationObserver(function (ms) {
        ms.forEach(function (m) {
          if (m.type === "characterData") pend.push(m.target);
          else for (var i = 0; i < m.addedNodes.length; i++) pend.push(m.addedNodes[i]);
        });
        if (!tm) tm = setTimeout(flush, 30);
      }).observe(document.body, { childList: true, subtree: true, characterData: true });
    } catch (e) {}
  }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
