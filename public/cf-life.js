/* coverfo 🌏 이 나라 생활 — 단추 그리기 — public/cf-life.js (v917 · v916 /life/ 에서 옮김) © 2026 coverfo All Rights Reserved
   · 쓰는 곳: /life/ (누구나 · 지금 있는 나라만) · /manage/ 의 🌏 이 나라 생활 탭 (운영자 · 모든 나라)
   · 순서 (2026-12-31 정함): 이동 → 음식 → 숙소 → 병원·약국 → 환전소·ATM → 통화 → 긴급(맨 끝)
   · 주소를 여기에 따로 적지 않는다 — 여는 곳은 홈과 같은 cf-quick.js 와 나라 설정표(geo-config.js)가 정한다
   · 앱·공식 사이트를 여는 것까지만. 확인된 연결이 없으면 단추를 만들지 않고 없다고 적는다 · 수수료가 있는 곳을 앞에 두지 않는다 */
(function () {
  'use strict';
  if (window.cfLife) return;
  var N = window.cfNat;
  function L() { return (window.cfCountry || {}).life || {}; }
  function nm(c) { return N.plain(c); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }
  /* 단추: [이름, 홈 입력칸에 쓰는 말] — 여는 곳은 홈과 같은 규칙이 정한다 */
  var S = [
    ['🚕 이동', [['택시', '택시'], ['기차 예매', '기차 예매'], ['버스 예매', '버스 예매']]],
    ['🍽 음식', [['배달', 'dlv'], ['근처 맛집', '근처 맛집']]],
    ['🏨 숙소', [['숙소 찾기', 'stay']]],
    ['🏥 병원 · 약국', [['가까운 병원', '근처 병원'], ['가까운 약국', '근처 약국']]],
    ['🏧 환전소 · ATM', [['환전소', '환전소 찾아줘'], ['ATM', 'ATM 찾아줘']]]
  ];
  function ask(t, c) { try { var k = window.cfQuick.classify(t); return k ? window.cfQuick.build(k, c) : null; } catch (e) { return null; } }
  function okUrl(u) { return /^(https:|intent:)/i.test(String(u || '')) && !/^https:\/\/([a-z0-9-]+\.)*coverfo\.com/i.test(u); }
  function links(it, c) {
    if (it[1] === 'dlv') {   /* 한국·미국·캐나다·호주는 홈의 배달 화면과 같은 앱들 */
      var A = c === 'KR' ? ['배민', '쿠팡이츠', '요기요'] : c === 'US' || c === 'CA' || c === 'AU' ? ['DoorDash', 'Uber Eats'] : null;
      if (!A) { var b = ask('배달 주문', c); return [[it[0], b]]; }
      return A.map(function (a) { var b = ask(a + ' 배달 주문', c); return [it[0], b && { u: b.u, w: a, none: b.none }]; });
    }
    if (it[1] === 'stay') { var s = null; if (c !== 'KR') try { var k = window.cfQuick.classify('숙소 예약'); k.q = nm(c) + ' 호텔 예약'; s = window.cfQuick.build(k, c); } catch (e) {} return [[it[0], s && /destination=/.test(s.u) ? s : ask('숙소 예약', c)]]; }
    return [[it[0], ask(it[1], c)]];
  }
  function clean(w) { return String(w || '').replace(/^[^\p{L}\p{N}]+/u, ''); }
  function first(t) { var m = /^.*?(요|다)\.(?=\s|$)/.exec(String(t || '')); return m ? m[0] : String(t || ''); }
  /* 이동 ~ 통화 */
  function parts(c) {
    var h = '';
    S.forEach(function (s) {
      var a = [], no = [];
      s[1].forEach(function (it) { links(it, c).forEach(function (p) { if (p[1] && okUrl(p[1].u)) a.push(p); else no.push(p[0]); }); });
      h += '<section><h2>' + s[0] + '</h2>' + (a.length ? '<div class="g">' + a.map(function (p) {
        var b = p[1], w = clean(b.w).replace(/ 버스 예매$/, ''), t = p[0];
        if (/korail\.com/.test(b.u)) w = '코레일';
        if (t === '버스 예매' && /대중교통/.test(w)) { t = '대중교통 길찾기'; w = 'Google Maps'; }
        if (t === '배달' && /Google Maps/.test(w)) { t = '배달되는 곳'; w = 'Google Maps'; }
        return '<a rel="noopener noreferrer" href="' + esc(b.u) + '" target="' + (/^https:/.test(b.u) ? '_blank' : '_top') + '"' + (a.length === 1 ? ' class="f"' : '') + '><b>' + esc(t) + '</b><small>' + esc(w.replace(/^(환전소|ATM) · /, '')) + '</small>' + (b.note && /예매/.test(p[0]) && t === p[0] ? '<em>' + esc(first(b.note)) + '</em>' : '') + '</a>';
      }).join('') + '</div>' : '') + (no.length ? '<p class="n">이 나라에서 확인된 ' + esc(no.map(function (x) { return x === '택시' ? '택시 앱' : x; }).join(' · ')) + ' 연결은 아직 없어요.</p>' : '') + '</section>';
    });
    var m = (L()[c] || {}).money, mn = m; try { mn = new Intl.DisplayNames(['ko'], { type: 'currency' }).of(m) || m; } catch (e) {}
    if (m) h += '<section><h2>💴 통화</h2><div class="m">' + esc(mn === m ? m : mn + ' (' + m + ')') + '</div></section>';
    return h;
  }
  /* 긴급번호 단추 */
  function sos(c) { var o = (L()[c] || {}).sos || {}; return (o.list || []).map(function (n) { return '<a href="tel:' + esc(n[0]) + '"' + (o.list.length === 1 ? ' class="f"' : '') + '><b>' + esc(n[0]) + '</b><small>' + (n[2] === 'a' ? '🚑' : n[2] === 'f' ? '🚒' : n[2] === 't' ? '🗣' : '🚓') + ' ' + esc(n[1]) + '</small></a>'; }).join(''); }
  function memo(c) { var o = (L()[c] || {}).sos || {}; return (o.memo ? o.memo + '. ' : '') + '번호를 누르면 전화 화면이 열려요. 거는 것은 직접 눌러요. 번호는 현지에서 바뀔 수 있어요.'; }
  /* n 나라 사람이 c 나라에서 쓰는 대사관 단추 — 단추 글에 국적을 쓰지 않는다 (화면 번역기가 글을 밖으로 보낼 수 있어서) */
  function emb(n, c) {
    if (!n || n === c) return '';
    var s = N.site(n), h = s ? '<a class="y" target="_blank" rel="noopener noreferrer" href="' + esc(s[0]) + '">🏛 공식 대사관 목록 · ' + esc(N.host(s)) + '</a>' : '';
    h += '<a class="y' + (s ? ' y2' : '') + '" target="_blank" rel="noopener noreferrer" href="' + esc(N.map(n, c)) + '">📍 지도에서 대사관 찾기</a>';
    return h + (s ? '' : '<p class="n">공식 목록은 아직 확인하지 못해 지도로 찾아요. 주소와 전화는 공식 사이트에서 한 번 더 확인하세요.</p>');
  }
  /* v918 ⛈ 공식 날씨 · 재난 사이트 (geo-config.js 14) — 여는 것까지만. 확인한 곳이 없으면 세계기상기구 지도 */
  function warn(c) {
    var C = window.cfCountry || {}, w = (C.wx || {})[c], d = (C.dz || {})[c], a = [];
    if (w) a.push(['🌦', '날씨 · 기상 경보', w]); if (d) a.push(['⚠️', '재난 안내', d]); if (!w && C.wmo) a.push(['🌐', '세계 위험 기상 지도', C.wmo]);
    a = a.filter(function (x) { return /^https?:\/\//.test(x[2][0]); });
    return !a.length ? '' : '<h3 class="wh">⛈ 재난 · 날씨 공식 사이트</h3><div class="g">' + a.map(function (x) { return '<a target="_blank" rel="noopener noreferrer" href="' + esc(x[2][0]) + '"' + (a.length === 1 ? ' class="f"' : '') + '><b>' + x[0] + ' ' + x[1] + '</b><small>' + esc(x[2][1]) + '</small></a>'; }).join('') + '</div><p class="n">' + (w ? '' : '이 나라의 공식 날씨 사이트는 아직 확인하지 못했어요. ') + 'coverfo는 경보를 대신 알려 드리지 않아요. 열린 사이트에서 직접 확인해 주세요.</p>';
  }
  window.cfLife = { warn: warn, ready: function () { return !!(N && window.cfQuick && Object.keys(L()).length); }, table: L, parts: parts, sos: sos, memo: memo, emb: emb, esc: esc };
})();
