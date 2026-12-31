/* coverfo ✋ 실행 전 확인 — public/cf-confirm.js (v912)
   © 2026 coverfo All Rights Reserved
   규칙(2026-12-31): 분명한 예약은 바로 열고, 쇼핑 · 문자 · 카톡과 애매한 말은 고르고 확인한 뒤에 연다. 예약과 결제는 열린 사이트에서 이용자가 직접 한다 (coverfo 는 대신하지 않음)
   · 바로 여는 것: 어디인지 있는 숙소 · 항공권 · 기차 · 버스 · 렌터카 예약, 해외 배달 — "예약과 결제는 거기서 직접" 안내만 잠깐
   · 확인 창: 쇼핑 · 문자 · 카톡은 늘, 예약은 어디인지 빠졌을 때만(창에서 적을 수 있음). 고를 것이 하나뿐이면 창 없이 바로
   · 그 밖의 말(길안내 · 장소 찾기 · 대중교통 · 택시 · 음악 · 날씨 · 전화 · 긴급번호, 이미 고르는 창이 뜨는 한국·미국·캐나다·호주 배달 · 중고 · 입장권)은 건드리지 않음
   · 후보는 실제로 열 수 있는 것만. 3개가 안 되면 있는 만큼만 보여 주고 지어내지 않는다. 상품 후보는 /api/price 가 돌려준 실제 검색 결과(연결 모드일 때만)
   · 거는 곳: 홈의 글·🎙·예시 줄이 모두 지나는 window.cfPaHome. 확인하면 같은 말을 다시 보내고, cf-quick.js decide() 가 고른 것을 그대로 연다
   · 연 기록은 이 폰에만(cf_did, 50개) — 📒 활동 기록에서 보고 지운다. 문자·카톡은 내용과 받는 사람을 기록하지 않는다
   · 소리 앱이 다른 앱 위에 있어 화면이 안 보일 때는 창을 띄우지 않는다 (여는 것까지만이고 예약·결제는 그 사이트에서 직접) · 결제·충전 코드는 건드리지 않음 */
(function () {
  'use strict';
  if (window.cfConfirm) return;
  var E = encodeURIComponent, KEY = 'cf_did', WAIT = 'cf_did_w', pass = null, box = null;
  var NAME = { stay: ['🏨', '숙소 예약', '예약을'], flight: ['✈️', '항공권 예약', '예약을'], train: ['🚄', '기차 예매', '예매를'], bus: ['🚌', '버스 예매', '예매를'], rental: ['🚗', '렌터카 예약', '예약을'], shop: ['🛒', '쇼핑', '구매를'], delivery: ['🛵', '배달 주문', '주문을'], sms: ['💬', '문자 보내기', '보내기를'], kakao: ['💛', '카톡 보내기', '보내기를'] };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function Q() { return window.cfQuick; }
  function md(s) { var a = String(s || '').split('-'), d = a.length === 3 ? new Date(+a[0], a[1] - 1, +a[2]) : null; return d ? (d.getMonth() + 1) + '월 ' + d.getDate() + '일(' + '일월화수목금토'.charAt(d.getDay()) + ')' : ''; }
  function next(s, n) { var a = String(s).split('-'), d = new Date(+a[0], a[1] - 1, +a[2] + n); function p(x) { return (x < 10 ? '0' : '') + x; } return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function noIcon(w) { return String(w || '').replace(/^[^\p{L}\p{N}]+/u, ''); }
  var CITY = { GMP: '김포', ICN: '인천', SEL: '서울', PUS: '부산', CJU: '제주', TAE: '대구' };
  function kindOf(k) { return k.kind === 'train' ? (k.transit ? '' : k.bus ? 'bus' : 'train') : k.kind; }
  function google(q, c) { return c === 'CN' ? null : { t: 'Google에서 비교해 보기', s: '“' + q + '” 검색 결과', res: { u: 'https://www.google.com/search?q=' + E(q), w: '🔎 Google 검색' } }; }
  function map(q, c) { return c === 'KR' ? { t: '지도에서 위치 보고 고르기', s: '카카오맵 · ' + q, res: { u: 'https://map.kakao.com/?q=' + E(q), w: '📍 카카오맵' } } : c === 'CN' ? null : { t: '지도에서 위치 보고 고르기', s: 'Google 지도 · ' + q, res: { u: 'https://www.google.com/maps/search/?api=1&query=' + E(q), w: '📍 Google Maps' } }; }
  function other(k, c) { try { var b = Q().build(k, c); return b && b.u && !b.none ? b : null; } catch (e) { return null; } }

  /* 후보 만들기 — main 은 전에 바로 열던 곳 (고르면 전과 똑같이 열림) */
  function options(kind, k, b, text, c) {
    var o = [], i, q, x;
    function main(t, s) { o.push({ t: t, s: s, main: 1, w: b.w }); }
    function put(v) { if (v && o.length < 3 && !o.some(function (y) { return y.res && y.res.u === v.res.u; }) && v.res.u !== b.u) o.push(v); }
    if (kind === 'stay') {
      i = b.info || {}; q = i.stay || ''; if (!/호텔|숙소|펜션|모텔|리조트|게스트|민박|호스텔|hotel|hostel|resort|inn/i.test(q)) q += c === 'KR' ? ' 숙소' : ' hotel';
      main(noIcon(b.w), [i.saved || bare(i.stay) ? i.stay : '지역은 사이트에서', i.ci ? md(i.ci) + ' ~ ' + md(i.co) : '날짜는 사이트에서 고르기', (i.ppl || 2) + '명'].filter(Boolean).join(' · ')); put(map(q.trim(), c)); put(google(q.trim() + (i.ci ? ' ' + md(i.ci).replace(/\(.\)/, '') : ''), c));
    } else if (kind === 'flight') {
      i = b.flight || {}; q = [i.from || CITY[i.fc] || i.fc, i.to || CITY[i.tc] || i.tc].filter(Boolean).join(' → '); var one = i.dep && !i.guessed;
      main(noIcon(b.w), [(i.to || i.tc ? q : q && q + ' 출발 · 도착은 사이트에서') || '출발·도착은 사이트에서', one ? md(i.dep) + (i.ret ? ' ~ ' + md(i.ret) : '') : '날짜는 사이트에서 확인', (i.adults || 1) + '명'].join(' · '));
      if (one && i.fc && i.tc) { x = Object.assign({}, i, { dep: next(i.dep, 1), ret: i.ret ? next(i.ret, 1) : '' }); put({ t: '하루 뒤 날짜로 보기', s: noIcon(b.w) + ' · ' + md(x.dep) + (x.ret ? ' ~ ' + md(x.ret) : ''), res: { u: Q().trip.flight(x), w: b.w } }); }
      put(google((q.replace(' → ', ' ') + ' 항공권 ' + (one ? md(i.dep).replace(/\(.\)/, '') : '')).trim(), c));
    } else if (kind === 'rental') {
      i = b.rental || {}; q = (i.place || '') + (c === 'KR' ? ' 렌터카' : ' car rental');
      main(noIcon(b.w), [i.place || '장소는 사이트에서', i.guessed ? '날짜는 사이트에서 확인' : md(i.dep) + ' ~ ' + (i.guessRet ? '반납일은 사이트에서' : md(i.ret))].join(' · ')); put(map(q.trim(), c)); put(google(q.trim(), c));
    } else if (kind === 'train' || kind === 'bus') {
      var W = road(kind, k, b, text), way = W.from && W.to ? W.from + ' → ' + W.to : W.to ? W.to + '까지' : '';
      main(noIcon(b.w), [way || '출발·도착은 사이트에서', '날짜·좌석은 사이트에서 고르기'].join(' · '));
      if (kind === 'train') {
        if (b.train && b.train.eu) put({ t: 'Trainline', s: '유럽 여러 나라 기차표를 함께 파는 곳', res: { u: 'https://www.thetrainline.com/', w: '🚄 Trainline' } });
        if (b.train && b.train.sea) put({ t: '12Go', s: '동남아 기차·버스표를 함께 파는 곳', res: { u: 'https://12go.asia/en', w: '🚄 12Go' } });
        if (c === 'KR' || W.to) { x = other({ kind: 'train', bus: true, q: (way ? W.from + '에서 ' + W.to + ' ' : '') + '고속버스 예매', where: W }, c); if (x && !/google\.com\/maps/.test(x.u)) put({ t: '버스로 가기', s: noIcon(x.w), res: { u: x.u, w: x.w, note: x.note } }); }
      } else { x = other({ kind: 'train', q: (way ? W.from + '에서 ' + W.to + ' ' : '') + '기차 예매' }, c); if (x && !/google\.com\/maps/.test(x.u)) put({ t: '기차로 가기', s: noIcon(x.w), res: { u: x.u, w: x.w, note: x.note } }); }
      if (W.to) { x = other({ kind: 'train', transit: true, q: text, where: W }, c); if (x) put({ t: '대중교통 길찾기', s: noIcon(x.w) + ' · ' + way, res: { u: x.u, w: x.w, note: x.note } }); }
      if (o.length < 3 && way) put(google(way.replace(' → ', ' ') + (kind === 'bus' ? ' 버스 예매' : ' 기차 예매'), c));
    } else if (kind === 'shop') {
      q = (b.shop && b.shop.q) || ''; main(noIcon(b.w), '“' + q + '” 검색 결과');
      if (c === 'KR') put({ t: 'Google 쇼핑', s: '여러 쇼핑몰을 함께 검색', res: { u: 'https://www.google.com/search?tbm=shop&q=' + E(q), w: '🛒 Google 쇼핑' } }); else put(map(q, c));
      put(google(q + (c === 'KR' ? ' 구매' : ' buy'), c));
    } else if (kind === 'delivery') {
      q = Q().foodOf ? Q().foodOf(text) : ''; main(noIcon(b.w), (q ? '“' + q + '” · ' : '') + '주문과 결제는 그 앱에서'); if (/google\.com\/maps/.test(b.u)) return []; put(map((q || 'food') + ' delivery', c)); put(google((q || 'food') + ' delivery', c));
    } else if (kind === 'sms' || kind === 'kakao') {
      var to = '', bd = b.share || ''; if (kind === 'sms') { x = /^sms:([^?]*)(?:\?body=(.*))?$/.exec(b.u || '') || []; to = x[1] || ''; bd = (x[2] ? decodeURIComponent(x[2]) : '').replace(/^(으로|로|에게|한테|에)\s+/, ''); }
      o.msg = { to: to, body: bd };
      var S = { t: '문자', s: to ? to + ' 번호로' : '받는 사람은 문자 앱에서 고르기', ch: 'sms' }, K = { t: c === 'KR' ? '카카오톡 등으로 공유' : '메신저로 공유', s: '받는 사람은 그 앱에서 고르기', ch: 'share' }, C = { t: '글만 복사', s: '원하는 곳에 붙여 넣기', ch: 'copy' };
      [].push.apply(o, kind === 'sms' ? [S, K, C] : [K, S, C]);
    }
    return o;
  }

  /* 걸리는 말인가 → { kind, b } */
  function look(text, k, c) {
    if (!k || !NAME[kindOf(k)] || document.hidden) return null;
    var b; try { b = Q().build(k, c); } catch (e) { return null; }
    if (!b || b.none || b.need || b.dlv || b.used || (!b.u && !b.share)) return null;
    var kind = kindOf(k); if ((kind === 'train' || kind === 'bus') && /google\.com\/maps\/dir/.test(b.u)) return null;   /* 예매가 아니라 길찾기로 여는 나라 */
    return { kind: kind, b: b, sheet: ALWAYS[kind] ? 1 : kind !== 'delivery' && !where(kind, k, b, text) };
  }
  var ALWAYS = { shop: 1, sms: 1, kakao: 1 };
  /* 어디인지 들어 있는 예약인가 */
  function where(kind, k, b, text) {
    try {
      if (kind === 'stay') return !!(b.info.saved || bare(b.info.stay));
      if (kind === 'flight') return !!(b.flight && (b.flight.to || b.flight.tc));
      if (kind === 'rental') return !!(b.rental && (b.rental.code || bare(b.rental.place)));
      return !!road(kind, k, b, text).to;
    } catch (e) { return true; }
  }
  function bare(t) { return String(t || '').replace(/(호텔|숙소|펜션|모텔|리조트|게스트\s*하우스|민박|호스텔|에어비앤비|렌터카|렌트카|hotels?|hostels?|resorts?|inn|예약|예매|하고\s*싶어|잡아|해\s*줘|줘|좀|[\s.,!?~])/gi, ''); }
  function road(kind, k, b, text) {
    var W = kind === 'bus' ? k.where : b.train ? { from: b.train.from, to: b.train.to } : null;
    if (!W || !W.to) try { W = Q().transitWhere(text.replace(/(고속|시외)?버스|기차표?|열차|예매|예약|표|끊어|하고\s*싶어|해\s*(줘|주세요|줄래)|줘|주세요|좀/g, ' ').replace(/\s+/g, ' ')); } catch (e) {}
    return W && typeof W === 'object' ? { from: W.from || '', to: W.to || '' } : { from: '', to: '' };
  }

  /* ── 창 ── */
  function css() {
    if (document.getElementById('cf-cfm-css')) return; var s = document.createElement('style'); s.id = 'cf-cfm-css';
    s.textContent = '#cf-cfm{position:fixed;inset:0;z-index:2147483150;background:rgba(20,12,48,.5);display:flex;align-items:flex-end;justify-content:center;font-family:inherit}' +
      '#cf-cfm .b{box-sizing:border-box;width:100%;max-width:500px;max-height:92vh;max-height:92dvh;overflow-y:auto;overscroll-behavior:contain;background:#fff;color:#1c1440;border-radius:24px 24px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom));font-size:15px;line-height:1.5;text-align:left;word-break:keep-all;overflow-wrap:anywhere}' +
      '#cf-cfm h2{margin:0;font-size:20px;line-height:1.35;font-weight:800}#cf-cfm .q{margin:3px 0 0;font-size:14px;color:#574d78}#cf-cfm .st{display:flex;gap:5px;margin:0 0 12px;font-size:12.5px;font-weight:700;color:#6b6289}#cf-cfm .st span{flex:1;padding-top:6px;border-top:3px solid #e3dcf8}#cf-cfm .st .d{border-color:#5b3df5;color:#4a2fd0}' +
      '#cf-cfm button,#cf-cfm textarea,#cf-cfm input{font-family:inherit}#cf-cfm input{box-sizing:border-box;display:block;width:100%;height:50px;margin-top:5px;padding:0 13px;border:1px solid #c9bff0;border-radius:14px;background:#fff;color:#1c1440;font-size:16px;font-weight:400}#cf-cfm button{cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}' +
      '#cf-cfm .o{display:flex;align-items:center;gap:11px;width:100%;min-height:62px;margin-top:9px;padding:10px 13px;border:2px solid #e3dcf8;border-radius:17px;background:#fff;color:#1c1440;text-align:left;font-size:13.5px;line-height:1.45}#cf-cfm .o[aria-checked=true]{border-color:#5b3df5;background:#f7f4ff}' +
      '#cf-cfm .o i{flex:none;box-sizing:border-box;width:22px;height:22px;border:2px solid #b9aee0;border-radius:50%}#cf-cfm .o[aria-checked=true] i{border:7px solid #5b3df5}#cf-cfm .o img{flex:none;width:54px;height:54px;border-radius:11px;object-fit:cover;background:#f4f1ff}#cf-cfm .o span{flex:1;min-width:0}#cf-cfm .o b{display:block;font-size:15.5px;line-height:1.35}#cf-cfm .o small{display:block;font-size:13.5px;color:#574d78}#cf-cfm .o em{font-style:normal;font-weight:800;color:#1c1440}' +
      '#cf-cfm label{display:block;margin-top:12px;font-size:13.5px;font-weight:700}#cf-cfm textarea{box-sizing:border-box;display:block;width:100%;min-height:76px;margin-top:5px;padding:11px 13px;border:1px solid #c9bff0;border-radius:14px;background:#fff;color:#1c1440;font-size:16px;line-height:1.5;font-weight:400;resize:vertical}' +
      '#cf-cfm .n{margin:11px 0 0;font-size:13px;color:#574d78}#cf-cfm .r{display:flex;gap:9px;margin-top:14px}#cf-cfm .r button{flex:1;min-height:52px;border:0;border-radius:15px;background:#efeaff;color:#4a2fd0;font-weight:700;font-size:15.5px;line-height:1.25}#cf-cfm .r .y{flex:2;background:#5b3df5;color:#fff}#cf-cfm .e{display:inline-block;min-height:40px;margin-top:4px;padding:0;border:0;background:none;color:#5b3df5;font-size:14px;font-weight:700;text-decoration:underline}' +
      '#cf-cfm button:focus-visible,#cf-cfm textarea:focus-visible,#cf-cfm input:focus-visible{outline:3px solid #b9a9ff;outline-offset:2px}' +
      '#cf-did{position:fixed;left:12px;right:12px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:2147482990;max-width:480px;margin:0 auto;padding:13px 15px;border-radius:17px;background:#1c1440;color:#fff;font-size:14.5px;line-height:1.45;font-weight:600;font-family:inherit}#cf-did div{display:flex;gap:8px;margin-top:9px}#cf-did button{flex:1;min-height:44px;border:0;border-radius:12px;background:#3b2f6b;color:#fff;font:700 14.5px/1.2 inherit;font-family:inherit;cursor:pointer}#cf-did .y{background:#fff;color:#1c1440}';
    (document.head || document.documentElement).appendChild(s);
  }
  function close() { if (box) { box.remove(); box = null; window.removeEventListener('keydown', keys, true); } }
  function keys(e) {
    if (!box) return; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key === 'Tab') { var f = box.querySelectorAll('button,textarea,input'), a = document.activeElement; if (e.shiftKey && a === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); } }
  }
  function show(text, kind, k, b, c) {
    var L = options(kind, k, b, text, c), ask = !ALWAYS[kind], said = text; if (!L.length || (ask && L.length < 2)) return false;
    css(); close(); var N = NAME[kind], at = 0, born = Date.now(), msg = L.msg, aff = false, hold = 0, typed = false;
    box = document.createElement('div'); box.id = 'cf-cfm'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', N[1] + ' 확인');
    box.innerHTML = '<div class="b"><div class="st" aria-hidden="true"><span class="d">말하기</span><span class="d">고르기</span><span>확인</span><span>실행</span></div><h2>' + N[0] + ' ' + N[1] + '</h2><p class="q" data-cf-noui>“' + esc(text) + '”</p><button type="button" class="e">말 고치기</button>' +
      (msg ? '<label>보낼 말<textarea maxlength="1000" data-cf-noui>' + esc(msg.body) + '</textarea></label>' : '') + (ask ? '<label>' + (kind === 'stay' ? '어느 지역 숙소인가요?' : kind === 'rental' ? '어디에서 빌리나요?' : '어디에서 어디로 가나요?') + '<input type="text" maxlength="60" autocomplete="off" data-cf-noui placeholder="' + (kind === 'stay' ? '예) 내일 부산' : kind === 'rental' ? '예) 내일 제주' : '예) 내일 서울에서 부산') + '"></label>' : '') + '<div class="l" role="radiogroup" aria-label="후보"></div><p class="n f"></p><div class="r"><button type="button" class="x">취소</button><button type="button" class="y"></button></div></div>';
    document.body.appendChild(box); window.addEventListener('keydown', keys, true);
    var l = box.querySelector('.l'), y = box.querySelector('.y');
    function draw() {
      l.innerHTML = L.map(function (o, i) { return '<button type="button" class="o" role="radio" aria-checked="' + (i === at) + '" data-i="' + i + '"><i></i>' + (o.img ? '<img alt="" src="' + esc(o.img) + '" referrerpolicy="no-referrer">' : '') + '<span><b' + (o.real ? ' data-cf-noui' : '') + '>' + esc(o.t) + '</b><small>' + (o.price ? '<em>' + esc(o.price) + '</em> · ' : '') + esc(o.s) + '</small></span></button>'; }).join('');
      y.textContent = msg ? (L[at].ch === 'copy' ? '확인하고 복사' : '확인하고 열기') : '확인하고 열기';
      box.querySelector('.f').textContent = msg ? '열린 화면에서 보내기를 직접 눌러야 보내져요.' : (aff ? '이 가격은 검색된 상품 일부의 값이고 배송비·쿠폰은 빠져 있을 수 있어요. 쿠팡 링크로 사면 coverfo가 수수료를 받을 수 있어요. ' : '') + '확인하면 그 화면만 열려요. ' + (kind === 'shop' ? '구매와 결제는' : kind === 'delivery' ? '주문과 결제는' : '예약과 결제는') + ' 거기서 직접 해요.';
    }
    draw(); (ask ? box.querySelector('input') : y).focus({ preventScroll: true });
    if (ask) {
      var f = box.querySelector('input');
      f.addEventListener('input', function () {   /* 적은 곳을 앞에 붙인 말로 후보를 다시 만든다 */
        var v = f.value.trim(), t = v ? v + ' ' + said : said, k2 = null, b2 = null, n; try { k2 = Q().classify(t); if (k2 && kindOf(k2) === kind) b2 = Q().build(k2, c); } catch (e) {}
        if (!b2 || b2.none || b2.need || !b2.u) return; n = options(kind, k2, b2, t, c); if (!n.length) return;
        text = t; k = k2; b = b2; L = n; if (at >= L.length) at = 0; draw();
      });
      f.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); typed = true; y.click(); typed = false; } });
    }
    box.addEventListener('click', function (e) {
      if (e.target === box) { close(); return; } var t = e.target.closest ? e.target.closest('button') : null; if (!t) return;
      if (t.classList.contains('o')) { at = +t.getAttribute('data-i'); draw(); l.children[at].focus({ preventScroll: true }); return; }
      if (t.classList.contains('x')) { close(); return; }
      if (t.classList.contains('e')) { close(); edit(said); return; }
      if (t === y && !e.isTrusted && !typed && Date.now() - born < 2500) return;   /* v914 음성비서가 창을 띄우자마자 스스로 누르는 것은 받지 않음 */
      if (t === y && Date.now() - hold < 700) return;   /* 후보가 막 바뀐 순간에 누른 것은 받지 않음 */
      if (t === y) { var m = msg ? box.querySelector('textarea').value.trim() : ''; if (msg && !m && L[at].ch !== 'sms') { box.querySelector('textarea').focus(); return; } go(L[at], m); }
    });
    function go(o, m) {
      var res = o.res || null;
      if (msg) {
        if (o.ch === 'copy') { var ok = function () { close(); say('복사했어요. 원하는 곳에 붙여 넣어 주세요.'); }; try { navigator.clipboard.writeText(m).then(ok, function () { var a = box.querySelector('textarea'); a.focus(); a.select(); try { document.execCommand('copy'); } catch (e) {} ok(); }); } catch (e) { ok(); } return; }
        res = o.ch === 'sms' ? { u: 'sms:' + msg.to + (m ? '?body=' + E(m) : ''), w: '💬 문자' } : { u: '', w: '💛 카톡', share: m, copy: m };
      }
      close(); log(kind, msg ? '' : text, msg ? o.t : (o.real ? o.t : noIcon(o.w || (res && res.w)) || o.t));
      pass = { text: text, res: res, k: o.main ? k : null, at: Date.now() };
      /* 홈 입력칸에서 쓴 것과 같은 길로 다시 보낸다 (cf-try.js 는 0.8초 안에 두 번 받지 않음) */
      setTimeout(function () { if (window.cfTry) window.cfTry.run(text); }, Math.max(0, 850 - (Date.now() - born)));
    }
    /* 🛒 실제 상품 3개 — 연결 모드의 한국에서만. 늦게 오거나 없으면 사이트 후보 그대로 */
    if (kind === 'shop' && c === 'KR' && b.shop && !b.shop.pay && (!window.cfMode || window.cfMode.get() === 'link')) goods(b.shop.q).then(function (g) {
      if (!box || !g.length || Date.now() - born > 6000 || l.contains(document.activeElement)) return;   /* 이미 고르는 중이면 바꾸지 않음 */
      aff = true; hold = Date.now(); var keep = [Object.assign({}, L[0], { t: noIcon(b.w) + '에서 더 찾아보기' })]; L = g.concat(keep); L.msg = null; at = 0; draw();
    });
    return true;
  }
  function goods(q) {
    return fetch('/api/price?q=' + E(q), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      var R = (j && j.ok && j.rows || []).filter(function (r) { return r.price > 0 && /^https:\/\//.test(r.url); }); if (!R.length) return [];
      var p = R.map(function (r) { return r.price; }).sort(function (a, b) { return a - b; }), mid = p[Math.floor(p.length / 2)], out = [], mall = {};
      R.filter(function (r) { return r.price >= mid / 2; }).forEach(function (r) { if (out.length < 3 && !mall[r.mall]) { mall[r.mall] = 1; out.push(r); } });   /* 부속품처럼 너무 싼 것은 빼고, 가게마다 하나씩 */
      return out.map(function (r) { return { t: r.title, s: r.mall, price: r.price.toLocaleString('ko-KR') + '원', img: r.img, real: 1, res: { u: r.url, w: '🛒 ' + r.mall } }; });
    })['catch'](function () { return []; });
  }
  function edit(t) { var a = document.querySelector('textarea[placeholder*="시켜만"]'); if (!a) return; try { Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(a, t); a.dispatchEvent(new Event('input', { bubbles: true })); a.focus(); a.setSelectionRange(t.length, t.length); } catch (e) {} }
  function say(t) { css(); var d = document.getElementById('cf-did'); if (d) d.remove(); d = document.createElement('div'); d.id = 'cf-did'; d.setAttribute('role', 'status'); d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 3500); }

  /* ── 기록 (이 폰에만) · 돌아왔을 때 "마쳤나요?" ── */
  function list() { try { var a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function save(a) { try { localStorage.setItem(KEY, JSON.stringify(a.slice(0, 50))); } catch (e) {} }
  function log(kind, q, w) { var t = Date.now(), a = list(); a.unshift({ t: t, k: kind, q: String(q).slice(0, 80), w: String(w || '').slice(0, 60), r: 'open' }); save(a); try { sessionStorage.setItem(WAIT, String(t)); } catch (e) {} }
  function back() {
    var t = 0; try { t = +sessionStorage.getItem(WAIT) || 0; } catch (e) {} if (!t || document.hidden || Date.now() - t < 6000) return;
    try { sessionStorage.removeItem(WAIT); } catch (e) {} if (Date.now() - t > 72e5) return;
    var a = list(), x = a.filter(function (y) { return y.t === t; })[0]; if (!x || !NAME[x.k]) return;
    css(); var o = document.getElementById('cf-did'); if (o) o.remove(); var d = document.createElement('div'); d.id = 'cf-did'; d.setAttribute('role', 'status');
    d.innerHTML = '<span>' + NAME[x.k][0] + ' <span data-cf-noui>' + esc(x.w) + '</span> · ' + NAME[x.k][2] + ' 마쳤나요?</span><div><button type="button">아직이에요</button><button type="button" class="y">마쳤어요</button></div>';
    d.addEventListener('click', function (e) { if (e.target.tagName !== 'BUTTON') return; x.r = e.target.className === 'y' ? 'yes' : 'no'; save(a); d.remove(); });
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 15000);
  }

  /* 확인 창을 띄우면 true, 바로 열어도 되면 false (안내만 잠깐) */
  function step(text, k, c) {
    var x = look(text, k, c); if (!x) return false;
    if (x.sheet && show(text, x.kind, k, x.b, c)) return true;
    say(NAME[x.kind][0] + ' ' + (x.kind === 'delivery' ? '주문과 결제는' : '예약과 결제는') + ' 열린 사이트에서 직접 해요.'); return false;
  }
  window.cfConfirm = {
    /* cf-quick.js decide() 가 부름: 방금 확인한 말이면 고른 것을 돌려줌 (한 번만) */
    take: function (text) { var p = pass; if (!p || p.text !== text || Date.now() - p.at > 8000) return null; pass = null; return p; },
    /* AI 가 뜻을 알아낸 말 → 확인 창을 띄웠으면 true */
    want: function (text, k, c) { return step(text, k, c); },
    list: list, name: NAME, options: options, look: look
  };
  function hook() {
    var f = window.cfPaHome; if (typeof f !== 'function' || !Q()) return false; if (f.__cfm) return true;
    var g = function (text) {
      var t = String(text || ''); if (pass && pass.text === t && Date.now() - pass.at < 8000) return false;   /* 확인한 말은 곧장 빠른 실행으로 */
      if (f.apply(this, arguments)) return true;
      try { var c = Q().country(), k = Q().classify(t); return step(t, k, c); } catch (e) { return false; }
    };
    g.__cfm = 1; Object.keys(f).forEach(function (n) { g[n] = f[n]; }); window.cfPaHome = g; return true;
  }
  var n = 0, iv = setInterval(function () { hook(); if (++n > 40) clearInterval(iv); }, 250); hook();   /* cf-transit.js 도 같은 자리를 감싸므로 잠시 지켜봄 */
  document.addEventListener('visibilitychange', function () { if (!document.hidden) setTimeout(back, 400); }); window.addEventListener('pageshow', function () { setTimeout(back, 1200); }); setTimeout(back, 1500);
})();
