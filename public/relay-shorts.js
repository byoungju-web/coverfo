/* coverfo Studio Pro · 📱 실용앱 — 🎬 숏츠/릴스 프롬프트 실행기
   © 2026 bj Lee. All Rights Reserved. coverfo.com - Uncovering the fog
   EXCLUSIVE LICENSE ID: COVERFO-SHORTS-BJLEE-2026-0912 (전문: /LICENSE-SHORTS-EXCLUSIVE.txt)
   v539: ShortsPromptExecutor-EXCLUSIVE.tsx 를 이 화면(일반 JS)으로 옮김 — 프롬프트 문장 · 라이선스 확인(허용 도메인 밖이면 경고 + 워터마크)은 원본 그대로.
   · '실용앱' 탭 = 앱 아이콘 목록 → 🎬 를 누르면 실행기
   · [이 프롬프트로 숏츠 생성기 만들기] = 홈의 '앱 생성하기'와 같은 길 (/engine?mode=app&prompt=…&auto=1)
   v540: '실용앱' 탭 = 완성 앱 판매대 — coverfo 가 만든 앱을 n크레딧 1번 내고 받기 → ▶ 바로 쓰기(/apps/<앱>) · ⬇ 다운로드(구매자 정보 줄)
         서버 /api/apps · 관리자 등록 /apps-admin · 위 실행기는 '✏️ 내 맞춤으로 새로 만들기'(채팅, 쓴 만큼 크레딧)로 남김 */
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
    '.sx-store{display:flex;flex-direction:column;gap:12px;margin:4px 0 14px}',
    '.sx-card{border:1px solid #e8eaf1;border-radius:20px;background:#fff;padding:14px;box-shadow:0 10px 30px -22px #4c1d9560}',
    '.sx-card .hd{display:flex;gap:12px;align-items:center}',
    '.sx-card .ic{width:56px;height:56px;border-radius:16px;display:grid;place-items:center;font-size:30px;background:linear-gradient(135deg,#111827,#4c1d95);color:#fff;flex:none}',
    '.sx-card .nm{font-size:16px;font-weight:900;color:#111827;display:flex;align-items:center;gap:6px;flex-wrap:wrap}',
    '.sx-card .sm{font-size:12.5px;color:#6b7280;margin-top:3px;line-height:1.45}',
    '.sx-card .pr{margin-left:auto;text-align:right;flex:none;font-size:12px;color:#6b7280}',
    '.sx-card .pr b{display:block;font-size:17px;color:#6d28d9;font-weight:900}',
    '.sx-badge{font-size:10.5px;font-weight:800;padding:2px 8px;border-radius:999px;background:#ede9fe;color:#6d28d9}',
    '.sx-badge.new{background:#fef3c7;color:#b45309}.sx-badge.off{background:#f4f4f5;color:#71717a}',
    '.sx-shots{display:flex;gap:8px;overflow-x:auto;margin-top:12px;padding-bottom:2px}',
    '.sx-shots img{height:170px;aspect-ratio:9/16;object-fit:cover;border-radius:12px;border:1px solid #eee;flex:none;background:#f4f4f5}',
    '.sx-feat{margin:12px 0 0;padding:0;list-style:none;font-size:13px;color:#374151;line-height:1.75}',
    '.sx-feat li:before{content:"✓ ";color:#7c3aed;font-weight:900}',
    '.sx-acts{display:flex;gap:8px;margin-top:14px}',
    '.sx-acts button{flex:1;height:46px;border-radius:14px;border:1px solid #e5e7eb;background:#fff;font-size:14.5px;font-weight:800;color:#111827;cursor:pointer;font-family:inherit}',
    '.sx-acts .pri{background:#6d28d9;border-color:#6d28d9;color:#fff}',
    '.sx-acts button:disabled{opacity:.55}',
    '.sx-note{font-size:11.5px;color:#9ca3af;margin-top:8px;line-height:1.5}',
    '.sx-msg{margin-top:10px;font-size:12.5px;padding:9px 11px;border-radius:12px;background:#f4f1fe;color:#5b3fd6;line-height:1.5}',
    '.sx-msg.err{background:#fff1f1;color:#c0392b}.sx-msg a{color:inherit;font-weight:800}',
    '.sx-custom{display:flex;align-items:center;gap:10px;width:100%;margin:4px 0 16px;padding:12px 14px;border:1px dashed #c4b5fd;border-radius:16px;background:#faf8ff;font-size:13px;color:#4c1d95;cursor:pointer;text-align:left;font-family:inherit}',
    '.sx-custom b{font-weight:800}.sx-custom small{display:block;color:#7c6fa8;font-size:11.5px;margin-top:2px}',
    '.sx-admin{display:inline-flex;align-items:center;gap:4px;margin-left:auto;font-size:12px;font-weight:700;color:#6d28d9;text-decoration:none;border:1px solid #ddd6fe;border-radius:999px;padding:4px 10px}',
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

  /* ── v540 실용앱 판매대 ── 목록은 /api/apps {op:'list'} */
  var T = { loaded: false, loading: false, apps: [], admin: false, login: true, err: '', busy: '', msg: {} };
  function tok() { try { return typeof getToken === 'function' ? getToken() : ''; } catch (e) { return ''; } }
  function call(body) {
    var t = tok();
    return fetch('/api/apps', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, t ? { Authorization: 'Bearer ' + t } : {}), body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j.__s = r.status; return j; }); });
  }
  function loadStore() {
    if (T.loading) return; T.loading = true;
    call({ op: 'list' }).then(function (j) {
      T.loading = false; T.loaded = true;
      if (j.__s !== 200) { T.err = j.error || ('불러오기 실패 (' + j.__s + ')'); T.apps = []; }
      else { T.err = ''; T.apps = j.apps || []; T.admin = !!j.admin; T.login = !!j.login; }
      if (S.tab === 'apps') render();
    }).catch(function (e) { T.loading = false; T.loaded = true; T.err = '네트워크 오류: ' + e; if (S.tab === 'apps') render(); });
  }
  function appCard(a) {
    var ready = a.ver > 0, m = T.msg[a.id], busy = T.busy === a.id;
    var shots = '';
    for (var n = 1; n <= (a.shots || 0); n++) shots += '<img loading="lazy" src="/api/apps?shot=' + encodeURIComponent(a.id) + '&n=' + n + '&v=' + encodeURIComponent(a.updated_at || '') + '" alt="">';
    var acts;
    if (!ready) acts = '<div class="sx-acts"><button type="button" disabled>준비 중이에요</button></div>';
    else if (a.owned) acts = '<div class="sx-acts"><button type="button" class="pri" data-sx-use="' + esc(a.id) + '">▶ 바로 쓰기</button><button type="button" data-sx-dl="' + esc(a.id) + '"' + (busy ? ' disabled' : '') + '>⬇ 다운로드</button></div>'
      + '<div class="sx-note">' + (a.bought ? '받은 앱이에요 · 다시 열고 내려받아도 크레딧이 빠지지 않아요 · 새 버전도 무료' : '관리자는 받기 없이 열어 볼 수 있어요') + (a.ai_cost ? ' · 바로 쓰기 안 AI 기능은 1번에 ' + a.ai_cost + '크레딧' : '') + '</div>';
    else acts = '<div class="sx-acts"><button type="button" class="pri" data-sx-buy="' + esc(a.id) + '"' + (busy ? ' disabled' : '') + '>' + (busy ? '받는 중…' : a.price + '크레딧으로 받기') + '</button></div>'
      + '<div class="sx-note">1번만 내면 ▶ 바로 쓰기 · ⬇ 다운로드를 계속 쓸 수 있어요 · 새 버전도 무료' + (a.ai_cost ? ' · AI 기능은 쓸 때 1번에 ' + a.ai_cost + '크레딧 (바로 쓰기에서만)' : '') + '</div>';
    return '<div class="sx-card"><div class="hd"><span class="ic">' + esc(a.icon) + '</span><div><div class="nm">' + esc(a.name)
      + (a.update ? ' <span class="sx-badge new">새 버전 v' + a.ver + '</span>' : '') + (a.bought ? ' <span class="sx-badge">받음</span>' : '') + (T.admin && !a.published ? ' <span class="sx-badge off">숨김</span>' : '')
      + '</div><div class="sm">' + esc(a.summary) + '</div></div>'
      + '<div class="pr">' + (a.bought ? '' : '<b>' + a.price + '</b>크레딧') + '</div></div>'
      + (shots ? '<div class="sx-shots">' + shots + '</div>' : '')
      + ((a.features || []).length ? '<ul class="sx-feat">' + a.features.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>' : '')
      + (a.update && a.ver_note ? '<div class="sx-note">🆕 v' + a.ver + ' · ' + esc(a.ver_note) + '</div>' : '')
      + acts
      + (m ? '<div class="sx-msg' + (m.err ? ' err' : '') + '">' + m.h + '</div>' : '')
      + '</div>';
  }
  function viewApps() {
    if (!T.loaded) loadStore();
    var h = '<div class="pro-sec" style="display:flex;align-items:center">실용앱' + (T.admin ? '<a class="sx-admin" href="/apps-admin" target="_top">⚙ 앱 등록 · 관리</a>' : '') + '</div>';
    if (!T.loaded) h += '<div class="pro-empty">불러오는 중…</div>';
    else if (T.err) h += '<div class="sx-msg err">' + esc(T.err) + '</div>';
    else if (!T.apps.length) h += '<div class="pro-empty">첫 앱을 준비하고 있어요 🎬</div>';
    else h += '<div class="sx-store">' + T.apps.map(appCard).join('') + '</div>';
    if (T.loaded && !T.login) h += '<div class="sx-msg">로그인하면 앱을 받을 수 있어요.</div>';
    h += '<button type="button" class="sx-custom" data-sx-open="shorts"><span style="font-size:22px">✏️</span><span><b>내 맞춤으로 새로 만들기</b><small>원하는 내용을 골라 채팅으로 나만의 앱을 만들어요 · 만들고 고칠 때마다 크레딧</small></span></button>';
    return h;
  }
  function setMsg(id, h, err) { T.msg[id] = { h: h, err: !!err }; render(); }
  function buy(id) {
    var a = T.apps.filter(function (x) { return x.id === id; })[0]; if (!a) return;
    if (!tok()) { setMsg(id, '먼저 로그인해 주세요.', true); return; }
    if (!confirm(a.name + '\n' + a.price + '크레딧으로 받을까요?\n(1번만 내면 계속 쓸 수 있어요)')) return;
    T.busy = id; T.msg[id] = null; render();
    call({ op: 'buy', id: id }).then(function (j) {
      T.busy = '';
      if (j.__s !== 200) {
        setMsg(id, esc(j.error || ('실패 (' + j.__s + ')')) + (j.short ? ' · <a href="/buy" target="_top">크레딧 충전하기 →</a>' : ''), true); return;
      }
      a.owned = true; a.bought = true; a.got_ver = 0; a.update = false;
      setMsg(id, j.already ? '이미 받은 앱이에요.' : '받았어요! ▶ 바로 쓰기 또는 ⬇ 다운로드를 눌러 주세요.');
    }).catch(function (e) { T.busy = ''; setMsg(id, '네트워크 오류: ' + esc(String(e)), true); });
  }
  function download(id) {
    T.busy = id; T.msg[id] = null; render();
    call({ op: 'download', id: id }).then(function (j) {
      T.busy = '';
      if (j.__s !== 200 || !j.html) { setMsg(id, esc(j.error || ('실패 (' + j.__s + ')')), true); return; }
      try {
        var el = document.createElement('a'); el.href = URL.createObjectURL(new Blob([j.html], { type: 'text/html' })); el.download = j.file;
        document.body.appendChild(el); el.click(); setTimeout(function () { URL.revokeObjectURL(el.href); el.remove(); }, 2000);
      } catch (e) { setMsg(id, '내려받기를 못 했어요: ' + esc(String(e)), true); return; }
      var a = T.apps.filter(function (x) { return x.id === id; })[0]; if (a) { a.update = false; a.got_ver = j.ver; }
      setMsg(id, esc(j.file) + ' 을(를) 내려받았어요. 파일을 열면 바로 쓸 수 있어요. (AI 기능은 ▶ 바로 쓰기에서만)');
    }).catch(function (e) { T.busy = ''; setMsg(id, '네트워크 오류: ' + esc(String(e)), true); });
  }

  function viewShorts() {
    var p = prompt();
    return '<div class="sx-wrap">'
      + (!authorized ? '<div class="sx-wm"><div>UNAUTHORIZED SHORTS - © bj Lee</div></div>' : '')
      + '<div class="sx-top"><div><h2><span class="back" data-sx-back="1">←</span>✏️ 내 맞춤 숏츠 앱 만들기</h2><p>아래에서 고른 내용으로 채팅에서 나만의 앱을 만들어요 · 만들고 고칠 때마다 크레딧</p></div>'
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
    on('[data-sx-buy]', function (el) { buy(el.getAttribute('data-sx-buy')); });
    on('[data-sx-dl]', function (el) { download(el.getAttribute('data-sx-dl')); });
    on('[data-sx-use]', function (el) { var u = '/apps/' + encodeURIComponent(el.getAttribute('data-sx-use')); try { window.top.location.href = u; } catch (e) { location.href = u; } });
  };

  window.RelayShorts = { view: function (tab) { return tab === 'shorts' ? viewShorts() : viewApps(); }, prompt: prompt, reload: function () { T.loaded = false; T.msg = {}; } };

  /* v540 /relay?tab=apps 로 들어오면 바로 실용앱 (바로 쓰기 화면의 '실용앱 목록으로') */
  try { if (new URLSearchParams(location.search).get('tab') === 'apps') { S.tab = 'apps'; render(); } } catch (e) {}
})();
