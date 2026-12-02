/* coverfo Studio Pro · 📱 실용앱 — 🎬 숏츠/릴스 프롬프트 실행기
   © 2026 bj Lee. All Rights Reserved. coverfo.com - Uncovering the fog
   EXCLUSIVE LICENSE ID: COVERFO-SHORTS-BJLEE-2026-0912 (전문: /LICENSE-SHORTS-EXCLUSIVE.txt)
   v539: ShortsPromptExecutor-EXCLUSIVE.tsx 를 이 화면(일반 JS)으로 옮김 — 프롬프트 문장 · 라이선스 확인(허용 도메인 밖이면 경고 + 워터마크)은 원본 그대로.
   · '실용앱' 탭 = 앱 아이콘 목록 → 🎬 를 누르면 실행기
   · [이 프롬프트로 숏츠 생성기 만들기] = 홈의 '앱 생성하기'와 같은 길 (/engine?mode=app&prompt=…&auto=1) */
(function () {
  if (typeof S === 'undefined') return;
  var LICENSE_ID = 'COVERFO-SHORTS-BJLEE-2026-0912';
  var ALLOWED_HOSTS = ['coverfo.com', 'www.coverfo.com', 'localhost', '127.0.0.1'];
  var host = location.hostname || 'coverfo.com';
  var authorized = ALLOWED_HOSTS.some(function (h) { return host.indexOf(h) >= 0; });
  if (!authorized) console.warn('%c© bj Lee - SHORTS EXECUTOR EXCLUSIVE\n%cLICENSE: ' + LICENSE_ID + '\n%cUnauthorized on: ' + host, 'font-size:18px; font-weight:bold; color:red;', 'font-size:11px; color:black;', 'font-size:11px; color:gray;');
  else console.log('%c✓ Shorts Executor Licensed to bj Lee - ' + LICENSE_ID, 'color:#7C3AED; font-weight:bold;');

  var X = { topic: '30대 직장인이 꼭 알아야 할 재테크 3가지', style: '정보전달', duration: '30초', tone: '친근한', platform: ['유튜브 쇼츠', '인스타 릴스'], count: '10', voice: '여성 - 밝은' };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function prompt() {
    var topic = X.topic, style = X.style, duration = X.duration, tone = X.tone, platform = X.platform, count = X.count, voice = X.voice;
    return '너는 숏츠/릴스 전문 제작 AGI다. coverfo.com 패턴으로 숏츠 자동 생성기를 만들어라. © bj Lee.\n\n'
      + '[숏츠 생성기 정보]\n'
      + '- 주제: ' + topic + '\n'
      + '- 스타일: ' + style + '\n'
      + '- 길이: ' + duration + '\n'
      + '- 톤: ' + tone + '\n'
      + '- 플랫폼: ' + platform.join(', ') + '\n'
      + '- 생성 개수: ' + count + '개\n'
      + '- TTS 목소리: ' + voice + '\n\n'
      + '[요구사항 - 반드시 파일로 생성]\n\n'
      + '1. /app/routes/shorts.tsx - 메인 페이지\n'
      + '   - 왼쪽: 대본 리스트 ' + count + '개 (번호, 제목, 대본, 해시태그)\n'
      + '   - 오른쪽: 선택된 숏츠 미리보기 (자막 스타일, BGM 선택)\n'
      + '   - 각 대본은 후킹 3초 + 본문 + CTA 구조\n\n'
      + '2. /app/components/ShortsMaker.tsx\n'
      + '   - TTS: Web Speech API로 "' + voice + '" 목소리로 읽기\n'
      + '   - 자막: ' + duration + '에 맞춰 자동 자막 생성 (한글, 영문 동시)\n'
      + '   - 배경: 주제 "' + topic + '"에 맞는 Pexels 영상 자동 검색 코드\n'
      + '   - 스타일: ' + style + '에 맞춰 편집 (정보전달=자막 강조, 웃김=효과음, 감동=잔잔한 BGM)\n\n'
      + '3. /app/components/BatchExport.tsx\n'
      + '   - ' + count + '개 일괄 다운로드 (mp4는 아니고 자막+대본 .srt + .txt로)\n'
      + '   - 유튜브/인스타 업로드용 제목, 설명, 해시태그 자동 생성\n\n'
      + '4. 디자인: 검은 배경, 자막은 크고 굵게 (틱톡 스타일), 모바일 세로 9:16 미리보기\n\n'
      + '5. 기능:\n'
      + '   - 대본 수정 가능 (contentEditable)\n'
      + '   - "TTS 재생" 버튼 누르면 목소리로 읽어줌\n'
      + '   - "자막 생성" 버튼 누르면 타이밍 맞춰 자막 생성\n\n'
      + '6. 예시 대본 3개는 이미 채워서 보여줘:\n'
      + '   - "' + topic + '"에 대해 "' + style + '" 스타일로 "' + tone + '" 톤으로\n\n'
      + 'Claude처럼 설명하지 말고 파일 만들고 실행. 배포는 coverfo.com/shorts\n\n'
      + 'LICENSE ID: ' + LICENSE_ID + ' - © bj Lee - coverfo.com';
  }

  var css = [
    '.sx-apps{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:12px;margin:4px 0 18px}',
    '.sx-app{display:flex;flex-direction:column;align-items:center;gap:8px;padding:16px 8px;border:1px solid #e8eaf1;border-radius:18px;background:#fff;font-size:13px;font-weight:800;color:#111827;text-align:center;cursor:pointer}',
    '.sx-app .ic{width:56px;height:56px;border-radius:16px;display:grid;place-items:center;font-size:30px;background:linear-gradient(135deg,#111827,#4c1d95);color:#fff;box-shadow:0 6px 16px -6px #4c1d9580}',
    '.sx-app small{font-weight:600;color:#6b7280;font-size:11px;line-height:1.35}',
    '.sx-wrap{position:relative}',
    '.sx-top{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:12px}',
    '.sx-top h2{font-size:20px;font-weight:900;margin:0;display:flex;align-items:center;gap:6px}',
    '.sx-top h2 .back{cursor:pointer;color:#6b7280;margin-right:2px}',
    '.sx-top p{font-size:12.5px;color:#71717a;margin:4px 0 0}',
    '.sx-lic{font-size:9px;color:#a1a1aa;text-align:right;line-height:1.25;flex:none}',
    '.sx-warn{margin:0 0 12px;padding:8px;background:#fef2f2;border:1px solid #fecaca;border-radius:10px;font-size:11px;color:#dc2626}',
    '.sx-box{padding:14px;border:1px solid #e8eaf1;border-radius:18px;margin-bottom:12px;background:#fff}',
    '.sx-box h3{font-size:13.5px;font-weight:800;margin:0 0 10px}',
    '.sx-box textarea{width:100%;box-sizing:border-box;padding:11px;border:1px solid #e5e7eb;border-radius:12px;font-size:14px;height:76px;font-family:inherit;resize:vertical}',
    '.sx-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}',
    '.sx-chip{padding:6px 11px;border-radius:999px;border:1px solid #e5e7eb;background:#fff;font-size:12px;font-weight:600;color:#111827;cursor:pointer}',
    '.sx-chip.on{background:#111827;color:#fff;border-color:#111827}',
    '.sx-chip.vi.on{background:#7c3aed;border-color:#7c3aed}',
    '.sx-lbl{font-size:11px;color:#71717a;margin:2px 0 6px}',
    '.sx-row{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}',
    '.sx-row select{width:100%;padding:8px;border:1px solid #e5e7eb;border-radius:10px;font-size:13px;background:#fff}',
    '.sx-cnt{display:flex;align-items:center;gap:8px;margin-top:10px;font-size:12.5px}',
    '.sx-cnt input{flex:1}',
    '.sx-cnt b{width:24px;text-align:right}',
    '.sx-pre{background:#18181b;color:#f4f4f5;padding:14px;border-radius:18px 18px 0 0}',
    '.sx-pre .h{display:flex;justify-content:space-between;font-size:11px;color:#a1a1aa;margin-bottom:8px}',
    '.sx-pre pre{font-size:11px;white-space:pre-wrap;line-height:1.6;font-family:ui-monospace,Menlo,monospace;max-height:420px;overflow:auto;margin:0}',
    '.sx-go{width:100%;background:#000;color:#fff;border:0;padding:16px;border-radius:0 0 18px 18px;font-size:15px;font-weight:800;cursor:pointer}',
    '.sx-foot{margin:10px 0 4px;font-size:10px;color:#a1a1aa;text-align:center;line-height:1.5}',
    '.sx-foot a{color:#a1a1aa}',
    '.sx-wm{position:fixed;inset:0;pointer-events:none;z-index:50;display:flex;align-items:center;justify-content:center}',
    '.sx-wm div{transform:rotate(-20deg);border:4px solid #dc2626;color:#dc2626;font-weight:900;font-size:30px;padding:16px;opacity:.2;text-align:center}',
    '@media(min-width:900px){.sx-grid{display:grid;grid-template-columns:1fr 1fr;gap:18px}}'
  ].join('');
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function chips(list, cur, attr, cls) {
    return '<div class="sx-chips">' + list.map(function (v) {
      var on = Array.isArray(cur) ? cur.indexOf(v) >= 0 : cur === v;
      return '<button type="button" class="sx-chip' + (cls ? ' ' + cls : '') + (on ? ' on' : '') + '" ' + attr + '="' + esc(v) + '">' + esc(v) + '</button>';
    }).join('') + '</div>';
  }
  function sel(id, list, cur) { return '<select id="' + id + '">' + list.map(function (v) { return '<option' + (v === cur ? ' selected' : '') + '>' + esc(v) + '</option>'; }).join('') + '</select>'; }

  /* 실용앱 목록 (지금은 1개) */
  function viewApps() {
    return '<div class="pro-sec">실용앱</div><div class="sx-apps">'
      + '<button type="button" class="sx-app" data-sx-open="shorts"><span class="ic">🎬</span>숏츠 · 릴스<small>주제만 넣으면<br>대본 + TTS + 자막</small></button>'
      + '</div>';
  }

  function viewShorts() {
    var p = prompt();
    return '<div class="sx-wrap">'
      + (!authorized ? '<div class="sx-wm"><div>UNAUTHORIZED SHORTS - © bj Lee</div></div>' : '')
      + '<div class="sx-top"><div><h2><span class="back" data-sx-back="1">←</span>🎬 숏츠/릴스 프롬프트 실행기</h2><p>주제+스타일만 넣으면 대본 10개+TTS+자막 자동 생성</p></div>'
      + '<div class="sx-lic">EXCLUSIVE<br>bj Lee<br>' + esc(LICENSE_ID.slice(-8)) + '</div></div>'
      + (!authorized ? '<div class="sx-warn">⚠️ ' + esc(host) + ' - 라이선스 안 됨. coverfo.com 전용</div>' : '')
      + '<div class="sx-grid"><div>'
      + '<div class="sx-box"><h3>1. 주제 (무엇에 대해?)</h3><textarea id="sx-topic" placeholder="예: 30대 직장인 재테크, 다이어트 식단">' + esc(X.topic) + '</textarea>'
      + '<div class="sx-chips">' + ['재테크', '다이어트', '육아', '부동산', '주식', 'AI 활용', '요리'].map(function (t) { return '<button type="button" class="sx-chip" data-sx-topic="' + esc(t) + '">' + esc(t) + '</button>'; }).join('') + '</div></div>'
      + '<div class="sx-box"><h3>2. 스타일 + 길이</h3>'
      + '<div class="sx-lbl">스타일</div>' + chips(['정보전달', '웃긴', '감동', '브이로그', '뉴스', '공포'], X.style, 'data-sx-style')
      + '<div class="sx-lbl" style="margin-top:10px">길이</div>' + chips(['15초', '30초', '45초', '1분'], X.duration, 'data-sx-dur', 'vi')
      + '<div class="sx-row"><div><div class="sx-lbl">톤</div>' + sel('sx-tone', ['친근한', '전문가', '유쾌한', '차분한', '긴급한'], X.tone) + '</div>'
      + '<div><div class="sx-lbl">TTS 목소리</div>' + sel('sx-voice', ['여성 - 밝은', '남성 - 차분한', '여성 - 차분한', '남성 - 활기찬'], X.voice) + '</div></div></div>'
      + '<div class="sx-box"><h3>3. 플랫폼 + 개수</h3>' + chips(['유튜브 쇼츠', '인스타 릴스', '틱톡', '페이스북 릴스'], X.platform, 'data-sx-plat')
      + '<div class="sx-cnt"><span>생성 개수:</span><input type="range" id="sx-count" min="1" max="20" value="' + esc(X.count) + '"><b id="sx-count-v">' + esc(X.count) + '</b></div></div>'
      + '</div><div>'
      + '<div class="sx-pre"><div class="h"><span>LIVE PROMPT - 숏츠 생성기</span><span style="font-size:9px">' + esc(LICENSE_ID) + '</span></div><pre id="sx-prompt">' + esc(p) + '</pre></div>'
      + '<button type="button" class="sx-go" id="sx-go">🎬 이 프롬프트로 숏츠 생성기 만들기 →</button>'
      + '<div class="sx-foot">© 2026 bj Lee. All Rights Reserved. coverfo.com - EXCLUSIVE<br>LICENSE: <a href="/LICENSE-SHORTS-EXCLUSIVE.txt" target="_blank" rel="noopener">' + esc(LICENSE_ID) + '</a> | 주제 ' + esc(X.count) + '개 대본 + TTS + 자막</div>'
      + '</div></div></div>';
  }

  /* 글 칸은 다시 그리지 않고 프롬프트만 바꿈 (쓰는 중에 글자가 튀지 않게) */
  function refreshPrompt() {
    var pre = document.getElementById('sx-prompt'); if (pre) pre.textContent = prompt();
    var cv = document.getElementById('sx-count-v'); if (cv) cv.textContent = X.count;
  }

  var origBind = bindEvents;
  bindEvents = function () {
    origBind();
    var on = function (sel, fn) { document.querySelectorAll(sel).forEach(function (el) { el.addEventListener('click', function (ev) { ev.preventDefault(); fn(el); }); }); };
    on('[data-sx-open]', function () { S.tab = 'shorts'; render(); window.scrollTo(0, 0); });
    on('[data-sx-back]', function () { S.tab = 'apps'; render(); window.scrollTo(0, 0); });
    on('[data-sx-topic]', function (el) { X.topic = el.getAttribute('data-sx-topic') + ' 꿀팁 3가지'; render(); });
    on('[data-sx-style]', function (el) { X.style = el.getAttribute('data-sx-style'); render(); });
    on('[data-sx-dur]', function (el) { X.duration = el.getAttribute('data-sx-dur'); render(); });
    on('[data-sx-plat]', function (el) {
      var p = el.getAttribute('data-sx-plat'), i = X.platform.indexOf(p);
      if (i >= 0) X.platform.splice(i, 1); else X.platform.push(p); render();
    });
    var t = document.getElementById('sx-topic'); if (t) t.addEventListener('input', function () { X.topic = t.value; refreshPrompt(); });
    var to = document.getElementById('sx-tone'); if (to) to.addEventListener('change', function () { X.tone = to.value; refreshPrompt(); });
    var vo = document.getElementById('sx-voice'); if (vo) vo.addEventListener('change', function () { X.voice = vo.value; refreshPrompt(); });
    var c = document.getElementById('sx-count'); if (c) c.addEventListener('input', function () { X.count = c.value; refreshPrompt(); });
    on('#sx-go', function () { location.href = '/engine?mode=app&prompt=' + encodeURIComponent(prompt()) + '&auto=1'; });
  };

  window.RelayShorts = { view: function (tab) { return tab === 'shorts' ? viewShorts() : viewApps(); }, prompt: prompt };
})();
