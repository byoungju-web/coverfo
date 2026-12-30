/* coverfo 📝 한국 신고 도우미 (운영자만) — public/cf-breach-kr.js (v906)
   © 2026 coverfo All Rights Reserved
   · 정보통신망법 제48조의3: 침해사고(해킹 등)를 안 때부터 24시간 안에 KISA 신고 (발생 일시·원인·피해내용 / 대응 현황 / 담당·연락처)
   · 개인정보 보호법 제34조: 유출을 안 때부터 72시간 안에 이용자에게 알림 · 1천 명 이상, 민감·고유식별정보, 외부 불법 접근 중 하나면 신고도
   · 하는 일: 시계 두 개 · 신고 대상인지 가려 보기 · 글 3가지 초안. 대신 신고하거나 메일을 보내지 않음
   · 모르는 것은 지어내지 않고 [확인 중] 으로 둠. 적은 것은 이 브라우저에만 저장 (이용자 이름·이메일은 적지 않음)
   불러오는 곳: cf-guard.js */
(function () {
  'use strict';
  if (window.cfBreachKr) return;
  var KEY = 'cf_breach_kr', X = '[확인 중]', S = {}, TAB = 'user', T = 0;
  try { S = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  var HOW = [['hack', '외부에서 허락 없이 들어옴 (해킹)'], ['key', '서버 열쇠·관리 계정이 새어 나감'], ['bug', '프로그램 잘못으로 남에게 보임'], ['ddos', '접속 공격(DDoS)·악성코드'], ['err', '실수로 보내거나 올림']];
  /* 항목 · 이용자가 할 수 있는 일 */
  var KIN = [['acc', '이메일·이름', '속이는 메일이나 연락을 조심하고, 메일 속 주소를 누르지 마세요.'], ['log', '접속 기록 (IP·브라우저·시각)', '모르는 곳의 접속이 없는지 구글 계정의 보안 화면을 확인하세요.'], ['msg', '방에서 보낸 글·사진', '글과 사진에 적은 연락처나 비밀번호가 있으면 바꾸세요.'], ['pay', '주문·크레딧 기록', '모르는 결제가 있는지 카드사 앱에서 확인하세요.'], ['use', '기억·알림 등 기능에 남긴 내용', '적어 둔 비밀번호나 번호가 있으면 바꾸세요.'], ['tok', '로그인 열쇠', 'coverfo에서 로그아웃한 뒤 다시 로그인하세요.'], ['sen', '민감정보·고유식별정보 (건강, 주민번호 등)', '이상한 연락이나 명의 도용이 없는지 확인하세요.']];
  var MEA = [['block', '들어온 길을 막음'], ['keys', '서버 열쇠와 비밀번호를 바꿈'], ['out', '모든 로그인을 끊음'], ['stop', '새 가입·AI 기능을 멈춤'], ['roll', '정상이던 판으로 되돌림'], ['log', '기록을 보관하고 원인을 살피는 중']];
  function has(k, v) { return (S[k] || []).indexOf(v) >= 0; }
  function pick(L, k) { return L.filter(function (x) { return has(k, x[0]); }); }
  function list(L, i) { return L.length ? L.map(function (x) { return '- ' + x[i]; }).join('\n') : '- ' + X; }
  function dt(v) { var d = v ? new Date(v) : null; return d && !isNaN(d) ? new Intl.DateTimeFormat('ko-KR', { dateStyle: 'long', timeStyle: 'short' }).format(d) : X; }
  function val(k) { return (S[k] || '').trim() || X; }
  var attack = function () { return has('how', 'hack') || has('how', 'key') || has('how', 'ddos'); }, leak = function () { return pick(KIN, 'kin').length > 0; };
  function report() { return leak() && (has('how', 'hack') || has('how', 'key') || has('kin', 'sen') || +S.num >= 1000); }
  function text() {
    var num = S.num ? S.num + '명' : X, cause = pick(HOW, 'how').map(function (x) { return x[1]; }).join(', ') || X;
    if (TAB === 'kisa') return '[침해사고 신고]\n\n기업명: 커버포(coverfo) · coverfo.com\n담당자·연락처: ' + val('who') + '\n\n1. 사고 현황\n- 발생 일시: ' + dt(S.occ) + '\n- 알게 된 일시: ' + dt(S.know) + '\n- 원인: ' + cause + '\n- 자세한 경위: ' + val('why') + '\n- 피해 내용: ' + val('dmg') + '\n- 개인정보 유출: ' + (leak() ? '있음 또는 의심됨 (' + num + ')' : '아직 확인되지 않음') + '\n\n2. 대응 현황\n' + list(pick(MEA, 'mea'), 1) + '\n\n지금까지 아는 내용이며, 새로 확인되면 24시간 안에 추가로 신고하겠습니다.';
    if (TAB === 'pipc') return '[개인정보 유출등 신고]\n\n기관명: 커버포(coverfo)\n이용자 통지 여부: ' + (S.told ? '통지함 (' + dt(S.told) + ')' : '통지 준비 중') + '\n\n1. 유출된 항목과 규모\n' + list(pick(KIN, 'kin'), 1) + '\n- 규모: ' + num + '\n\n2. 유출된 시점과 경위\n- 시점: ' + dt(S.occ) + '\n- 알게 된 때: ' + dt(S.know) + '\n- 경위: ' + cause + ' / ' + val('why') + '\n\n3. 피해를 줄이기 위한 대책·조치와 결과\n' + list(pick(MEA, 'mea'), 1) + '\n\n4. 이용자가 할 수 있는 방법과 구제 절차\n' + list(pick(KIN, 'kin'), 2) + '\n- 피해 상담과 신고: 아래 연락처, 개인정보침해신고센터(국번 없이 118)\n\n5. 담당자·연락처: ' + val('who');
    return '[coverfo] 개인정보 유출 안내\n\n이용자님의 개인정보가 유출되었거나 유출되었을 수 있어 알려 드립니다. 불편을 드려 죄송합니다.\n\n1. 유출된 항목\n' + list(pick(KIN, 'kin'), 1) + '\n\n2. 언제, 어떻게\n- 일어난 때: ' + dt(S.occ) + '\n- 알게 된 때: ' + dt(S.know) + '\n- 경위: ' + cause + '\n\n3. 지금 하시면 좋은 일\n' + list(pick(KIN, 'kin'), 2) + '\n\n4. coverfo가 한 일과 피해 구제\n' + list(pick(MEA, 'mea'), 1) + '\n- 피해가 생기면 아래로 알려 주세요. 확인한 뒤 구제 절차를 안내해 드립니다.\n\n5. 문의\n- ' + val('who') + '\n- 개인정보침해신고센터: 국번 없이 118\n\n새로 확인되는 내용은 다시 알려 드리겠습니다.';
  }
  function clock(h, t) {
    if (!S.know) return ''; var n = new Date(S.know).getTime() + h * 36e5 - Date.now(), a = Math.abs(n), s = Math.floor(a / 36e5) + '시간 ' + Math.floor(a % 36e5 / 6e4) + '분';
    return '<div style="padding:9px 0">' + (n > 0 ? '⏱ ' + t + '까지 <b>' + s + '</b> 남았어요' : '⚠️ ' + t + ' 시간이 <b>' + s + '</b> 지났어요. 바로 하고 늦은 까닭도 적으세요') + '</div>';
  }
  function judge() {
    if (!S.know) return '알게 된 시각을 넣으면 시계가 움직여요.';
    var h = ''; if (attack()) h += clock(24, 'KISA 침해사고 신고'); if (leak()) h += clock(72, '이용자에게 알리기'); if (report()) h += clock(72, '개인정보보호위원회 또는 KISA 유출 신고');
    if (!h) h = '어떻게 일어났는지와 새어 나간 정보를 고르면 해야 할 신고가 나와요.'; else if (leak() && !report()) h += '<div>유출 신고 대상은 아닌 것으로 보여요. 애매하면 118에 물어보세요.</div>'; return h;
  }
  var I = 'width:100%;box-sizing:border-box;padding:11px 12px;border:1px solid #c9bff0;border-radius:12px;font:inherit;font-size:16px;margin-top:4px;background:#fff', B = 'display:block;margin-top:14px;font-weight:700;font-size:14.5px';
  function inp(k, t, ty, ph) { return '<label style="' + B + '">' + t + '<input data-b="' + k + '" type="' + ty + '"' + (ty === 'number' ? ' min="0" inputmode="numeric"' : '') + ' value="' + esc(S[k] || '') + '" placeholder="' + esc(ph || '') + '" style="' + I + '"></label>'; }
  function area(k, t, ph) { return '<label style="' + B + '">' + t + '<textarea data-b="' + k + '" rows="2" placeholder="' + esc(ph) + '" style="' + I + '">' + esc(S[k] || '') + '</textarea></label>'; }
  function chk(k, t, L) { return '<div role="group" aria-label="' + t + '" style="' + B + '">' + t + L.map(function (x) { return '<label style="display:flex;gap:10px;align-items:center;font-weight:500;min-height:44px"><input type="checkbox" data-c="' + k + '" value="' + x[0] + '"' + (has(k, x[0]) ? ' checked' : '') + ' style="width:22px;height:22px;accent-color:#5b3df5;flex:none">' + esc(x[1]) + '</label>'; }).join('') + '</div>'; }
  function mount(el) {
    el.innerHTML = '<p class="note">기록은 지우지 마세요. 원인을 다 몰라도 아는 만큼 먼저 신고하고 나중에 보완해요.</p>' + inp('know', '알게 된 때', 'datetime-local') + inp('occ', '일어난 때 (모르면 비워 두세요)', 'datetime-local') + chk('how', '어떻게 일어났나요', HOW) + chk('kin', '새어 나갔거나 그럴 수 있는 정보', KIN) + inp('num', '몇 명인가요', 'number') + chk('mea', '지금까지 한 일', MEA) +
      area('why', '자세한 경위', '예: 12월 30일 새벽, 모르는 곳에서 관리 계정에 들어온 기록을 발견함') + area('dmg', '피해 내용', '예: 앱이 20분 멈춤 / 아직 확인되지 않음') + inp('who', '담당자와 연락처', 'text', '이름 · 전화 · 메일') + inp('told', '이용자에게 알린 때 (알렸다면)', 'datetime-local') +
      '<div class="note" data-j role="status" style="font-size:14.5px"></div><div role="group" aria-label="글 고르기" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:14px">' + [['kisa', '① KISA 신고 (24시간)'], ['user', '② 이용자 안내'], ['pipc', '③ 유출 신고 (72시간)']].map(function (t) { return '<button type="button" class="btn s" data-t="' + t[0] + '" style="min-height:44px">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<pre data-o style="white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;font-size:14px;line-height:1.65;background:#F7F4FF;border-radius:12px;padding:12px;margin:10px 0"></pre><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn" data-copy style="min-height:44px">글 복사</button><button type="button" class="btn r" data-clear style="min-height:44px">적은 것 지우기</button></div>' +
      '<p class="note">신고하는 곳<br>① 침해사고: <a href="https://www.boho.or.kr" target="_blank" rel="noopener">KISA 보호나라 ↗</a> 또는 전화 <a href="tel:118">118</a><br>③ 유출 신고: <a href="https://www.privacy.go.kr" target="_blank" rel="noopener">개인정보 포털 ↗</a><br><br>여기서 신고가 되지는 않아요. 글을 복사해서 위 사이트에 직접 넣어 주세요. 법률 상담을 대신하지 않아요.</p>';
    function paint() { el.querySelector('[data-o]').textContent = text(); el.querySelector('[data-j]').innerHTML = judge(); [].forEach.call(el.querySelectorAll('[data-t]'), function (b) { var on = b.getAttribute('data-t') === TAB; b.setAttribute('aria-pressed', on); b.style.background = on ? '#5b3df5' : ''; b.style.color = on ? '#fff' : ''; }); }
    [].forEach.call(el.querySelectorAll('[data-b]'), function (i) { i.oninput = function () { S[i.getAttribute('data-b')] = i.value; save(); paint(); }; });
    [].forEach.call(el.querySelectorAll('[data-c]'), function (i) { i.onchange = function () { var k = i.getAttribute('data-c'), a = (S[k] || []).filter(function (v) { return v !== i.value; }); if (i.checked) a.push(i.value); S[k] = a; save(); paint(); }; });
    [].forEach.call(el.querySelectorAll('[data-t]'), function (b) { b.onclick = function () { TAB = b.getAttribute('data-t'); paint(); }; });
    el.querySelector('[data-copy]').onclick = function () { var b = this, ok = function () { b.textContent = '✓ 복사했어요'; setTimeout(function () { b.textContent = '글 복사'; }, 2000); }, no = function () { var r = document.createRange(); r.selectNodeContents(el.querySelector('[data-o]')); var s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = '글을 길게 눌러 복사하세요'; }; try { navigator.clipboard.writeText(text()).then(ok, no); } catch (e) { no(); } };
    el.querySelector('[data-clear]').onclick = function () { if (!confirm('적은 내용을 모두 지울까요?')) return; S = {}; save(); mount(el); };
    clearInterval(T); T = setInterval(function () { if (!el.isConnected) return clearInterval(T); el.querySelector('[data-j]').innerHTML = judge(); }, 30000); paint();
  }
  window.cfBreachKr = { mount: mount };
})();
