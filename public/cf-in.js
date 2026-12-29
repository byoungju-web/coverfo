/* coverfo 🇮🇳 인도 이용자에게 따로 드리는 고지문 — public/cf-in.js (v899)
   © 2026 coverfo All Rights Reserved
   · 이 글만 읽어도 알 수 있게: 받는 정보와 목적 · 가는 곳 · 보관 · 철회 · 권리 · 불만과 위원회 (영어 · हिन्दी · 한국어)
   · 쓰는 곳: 로그인 전 동의 창과 한 번 안내(cf-consent.js 가 인도에서만 불러옴) · /india/ 화면
   · 글을 바꾸면 VER 과 cf-consent.js 의 INV, functions/api/geo-policy.js 의 IN_VER 을 같이 올림
   · 힌디어는 원어민·법률 전문가 확인 전 */
(function () {
  'use strict';
  if (window.cfIn) return;
  var VER = '2026-12-29', BOARD = 'https://dpbi.gov.in';
  var PC = '<a href="/privacy-center/" target="_blank" rel="noopener">', PP = '<a href="/privacy" target="_blank" rel="noopener">', TT = '<a href="/terms" target="_blank" rel="noopener">', DB = '<a href="' + BOARD + '" target="_blank" rel="noopener">', Z = '</a>';
  var L = {
    en: {
      name: 'English', title: 'Privacy notice for users in India',
      lead: 'coverfo is run by Coverfo (Republic of Korea), which is responsible for your personal data. You must be 18 or older.',
      s: [
        ['What we collect and why', [
          ['Account', 'e-mail address and name — to sign you in and keep your account'],
          ['Access record', 'account number, IP address, browser type and time — for security and to meet Korean law'],
          ['What you type, say or upload', 'text, voice and photos — sent to AI and search companies only to answer you. Chats with the AI stay on your device'],
          ['Location', 'only if you allow it — to find nearby places and weather. We do not store the coordinates, only when and in which feature location was used'],
          ['Credits and payments', 'orders and credit records. If you turn on automatic top-up, also the card company name and last digits. We never store the full card number'],
          ['Features you turn on', 'for example reminders, parcel tracking, activity history, voice notes or a Telegram link — only to run that feature'],
          ['Consent record', 'what you agreed to, when, in which country and which version']
        ]],
        ['Where it goes', [
          ['Republic of Korea', 'our company and the account database (Seoul)'],
          ['United States and other countries', 'web hosting, AI and search companies. The full list is in Section 3 of the ' + PP + 'Privacy Policy' + Z + ' (in Korean)'],
          ['Never', 'we do not sell your data or use it for targeted advertising']
        ]],
        ['How long we keep it', [
          ['Account', 'until you delete your account. Database backups are erased within 7 days after that'],
          ['Access record', 'about 3 months, even if you delete your account'],
          ['Payment record', '5 years, as Korean law requires'],
          ['Location-use record', '1 year, or until you withdraw consent'],
          ['From 13 May 2027', 'rules in India may require us to keep some data for one year. We will update this notice before that changes']
        ]],
        ['Not available in India', [
          ['', 'Boards, live rooms, friend rooms and chat between users, and the 🧠 memory feature, are switched off while you are in India']
        ]],
        ['Your choices and rights', [
          ['Withdraw consent', 'in the ' + PC + 'Privacy Center' + Z + ' you can switch off microphone and location at any time. To withdraw consent for your account data, delete your account there. Earlier processing stays lawful'],
          ['See and download', PC + 'Privacy Center' + Z + ' → 📥 Download my data'],
          ['Correct or erase', 'edit or delete saved items in each feature, or delete your account'],
          ['Complain to us', 'contact the privacy officer in Section 9 of the ' + PP + 'Privacy Policy' + Z + '. We reply within 10 days'],
          ['Complain to the Board', 'if you are not satisfied, you may complain to the ' + DB + 'Data Protection Board of India' + Z + '. These rights and the complaint procedure take effect on 13 May 2027']
        ]]
      ],
      ask: 'Please tick each box to agree', c: ['I am 18 or older', 'I agree to the ' + TT + 'Terms of Use' + Z + ' (in Korean)', 'I agree that coverfo processes my account data and access record to provide the service', 'I agree that my data is sent to Korea, the United States and the other countries described above'],
      no: 'Not now', yes: 'Agree and continue', ok: 'I have read it', skip: 'If you do not agree, you can still view information that does not need sign-in.'
    },
    hi: {
      name: 'हिन्दी', title: 'भारत के उपयोगकर्ताओं के लिए गोपनीयता सूचना',
      lead: 'coverfo को Coverfo (कोरिया गणराज्य) चलाती है और आपके व्यक्तिगत डेटा की ज़िम्मेदारी उसी की है। आपकी आयु 18 वर्ष या उससे अधिक होनी चाहिए।',
      s: [
        ['हम क्या लेते हैं और क्यों', [
          ['खाता', 'ई-मेल पता और नाम — आपको साइन इन कराने और आपका खाता बनाए रखने के लिए'],
          ['एक्सेस रिकॉर्ड', 'खाता संख्या, IP पता, ब्राउज़र का प्रकार और समय — सुरक्षा के लिए और कोरिया के कानून का पालन करने के लिए'],
          ['आप जो लिखते, बोलते या अपलोड करते हैं', 'टेक्स्ट, आवाज़ और फ़ोटो — केवल आपको उत्तर देने के लिए AI और खोज कंपनियों को भेजे जाते हैं। AI के साथ आपकी बातचीत आपके डिवाइस पर ही रहती है'],
          ['स्थान (लोकेशन)', 'केवल आपकी अनुमति से — आस-पास की जगहें और मौसम बताने के लिए। हम निर्देशांक सहेजते नहीं हैं, केवल यह दर्ज करते हैं कि स्थान कब और किस सुविधा में इस्तेमाल हुआ'],
          ['क्रेडिट और भुगतान', 'ऑर्डर और क्रेडिट का रिकॉर्ड। अगर आप ऑटोमैटिक टॉप-अप चालू करते हैं, तो कार्ड कंपनी का नाम और कार्ड के अंतिम अंक भी। पूरा कार्ड नंबर हम कभी नहीं सहेजते'],
          ['आपकी चालू की हुई सुविधाएँ', 'जैसे रिमाइंडर, पार्सल ट्रैकिंग, गतिविधि का इतिहास, वॉइस नोट या Telegram से जुड़ना — केवल उस सुविधा को चलाने के लिए'],
          ['सहमति का रिकॉर्ड', 'आपने किस बात पर, कब, किस देश में और किस संस्करण पर सहमति दी']
        ]],
        ['डेटा कहाँ जाता है', [
          ['कोरिया गणराज्य', 'हमारी कंपनी और खाते का डेटाबेस (सियोल)'],
          ['संयुक्त राज्य अमेरिका और अन्य देश', 'वेब होस्टिंग, AI और खोज कंपनियाँ। पूरी सूची ' + PP + 'गोपनीयता नीति' + Z + ' के अनुभाग 3 में है (कोरियाई भाषा में)'],
          ['कभी नहीं', 'हम आपका डेटा बेचते नहीं हैं और लक्षित विज्ञापन के लिए इस्तेमाल नहीं करते']
        ]],
        ['हम इसे कब तक रखते हैं', [
          ['खाता', 'जब तक आप अपना खाता नहीं हटाते। उसके बाद डेटाबेस के बैकअप 7 दिनों के भीतर मिट जाते हैं'],
          ['एक्सेस रिकॉर्ड', 'लगभग 3 महीने, खाता हटाने के बाद भी'],
          ['भुगतान का रिकॉर्ड', '5 वर्ष, जैसा कोरिया के कानून में ज़रूरी है'],
          ['स्थान के उपयोग का रिकॉर्ड', '1 वर्ष, या जब तक आप सहमति वापस नहीं लेते'],
          ['13 मई 2027 से', 'भारत के नियमों के अनुसार कुछ डेटा एक वर्ष तक रखना ज़रूरी हो सकता है। ऐसा बदलाव होने से पहले हम यह सूचना अपडेट करेंगे']
        ]],
        ['भारत में उपलब्ध नहीं', [
          ['', 'जब आप भारत में हों, तब बोर्ड, लाइव रूम, फ़्रेंड रूम, उपयोगकर्ताओं के बीच चैट और 🧠 मेमोरी सुविधा बंद रहती हैं']
        ]],
        ['आपके विकल्प और अधिकार', [
          ['सहमति वापस लेना', PC + 'प्राइवेसी सेंटर' + Z + ' में आप माइक्रोफ़ोन और स्थान कभी भी बंद कर सकते हैं। खाते के डेटा की सहमति वापस लेने के लिए वहीं अपना खाता हटाएँ। इससे पहले की गई प्रोसेसिंग वैध रहती है'],
          ['देखना और डाउनलोड करना', PC + 'प्राइवेसी सेंटर' + Z + ' → 📥 मेरा डेटा डाउनलोड करें'],
          ['सुधारना या मिटाना', 'हर सुविधा में सहेजी गई चीज़ें बदलें या हटाएँ, या अपना खाता हटाएँ'],
          ['हमसे शिकायत', PP + 'गोपनीयता नीति' + Z + ' के अनुभाग 9 में दिए गए गोपनीयता अधिकारी से संपर्क करें। हम 10 दिनों के भीतर उत्तर देते हैं'],
          ['बोर्ड से शिकायत', 'अगर आप संतुष्ट नहीं हैं, तो आप ' + DB + 'भारतीय डेटा संरक्षण बोर्ड' + Z + ' से शिकायत कर सकते हैं। ये अधिकार और शिकायत की प्रक्रिया 13 मई 2027 से लागू होंगे']
        ]]
      ],
      ask: 'सहमति देने के लिए हर बॉक्स पर टिक करें', c: ['मेरी आयु 18 वर्ष या उससे अधिक है', 'मैं ' + TT + 'उपयोग की शर्तों' + Z + ' से सहमत हूँ (कोरियाई भाषा में)', 'मैं सहमत हूँ कि सेवा देने के लिए coverfo मेरे खाते का डेटा और एक्सेस रिकॉर्ड प्रोसेस करे', 'मैं सहमत हूँ कि मेरा डेटा कोरिया, संयुक्त राज्य अमेरिका और ऊपर बताए गए अन्य देशों में भेजा जाए'],
      no: 'अभी नहीं', yes: 'सहमत हूँ, आगे बढ़ें', ok: 'मैंने पढ़ लिया', skip: 'अगर आप सहमत नहीं हैं, तब भी वह जानकारी देख सकते हैं जिसके लिए साइन इन ज़रूरी नहीं है।'
    },
    ko: {
      name: '한국어', title: '인도 이용자를 위한 개인정보 고지문',
      lead: 'coverfo는 대한민국의 커버포(coverfo)가 운영하고, 개인정보도 커버포가 책임져요. 만 18세 이상만 쓸 수 있어요.',
      s: [
        ['받는 정보와 목적', [
          ['계정', '이메일 주소와 이름 — 로그인하고 계정을 유지하려고'],
          ['접속 기록', '계정 번호, IP 주소, 브라우저 종류, 시각 — 보안과 한국 법을 지키려고'],
          ['쓰고 말하고 올린 것', '글, 목소리, 사진 — 답을 만들려고 인공지능과 검색 회사에만 보내요. 인공지능과 나눈 대화는 이 폰에 남아요'],
          ['위치', '허락했을 때만 — 가까운 곳과 날씨를 찾으려고. 좌표는 저장하지 않고, 언제 어느 기능에서 썼는지만 남겨요'],
          ['크레딧과 결제', '주문과 크레딧 기록. 자동 충전을 켜면 카드 회사 이름과 끝자리도 남아요. 카드번호 전체는 저장하지 않아요'],
          ['직접 켠 기능', '알림, 택배 조회, 발자취, 음성 메모, 텔레그램 연결 등 — 그 기능에만 써요'],
          ['동의 기록', '무엇에, 언제, 어느 나라에서, 어느 문구에 동의했는지']
        ]],
        ['정보가 가는 곳', [
          ['대한민국', '회사와 계정 데이터베이스(서울)'],
          ['미국과 다른 나라', '웹 호스팅, 인공지능, 검색 회사. 전체 목록은 ' + PP + '처리방침' + Z + ' 3항에 있어요'],
          ['하지 않는 것', '개인정보를 팔거나 맞춤 광고에 쓰지 않아요']
        ]],
        ['보관 기간', [
          ['계정', '계정을 삭제할 때까지. 데이터베이스 백업은 그 뒤 7일 안에 지워져요'],
          ['접속 기록', '약 3개월 (계정을 삭제해도 보관)'],
          ['결제 기록', '한국 법에 따라 5년'],
          ['위치 이용 기록', '1년, 또는 동의를 철회할 때까지'],
          ['2027년 5월 13일부터', '인도 규칙에 따라 일부 정보를 1년 보관해야 할 수 있어요. 바뀌기 전에 이 고지문을 고쳐 알려요']
        ]],
        ['인도에서 쓸 수 없는 것', [
          ['', '인도에 있는 동안 게시판, 라이브, 친구방, 이용자끼리의 채팅과 🧠 기억하기는 꺼 두었어요']
        ]],
        ['선택과 권리', [
          ['동의 철회', PC + '개인정보 보호 센터' + Z + '에서 마이크와 위치를 언제든 끌 수 있어요. 계정 정보의 동의를 철회하려면 그곳에서 계정을 삭제하면 돼요. 그 전에 한 처리는 그대로 유효해요'],
          ['보기와 내려받기', PC + '개인정보 보호 센터' + Z + ' → 📥 내 데이터 다운로드'],
          ['고치기와 지우기', '기능마다 저장한 것을 고치거나 지우고, 계정을 삭제할 수 있어요'],
          ['회사에 불만 내기', PP + '처리방침' + Z + ' 9항의 개인정보 보호책임자에게 알려 주세요. 10일 안에 답해요'],
          ['위원회에 불만 내기', '답이 충분하지 않으면 ' + DB + '인도 개인정보 보호 위원회(Data Protection Board of India)' + Z + '에 알릴 수 있어요. 이 권리와 절차는 2027년 5월 13일부터 시행돼요']
        ]]
      ],
      ask: '칸마다 눌러 동의해 주세요', c: ['만 18세 이상이에요', TT + '이용약관' + Z + '에 동의해요', '서비스를 쓰려고 계정 정보와 접속 기록을 처리하는 데 동의해요', '내 정보가 대한민국, 미국과 위에 적은 다른 나라로 가는 데 동의해요'],
      no: '나중에', yes: '동의하고 계속', ok: '읽었어요', skip: '동의하지 않아도 로그인 없이 보는 정보는 볼 수 있어요.'
    }
  };
  function first() {
    var u = ''; try { u = localStorage.getItem('cf_in_lang') || localStorage.getItem('cf_ui') || ''; } catch (e) {}
    if (!L[u]) u = String(navigator.language || '').slice(0, 2).toLowerCase();
    return L[u] ? u : 'en';
  }
  function css() {
    if (document.getElementById('cf-in-css')) return;
    var s = document.createElement('style'); s.id = 'cf-in-css';
    s.textContent = '#cf-in-ask{position:fixed;inset:0;z-index:2147483300;background:rgba(20,12,48,.55);display:flex;align-items:flex-end;justify-content:center}' +
      '#cf-in-ask .b{box-sizing:border-box;width:100%;max-width:520px;max-height:94vh;max-height:94dvh;display:flex;flex-direction:column;background:#fff;border-radius:22px 22px 0 0;overflow:hidden}' +
      '#cf-in-ask .in{overflow-y:auto;overscroll-behavior:contain;padding:0 18px 8px}#cf-in-ask .f{padding:12px 18px calc(14px + env(safe-area-inset-bottom));border-top:1px solid #ebe6f8}' +
      '.cf-in{color:#1c1440;font:15px/1.6 system-ui,-apple-system,"Noto Sans","Noto Sans Devanagari","Noto Sans KR",sans-serif;text-align:left;word-break:normal;overflow-wrap:anywhere}' +
      '.cf-in h2{margin:14px 0 6px;font-size:20px;line-height:1.35;font-weight:800;color:#1c1440}.cf-in h3{margin:18px 0 6px;font-size:16px;font-weight:800;color:#1c1440}.cf-in p{margin:0 0 6px}' +
      '.cf-in ul{margin:0;padding-left:18px;list-style:disc}.cf-in li{margin:0 0 6px}.cf-in a{color:#5b3df5;text-decoration:underline}' +
      '.cf-in .lg{display:flex;gap:8px;position:sticky;top:0;background:#fff;padding:14px 0 8px}.cf-in .lg button{flex:1;min-height:42px;border:1px solid #d9d0f5;border-radius:12px;background:#fff;color:#4a2fd0;font-weight:700;font-size:14px;line-height:1.2;font-family:inherit;cursor:pointer}.cf-in .lg button[aria-pressed=true]{background:#5b3df5;border-color:#5b3df5;color:#fff}' +
      '.cf-in label{display:flex;gap:10px;align-items:flex-start;padding:9px 0;cursor:pointer}.cf-in label input{flex:none;width:22px;height:22px;margin:1px 0 0;accent-color:#5b3df5}.cf-in .k{margin:18px 0 0;padding:12px 14px;border-radius:14px;background:#f4f1ff}.cf-in .k b{display:block}' +
      '.cf-in .r{display:flex;gap:10px}.cf-in .r button{flex:1;min-height:50px;border:0;border-radius:15px;background:#efeaff;color:#4a2fd0;font-weight:700;font-size:15px;line-height:1.25;font-family:inherit;cursor:pointer}.cf-in .r button.y{flex:1.6;background:#5b3df5;color:#fff}.cf-in .r button[disabled]{background:#ddd8ec;color:#6b6485;cursor:default}.cf-in small{display:block;margin-top:8px;font-size:12.5px;line-height:1.5;color:#5a5078}';
    (document.head || document.documentElement).appendChild(s);
  }
  function text(k) {
    var t = L[k];
    return '<h2>🇮🇳 ' + t.title + '</h2><p>' + t.lead + '</p>' + t.s.map(function (s) { return '<h3>' + s[0] + '</h3><ul>' + s[1].map(function (i) { return '<li>' + (i[0] ? '<b>' + i[0] + '</b>: ' : '') + i[1] + '</li>'; }).join('') + '</ul>'; }).join('');
  }
  function langs(k) { return '<div class="lg" role="group" aria-label="Language">' + Object.keys(L).map(function (x) { return '<button type="button" lang="' + x + '" data-k="' + x + '" aria-pressed="' + (x === k) + '">' + L[x].name + '</button>'; }).join('') + '</div>'; }
  function keep(k) { try { localStorage.setItem('cf_in_lang', k); } catch (e) {} }
  /* mode 'agree' 로그인 전 동의 · 'read' 이미 로그인한 분께 한 번 안내 → done(언어) 또는 done('') */
  function open(mode, done) {
    if (document.getElementById('cf-in-ask')) return;
    css(); var k = first(), on = [0, 0, 0, 0], d = document.createElement('div'); d.id = 'cf-in-ask'; d.className = 'notranslate'; d.setAttribute('translate', 'no'); d.setAttribute('data-cf-noui', ''); d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
    function end(v) { d.remove(); if (done) done(v); }
    function draw(top) {
      var t = L[k], old = d.querySelector('.in'), y = old && !top ? old.scrollTop : 0; d.lang = k; d.setAttribute('aria-label', t.title);
      d.innerHTML = '<div class="b cf-in"><div class="in">' + langs(k) + text(k) + (mode === 'agree' ? '<div class="k"><b>' + t.ask + '</b>' + t.c.map(function (c, i) { return '<label><input type="checkbox" data-i="' + i + '"' + (on[i] ? ' checked' : '') + '><span>' + c + '</span></label>'; }).join('') + '</div><small>' + t.skip + '</small>' : '') + '</div>' +
        '<div class="f"><div class="r">' + (mode === 'agree' ? '<button type="button" class="n">' + t.no + '</button><button type="button" class="y">' + t.yes + '</button>' : '<button type="button" class="y">' + t.ok + '</button>') + '</div></div></div>';
      var ok = d.querySelector('.y'); function state() { if (mode === 'agree') ok.disabled = on.indexOf(0) >= 0; } state();
      [].forEach.call(d.querySelectorAll('[data-i]'), function (c) { c.onchange = function () { on[+c.getAttribute('data-i')] = c.checked ? 1 : 0; state(); }; });
      [].forEach.call(d.querySelectorAll('[data-k]'), function (b) { b.onclick = function () { k = b.getAttribute('data-k'); keep(k); draw(); }; });
      ok.onclick = function () { end(k); }; var n = d.querySelector('.n'); if (n) n.onclick = function () { end(''); };
      d.querySelector('.in').scrollTop = y;
    }
    draw(1); document.body.appendChild(d);
  }
  /* /india/ 화면 */
  function page(el) {
    css(); var k = first();
    (function draw() { el.className = 'cf-in'; el.lang = k; document.documentElement.lang = k; document.title = L[k].title + ' · coverfo'; el.innerHTML = langs(k) + text(k) + '<small>' + VER + '</small>'; [].forEach.call(el.querySelectorAll('[data-k]'), function (b) { b.onclick = function () { k = b.getAttribute('data-k'); keep(k); draw(); }; }); })();
  }
  window.cfIn = { ver: VER, open: open, page: page };
})();
