/* coverfo 📱 로컬 모드 알아듣기 — public/cf-local.js (v910)
   · 폰 안에서만 도는 규칙. AI도 서버도 쓰지 않는다. 모르는 말은 { k:'none' } 으로 돌려주고 지어내지 않는다
   · 한국어·영어. 화면은 cf-local-ui.js, 이 파일은 글 → 할 일 만 정한다 */
(function (W) {
  'use strict';
  W.__cfLocal = 1;   /* cf-ui-lang.js · cf-quick.js 가 이 값이 있으면 서버 요청을 하지 않음 */
  var T = function (s) { return String(s || '').replace(/\s+/g, ' ').trim(); };

  /* ── 숫자: 1,200 · 3만 5천 · 2억 ── */
  function nums(s) {
    s = s.replace(/(\d),(?=\d{3})/g, '$1');
    return s.replace(/\d+(?:\.\d+)?\s*(?:억|만|천|백)(?:\s*\d*(?:\.\d+)?\s*(?:만|천|백))*(?:\s*\d+(?![\d.]|\s*(?:월|일|시|분|초)))?/g, function (m) {
      var U = { 억: 1e8, 만: 1e4, 천: 1e3, 백: 100 }, big = 0, small = 0, r = /(\d+(?:\.\d+)?)?\s*(억|만|천|백)?/g, x;
      while ((x = r.exec(m)) && (x[0] || r.lastIndex < m.length)) { if (!x[0]) { r.lastIndex++; continue; } if (x[1] == null && !x[2]) continue; var n = x[1] == null ? 1 : +x[1]; if (!x[2]) small += n; else if (x[2] === '천' || x[2] === '백') small += n * U[x[2]]; else { big += (small + (x[1] == null ? (small ? 0 : 1) : n)) * U[x[2]]; small = 0; } }
      return String(Math.round((big + small) * 1e6) / 1e6);
    });
  }

  /* ── 계산 (eval 없이) ── */
  function calc(q) {
    var s = nums(q).toLowerCase().replace(/(얼마야|얼마예요|얼마|계산해\s*줘?|계산|은\?*$|는\?*$|이야|what'?s|what is|calculate|equals?|[=?])/g, ' ')
      .replace(/원|개|명|달러|dollars?|won/g, ' ').replace(/퍼센트|프로(?![가-힣])|percent/g, '%')
      .replace(/(\d+(?:\.\d+)?)\s*의\s*(\d+(?:\.\d+)?)\s*%/g, '($1*$2/100)').replace(/(\d+(?:\.\d+)?)\s*%\s*(?:of|의)\s*(\d+(?:\.\d+)?)/g, '($1*$2/100)')
      .replace(/(\d+(?:\.\d+)?)\s*(?:에서)?\s*(\d+(?:\.\d+)?)\s*%\s*(?:할인|깎|빼|off|discount)\S*/g, '($1*(1-$2/100))').replace(/\d+(?:\.\d+)?\s*%\s*(?:off)\s*(\d+(?:\.\d+)?)/g, function (m, b) { return '(' + b + '*(1-' + parseFloat(m) + '/100))'; })
      .replace(/곱하기|곱|times|multiplied by|×|✕|(\d)\s*x\s*(?=\d)/g, '$1*').replace(/나누기|나누면|divided by|÷/g, '/').replace(/더하기|더하면|plus/g, '+').replace(/빼기|빼면|minus|−|–/g, '-').replace(/(\d+(?:\.\d+)?)\s*%/g, '($1/100)').replace(/\s+/g, '');
    if (!/^[\d.+\-*/()]+$/.test(s) || !/\d[\d.)]*[+\-*/]\(?-?[\d(]/.test(s)) return null;
    var i = 0, bad = false;
    function num() { if (s[i] === '-') { i++; return -num(); } if (s[i] === '+') { i++; return num(); } if (s[i] === '(') { i++; var v = add(); if (s[i] !== ')') bad = true; i++; return v; } var m = /^\d+(?:\.\d+)?/.exec(s.slice(i)); if (!m) { bad = true; i++; return NaN; } i += m[0].length; return +m[0]; }
    function mul() { var v = num(); while (s[i] === '*' || s[i] === '/') { var o = s[i++], b = num(); v = o === '*' ? v * b : v / b; } return v; }
    function add() { var v = mul(); while (s[i] === '+' || s[i] === '-') { var o = s[i++], b = mul(); v = o === '+' ? v + b : v - b; } return v; }
    var v = add(); if (bad || i < s.length || !isFinite(v)) return isFinite(v) || bad ? null : { zero: 1 };
    return { v: Math.round(v * 1e8) / 1e8 };
  }

  /* ── 단위 ── */
  var U = [
    ['len', { km: 1000, m: 1, cm: .01, mm: .001, mi: 1609.344, yd: .9144, ft: .3048, 'in': .0254 }], ['wt', { t: 1e6, kg: 1000, g: 1, lb: 453.59237, oz: 28.349523125, geun: 600, don: 3.75 }],
    ['vol', { L: 1000, mL: 1, gal: 3785.411784, cup: 236.5882365 }], ['area', { m2: 1, ha: 10000, pyeong: 400 / 121, ac: 4046.8564224, ft2: .09290304 }], ['spd', { 'km/h': 1, mph: 1.609344 }], ['tmp', { C: 1, F: 1 }]];
  var UN = [['km/h', '시속\\s*킬로|킬로미터\\s*매\\s*시|km\\/h|kph'], ['mph', '시속\\s*마일|mph'], ['km', '킬로미터|km|kilomet(?:er|re)s?'], ['cm', '센티미터|센치|센티|cm|centimet(?:er|re)s?'], ['mm', '밀리미터|mm|millimet(?:er|re)s?'], ['ft2', '제곱\\s*피트|평방\\s*피트|sq\\.?\\s*ft|square\\s*feet'], ['m2', '제곱\\s*미터|평방\\s*미터|m2|㎡|m²|square\\s*met(?:er|re)s?'], ['mi', '마일|miles?'], ['yd', '야드|yards?'], ['ft', '피트|feet|foot|ft'], ['in', '인치|inch(?:es)?'], ['kg', '킬로그램|kg|kilograms?|kilos?'], ['lb', '파운드|pounds?|lbs?'], ['oz', '온스|ounces?|oz'], ['geun', '근'], ['don', '돈'], ['mL', '밀리리터|ml|millilit(?:er|re)s?'], ['L', '리터|lit(?:er|re)s?|l'], ['gal', '갤런|gallons?'], ['cup', '컵|cups?'], ['pyeong', '평'], ['ha', '헥타르|hectares?'], ['ac', '에이커|acres?'], ['C', '섭씨|celsius|°c|℃|c'], ['F', '화씨|fahrenheit|°f|℉|f'], ['t', '톤|tons?|tonnes?'], ['g', '그램|grams?|g'], ['m', '미터|met(?:er|re)s?|m']];
  var USHOW = { geun: '근', don: '돈', pyeong: '평', m2: 'm²', ft2: 'ft²', C: '°C', F: '°F', ha: 'ha', ac: 'acre', 'in': 'inch', mi: 'mile', yd: 'yd' };
  var ALL = UN.map(function (u) { return u[1]; }).join('|'), UR = new RegExp('(-?\\d+(?:\\.\\d+)?)\\s*(' + ALL + ')(?:는|은|를|을|이|가|면|도|짜리)?(?=[^a-z가-힣]|$|몇)', 'i'), UR2 = new RegExp('(?:몇|how many|in|to|into|=|→|로)\\s*(' + ALL + ')(?![a-z])|(' + ALL + ')(?:로|으로|는|은)(?=\\s|$|\\?)', 'i');
  function ukey(x) { for (var i = 0; i < UN.length; i++) if (new RegExp('^(?:' + UN[i][1] + ')$', 'i').test(x)) return UN[i][0]; return ''; }
  function unit(q) {
    var s = nums(q), f = /(화씨|섭씨)\s*(-?\d+(?:\.\d+)?)\s*(?:도)?/.exec(s), a, v, rest;
    if (f) { a = f[1] === '화씨' ? 'F' : 'C'; v = +f[2]; rest = s.replace(f[0], ' '); if (!/몇|바꾸|변환|섭씨|화씨|\?/.test(rest)) return null; }
    else { f = UR.exec(s); if (!f) return null; a = ukey(f[2]); v = +f[1]; rest = s.slice(0, f.index) + ' ' + s.slice(f.index + f[0].length); }
    var g = null; U.forEach(function (x) { if (x[1][a]) g = x; }); if (!g) return null;
    var m = UR2.exec(rest), b = m ? ukey(m[1] || m[2]) : '';
    if (!b && g[0] === 'tmp') b = a === 'C' ? 'F' : 'C';
    if (!b && !/(변환|바꿔|환산|convert)/i.test(rest)) return null;
    if (!b) b = { km: 'mi', mi: 'km', kg: 'lb', lb: 'kg', cm: 'in', 'in': 'cm', ft: 'm', m: 'ft', pyeong: 'm2', m2: 'pyeong', g: 'oz', oz: 'g', L: 'gal', gal: 'L' }[a];
    if (!b || !g[1][b] || a === b) return null;
    var o = g[0] === 'tmp' ? (a === 'C' ? v * 9 / 5 + 32 : (v - 32) * 5 / 9) : v * g[1][a] / g[1][b];
    return { from: v, a: USHOW[a] || a, to: Math.round(o * 100) / 100 || +o.toPrecision(3), b: USHOW[b] || b };
  }

  /* ── 날짜·시각 ── */
  var WD = '일월화수목금토', WE = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'], MO = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  function day0(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function plus(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  /* 글에서 날짜를 찾아 { d, cut } */
  function date(q, now) {
    var m, t = day0(now), L = q.toLowerCase();
    function ok(d, x) { return { d: d, cut: x }; }
    if ((m = /(?:(\d{4})\s*년\s*)?(\d{1,2})\s*월\s*(\d{1,2})\s*일/.exec(q))) return fix(+m[1] || 0, +m[2], +m[3], m[0]);
    if ((m = /\b(\d{4})-(\d{1,2})-(\d{1,2})\b/.exec(q))) return fix(+m[1], +m[2], +m[3], m[0]);
    if ((m = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s*(\d{4}))?\b/i.exec(q))) return fix(+m[3] || 0, MO.indexOf(m[1].toLowerCase()) + 1, +m[2], m[0]);
    if ((m = /\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i.exec(q))) return fix(0, MO.indexOf(m[2].toLowerCase()) + 1, +m[1], m[0]);
    if ((m = /글피/.exec(q))) return ok(plus(t, 3), m[0]);
    if ((m = /모레|day after tomorrow/i.exec(q))) return ok(plus(t, 2), m[0]);
    if ((m = /내일|tomorrow/i.exec(q))) return ok(plus(t, 1), m[0]);
    if ((m = /오늘|today|tonight/i.exec(q))) return ok(t, m[0]);
    if ((m = /(\d{1,4})\s*일\s*(뒤|후)|\bin\s+(\d{1,4})\s+days?/i.exec(q))) return ok(plus(t, +(m[1] || m[3])), m[0]);
    if ((m = /(\d{1,2})\s*주\s*(뒤|후)|\bin\s+(\d{1,2})\s+weeks?/i.exec(q))) return ok(plus(t, 7 * +(m[1] || m[3])), m[0]);
    if ((m = /(다음\s*주|담주|이번\s*주)?\s*([일월화수목금토])요일/.exec(q))) return wk(WD.indexOf(m[2]), m[1] ? (/이번/.test(m[1]) ? 0 : 1) : -1, m[0]);
    if ((m = /\b(next\s+|this\s+|on\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/i.exec(L))) return wk(WE.indexOf(m[2]), /next/.test(m[1] || '') ? 1 : -1, m[0]);
    if ((m = /(?:^|\s)(\d{1,2})\s*일(?=\s|$|에|날)/.exec(q))) { var d = new Date(t.getFullYear(), t.getMonth(), +m[1]); if (d < t) d = new Date(t.getFullYear(), t.getMonth() + 1, +m[1]); if (+m[1] < 1 || d.getDate() !== +m[1]) return null; return ok(d, m[0]); }
    return null;
    function fix(y, mo, da, x) { var d = new Date(y || t.getFullYear(), mo - 1, da); if (mo < 1 || mo > 12 || d.getDate() !== da) return null; if (!y && d < t) d = new Date(t.getFullYear() + 1, mo - 1, da); if (d.getDate() !== da) return null; return ok(d, x); }
    function wk(n, w, x) { var c = t.getDay(); if (w < 0) return ok(plus(t, (n - c + 7) % 7), x); var mon = plus(t, -((c + 6) % 7)); return ok(plus(mon, w * 7 + (n + 6) % 7), x); }
  }
  function clock(q) {
    var m = /(오전|오후|아침|점심|저녁|밤|새벽|낮)?\s*(\d{1,2})\s*시(?!간)(?:\s*(반)|\s*(\d{1,2})\s*분)?/.exec(q), h, mi, sure = true;
    if (m) { h = +m[2]; mi = m[3] ? 30 : +(m[4] || 0); if (h > 24 || mi > 59) return null; if (m[1]) { if (/오후|저녁|밤|낮|점심/.test(m[1]) && h < 12 && !(m[1] === '점심' && h > 9)) h += 12; if (/오전|새벽|아침|밤/.test(m[1]) && h === 12 && m[1] !== '낮') h = m[1] === '밤' ? 24 : 0; } else if (h >= 1 && h <= 6) { h += 12; sure = false; } else if (h < 12 && h >= 7) sure = false; return { h: h, m: mi, sure: sure, cut: m[0] }; }
    if ((m = /정오|\bnoon\b/i.exec(q))) return { h: 12, m: 0, sure: true, cut: m[0] };
    if ((m = /자정|\bmidnight\b/i.exec(q))) return { h: 24, m: 0, sure: true, cut: m[0] };
    if ((m = /(?:\bat\s+)?\b(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)(?![a-z])/i.exec(q))) { h = +m[1]; if (h < 1 || h > 12) return null; h = h % 12 + (/p/i.test(m[3]) ? 12 : 0); return { h: h, m: +(m[2] || 0), sure: true, cut: m[0] }; }
    if ((m = /(?:\bat\s+)?\b(\d{1,2}):(\d{2})\b/.exec(q))) return +m[1] < 24 && +m[2] < 60 ? { h: +m[1], m: +m[2], sure: true, cut: m[0] } : null;
    return null;
  }
  function span(q) {
    var s = 0, cut = [], r = /(\d+(?:\.\d+)?)\s*(시간|분|초|hours?|hrs?|minutes?|mins?|seconds?|secs?)(\s*반)?/gi, m;
    while ((m = r.exec(q))) { var u = /^(시간|h)/i.test(m[2]) ? 3600 : /^(분|m)/i.test(m[2]) ? 60 : 1; s += +m[1] * u + (m[3] ? u / 2 : 0); cut.push(m[0]); }
    return s ? { s: Math.round(s), cut: cut } : null;
  }

  /* ── 세계 시각 ── */
  var CITY = { 서울: 'Asia/Seoul', 도쿄: 'Asia/Tokyo', 오사카: 'Asia/Tokyo', 베이징: 'Asia/Shanghai', 상하이: 'Asia/Shanghai', 홍콩: 'Asia/Hong_Kong', 타이베이: 'Asia/Taipei', 방콕: 'Asia/Bangkok', 하노이: 'Asia/Ho_Chi_Minh', 다낭: 'Asia/Ho_Chi_Minh', 호치민: 'Asia/Ho_Chi_Minh', 싱가포르: 'Asia/Singapore', 쿠알라룸푸르: 'Asia/Kuala_Lumpur', 마닐라: 'Asia/Manila', 세부: 'Asia/Manila', 자카르타: 'Asia/Jakarta', 발리: 'Asia/Makassar', 델리: 'Asia/Kolkata', 뭄바이: 'Asia/Kolkata', 카트만두: 'Asia/Kathmandu', 두바이: 'Asia/Dubai', 이스탄불: 'Europe/Istanbul', 런던: 'Europe/London', 파리: 'Europe/Paris', 베를린: 'Europe/Berlin', 로마: 'Europe/Rome', 마드리드: 'Europe/Madrid', 모스크바: 'Europe/Moscow', 카이로: 'Africa/Cairo', 요하네스버그: 'Africa/Johannesburg', 뉴욕: 'America/New_York', 워싱턴: 'America/New_York', 토론토: 'America/Toronto', 시카고: 'America/Chicago', 덴버: 'America/Denver', 로스앤젤레스: 'America/Los_Angeles', 엘에이: 'America/Los_Angeles', 샌프란시스코: 'America/Los_Angeles', 시애틀: 'America/Los_Angeles', 밴쿠버: 'America/Vancouver', 하와이: 'Pacific/Honolulu', 호놀룰루: 'Pacific/Honolulu', 멕시코시티: 'America/Mexico_City', 산티아고: 'America/Santiago', 부에노스아이레스: 'America/Argentina/Buenos_Aires', 상파울루: 'America/Sao_Paulo', 시드니: 'Australia/Sydney', 멜버른: 'Australia/Melbourne', 오클랜드: 'Pacific/Auckland', 괌: 'Pacific/Guam', 울란바토르: 'Asia/Ulaanbaatar', 프놈펜: 'Asia/Phnom_Penh' };
  var CEN = { seoul: '서울', tokyo: '도쿄', osaka: '오사카', beijing: '베이징', shanghai: '상하이', 'hong kong': '홍콩', taipei: '타이베이', bangkok: '방콕', hanoi: '하노이', 'ho chi minh': '호치민', singapore: '싱가포르', manila: '마닐라', jakarta: '자카르타', bali: '발리', delhi: '델리', mumbai: '뭄바이', dubai: '두바이', istanbul: '이스탄불', london: '런던', paris: '파리', berlin: '베를린', rome: '로마', madrid: '마드리드', cairo: '카이로', 'new york': '뉴욕', washington: '워싱턴', toronto: '토론토', chicago: '시카고', 'los angeles': '로스앤젤레스', 'san francisco': '샌프란시스코', seattle: '시애틀', vancouver: '밴쿠버', hawaii: '하와이', honolulu: '호놀룰루', sydney: '시드니', melbourne: '멜버른', auckland: '오클랜드', guam: '괌', santiago: '산티아고' };
  function city(q) { var k, L = q.toLowerCase(); for (k in CITY) if (q.indexOf(k) >= 0) return [k, CITY[k]]; for (k in CEN) if (new RegExp('\\b' + k + '\\b').test(L)) return [k.replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); }), CITY[CEN[k]]]; return null; }

  /* ── 나라 (cfCountry 설정표) ── */
  function cname(c, l) { var L = W.cfCountry && W.cfCountry.life && W.cfCountry.life[c]; if (l !== 'en' && L) return String(L.name || L.n).replace(/^[^\p{L}]+/u, ''); try { return new Intl.DisplayNames([l === 'en' ? 'en' : 'ko'], { type: 'region' }).of(c) || c; } catch (e) { return c; } }
  function country(q) {
    var L = (W.cfCountry && W.cfCountry.life) || {}, best = '', len = 0, low = q.toLowerCase(), k;
    for (k in L) [cname(k, 'ko'), String(L[k].n).replace(/^[^\p{L}]+/u, ''), cname(k, 'en')].forEach(function (n) { if (n.length > len && n.length > 1 && (/[가-힣]/.test(n) ? q.indexOf(n) >= 0 : new RegExp('\\b' + n.toLowerCase().replace(/[^a-z ]/g, '.') + '\\b').test(low))) { best = k; len = n.length; } });
    if (!best && /호주/.test(q)) best = 'AU'; if (!best && /미국/.test(q)) best = 'US'; if (!best && /한국/.test(q)) best = 'KR';
    return L[best] ? best : '';
  }

  var MEMO = /(?:^|\s)(메모|노트|적어\s*(?:줘|둬|놔)|써\s*(?:둬|놔)|기억해\s*(?:줘|둬))|^(?:note|memo)\b|^(?:write down|remember)\b/i, SHOW = /(보여|보기|목록|열어|찾아|뭐\s*있|show|list|open)/i;
  var PLAN = /(일정|약속|스케줄|캘린더|달력|schedule|appointment|calendar|event|remind me)/i, SOS = /(긴급\s*번호|응급|구급차|앰뷸런스|소방차|불났|119|112|911|경찰\s*(?:불러|번호|신고)|\bsos\b|emergency|ambulance|police number|fire department)/i;
  function strip(q, a) { a.forEach(function (x) { if (x) q = q.replace(x, ' '); }); return T(q); }

  function brain(q, o) {
    q = T(q); o = o || {}; var now = o.now || new Date(), m, x, y, ko = /[가-힣]/.test(q); if (!q) return { k: 'none' };
    /* 🆘 가장 먼저 */
    if (SOS.test(q) && !/(메모|note)/i.test(q)) return { k: 'sos', cc: country(q) || o.cc, f: /소방|불났|fire/i.test(q) ? 'f' : /경찰|112|police/i.test(q) ? 'p' : 'm' };
    /* ⏱ */
    x = span(q);
    if (x && !(/\d\s*시(?!간)/.test(q) && !/타이머/.test(q)) && (/(타이머|알람|알려|울려|뒤에?|후에?|재\s*줘|timer|alarm|remind|\bin\b)/i.test(q) || strip(q, x.cut) === '') && !/(계산|몇\s*(?:분|초|시간)|how many)/i.test(q)) {
      if (x.s > 86400) return { k: 'say', id: 'long' };
      return { k: 'timer', s: x.s, t: T(strip(q, x.cut).replace(/(타이머|알람|맞춰|설정해?|시작해?|알려|울려|재|뒤에?|후에?|해|줘|좀|주세요|timer|alarm|set|start|for|remind me|\bin\b|\ban?\b|\bto\b|please)/gi, ' ')) };
    }
    if (/(타이머|timer)/i.test(q)) return { k: 'open', p: 'timer' };
    /* 📝 */
    if (MEMO.test(q)) {
      y = T(q.replace(/^(?:메모|노트)(?:에|로|장에?)?\s*[:：]?\s*/, '').replace(/^(?:note|memo|write down|remember)\s*(?:to|that|:)?\s*/i, '').replace(/(?:라고|고|을|를|은|는)?\s*(?:메모|노트)?\s*(?:에|로)?\s*(?:적어|써|남겨|기억|추가|저장)?\s*해?\s*(?:줘|둬|놔|주세요|해줘)?[.!]?$/, function (z) { return /(메모|노트|적어|써|남겨|기억|줘|둬|놔|주세요)/.test(z) ? '' : z; }));
      if (SHOW.test(q) && y.replace(SHOW, '').replace(/(줘|주세요|메모|노트|장|my|the|notes?|memos?|me|all|해)/gi, '').trim() === '') return { k: 'open', p: 'memo' };
      return y && !/^(장|들?|s)$/.test(y) ? { k: 'memo', t: y } : { k: 'open', p: 'memo' };
    }
    /* 며칠 남았나 · 며칠 뒤는 언제 */
    x = date(q, now);
    var X = /(크리스마스|성탄절|christmas)/i.exec(q); if (!x && X) { y = new Date(now.getFullYear(), 11, 25); if (y < day0(now)) y = new Date(now.getFullYear() + 1, 11, 25); x = { d: y, cut: X[0] }; }
    if (!x && (X = /(새해|신정|new year)/i.exec(q))) x = { d: new Date(now.getFullYear() + 1, 0, 1), cut: X[0] };
    if (x && /(며칠\s*(남|이나)|얼마나\s*남|까지\s*(며칠|몇\s*일)|디데이|d-?day|how many days|days until|days till)/i.test(q)) return { k: 'dday', d: x.d, n: Math.round((Date.UTC(x.d.getFullYear(), x.d.getMonth(), x.d.getDate()) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5) };
    /* 🌍 세계 시각 */
    y = city(q); if (y && /(몇\s*시|시간|시각|time)/i.test(q)) return { k: 'time', city: y[0], tz: y[1] };
    if (/(지금|현재)\s*(몇\s*시|시간|시각)|^몇\s*시|what time is it|current time/i.test(q)) return { k: 'time', city: '', tz: '' };
    if (x && /(무슨\s*요일|며칠|몇\s*일|날짜|언제|what day|what date|date)/i.test(q) && !clock(q)) return { k: 'date', d: x.d };
    if (/(무슨\s*요일|며칠이|몇\s*월\s*며칠|what day is it|what'?s the date)/i.test(q)) return { k: 'date', d: day0(now) };
    /* 🗓 */
    var c = clock(q);
    if (PLAN.test(q) || (x && c && !/(기차|버스|비행기|항공|호텔|숙소|택시|예매|예약\s*(?:해|하|부탁)|날씨|가는\s*법|길\s*안내|train|bus|flight|hotel|taxi|weather|book|ticket)/i.test(q))) {
      y = T(strip(q, [x && x.cut, c && c.cut]).replace(/(일정|약속|스케줄|캘린더|달력)(?:에|을|를|으로|표)?/g, function (z) { return /약속/.test(z) ? '약속' : ' '; }).replace(/(추가|등록|저장|넣어|잡아|만들어|적어)\s*(해)?\s*(줘|주세요)?|(^|\s)(해줘|줘|좀|에|까지)(?=\s|$)/g, ' ').replace(/\b(add|create|schedule|remind me|calendar|an?|event|on|at|to|for|my|please)\b/gi, ' '));
      if (!x && !c) return { k: 'open', p: 'plan', t: SHOW.test(q) ? '' : y.replace(/^약속$/, '') };
      if (SHOW.test(q) && !c) return { k: 'open', p: 'plan', t: '' };
      var d = x ? x.d : day0(now); if (c) d = new Date(d.getFullYear(), d.getMonth(), d.getDate(), c.h, c.m); if (!x && c && d < now) d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, d.getHours(), d.getMinutes());
      return { k: 'plan', d: d, all: !c, sure: !c || c.sure, t: y };
    }
    /* 📏 🧮 */
    if ((y = unit(q))) return { k: 'unit', r: y };
    if ((y = calc(q))) return y.zero ? { k: 'say', id: 'zero' } : { k: 'calc', v: y.v };
    /* 🌐 나라 정보 */
    if (/(통화|화폐|무슨\s*돈|어떤\s*돈|currency)/i.test(q)) return { k: 'money', cc: country(q) || o.cc };
    if (/(무슨\s*말|어떤\s*말|언어|공용어|language)/i.test(q)) return { k: 'lang', cc: country(q) || o.cc };
    if (/(동전|coin)/i.test(q) && /(던|flip|toss)/i.test(q)) return { k: 'coin' };
    if (/(주사위|\bdice\b)/i.test(q)) return { k: 'dice' };
    if (/^(도움말?|뭐\s*할\s*수\s*있|무엇을?\s*할\s*수|help|what can you do)/i.test(q)) return { k: 'help' };
    return { k: 'none', ko: ko };
  }
  W.cfLocal = { brain: brain, cname: cname, date: date, clock: clock, city: city };
})(typeof window !== 'undefined' ? window : globalThis);
