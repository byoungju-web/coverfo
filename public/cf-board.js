/* coverfo 📷💬 포도야 비서 공용 게시판 — public/cf-board.js (v657)
   © 2026 coverfo All Rights Reserved
   · 인스타그램식: 글(사진 최대 5장 + 한 줄)마다 ♥ · 💬 → 💬 누르면 그 글의 댓글·답글 창
   · 맨 위는 '최신순 · 인기순'만 ('한국어 · 모든 나라' 칸 없앰 — 늘 모든 나라 글)
   · 서버: /api/ticket (PUT 사진 · GET op=replies · POST add {media} / {parent, reply_to})
   · 사진은 이 폰에서 1600px 안쪽 jpg 로 다시 만들어 올림 → 찍은 위치(GPS) 같은 사진 속 정보는 빠짐
   · 올리기 단추는 #cfbPost (화면 단계의 #cPost 와 겹치지 않게 이 파일이 직접 받음)
   · 쓰는 법 (각 비서 화면):
       var CFB = cfBoard({ board:"ootd", photos:5, C:C, empty:"…", ph:"…" });
       function loadC(more){ return CFB.load(more); } function drawC(){ CFB.draw(); } function addC(){ CFB.submit(); }
     화면의 #cmCnt #cmTabs #comp #cmList 에 그림. 좋아요·지우기·신고·닉네임 정하기·정렬 단추는 화면에 원래 있던 처리(data-like 등)를 그대로 씀
   · 다른 곳에서: cfBoardPost(post, {op:'add',board,body}, 첫 사진 dataURL?) — 고른 사진을 올린 뒤 글 저장
                  <div data-cfb-pick data-board="ootd"></div> — 사진 고르기 칸 (어디에 두어도 같은 사진 묶음)
                  cfBoardComments(글 id, {anon, me}) — 댓글 창 열기 */
(function () {
  "use strict";
  if (window.cfBoard) return;
  var MAXP = 5, PEND = [], PBOARD = "";

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function ago(s) { var t = Date.parse(s); if (!t) return ""; var m = Math.floor((Date.now() - t) / 6e4); if (m < 1) return "방금"; if (m < 60) return m + "분 전"; var h = Math.floor(m / 60); if (h < 24) return h + "시간 전"; var d = Math.floor(h / 24); return d < 7 ? d + "일 전" : new Date(t).toLocaleDateString("ko-KR"); }
  function toast(m) { var t = document.getElementById("cfb-toast"); if (!t) { t = document.createElement("div"); t.id = "cfb-toast"; t.setAttribute("role", "status"); document.body.appendChild(t); } t.textContent = m; t.className = "on"; clearTimeout(t._h); t._h = setTimeout(function () { t.className = ""; }, 2600); }

  /* ── 로그인 토큰 · 서버 ── */
  function token() {
    try { var c = window.__cfSbClient || (window.parent && window.parent !== window ? window.parent.__cfSbClient : null); if (c && c.auth && c.auth.getSession) return c.auth.getSession().then(function (r) { var s = r && r.data && r.data.session; return s ? s.access_token : null; }); } catch (e) {}
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf("sb-") === 0 && k.indexOf("-auth-token") > 0) { var v = JSON.parse(localStorage.getItem(k) || "null"); var t = v && (v.access_token || (v.currentSession && v.currentSession.access_token)); if (t) return Promise.resolve(t); } } } catch (e) {}
    return Promise.resolve(null);
  }
  function rq(method, path, body, ct) {
    return token().then(function (t) {
      if (!t && method !== "GET") throw { login: 1 };
      var h = {}; if (t) h.Authorization = "Bearer " + t;
      if (body != null) h["Content-Type"] = ct || "application/json";
      return fetch(path, { method: method, headers: h, body: body == null ? undefined : (ct ? body : JSON.stringify(body)) }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) { if (r.status === 401) throw { login: 1, msg: j.error }; if (!r.ok || j.error) throw { msg: j.error || ("오류 " + r.status), j: j }; return j; });
      });
    });
  }

  /* ── 사진: 고르기 · 줄이기 · 올리기 ── */
  function shrink(blob) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(blob), img = new Image();
      img.onload = function () {
        var w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, 1600 / Math.max(w, h, 1));
        var c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
        var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { if (b) res(b); else rej({ msg: "사진을 만들지 못했어요" }); }, "image/jpeg", 0.85);
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej({ msg: "이 사진은 열 수 없어요 (jpg·png로 골라 주세요)" }); };
      img.src = url;
    });
  }
  function addFiles(files, board) {
    if (board) PBOARD = board;
    var list = [].slice.call(files || []).filter(function (f) { return /^image\//.test(f.type || "") || /\.(jpe?g|png|webp|gif|heic|heif)$/i.test(f.name || ""); });
    var room = MAXP - PEND.length;
    if (!list.length) return;
    if (list.length > room) toast("사진은 " + MAXP + "장까지 올릴 수 있어요");
    list = list.slice(0, Math.max(0, room));
    var p = Promise.resolve();
    list.forEach(function (f) { p = p.then(function () { return shrink(f).then(function (b) { PEND.push({ b: b, url: URL.createObjectURL(b), u: "" }); pickers(); }, function (e) { toast(e.msg || "사진을 열지 못했어요"); }); }); });
  }
  function clearPend() { PEND.forEach(function (p) { try { URL.revokeObjectURL(p.url); } catch (e) {} }); PEND = []; pickers(); }
  function upAll(board, first) {
    var jobs = PEND.slice(), pre = Promise.resolve(null);
    if (first) pre = fetch(first).then(function (r) { return r.blob(); }).then(shrink).catch(function () { return null; });
    return pre.then(function (fb) {
      var all = fb ? [{ b: fb, u: "" }].concat(jobs).slice(0, MAXP) : jobs;
      var out = [], p = Promise.resolve();
      all.forEach(function (x) { p = p.then(function () { if (x.u) { out.push(x.u); return; } return rq("PUT", "/api/ticket?board=" + encodeURIComponent(board), x.b, "image/jpeg").then(function (j) { x.u = j.u; out.push(j.u); }); }); });
      return p.then(function () { return out; });
    });
  }
  function pickHtml(el) {
    var board = el.getAttribute("data-board") || PBOARD;
    return '<div class="cfb-pk">' + PEND.map(function (p, i) { return '<span class="cfb-th"><img src="' + p.url + '" alt="올릴 사진 ' + (i + 1) + '"><button type="button" data-cfb-rm="' + i + '" aria-label="사진 ' + (i + 1) + ' 빼기">✕</button></span>'; }).join("")
      + (PEND.length < MAXP ? '<label class="cfb-add"><span aria-hidden="true">📷</span><small>사진 ' + PEND.length + '/' + MAXP + '</small><input type="file" accept="image/*" multiple data-cfb-file data-board="' + esc(board) + '"></label>' : "")
      + '</div>';
  }
  function pickers() { [].forEach.call(document.querySelectorAll("[data-cfb-pick]"), function (el) { if (el.getAttribute("data-board")) PBOARD = el.getAttribute("data-board"); el.innerHTML = pickHtml(el); }); }
  function postWith(post, payload, first) {
    var send = post || function (path, b) { return rq("POST", path, b); };
    var board = payload.board || PBOARD;
    return upAll(board, first).then(function (media) { if (media.length) payload.media = media; return send("/api/ticket", payload); }).then(function (j) { clearPend(); return j; });
  }

  /* ── 공용 모양 ── */
  var css = ""
    + ".cfb-pk{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}"
    + ".cfb-th{position:relative;width:64px;height:64px;border-radius:12px;overflow:hidden;background:#f1eff4}.cfb-th img{width:100%;height:100%;object-fit:cover;display:block}"
    + ".cfb-th button{position:absolute;top:3px;right:3px;width:22px;height:22px;border:0;border-radius:50%;background:rgba(0,0,0,.6);color:#fff;font-size:11px;line-height:22px;padding:0}"
    + ".cfb-add{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;width:64px;height:64px;border:1.5px dashed #c9bfe0;border-radius:12px;background:#faf8ff;font-size:22px;cursor:pointer}"
    + ".cfb-add small{font-size:10.5px;font-weight:800;color:#7a6c93}.cfb-add input{position:absolute;inset:0;opacity:0;width:100%;height:100%;cursor:pointer}"
    + ".cfb-srt{display:flex;gap:6px}.cfb-srt button{border:1px solid #e6e1ee;border-radius:999px;background:#fff;padding:7px 14px;font-size:13px;font-weight:800;color:#6b6478}.cfb-srt button.on{background:#1d1a24;border-color:#1d1a24;color:#fff}"
    + ".cfb-cp{display:flex;gap:10px;align-items:flex-start}.cfb-cp textarea{flex:1;min-width:0;border:1px solid #e6e1ee;border-radius:14px;padding:10px 12px;font:inherit;font-size:15px;line-height:1.5;resize:none;background:#fff}"
    + ".cfb-ft{display:flex;align-items:center;justify-content:space-between;margin-top:10px}.cfb-ft span{font-size:12px;color:#8a8496}"
    + ".cfb-go{border:0;border-radius:14px;background:#6D28D9;color:#fff;padding:10px 18px;font-size:14px;font-weight:900}.cfb-go:disabled{opacity:.45}"
    + ".cfb-av{flex:none;display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:linear-gradient(135deg,#f9a8d4,#c4b5fd);color:#fff;font-size:14px;font-weight:900}"
    + ".cfb-note{margin:8px 0 0;font-size:12px;line-height:1.55;color:#8a8496}"
    + ".cfb-it{list-style:none;margin-top:12px;border:1px solid #eee9f3;border-radius:18px;background:#fff;overflow:hidden}"
    + ".cfb-h{display:flex;align-items:center;gap:10px;padding:10px 12px}.cfb-h .n{flex:1;min-width:0}.cfb-h b{display:block;font-size:14px;overflow-wrap:anywhere}.cfb-h small{font-size:11.5px;color:#8a8496}"
    + ".cfb-h .mn{border:0;background:none;padding:6px;font-size:16px;color:#8a8496}"
    + ".cfb-ph{position:relative;background:#f1eff4}.cfb-sl{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}.cfb-sl::-webkit-scrollbar{display:none}"
    + ".cfb-sl img{flex:none;width:100%;aspect-ratio:1/1;object-fit:cover;scroll-snap-align:center;display:block}"
    + ".cfb-n{position:absolute;top:8px;right:8px;border-radius:999px;background:rgba(0,0,0,.55);color:#fff;padding:2px 8px;font-size:11.5px;font-weight:800}"
    + ".cfb-ac{display:flex;align-items:center;gap:4px;padding:8px 8px 0}.cfb-ac button{display:inline-flex;align-items:center;gap:5px;border:0;background:none;padding:6px;font-size:14px;font-weight:800;color:#1d1a24}"
    + ".cfb-ac button.on{color:#E11D48}.cfb-ac svg{width:24px;height:24px}"
    + ".cfb-tx{margin:4px 14px 0;font-size:14.5px;line-height:1.5;overflow-wrap:anywhere}.cfb-tx b{margin-right:6px}"
    + ".cfb-all{display:block;margin:4px 14px 0;border:0;background:none;padding:0;font-size:13px;font-weight:700;color:#8a8496}.cfb-it .cfb-pad{height:12px}"
    + ".cfb-mo{display:block;width:100%;margin-top:12px;border:1px solid #e6e1ee;border-radius:14px;background:#fff;padding:11px;font-size:13.5px;font-weight:800}"
    + ".cfb-em{list-style:none;margin-top:12px;border:1px dashed #e6e1ee;border-radius:18px;padding:22px 14px;text-align:center;font-size:13.5px;color:#8a8496;line-height:1.6}"
    + "#cfb-sheet[hidden]{display:none!important}#cfb-sheet{position:fixed;inset:0;z-index:9000;display:flex;flex-direction:column;justify-content:flex-end}#cfb-sheet .cfb-bg{position:absolute;inset:0;background:rgba(20,14,30,.45)}"
    + "#cfb-sheet .cfb-pn{position:relative;display:flex;flex-direction:column;max-height:82vh;border-radius:22px 22px 0 0;background:#fff;max-width:520px;width:100%;margin:0 auto;padding-bottom:env(safe-area-inset-bottom)}"
    + "#cfb-sheet .cfb-hd{display:flex;align-items:center;justify-content:center;position:relative;padding:14px;border-bottom:1px solid #f0ecf4;font-size:15px;font-weight:900}"
    + "#cfb-sheet .cfb-hd button{position:absolute;right:10px;top:8px;width:34px;height:34px;border:0;border-radius:50%;background:#f4f1f8;font-size:15px}"
    + "#cfb-sheet ul{flex:1;overflow-y:auto;margin:0;padding:6px 14px 10px;list-style:none;min-height:120px}"
    + "#cfb-sheet li{display:flex;gap:10px;padding:10px 0}#cfb-sheet li.cfb-rr{padding-left:42px}#cfb-sheet li .cfb-m{flex:1;min-width:0;font-size:14px;line-height:1.5;overflow-wrap:anywhere}"
    + "#cfb-sheet li .cfb-m b{margin-right:6px}#cfb-sheet li .cfb-s{display:flex;flex-wrap:wrap;gap:12px;margin-top:2px;font-size:12px;color:#8a8496}#cfb-sheet li .cfb-s button{border:0;background:none;padding:0;font-size:12px;font-weight:800;color:#8a8496}"
    + "#cfb-sheet li .cfb-lk{flex:none;align-self:flex-start;border:0;background:none;padding:4px;font-size:12px;color:#8a8496;display:flex;flex-direction:column;align-items:center}#cfb-sheet li .cfb-lk.on{color:#E11D48}"
    + "#cfb-sheet .cfb-e{padding:30px 0;text-align:center;font-size:13.5px;color:#8a8496;display:block}"
    + "#cfb-sheet .cfb-in{border-top:1px solid #f0ecf4;padding:10px 12px}#cfb-sheet .cfb-to{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:12px;color:#6b6478}#cfb-sheet .cfb-to button{border:0;background:none;font-size:12px;font-weight:800;color:#6b6478}"
    + "#cfb-sheet .cfb-rw{display:flex;gap:8px;align-items:center}#cfb-sheet #cfbIn{flex:1;min-width:0;border:1px solid #e6e1ee;border-radius:999px;padding:10px 14px;font:inherit;font-size:15px}"
    + "#cfb-sheet .cfb-rw button{border:0;background:none;font-size:14.5px;font-weight:900;color:#6D28D9;padding:6px}#cfb-sheet .cfb-rw button:disabled{opacity:.4}#cfb-sheet .cfb-lg{font-size:13px;color:#8a8496;text-align:center;padding:4px 0}"
    + "#cfb-toast{position:fixed;left:50%;bottom:28px;z-index:9100;transform:translateX(-50%) translateY(16px);opacity:0;max-width:88vw;border-radius:14px;background:#1d1a24;color:#fff;padding:10px 14px;font-size:13px;font-weight:700;transition:.2s;pointer-events:none}#cfb-toast.on{opacity:1;transform:translateX(-50%)}";
  var st = document.createElement("style"); st.id = "cfb-css"; st.textContent = css; (document.head || document.documentElement).appendChild(st);

  var HEART = '<svg viewBox="0 0 24 24" fill="F" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>';
  var BUBBLE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>';
  function heart(on) { return HEART.replace("F", on ? "currentColor" : "none"); }

  /* ── 글 한 개 (사진 · ♥ · 💬 · 한 줄) — 화면 밖(세계 배틀 등)에서도 씀 ── */
  function photosHtml(x) {
    var m = Array.isArray(x.media) ? x.media.filter(function (u) { return /^\/media\/tk\//.test(u); }) : [];
    if (!m.length) return "";
    return '<div class="cfb-ph"><div class="cfb-sl" data-cfb-sl>' + m.map(function (u, i) { return '<img src="' + esc(u) + '" alt="' + esc(x.nick) + '님 사진 ' + (i + 1) + '" loading="lazy">'; }).join("") + '</div>' + (m.length > 1 ? '<span class="cfb-n" aria-hidden="true">1/' + m.length + '</span>' : "") + '</div>';
  }
  function itemHtml(x, o) {
    o = o || {};
    var cm = x.cmts || 0;
    return '<li class="cfb-it"><div class="cfb-h"><span class="cfb-av" aria-hidden="true">' + esc(String(x.nick || "?").slice(0, 1)) + '</span><div class="n"><b>' + esc(x.nick) + (o.flag ? " " + o.flag(x) : "") + '</b><small>' + esc(ago(x.at)) + '</small></div>'
      + '<button type="button" class="mn" data-' + (x.mine ? "del" : "rep") + '="' + x.id + '" aria-label="' + (x.mine ? "내 글 지우기" : "신고하기") + '">' + (x.mine ? "🗑" : "⋯") + '</button></div>'
      + photosHtml(x)
      + '<div class="cfb-ac"><button type="button" class="' + (x.liked ? "on" : "") + '" data-like="' + x.id + '" aria-pressed="' + (x.liked ? "true" : "false") + '" aria-label="응원(♥) ' + x.likes + '개">' + heart(x.liked) + x.likes + '</button>'
      + '<button type="button" data-cfb-cm="' + x.id + '" aria-label="댓글 ' + cm + '개 보기·쓰기">' + BUBBLE + cm + '</button></div>'
      + (x.body ? '<p class="cfb-tx"><b>' + esc(x.nick) + '</b>' + esc(x.body) + '</p>' : "")
      + (cm ? '<button type="button" class="cfb-all" data-cfb-cm="' + x.id + '">댓글 ' + cm + '개 모두 보기</button>' : "")
      + '<div class="cfb-pad"></div></li>';
  }

  /* ── 댓글 창 ── */
  var SH = null;   /* {id, items, me, anon, to:{id,nick}, busy, on} */
  function meNow() { return (SH && SH.me && (typeof SH.me === "function" ? SH.me() : SH.me)) || {}; }
  function openComments(id, o) {
    o = o || {};
    SH = { id: +id, items: null, me: o.me || null, anon: !!o.anon, to: null, busy: false, on: o.onCount || null, err: "" };
    var el = document.getElementById("cfb-sheet");
    if (!el) { el = document.createElement("div"); el.id = "cfb-sheet"; document.body.appendChild(el); }
    el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "댓글");
    el.hidden = false; drawSheet();
    rq("GET", "/api/ticket?op=replies&id=" + SH.id).then(function (j) { if (!SH) return; SH.items = j.items || []; if (j.gone) SH.err = "내려간 글이에요"; drawSheet(); },
      function (e) { if (!SH) return; SH.items = []; SH.err = (e && e.msg) || "댓글을 불러오지 못했어요"; drawSheet(); });
  }
  function closeSheet() { var el = document.getElementById("cfb-sheet"); if (el) { el.hidden = true; el.innerHTML = ""; } SH = null; }
  function drawSheet() {
    var el = document.getElementById("cfb-sheet"); if (!el || !SH) return;
    var keep = document.getElementById("cfbIn") ? document.getElementById("cfbIn").value : "";
    var L = SH.items, me = meNow(), list = "";
    if (L === null) list = '<li class="cfb-e">불러오는 중…</li>';
    else if (SH.err && !L.length) list = '<li class="cfb-e">' + esc(SH.err) + '</li>';
    else if (!L.length) list = '<li class="cfb-e">아직 댓글이 없어요. 첫 댓글을 남겨 주세요!</li>';
    else {
      var by = {}, root = {}, tops = [];
      L.forEach(function (x) { by[x.id] = x; });
      L.forEach(function (x) { var r = x.reply_to, g = 0; while (r && by[r] && g < 20) { root[x.id] = r; r = by[r].reply_to; g++; } if (root[x.id]) { while (by[root[x.id]] && by[root[x.id]].reply_to) root[x.id] = by[root[x.id]].reply_to; } else tops.push(x); });
      var seq = []; tops.forEach(function (t) { seq.push([t, 0]); L.forEach(function (x) { if (root[x.id] === t.id) seq.push([x, 1]); }); });
      L.forEach(function (x) { if (root[x.id] && !by[root[x.id]]) seq.push([x, 0]); });
      list = seq.map(function (a) { var x = a[0], to = a[1] && x.reply_to && by[x.reply_to] && x.reply_to !== root[x.id] ? '<span style="color:#6D28D9;font-weight:700">@' + esc(by[x.reply_to].nick) + '</span> ' : "";
        return '<li class="' + (a[1] ? "cfb-rr" : "") + '"><span class="cfb-av" aria-hidden="true">' + esc(String(x.nick || "?").slice(0, 1)) + '</span><div class="cfb-m"><b>' + esc(x.nick) + '</b>' + to + esc(x.body)
          + '<div class="cfb-s"><span>' + esc(ago(x.at)) + '</span>' + (x.likes ? '<span>♥ ' + x.likes + '</span>' : "") + '<button type="button" data-cfb-re="' + x.id + '">답글 달기</button>'
          + '<button type="button" data-cfb-' + (x.mine ? "dl" : "rp") + '="' + x.id + '">' + (x.mine ? "지우기" : "신고") + '</button></div></div>'
          + '<button type="button" class="cfb-lk' + (x.liked ? " on" : "") + '" data-cfb-lk="' + x.id + '" aria-pressed="' + (x.liked ? "true" : "false") + '" aria-label="댓글 좋아요 ' + x.likes + '개">' + heart(x.liked).replace('<svg ', '<svg width="15" height="15" ') + '</button></li>'; }).join("");
    }
    var inp;
    if (!me.login) inp = '<p class="cfb-lg">로그인하면 댓글을 달 수 있어요</p>';
    else if (!me.has_profile || me.age_ok === null) inp = '<p class="cfb-lg">게시판에서 닉네임을 먼저 정해 주세요</p>';
    else if (me.age_ok === false) inp = '<p class="cfb-lg">만 14세 미만은 댓글을 달 수 없어요</p>';
    else inp = (SH.to ? '<div class="cfb-to"><span>@' + esc(SH.to.nick) + '님에게 답글 다는 중</span><button type="button" data-cfb-nt>취소</button></div>' : "")
      + '<div class="cfb-rw"><span class="cfb-av" aria-hidden="true">' + esc(String(me.nick || "나").slice(0, 1)) + '</span><input id="cfbIn" maxlength="120" placeholder="' + (SH.anon ? "익명으로 댓글 달기…" : "댓글 달기…") + '" aria-label="댓글"><button type="button" data-cfb-send' + (SH.busy ? " disabled" : "") + '>게시</button></div>'
      + (me.need ? '<p class="cfb-lg" style="margin-top:6px;font-size:11.5px">' + esc(me.country_name || "이 나라") + "에서는 " + esc(me.need.label) + '로 써야 올라가요</p>' : "");
    el.innerHTML = '<div class="cfb-bg" data-cfb-x></div><div class="cfb-pn"><div class="cfb-hd">댓글<button type="button" data-cfb-x aria-label="닫기">✕</button></div><ul>' + list + '</ul><div class="cfb-in">' + inp + '</div></div>';
    var ii = document.getElementById("cfbIn"); if (ii && keep) ii.value = keep;
  }
  function sendComment() {
    var ii = document.getElementById("cfbIn"), t = ii ? ii.value.trim() : ""; if (!t || !SH || SH.busy) return;
    SH.busy = true; var id = SH.id; drawSheet();
    rq("POST", "/api/ticket", { op: "add", parent: id, reply_to: SH.to ? SH.to.id : undefined, body: t }).then(function (j) {
      if (!SH || SH.id !== id) return; SH.busy = false; SH.to = null; (SH.items = SH.items || []).push(j.item);
      var i2 = document.getElementById("cfbIn"); if (i2) i2.value = ""; drawSheet();
      var u = document.querySelector("#cfb-sheet ul"); if (u) u.scrollTop = u.scrollHeight;
      bump(id, SH.items.length);
    }, function (e) { if (SH) { SH.busy = false; drawSheet(); } toast(e.login ? "로그인하면 댓글을 달 수 있어요" : (e.msg || "댓글을 올리지 못했어요")); });
  }
  function bump(id, n) { INST.forEach(function (b) { b.C.items.forEach(function (x) { if (x.id === id) x.cmts = n; }); b.draw(); }); if (SH && SH.on) SH.on(id, n); }

  /* ── 게시판 하나 ── */
  var INST = [];
  function cfBoard(o) {
    var C = o.C, B = o.board, P = o.photos ? MAXP : 0, EN = !!o.en;
    var T = EN ? { srtN: "Latest · 최신순", srtT: "Popular · 인기순", load: "Loading… · 불러오는 중…", more: "More · 더 보기", post: "Post · 올리기", login: "Log in to post. · 로그인하면 올릴 수 있어요.", nick: "Pick a nickname · 닉네임을 정해 주세요" }
      : { srtN: "최신순", srtT: "인기순", load: "불러오는 중…", more: "더 보기", post: "➤ 올리기", login: "로그인하면 글을 올리고 ♥·댓글을 남길 수 있어요.", nick: "게시판에 보일 닉네임을 정해 주세요" };
    var me = function () { return C.me || {}; };
    var api = {
      C: C,
      load: function (more) {
        var q = "/api/ticket?op=list&board=" + B + "&view=all&sort=" + (C.sort === "top" ? "top" : "new") + (more && C.items.length && C.sort !== "top" ? "&before=" + C.items[C.items.length - 1].id : "");
        return rq("GET", q).then(function (j) { C.me = j.me || C.me; C.items = more ? C.items.concat(j.items || []) : (j.items || []); C.more = !!j.more; C.view = "all"; C.loaded = true; C.err = ""; api.draw(); },
          function (e) { C.loaded = true; C.err = (e && e.msg) || "게시판을 불러오지 못했어요"; api.draw(); });
      },
      draw: function () {
        var $ = function (id) { return document.getElementById(id); };
        if (!$("cmList")) return;
        var m = me();
        if ($("cmCnt")) $("cmCnt").textContent = C.items.length + (C.more ? "+" : "") + "개";
        if ($("cmTabs")) $("cmTabs").innerHTML = '<div class="cfb-srt" role="group" aria-label="정렬"><button type="button" data-sort="new" class="' + (C.sort !== "top" ? "on" : "") + '" aria-pressed="' + (C.sort !== "top") + '">' + T.srtN + '</button><button type="button" data-sort="top" class="' + (C.sort === "top" ? "on" : "") + '" aria-pressed="' + (C.sort === "top") + '">' + T.srtT + '</button></div>';
        var comp = "";
        if (!m.login) comp = '<p class="cfb-note" style="margin:0">' + T.login + '</p>';
        else if (!m.has_profile || m.age_ok === null) comp = '<b style="font-size:14px">' + T.nick + '</b><p class="cfb-note" style="margin-top:2px">다른 포도야 게시판과 같은 닉네임을 써요' + (o.anon ? " · 다른 사람에게는 '익명'으로 보여요" : "") + '</p>'
          + '<div class="prof"><input class="in" id="cNick" maxlength="12" placeholder="한글·영문·숫자 2~12글자"><label><input type="checkbox" id="cAge"> 만 14세 이상이에요</label><button type="button" class="cfb-go" id="cProf" style="margin-top:8px;width:100%">닉네임 정하기</button></div>';
        else if (m.age_ok === false) comp = '<p class="cfb-note" style="margin:0">만 14세 미만은 글·♥·댓글을 할 수 없어요. 게시판은 볼 수 있어요.</p>';
        else comp = '<div class="cfb-cp"><span class="cfb-av" aria-hidden="true">' + esc(o.anon ? "익" : String(m.nick || "나").slice(0, 1)) + '</span><textarea id="cBody" rows="2" maxlength="120" aria-label="글" placeholder="' + esc(o.ph || "한 줄로 적어 보세요") + '"></textarea></div>'
          + (P ? '<div data-cfb-pick data-board="' + B + '"></div>' : "")
          + '<div class="cfb-ft"><span id="cLen">0/120</span><button type="button" class="cfb-go" id="cfbPost"' + (C.busy ? " disabled" : "") + '>' + T.post + '</button></div>'
          + '<p class="cfb-note">' + (m.need && !o.anylang ? esc(m.country_name || "이 나라") + "에서는 " + esc(m.need.label) + "로 써야 올라가요. " : "") + (P ? "사진은 " + MAXP + "장까지 · 사진 속 위치 정보는 빼고 올라가요. " : "") + (o.anon ? "다른 사람에게는 '익명'으로 보여요." : "") + '</p>';
        if (C.msg) comp += '<p class="msg ' + (C.msg.ok ? "ok" : "no") + '" role="status">' + esc(C.msg.t) + '</p>';
        var keep = $("cBody") ? $("cBody").value : "";
        if ($("comp")) { $("comp").innerHTML = comp; if ($("cBody") && keep) { $("cBody").value = keep; if ($("cLen")) $("cLen").textContent = keep.length + "/120"; } }
        pickers();
        $("cmList").innerHTML = !C.loaded ? '<li class="cfb-em">' + T.load + '</li>' : C.err && !C.items.length ? '<li class="cfb-em">' + esc(C.err) + '</li>' : !C.items.length ? '<li class="cfb-em">' + esc(o.empty || "아직 글이 없어요. 첫 글을 올려 주세요!") + '</li>'
          : C.items.map(function (x) { return itemHtml(x, o); }).join("") + (C.more ? '<li style="list-style:none"><button type="button" class="cfb-mo" id="cMore">' + T.more + '</button></li>' : "");
      },
      submit: function () {
        if (C.busy) return;
        var e = document.getElementById("cBody"), t = e ? e.value.trim() : "";
        if (!t && !PEND.length) { C.msg = { ok: false, t: P ? "사진을 고르거나 글을 적어 주세요." : "글을 먼저 적어 주세요." }; return api.draw(); }
        C.busy = true; C.msg = null; api.draw(); if (document.getElementById("cBody")) document.getElementById("cBody").value = t;
        var pay = { op: "add", board: B, body: t }; if (o.extra) o.extra(pay);
        postWith(null, pay).then(function (j) { C.busy = false; C.items.unshift(j.item); C.msg = { ok: true, t: o.done || "게시판에 올렸어요" }; var b = document.getElementById("cBody"); if (b) b.value = ""; api.draw(); },
          function (er) { C.busy = false; C.msg = { ok: false, t: er.login ? "로그인하면 올릴 수 있어요" : (er.msg || "올리지 못했어요") }; if (er.j && er.j.profile && C.me) C.me.has_profile = false; api.draw(); });
      },
    };
    INST.push(api);
    C.view = "all";
    api.opts = o;
    return api;
  }

  /* ── 누르기 · 고르기 (화면 전체에서 한 번만) ── */
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("button,[data-cfb-x]"); if (!b) return;
    if (b.hasAttribute("data-cfb-cm")) { var id = +b.getAttribute("data-cfb-cm"), inst = null; INST.forEach(function (x) { x.C.items.forEach(function (y) { if (y.id === id) inst = x; }); });
      openComments(id, { me: inst ? function () { return inst.C.me || {}; } : (window.cfBoardMe || null), anon: inst ? !!inst.opts.anon : false }); return; }
    if (b.id === "cfbPost") { if (INST[0]) INST[0].submit(); return; }   /* 화면 단계의 '올리기'(#cPost)와 겹치지 않게 따로 받음 */
    if (b.hasAttribute("data-cfb-rm")) { var i = +b.getAttribute("data-cfb-rm"), p = PEND.splice(i, 1)[0]; if (p) try { URL.revokeObjectURL(p.url); } catch (x) {} pickers(); return; }
    if (b.hasAttribute("data-cfb-x")) return closeSheet();
    if (!SH) return;
    if (b.hasAttribute("data-cfb-send")) return sendComment();
    if (b.hasAttribute("data-cfb-nt")) { SH.to = null; return drawSheet(); }
    if (b.hasAttribute("data-cfb-re")) { var rid = +b.getAttribute("data-cfb-re"), x = (SH.items || []).filter(function (y) { return y.id === rid; })[0]; if (!x) return; SH.to = { id: rid, nick: x.nick }; drawSheet(); var ii = document.getElementById("cfbIn"); if (ii) ii.focus(); return; }
    if (b.hasAttribute("data-cfb-lk")) { var lid = +b.getAttribute("data-cfb-lk");
      rq("POST", "/api/ticket", { op: "like", id: lid }).then(function (j) { (SH && SH.items || []).forEach(function (y) { if (y.id === lid) { y.liked = j.liked; y.likes = j.likes; } }); drawSheet(); }, function (er) { toast(er.login ? "로그인하면 ♥를 누를 수 있어요" : (er.msg || "누르지 못했어요")); }); return; }
    if (b.hasAttribute("data-cfb-dl")) { var did = +b.getAttribute("data-cfb-dl"); if (!confirm("내 댓글을 지울까요?")) return;
      rq("POST", "/api/ticket", { op: "del", id: did }).then(function () { if (!SH) return; SH.items = SH.items.filter(function (y) { return y.id !== did; }); drawSheet(); bump(SH.id, SH.items.length); }, function (er) { toast(er.msg || "지우지 못했어요"); }); return; }
    if (b.hasAttribute("data-cfb-rp")) { var pid = +b.getAttribute("data-cfb-rp");
      var rr = prompt("신고 이유를 골라 번호를 적어 주세요\n1 욕설·비하\n2 부정적인 말·괴롭힘\n3 판매·광고\n4 개인정보 노출\n5 기타", "1"); if (rr == null) return;
      var reason = ({ "1": "욕설·비하", "2": "부정적·괴롭힘", "3": "판매·광고", "4": "개인정보 노출", "5": "기타" })[String(rr).trim()] || "기타";
      rq("POST", "/api/ticket", { op: "report", id: pid, reason: reason }).then(function (j) { toast(j.hidden ? "신고가 쌓여 숨겼어요" : "신고했어요 — 고마워요"); if (j.hidden && SH) { SH.items = SH.items.filter(function (y) { return y.id !== pid; }); drawSheet(); } }, function (er) { toast(er.login ? "로그인하면 신고할 수 있어요" : (er.msg || "신고하지 못했어요")); }); return; }
  });
  document.addEventListener("change", function (e) { var t = e.target; if (t && t.hasAttribute && t.hasAttribute("data-cfb-file")) { addFiles(t.files, t.getAttribute("data-board")); t.value = ""; } });
  document.addEventListener("input", function (e) { var t = e.target; if (t && t.id === "cBody") { var l = document.getElementById("cLen"); if (l) l.textContent = t.value.length + "/120"; } });
  document.addEventListener("keydown", function (e) { if (SH && e.key === "Enter" && e.target && e.target.id === "cfbIn" && !e.isComposing) { e.preventDefault(); sendComment(); } if (SH && e.key === "Escape") closeSheet(); });
  document.addEventListener("scroll", function (e) { var s = e.target; if (s && s.hasAttribute && s.hasAttribute("data-cfb-sl")) { var n = s.parentNode.querySelector(".cfb-n"); if (n) n.textContent = (Math.round(s.scrollLeft / Math.max(1, s.clientWidth)) + 1) + "/" + s.children.length; } }, true);
  /* 화면이 다시 그려져 새 사진 칸이 생기면 채움 */
  try { new MutationObserver(function () { var need = false; [].forEach.call(document.querySelectorAll("[data-cfb-pick]"), function (el) { if (!el.firstChild) need = true; }); if (need) pickers(); }).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}

  window.cfBoard = cfBoard;
  window.cfBoardPost = postWith;
  window.cfBoardComments = openComments;
  window.cfBoardItem = itemHtml;
  window.cfBoardPhotos = photosHtml;
  window.cfBoardPending = function () { return PEND.length; };
})();
