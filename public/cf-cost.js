/* coverfo 💰 비용 칸 (운영자만) — public/cf-cost.js (v926)
   © 2026 coverfo All Rights Reserved
   · 오늘 · 이번 달 예상 원가, 나라별 · 기능별 순위, 한도 바꾸기, 오늘만 2배
   · 내용은 서버(functions/api/cost-guard.js)가 운영자 + 인증번호를 확인했을 때만 받아짐
   쓰는 곳: /manage/ 의 💰 비용 */
(function () {
  'use strict';
  if (window.cfCost) return;
  var EL, O, S = null, PER = 'day', DN = null;
  try { DN = new Intl.DisplayNames(['ko'], { type: 'region' }); } catch (e) {}
  var NAME = { 'gen:image': '🎨 스튜디오 이미지', 'gen:video': '🎬 스튜디오 영상', 'engine:app': '🧊 엔진 앱 만들기', 'engine:3d': '🎲 엔진 3D 에셋', 'engine:edit': '✏️ 엔진 수정', 'engine:edit_img': '✏️ 엔진 수정 (그림)', 'engine:edit_video': '✏️ 엔진 수정 (영상)', 'engine:edit_3d': '✏️ 엔진 수정 (3D)', 'engine:edit_both': '✏️ 엔진 수정 (영상+3D)', 'engine:toapp': '🧊 에셋으로 앱 만들기', 'engine:extend': '🎬 엔진 영상 연장', 'chat:discuss': '💬 채팅 답', 'chat:build': '🧊 채팅 앱 만들기', 'quick-intent': '🏠 홈 입력칸 AI 판단', enhancer: '✨ 글 다듬기', llmcall: '🧩 틀 고르기', 'brave-search': '🔎 검색 상자', 'talk-live': '🎙 말로 대화', 'talk-live:search': '🔎 말로 웹 검색', 'talk-live:places': '🌍 해외 장소 목록', 'near-world': '📍 해외 내주변', 'near-world:more': '📍 해외 장소 자세히', trans: '🌐 통역톡', music: '🎵 음악', podcast: '🎧 팟캐스트', voice: '🔊 음성 만들기', tts: '🔊 글 읽기', stt: '📝 받아쓰기', listen: '👂 말 듣기', vnote: '🎙 음성 메모', research: '📊 리서치', 'relay-ai': '📝 릴레이 글', step: '🪜 단계 비서', plan: '🧳 여행 준비', day: '📅 하루 계획', doc: '📄 문서 만들기', podoya: '🤖 포도야 비서', abroad: '🧳 여행비서', kortrip: '🛬 Visit Korea', world: '🌏 세계 화면', 'world-friend': '💌 World Friend', pal: '🤝 포도야 친구', claim: '📮 환불 편지', haggle: '💬 흥정 비서', lens: '📷 렌즈', 'lens:video': '🎬 렌즈 설명 영상', 'lens-snap': '📷 사진으로 묻기', 'lens-ask': '📷 렌즈 질문', news: '📰 뉴스 요약', naver: '📝 후기 요약', 'yt-top': '🎵 음악 찾기', 'pa-route': '🗂 AI에게 시키기', trip: '🧳 여행 AI 일정', apps: '📱 실용앱 AI', tg: '📨 텔레그램 대화', hub: '🔗 커넥션 허브', chatroom: '💬 채팅방 AI' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function won(n) { return Math.round(+n || 0).toLocaleString('ko-KR') + '원'; }
  function num(n) { return (Math.round((+n || 0) * 10) / 10).toLocaleString('ko-KR'); }
  function cc(c) { if (c === 'ZZ') return '🏳️ 모르는 곳'; var n = c; try { n = (DN && DN.of(c)) || c; } catch (e) {} return String.fromCodePoint(0x1F1E6 + c.charCodeAt(0) - 65, 0x1F1E6 + c.charCodeAt(1) - 65) + ' ' + n; }
  function call(b) { return O.token().then(function (t) { return fetch('/api/cost-guard', { method: b ? 'POST' : 'GET', cache: 'no-store', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: b ? JSON.stringify(b) : undefined }); }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.error) throw { m: j.need ? '인증번호를 넣은 지 12시간이 지났어요. 화면을 닫았다가 다시 열어 주세요.' : j.error || '잘 되지 않았어요. 다시 눌러 주세요.' }; return j; }); }); }
  function bar(name, v, lim, stop) {
    var p = lim ? v / lim * 100 : 0, c = p >= 100 ? '#b42318' : p >= 80 ? '#9a5b00' : '#5b3df5';
    return '<div style="padding:11px 0;border-top:1px solid #ECE6F8"><div style="display:flex;flex-wrap:wrap;gap:2px 10px;align-items:baseline"><b style="flex:1;min-width:110px;font-size:15px">' + name + '</b><span style="font-size:14px">' + won(v) + ' / ' + won(lim) + ' <b style="color:' + c + '">' + Math.floor(p) + '%</b></span></div>' +
      '<div style="height:8px;margin-top:7px;border-radius:99px;background:#ECE6F8;overflow:hidden" aria-hidden="true"><i style="display:block;height:100%;width:' + Math.min(100, p) + '%;background:' + c + '"></i></div>' + (stop ? '<small style="display:block;margin-top:6px;color:#b42318;font-weight:700">' + stop + '</small>' : '') + '</div>';
  }
  function list(L, f) { return L && L.length ? L.map(function (x) { return '<div style="display:flex;gap:10px;padding:9px 0;border-top:1px solid #ECE6F8;font-size:14px"><span style="flex:1;min-width:0;overflow-wrap:anywhere">' + esc(f(x.k)) + '<small style="display:block;color:#61587f">' + num(x.n) + '번</small></span><b style="white-space:nowrap">' + won(x.won) + '</b></div>'; }).join('') : '<p class="note">아직 없어요.</p>'; }
  function inp(k, n, v) { return '<label style="display:block;margin-top:10px;font-size:14px;font-weight:700">' + n + ' (원)<input inputmode="numeric" data-k="' + k + '" value="' + (+v).toLocaleString('ko-KR') + '" style="display:block;width:100%;min-height:46px;margin-top:4px;padding:0 12px;border:1px solid #c9bff0;border-radius:12px;background:#fff;font-size:16px"></label>'; }
  function draw(msg) {
    if (!S.ready) { EL.innerHTML = '<p class="note">⚠️ <b>아직 준비 전이에요.</b> Supabase → SQL Editor에서 <b>sql/v926_cost.sql</b>을 한 번 실행해 주세요.</p>'; return; }
    var c = S.conf, t = S.state || {}, bo = c.boost_day === S.d, x = bo ? 2 : 1, cr = S.credits, D = S[PER] || {}, C = S['cc_' + PER], F = S['ft_' + PER], kr = (S.cc_day || []).filter(function (r) { return r.k === 'KR'; })[0], over = (S.cc_day || []).filter(function (r) { return r.k !== 'KR' && r.won >= c.day_each * x * .5; });
    EL.innerHTML = '<p class="note">💡 각 회사 가격표로 계산한 <b>예상</b> 금액이에요. 실제 청구서와 조금 달라요. 가격표에 없는 기능은 받은 크레딧만큼(1개 ' + S.credit + '원) 든다고 넉넉히 계산해요.</p>' +
      '<h3 style="margin:18px 0 4px;font-size:16px">한도</h3>' + (bo ? '<p class="note">⬆️ 오늘은 하루 한도를 2배로 늘려 두었어요. 밤 12시에 원래대로 돌아가요.</p>' : '') +
      bar('전체 오늘', S.day.won, c.day_all * x, t.day ? '🛑 AI 기능이 모두 쉬고 있어요 · 밤 12시에 다시 열려요' : '') +
      bar('전체 이번 달', S.month.won, c.month_all, t.month ? '🛑 AI 기능이 모두 쉬고 있어요 · 다음 달 1일에 다시 열려요' : '') +
      bar(cc('KR') + ' 오늘', kr ? kr.won : 0, c.day_kr * x, (t.cc || []).indexOf('KR') >= 0 ? '⏸ 영상 · 3D · 앱 만들기 · 음악만 쉬고 있어요' : '') +
      over.map(function (r) { return bar(cc(r.k) + ' 오늘', r.won, c.day_each * x, (t.cc || []).indexOf(r.k) >= 0 ? '⏸ 영상 · 3D · 앱 만들기 · 음악만 쉬고 있어요' : ''); }).join('') +
      '<button type="button" class="btn' + (bo ? ' s' : '') + '" data-boost style="width:100%;min-height:48px;margin-top:12px">' + (bo ? '↩️ 원래 한도로 되돌리기' : '⬆️ 오늘만 하루 한도 2배로 늘리기') + '</button>' +
      '<details style="border-top:1px solid #ECE6F8;margin-top:14px;padding:12px 0"><summary style="cursor:pointer;font-weight:800;font-size:16px;min-height:30px">✏️ 한도 숫자 바꾸기</summary>' + inp('day_all', '전체 하루', c.day_all) + inp('day_kr', '한국 하루', c.day_kr) + inp('day_each', '다른 나라 하나당 하루', c.day_each) + inp('month_all', '전체 한 달', c.month_all) + '<button type="button" class="btn" data-save style="width:100%;min-height:48px;margin-top:12px">저장</button></details>' +
      '<p data-msg role="status" style="margin:10px 0 0;font-size:14px;font-weight:700"></p>' +
      '<h3 style="margin:18px 0 8px;font-size:16px">쓴 곳</h3><div style="display:flex;gap:8px"><button type="button" class="btn s" data-per="day" aria-pressed="' + (PER === 'day') + '">오늘</button><button type="button" class="btn s" data-per="month" aria-pressed="' + (PER === 'month') + '">이번 달</button></div>' +
      '<p class="note">예상 원가 <b>' + won(D.won) + '</b> · ' + num(D.n) + '번' + (cr ? '<br>회원이 쓴 크레딧 <b>' + num(cr[PER]) + '개</b> (1개 ' + S.credit + '원으로 치면 ' + won(cr[PER] * S.credit) + ') · 무료 크레딧도 들어 있어요' : '') + '</p>' +
      '<h4 style="margin:14px 0 2px;font-size:15px">나라별</h4>' + list(C, cc) + '<h4 style="margin:18px 0 2px;font-size:15px">기능별</h4>' + list(F, function (k) { return NAME[k] || k; }) +
      '<details style="border-top:1px solid #ECE6F8;margin-top:14px;padding:12px 0"><summary style="cursor:pointer;font-weight:800;font-size:16px;min-height:30px">📅 최근 14일</summary>' + list((S.days || []).map(function (r) { return { k: r.day, n: r.n, won: r.won }; }), function (k) { return k; }) + '</details>';
    [].forEach.call(EL.querySelectorAll('[data-per]'), function (b) { if (b.getAttribute('data-per') === PER) { b.style.background = '#5b3df5'; b.style.color = '#fff'; } b.onclick = function () { PER = b.getAttribute('data-per'); draw(); }; });
    var M = EL.querySelector('[data-msg]'); function say(m, bad) { M.style.color = bad ? '#b42318' : '#0b6e4b'; M.textContent = m; } if (msg) say(msg);
    function send(b, btn, done) { btn.disabled = true; say('저장하는 중…'); call(b).then(function (j) { S = j; draw(done); if (O.changed) O.changed(S); }, function (e) { btn.disabled = false; say((e && e.m) || '잘 되지 않았어요. 다시 눌러 주세요.', true); }); }
    EL.querySelector('[data-boost]').onclick = function () { send({ op: 'boost', on: !bo }, this, bo ? '원래 한도로 돌렸어요.' : '오늘만 2배로 늘렸어요. 1분 안에 적용돼요.'); };
    EL.querySelector('[data-save]').onclick = function () {
      var b = { op: 'conf' }, bad = false; [].forEach.call(EL.querySelectorAll('[data-k]'), function (i) { var v = +i.value.replace(/[,\s원]/g, ''); if (!(v >= 1000 && v <= 1e8 && v === Math.floor(v))) bad = true; b[i.getAttribute('data-k')] = v; });
      if (bad) return say('한도는 1,000원부터 1억 원까지 숫자로 적어 주세요.', true); send(b, this, '저장했어요. 1분 안에 적용돼요.');
    };
  }
  window.cfCost = { mount: function (el, o) { EL = el; O = o; el.innerHTML = '<p class="note">불러오는 중…</p>'; return call().then(function (j) { S = j; draw(); return j; }, function (e) { el.innerHTML = '<p class="note">' + esc((e && e.m) || '불러오지 못했어요.') + '</p>'; return null; }); } };
})();
