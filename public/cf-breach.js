/* coverfo 🚨 인도 유출 신고 도구 (운영자만) — public/cf-breach.js (v901)
   © 2026 coverfo All Rights Reserved
   · 인도 DPDP Rules 2025 규칙 7: 이용자와 위원회에 지체 없이 알리고, 알게 된 때부터 72시간 안에 위원회에 자세한 보고서
   · 하는 일: 72시간 시계 · 글 3가지(이용자 안내문 영어·힌디어·한국어 / 위원회 첫 신고문 / 위원회 자세한 보고서)를 만들어 줌
   · v901 이용자 안내문은 단추를 누르면 로그인한 인도 이용자 화면에 띄움 (functions/api/india.js) · 몇 명이 읽었는지 보임
   · 하지 않는 일: 신고문을 대신 내지 않음. 이메일을 보내지 않음. 고르지 않은 것은 지어내지 않고 [TO BE CONFIRMED] 로 둠
   · 적은 것은 이 폰(브라우저)에만 저장. 이용자 이름·이메일은 적지 않음
   불러오는 곳: 개인정보 보호 센터의 운영자 칸 (서버가 운영자로 확인했을 때만) */
(function () {
  'use strict';
  if (window.cfBreach) return;
  var KEY = 'cf_breach_draft', TBC = '[TO BE CONFIRMED]', S = {}, TAB = 'user', LG = 'en', T = 0, O = {};
  function load() { try { S = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { S = {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  /* [값, 한국어, 영어, 힌디어] */
  var NAT = [['access', '허락 없이 들어와서 봄', 'unauthorised access to personal data', 'व्यक्तिगत डेटा तक अनधिकृत पहुँच'], ['leak', '밖으로 새어 나감', 'unauthorised disclosure of personal data', 'व्यक्तिगत डेटा का अनधिकृत प्रकटीकरण'], ['alter', '바뀌거나 망가짐', 'unauthorised alteration of personal data', 'व्यक्तिगत डेटा में अनधिकृत बदलाव'], ['loss', '없어지거나 쓸 수 없게 됨', 'loss of, or loss of access to, personal data', 'व्यक्तिगत डेटा का नष्ट होना या उस तक पहुँच न रहना']];
  /* 뒤의 세 칸: 생길 수 있는 피해 */
  var KIN = [
    ['acc', '이메일·이름', 'e-mail address and name', 'ई-मेल पता और नाम', '속이는 메일이나 연락을 받을 수 있음', 'you may receive phishing or scam messages', 'आपको धोखाधड़ी वाले संदेश मिल सकते हैं'],
    ['log', '접속 기록 (IP·브라우저·시각)', 'access records (IP address, browser type, time)', 'एक्सेस रिकॉर्ड (IP पता, ब्राउज़र का प्रकार, समय)', '언제 어디쯤에서 접속했는지 알려질 수 있음', 'others may learn when and roughly from where you connected', 'दूसरों को पता चल सकता है कि आप कब और लगभग कहाँ से जुड़े थे'],
    ['msg', '방에서 보낸 글·사진', 'messages and photos sent in rooms', 'रूम में भेजे गए संदेश और फ़ोटो', '보낸 글과 사진을 다른 사람이 볼 수 있음', 'others may see messages and photos you sent', 'दूसरे लोग आपके भेजे संदेश और फ़ोटो देख सकते हैं'],
    ['pay', '주문·크레딧 기록, 카드 회사와 끝자리', 'order and credit records, card company name and last digits', 'ऑर्डर और क्रेडिट का रिकॉर्ड, कार्ड कंपनी का नाम और अंतिम अंक', '결제를 핑계로 속이는 연락을 받을 수 있음', 'you may receive scam messages about payments', 'आपको भुगतान के नाम पर धोखाधड़ी वाले संदेश मिल सकते हैं'],
    ['use', '켜 둔 기능의 내용 (알림·택배·발자취 등)', 'content of features you turned on (reminders, parcels, activity history and similar)', 'आपकी चालू की हुई सुविधाओं की सामग्री (रिमाइंडर, पार्सल, गतिविधि का इतिहास आदि)', '생활 일정이나 활동이 알려질 수 있음', 'others may learn about your schedule or activities', 'दूसरों को आपकी दिनचर्या या गतिविधियों का पता चल सकता है'],
    ['key', '로그인 열쇠', 'sign-in tokens', 'साइन-इन टोकन', '다른 사람이 내 계정으로 들어올 수 있음', 'someone else may be able to use your account', 'कोई और आपके खाते का उपयोग कर सकता है']];
  var MEA = [['block', '들어온 길을 막음', 'the access route has been blocked', 'पहुँच का रास्ता बंद कर दिया गया है'], ['keys', '서버 열쇠를 바꿈', 'server keys have been replaced', 'सर्वर की कुंजियाँ बदल दी गई हैं'], ['out', '모두 로그아웃시킴', 'all users have been signed out', 'सभी उपयोगकर्ताओं को साइन आउट कर दिया गया है'], ['fix', '원인을 고침', 'the cause has been fixed', 'कारण ठीक कर दिया गया है'], ['stop', '문제가 된 기능을 멈춤', 'the affected feature has been suspended', 'प्रभावित सुविधा रोक दी गई है'], ['inv', '조사하는 중', 'an investigation is under way', 'जाँच चल रही है']];
  function pick(L, v) { return L.filter(function (x) { return v && v.indexOf(x[0]) >= 0; }); }
  function when(v, lang) {
    if (!v) return TBC; var d = new Date(v); if (isNaN(d)) return TBC;
    var o = { dateStyle: 'long', timeStyle: 'short' }, z = lang === 'ko' ? 'Asia/Seoul' : 'Asia/Kolkata';
    try { return new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : lang === 'ko' ? 'ko-KR' : 'en-GB', Object.assign({ timeZone: z }, o)).format(d) + (lang === 'ko' ? ' (한국 시각)' : ' IST'); } catch (e) { return d.toISOString(); }
  }
  function join(L, i, s) { return L.length ? L.map(function (x) { return x[i]; }).join(s || ', ') : TBC; }
  function dots(L, i) { return L.length ? L.map(function (x) { return '- ' + x[i]; }).join('\n') : '- ' + TBC; }
  function user(l) {
    var n = pick(NAT, S.nat), k = pick(KIN, S.kin), m = pick(MEA, S.mea), c = S.contact || TBC, i = { ko: 1, en: 2, hi: 3 }[l], h = { ko: 4, en: 5, hi: 6 }[l], hasKey = k.some(function (x) { return x[0] === 'key'; });
    if (l === 'ko') return '[coverfo] 개인정보 유출 안내\n\n무슨 일이 있었나요\n- 내용: ' + join(n, i) + '\n- 일어난 때: ' + when(S.occ, l) + '\n- 알게 된 때: ' + when(S.know, l) + '\n- 해당하는 정보: ' + join(k, i) + '\n\n생길 수 있는 피해\n' + dots(k, h) + '\n\n회사가 한 일\n' + dots(m, i) + '\n\n이렇게 해 주세요\n- coverfo를 사칭한 메일이나 연락의 링크를 누르지 마세요. coverfo는 비밀번호나 인증번호를 묻지 않아요\n' + (hasKey ? '- 로그아웃한 뒤 다시 로그인하세요\n' : '') + '- 로그인에 쓰는 이메일 계정의 비밀번호를 바꾸고 2단계 인증을 켜세요\n\n문의: ' + c;
    if (l === 'hi') return '[coverfo] व्यक्तिगत डेटा उल्लंघन की सूचना\n\nक्या हुआ\n- घटना: ' + join(n, i) + '\n- कब हुआ: ' + when(S.occ, l) + '\n- हमें कब पता चला: ' + when(S.know, l) + '\n- प्रभावित डेटा: ' + join(k, i) + '\n\nसंभावित असर\n' + dots(k, h) + '\n\nहमने क्या किया\n' + dots(m, i) + '\n\nआप क्या करें\n- coverfo के नाम से आए संदेशों के लिंक न खोलें। coverfo कभी पासवर्ड या सत्यापन कोड नहीं माँगता\n' + (hasKey ? '- साइन आउट करके फिर से साइन इन करें\n' : '') + '- साइन इन के लिए इस्तेमाल होने वाले ई-मेल खाते का पासवर्ड बदलें और दो-चरणीय सत्यापन चालू करें\n\nसंपर्क: ' + c;
    return '[coverfo] Notice of a personal data breach\n\nWhat happened\n- Nature: ' + join(n, i) + '\n- When it happened: ' + when(S.occ, l) + '\n- When we became aware: ' + when(S.know, l) + '\n- Personal data involved: ' + join(k, i) + '\n\nWhat this may mean for you\n' + dots(k, h) + '\n\nWhat we have done\n' + dots(m, i) + '\n\nWhat you can do\n- Do not open links in messages that claim to be from coverfo. We never ask for a password or a verification code\n' + (hasKey ? '- Sign out and sign in again\n' : '') + '- Change the password of the e-mail account you use to sign in, and turn on two-step verification\n\nContact: ' + c;
  }
  function head(t) { return 'To: Data Protection Board of India\nSubject: ' + t + '\n\nData Fiduciary: Coverfo (coverfo.com), Republic of Korea\nContact: ' + (S.contact || TBC) + '\n\n'; }
  function desc() { var k = pick(KIN, S.kin); return 'Description of the breach\n- Nature: ' + join(pick(NAT, S.nat), 2) + '\n- Extent: ' + (S.num !== '' && S.num != null ? S.num + ' Data Principal(s) in India affected' : 'number of affected Data Principals ' + TBC) + '; personal data involved: ' + join(k, 2) + '\n- Timing: occurred ' + when(S.occ, 'en') + '; we became aware ' + when(S.know, 'en') + '\n- Location: ' + (S.place || TBC) + '\n- Likely impact: ' + (k.length ? k.map(function (x) { return x[5].replace(/^you may/, 'affected users may').replace(/\byour\b/g, 'their').replace(/\byou\b/g, 'they'); }).join('; ') : TBC); }
  function first() { return head('Intimation of a personal data breach (section 8(6), DPDP Act 2023; Rule 7(2)(a), DPDP Rules 2025)') + desc() + '\n\nThis is based on what we know now. A detailed report will follow within 72 hours of our becoming aware of the breach.'; }
  function full() {
    return head('Detailed report on a personal data breach (Rule 7(2)(b), DPDP Rules 2025)') + '1. Updated description\n' + desc() + '\n\n2. Events, circumstances and reasons leading to the breach\n' + (S.why || TBC) + '\n\n3. Measures implemented or proposed to mitigate risk\n' + dots(pick(MEA, S.mea), 2) +
      '\n\n4. Findings regarding the person who caused the breach\n' + (S.who || TBC) + '\n\n5. Remedial measures to prevent recurrence\n' + (S.prev || TBC) + '\n\n6. Report on intimations given to affected Data Principals\n' + (S.told || TBC);
  }
  function text() { return TAB === 'user' ? user(LG) : TAB === 'first' ? first() : full(); }
  function clock() {
    if (!S.know) return '알게 된 시각을 넣으면 72시간 시계가 움직여요.';
    var e = new Date(S.know).getTime() + 72 * 36e5, n = e - Date.now(), a = Math.abs(n), h = Math.floor(a / 36e5), m = Math.floor(a % 36e5 / 6e4);
    return (n > 0 ? '⏱ 자세한 보고서까지 <b>' + h + '시간 ' + m + '분</b> 남았어요' : '⚠️ <b>72시간이 ' + h + '시간 ' + m + '분 지났어요</b> · 바로 내고, 늦은 까닭을 함께 적어 주세요') + '<br><small>마감 ' + esc(when(e, 'ko')) + '</small>';
  }
  function draw(el) {
    var I = 'width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #ddd6f3;border-radius:12px;font:inherit;font-size:14px;margin-top:4px;background:#fff', B = 'display:block;margin-top:12px;font-weight:700;font-size:14px';
    function inp(k, t, ph, ty) { return '<label style="' + B + '">' + t + '<input data-b="' + k + '" type="' + (ty || 'text') + '"' + (ty === 'number' ? ' min="0" inputmode="numeric"' : '') + ' value="' + esc(S[k] == null ? '' : S[k]) + '" placeholder="' + esc(ph || '') + '" style="' + I + '"></label>'; }
    function area(k, t, ph) { return '<label style="' + B + '">' + t + '<textarea data-b="' + k + '" rows="2" placeholder="' + esc(ph) + '" style="' + I + '">' + esc(S[k] || '') + '</textarea></label>'; }
    function chk(k, t, L) { return '<div style="' + B + '" role="group" aria-label="' + t + '">' + t + L.map(function (x) { return '<label style="display:flex;gap:9px;align-items:center;font-weight:500;padding:6px 0"><input type="checkbox" data-c="' + k + '" value="' + x[0] + '"' + ((S[k] || []).indexOf(x[0]) >= 0 ? ' checked' : '') + ' style="width:20px;height:20px;flex:none;accent-color:#5b3df5"><span>' + x[1] + '</span></label>'; }).join('') + '</div>'; }
    el.innerHTML = '<ol style="margin:6px 0 0;padding-left:18px;font-size:13.5px;line-height:1.6"><li>아래를 채우면 글 3가지가 만들어져요</li><li><b>바로</b>: 이용자 안내문을 화면에 띄우고, 위원회에 첫 신고문을 내요</li><li><b>72시간 안</b>: 위원회에 자세한 보고서를 내요</li></ol>' +
      '<p class="note">위원회에 내는 것은 직접 하셔야 해요. 위원회: <a href="https://dpbi.gov.in" target="_blank" rel="noopener">dpbi.gov.in</a> · 이 의무는 2027년 5월 13일부터예요. 한국 이용자도 해당하면 한국 신고(72시간)를 따로 해야 해요.</p>' +
      '<div class="note" data-clock role="status"></div>' + inp('know', '알게 된 시각', '', 'datetime-local') + inp('occ', '일어난 시각 (모르면 비워 두기)', '', 'datetime-local') + chk('nat', '무슨 일', NAT) + chk('kin', '새어 나간 정보', KIN) +
      inp('num', '영향받은 인도 이용자 수', '예: 12', 'number') + inp('place', '어디에서 (영어)', '예: account database, Seoul') + chk('mea', '한 일', MEA) + inp('contact', '문의받을 이름과 연락처', '이용자와 위원회에 보여요') +
      '<details style="margin-top:12px"><summary style="cursor:pointer;font-weight:700">자세한 보고서에만 들어가는 것 (영어)</summary>' + area('why', '왜 생겼나', 'What led to the breach') + area('who', '누가 했는지 알아낸 것', 'Any findings, or: not identified yet') + area('prev', '다시 생기지 않게 한 일', 'Steps to prevent recurrence') + area('told', '이용자에게 언제 어떻게 몇 명에게 알렸나', 'e.g. 12 users notified by e-mail on ...') + '</details>' +
      '<div class="bar" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:16px" role="group" aria-label="글 고르기">' + [['user', '이용자 안내문'], ['first', '위원회 첫 신고문'], ['full', '자세한 보고서']].map(function (t) { return '<button type="button" class="btn s" data-t="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div data-lg style="display:flex;gap:6px;margin-top:8px">' + [['en', 'English'], ['hi', 'हिन्दी'], ['ko', '한국어']].map(function (t) { return '<button type="button" class="btn s" data-l="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<pre data-out data-cf-noui style="white-space:pre-wrap;overflow-wrap:anywhere;margin:10px 0 0;padding:14px;border:1px solid #ddd6f3;border-radius:14px;background:#fff;font:13.5px/1.6 system-ui,sans-serif"></pre><p class="note" data-left></p>' +
      '<div class="bar" style="display:flex;gap:6px;margin-top:8px"><button type="button" class="btn" data-copy>📋 이 글 복사</button><button type="button" class="btn r" data-clear>모두 지우기</button></div><div data-send style="margin-top:16px;padding-top:14px;border-top:1px solid #eee"></div>';
    function q(s) { return el.querySelector(s); }
    function out() {
      var t = text(), n = t.split(TBC).length - 1; q('[data-out]').textContent = t; q('[data-lg]').style.display = TAB === 'user' ? 'flex' : 'none';
      q('[data-left]').textContent = n ? '아직 확인 안 된 곳이 ' + n + '군데 있어요. [TO BE CONFIRMED] 로 표시했어요.' : '빈 곳이 없어요. 내용이 사실과 같은지 한 번 더 읽어 주세요.'; if (S.occ && S.know && new Date(S.occ) > new Date(S.know)) q('[data-left]').textContent += ' ⚠️ 일어난 시각이 알게 된 시각보다 늦어요.'; q('[data-clock]').innerHTML = clock();
      [].forEach.call(el.querySelectorAll('[data-t],[data-l]'), function (b) { var on = b.getAttribute('data-t') === TAB || b.getAttribute('data-l') === LG; b.setAttribute('aria-pressed', on); b.style.cssText = on ? 'background:#5b3df5;color:#fff' : ''; });
    }
    /* v901 이용자 화면에 띄우기 */
    function api(b) { return fetch('/api/india', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (O.token || '') }, body: JSON.stringify(b) }).then(function (r) { return r.json(); })['catch'](function () { return {}; }); }
    function send() {
      var h = O.hold || {}, x = h.breach, d = q('[data-send]');
      d.innerHTML = '<b>📢 인도 이용자 화면에 띄우기</b>' + (+h.v >= 901 ? x ? '<p class="note" role="status">✅ <b>띄우고 있어요</b> · ' + esc(when(x.at, 'ko')) + '부터<br>인도에서 가입한 사람 ' + (+x.target || 0) + '명 · 읽은 사람 ' + (+x.seen || 0) + '명 (인도에서 접속한 다른 분도 포함)</p><button type="button" class="btn r" data-off>그만 띄우기</button>' : '<p class="note">로그인한 인도 이용자가 coverfo를 열면 안내문이 나오고, 읽었다고 누르면 다시 나오지 않아요. coverfo를 열지 않는 분은 볼 수 없으니, 그분들에게는 이메일로도 알려 주세요.</p><button type="button" class="btn" data-on>📢 화면에 띄우기</button>' : '<p class="note">⚠️ Supabase에서 <b>sql/v901_india_more.sql</b> 을 먼저 실행해 주세요.</p>') + '<p class="note" data-say role="alert" hidden></p>';
    }
    function say(t) { var n = q('[data-say]'); n.hidden = false; n.textContent = t; }
    send();
    el.oninput = function (e) {
      var k = e.target.getAttribute('data-b'), c = e.target.getAttribute('data-c');
      if (k) S[k] = e.target.value; else if (c) S[c] = [].slice.call(el.querySelectorAll('[data-c="' + c + '"]:checked')).map(function (x) { return x.value; }); else return;
      save(); out();
    };
    el.onclick = function (e) {
      var b = e.target.closest ? e.target.closest('button') : null; if (!b) return;
      if (b.hasAttribute('data-t')) { TAB = b.getAttribute('data-t'); out(); } else if (b.hasAttribute('data-l')) { LG = b.getAttribute('data-l'); out(); }
      else if (b.hasAttribute('data-copy')) { var ok = function () { b.textContent = '✓ 복사했어요'; setTimeout(function () { b.textContent = '📋 이 글 복사'; }, 1800); }, no = function () { var r = document.createRange(); r.selectNodeContents(q('[data-out]')); var s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = '글을 골라 두었어요. 길게 눌러 복사하세요'; }; try { navigator.clipboard.writeText(text()).then(ok, no); } catch (x) { no(); } }
      else if (b.hasAttribute('data-on')) {
        var body = { en: user('en'), hi: user('hi'), ko: user('ko') }; if (body.en.indexOf(TBC) >= 0) { TAB = 'user'; out(); return say('안내문에 아직 확인 안 된 곳이 있어요. 채운 뒤 다시 눌러 주세요.'); }
        if (!confirm('인도 이용자 화면에 유출 안내문을 띄울까요? 실제 유출이 있을 때만 눌러 주세요.')) return;
        b.disabled = true; api({ op: 'breach_on', body: body }).then(function (j) { if (!j.ok) { b.disabled = false; return say('띄우지 못했어요. 잠시 뒤 다시 눌러 주세요.'); } O.hold.breach = { id: j.id, at: new Date().toISOString(), target: O.hold.users, seen: 0 }; send(); });
      } else if (b.hasAttribute('data-off')) { if (!confirm('안내문을 그만 띄울까요?')) return; b.disabled = true; api({ op: 'breach_off' }).then(function (j) { if (!j.ok) { b.disabled = false; return say('멈추지 못했어요. 잠시 뒤 다시 눌러 주세요.'); } O.hold.breach = null; send(); }); }
      else if (b.hasAttribute('data-clear') && confirm('적은 것을 모두 지울까요?')) { S = {}; save(); draw(el); }
    };
    out(); clearInterval(T); T = setInterval(function () { if (!document.contains(el)) return clearInterval(T); q('[data-clock]').innerHTML = clock(); }, 30000);
  }
  window.cfBreach = { mount: function (el, o) { O = o || {}; O.hold = O.hold || {}; load(); draw(el); } };
})();
