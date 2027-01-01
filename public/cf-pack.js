/* coverfo 📚 정해 둔 번역 — public/cf-pack.js (v921) © 2026 coverfo All Rights Reserved
   · 네 화면만: 🆘 긴급 도움(/world/help/) · 🌏 이 나라 생활(/life/) · 📝 동의 창(#cf-login · .cf-sheet) · ✋ 실행 전 확인 창(#cf-cfm · #cf-did)
   · v921 아랍어 · 말레이어 · 중국어 번체를 더함 · 긴급 도움과 동의 창에는 '자동 번역이라 틀릴 수 있어요' 안내를 붙임 (모든 말)
   · 문장은 cf-pack-en.js · -es · -ja · -ar · -ms · -tw.js 에 있고 그 말을 쓸 때만 받는다. 여기는 찾는 규칙(숫자 · 날짜 · 나라 이름 · 이어 붙인 문장)만
   · 번역 회사에 묻지 않으므로 바로 바뀌고 📱 로컬 모드에서도 된다. 여기에 없는 글은 cf-ui-lang.js 가 하던 대로 한다
   · 나라 · 돈 이름은 폰에 들어 있는 이름표(Intl)를 쓰므로 다른 말에서도 된다
   · 화면 파일은 고치지 않는다. 한국어 문장을 고치면 pack 의 왼쪽 문장도 같이 고쳐야 한다 (안 고치면 그 문장만 기계 번역으로 돌아감) */
(function () {
  'use strict';
  if (window.cfPack) return;
  var CJ = { ja: 1, 'zh-TW': 1 }, D = window.cfPackData = window.cfPackData || {}, BOX = '#cf-login,.cf-sheet,#cf-cfm,#cf-did', KO = /[가-힣]/, MEMO = {}, NM = {}, REV = null;
  var PAGE = /^\/(life|world\/help)(\/|$)/.test(location.pathname);
  var EN = { '나라 고르기': 'Choose a country', '목록에 없는 나라': 'A country not on the list', '기타 나라': 'Other countries' };   /* 고르는 칸은 기계 번역이 되지 않아서 다른 말에서는 영어로 */
  /* 폰의 이름표와 다르게 적은 나라 이름 */
  var ALIAS = { '한국': 'KR', '호주': 'AU', '대만': 'TW', '홍콩': 'HK', '괌': 'GU', '아메리칸사모아': 'AS', '미국령 버진아일랜드': 'VI', '사이판 · 북마리아나': 'MP', '도미니카 연방': 'DM', '도미니카': 'DM', '도미니카공화국': 'DO', '남아프리카공화국': 'ZA', '아랍에미리트': 'AE', '트리니다드토바고': 'TT', '동티모르': 'TL', '파푸아뉴기니': 'PG', '푸에르토리코': 'PR' };
  function names(l, type, st) { var k = l + type + (st || ''); if (!NM[k]) try { NM[k] = new Intl.DisplayNames([l], { type: type, style: st || 'long' }); } catch (e) { NM[k] = null; } return NM[k]; }
  function region(l, c) { try { var v = names(l, 'region', c === 'HK' || c === 'MO' ? 'short' : '').of(c); return v && v !== c ? v : ''; } catch (e) { return ''; } }
  function code(n) {
    if (ALIAS[n]) return ALIAS[n];
    if (!REV) { REV = {}; for (var i = 65; i < 91; i++) for (var j = 65; j < 91; j++) { var c = String.fromCharCode(i, j), v = region('ko', c); if (v && KO.test(v) && (!REV[v] || new Intl.Locale('und-' + c).region === c)) REV[v] = c; } }
    return REV[n] || '';
  }
  function flagOf(s) { var a = Array.from(s); if (a.length !== 2) return ''; var c = a.map(function (x) { return x.codePointAt(0) - 0x1F1E6; }); return c[0] >= 0 && c[0] < 26 && c[1] >= 0 && c[1] < 26 ? String.fromCharCode(65 + c[0], 65 + c[1]) : ''; }
  /* "🇵🇭 필리핀" · "필리핀" → 그 말의 나라 이름 */
  function country(t, l) {
    var m = /^([\u{1F1E6}-\u{1F1FF}]{2})\s+(.+)$/u.exec(t), c = m ? (code(m[2]) === flagOf(m[1]) || !/ · |[.,?!()\d]/.test(m[2]) ? flagOf(m[1]) : '') : code(t), v = c && region(l, c); if (!v) return '';
    if (c === 'MP') v += ' (Saipan)'; return (m ? m[1] + ' ' : '') + v;
  }
  function money(t, l) { var m = /^[가-힣][가-힣\s]* \(([A-Z]{3})\)$/.exec(t); if (!m) return ''; try { var v = names(l, 'currency').of(m[1]); return v && v !== m[1] ? v.charAt(0).toUpperCase() + v.slice(1) + ' (' + m[1] + ')' : ''; } catch (e) { return ''; } }
  function pick(l, en, es, ja, ar, ms, tw) { return { en: en, es: es, ja: ja, ar: ar, ms: ms, 'zh-TW': tw }[l]; }
  function loc(l) { return l === 'ar' ? 'ar-u-nu-latn' : l; }   /* 숫자는 전화번호와 같은 0-9 로 */
  function day(m, d, l) { try { return new Intl.DateTimeFormat(loc(l), { month: 'short', day: 'numeric' }).format(new Date(2028, m - 1, d)); } catch (e) { return m + '/' + d; } }
  function wday(m, d, w, l) { var i = '일월화수목금토'.indexOf(w); try { return day(m, d, l) + ' (' + new Intl.DateTimeFormat(loc(l), { weekday: 'short' }).format(new Date(2028, 0, 2 + i)) + ')'; } catch (e) { return m + '/' + d; } }
  var W = { '기상청': ['National weather service', 'Servicio meteorológico', '気象局', 'الأرصاد الجوية الوطنية', 'Jabatan meteorologi', '氣象局'], '기상환경청': ['National weather service', 'Servicio meteorológico', '気象環境庁', 'الأرصاد الجوية الوطنية', 'Agensi meteorologi', '氣象環境廳'], '기상센터': ['Meteorological center', 'Centro meteorológico', '気象センター', 'مركز الأرصاد الجوية', 'Pusat meteorologi', '氣象中心'], '수문기상청': ['Hydrometeorological service', 'Servicio hidrometeorológico', '水文気象局', 'هيئة الأرصاد الجوية والمائية', 'Jabatan hidrometeorologi', '水文氣象局'], '수문기상센터': ['Hydrometeorological center', 'Centro hidrometeorológico', '水文気象センター', 'مركز الأرصاد الجوية والمائية', 'Pusat hidrometeorologi', '水文氣象中心'] };
  /* 숫자 · 날짜 · 이름이 들어가는 문장. 돌려주는 값이 '' 이면 다음 규칙으로 */
  var R = [
    [/^읽는 법 · (.+?)(?: · (.+))?$/, function (m, l, T) { return m[2] ? T(m[2]) : T('읽기도움'); }],   /* 한글로 적은 소리는 다른 말을 쓰는 사람에게 쓸모가 없어 뺀다 */
    [/^([^가-힣]+) \([가-힣][가-힣\s,·-]*\)$/, function (m) { return m[1]; }],
    [/^(📞 .+?) (\d+)$/, function (m, l, T) { var v = T(m[1]); return v && v + ' ' + m[2]; }],
    [/^💬 (.+)에게 위치 문자$/, function (m, l, T) { var n = m[1] === '비상 연락처' ? pick(l, 'your emergency contact', 'tu contacto de emergencia', '緊急連絡先', 'جهة اتصال الطوارئ', 'kenalan kecemasan', '緊急聯絡人') : m[1]; return '💬 ' + pick(l, 'Text my location to ' + n, 'Enviar mi ubicación a ' + n, n + 'に位置を SMS で送る', 'إرسال موقعي إلى ' + n, 'Hantar lokasi saya kepada ' + n, '傳送位置簡訊給 ' + n); }],
    [/^위도 (-?[\d.]+), 경도 (-?[\d.]+) \(오차 약 (\d+)m\)$/, function (m, l) { return pick(l, 'Latitude ' + m[1] + ', longitude ' + m[2] + ' (accurate to about ' + m[3] + ' m)', 'Latitud ' + m[1] + ', longitud ' + m[2] + ' (margen de unos ' + m[3] + ' m)', '緯度 ' + m[1] + '、経度 ' + m[2] + '(誤差 約' + m[3] + 'm)', 'خط العرض ' + m[1] + '، خط الطول ' + m[2] + ' (بدقة نحو ' + m[3] + ' م)', 'Latitud ' + m[1] + ', longitud ' + m[2] + ' (ketepatan kira-kira ' + m[3] + ' m)', '緯度 ' + m[1] + ',經度 ' + m[2] + '(誤差約 ' + m[3] + ' 公尺)'); }],
    [/^번호는 각국 정부 · 외교부 여행 안내 기준\(([\d-]+) 확인\)이에요$/, function (m, l) { return pick(l, 'These numbers follow government travel advice (checked ' + m[1] + ')', 'Los números siguen los avisos de viaje oficiales (comprobado ' + m[1] + ')', '番号は各国政府・外務当局の渡航案内に基づきます(' + m[1] + ' 確認)', 'الأرقام وفق إرشادات السفر الحكومية (تم التحقق ' + m[1] + ')', 'Nombor ini mengikut nasihat perjalanan kerajaan (disemak ' + m[1] + ')', '號碼依據各國政府的旅遊資訊(' + m[1] + ' 確認)'); }],
    [/^번호는 영국 정부 여행안내에서 확인했어요 \(([\d-]+)\)$/, function (m, l) { return pick(l, 'Numbers checked against UK government travel advice (' + m[1] + ')', 'Números comprobados en los avisos de viaje del gobierno británico (' + m[1] + ')', '番号は英国政府の渡航案内で確認しました(' + m[1] + ')', 'تم التحقق من الأرقام في إرشادات السفر البريطانية (' + m[1] + ')', 'Nombor disemak dengan nasihat perjalanan kerajaan UK (' + m[1] + ')', '號碼已在英國政府旅遊資訊確認(' + m[1] + ')'); }],
    [/^번호는 공개된 긴급번호 목록 2곳에서 같은 것을 확인했어요 \(([\d-]+) · 정부 안내로는 아직 확인 전\)$/, function (m, l) { return pick(l, 'Two public emergency number lists show the same numbers (' + m[1] + ' · not yet checked against government advice)', 'Dos listas públicas muestran los mismos números (' + m[1] + ' · aún sin comprobar con avisos oficiales)', '公開された緊急番号一覧 2か所で同じ番号を確認しました(' + m[1] + '・政府の案内ではまだ未確認)', 'تظهر الأرقام نفسها في قائمتين منشورتين لأرقام الطوارئ (' + m[1] + ' · لم يتم التحقق منها بعد وفق إرشادات حكومية)', 'Dua senarai awam nombor kecemasan menunjukkan nombor yang sama (' + m[1] + ' · belum disemak dengan nasihat kerajaan)', '已在 2 份公開的緊急號碼清單確認相同(' + m[1] + ' · 尚未以政府資訊確認)'); }],
    [/^이 나라에서 확인된 (.+) 연결은 아직 없어요$/, function (m, l, T) { var a = m[1].split(' · ').map(T); if (a.some(function (x) { return !x; })) return ''; a = a.join(' · '); return pick(l, 'No confirmed link in this country yet: ' + a, 'Aún no hay enlace confirmado en este país: ' + a, 'この国で確認できたリンクはまだありません:' + a, 'لا يوجد رابط مؤكد في هذا البلد بعد: ' + a, 'Belum ada pautan yang disahkan di negara ini: ' + a, '這個國家尚無已確認的連結:' + a); }],
    [/^필수 칸 (\d+)개를 먼저 눌러 주세요$/, function (m, l) { return pick(l, 'Please tick the required boxes first (' + m[1] + ' left)', 'Marca primero las casillas obligatorias (faltan ' + m[1] + ')', '先に必須項目をチェックしてください(残り ' + m[1] + ' 件)', 'يُرجى تحديد الخانات الإلزامية أولًا (المتبقي ' + m[1] + ')', 'Sila tandakan kotak wajib dahulu (tinggal ' + m[1] + ')', '請先勾選必填項目(還有 ' + m[1] + ' 項)'); }],
    [/^⚠️ 설정한 나라\((.+)\)와 달라요\. 개인정보 기준과 쓸 수 있는 기능은 접속한 나라를 따라요\.$/, function (m, l) { var c = country(m[1], l) || m[1]; return '⚠️ ' + pick(l, 'This differs from the country you set (' + c + '). Privacy rules and available features follow the country you are connecting from.', 'No coincide con el país que elegiste (' + c + '). Las normas de privacidad y las funciones disponibles dependen del país de conexión.', '設定した国(' + c + ')と違います。個人情報の基準と使える機能は、接続している国に従います。', 'يختلف هذا عن البلد الذي حددته (' + c + '). تتبع قواعد الخصوصية والميزات المتاحة البلد الذي تتصل منه.', 'Ini berbeza daripada negara yang anda tetapkan (' + c + '). Peraturan privasi dan ciri yang tersedia mengikut negara sambungan anda.', '與您設定的國家(' + c + ')不同。隱私標準與可用功能依您連線的國家而定。'); }],
    [/^“(.*)” 검색 결과$/, function (m, l) { return pick(l, 'Search results for “' + m[1] + '”', 'Resultados de “' + m[1] + '”', '「' + m[1] + '」の検索結果', 'نتائج البحث عن «' + m[1] + '»', 'Hasil carian untuk “' + m[1] + '”', '「' + m[1] + '」的搜尋結果'); }],
    [/^(\d+)월 (\d+)일\((.)\)$/, function (m, l) { return wday(m[1], m[2], m[3], l); }],
    [/^(\d+)명$/, function (m, l) { return pick(l, m[1] === '1' ? '1 person' : m[1] + ' people', m[1] === '1' ? '1 persona' : m[1] + ' personas', m[1] + '名', 'عدد الأشخاص: ' + m[1], m[1] + ' orang', m[1] + ' 人'); }],
    [/^(.+) ~ (.+)$/, function (m, l, T) { var a = T(m[1]), b = T(m[2]); return a && b && a + ' – ' + b; }],
    [/^(.+) 버스 예매$/, function (m, l, T) { var a = KO.test(m[1]) ? T(m[1]) : m[1]; return a && a + ' · ' + T('버스 예매'); }],
    [/^(.*[가-힣“].*) (들려주기|크게 보여주기)$/, function (m, l, T) { var a = T(m[1]); return a && T(m[2]) + ': ' + a; }],
    [/^⚠️ 폰 시간대는 (.+), 접속은 (.+) 로 보여요 — 위 나라 칸이 지금 있는 나라가 맞는지 확인하세요$/, function (m, l, T) { var a = T(m[1]), b = T(m[2]); return a && b && '⚠️ ' + pick(l, 'Your phone’s time zone says ' + a + ', but your connection says ' + b + '. Please check that the country above is where you are now', 'La zona horaria del teléfono indica ' + a + ' y la conexión, ' + b + '. Comprueba que el país de arriba es donde estás ahora', 'スマホの時間帯は' + a + '、接続は' + b + 'です。上の国が今いる国か確認してください', 'المنطقة الزمنية لهاتفك تشير إلى ' + a + '، لكن اتصالك يشير إلى ' + b + '. تأكد من أن البلد أعلاه هو مكانك الآن', 'Zon waktu telefon anda ialah ' + a + ', tetapi sambungan anda menunjukkan ' + b + '. Sila pastikan negara di atas ialah tempat anda berada sekarang', '手機時區為' + a + ',連線位置為' + b + '。請確認上方國家是否為您目前所在的國家'); }],
    [/^⚠️ 지금 (.+) 번호예요 \(접속은 (.+)\)\. 다른 나라에 있으면 ✕ 를 누르고 나라를 바꾸세요$/, function (m, l, T) { var a = T(m[1]), b = T(m[2]); return a && b && '⚠️ ' + pick(l, 'These numbers are for ' + a + ' (your connection says ' + b + '). If you are in another country, tap ✕ and change the country', 'Estos números son de ' + a + ' (la conexión indica ' + b + '). Si estás en otro país, toca ✕ y cambia el país', '今は' + a + 'の番号です(接続は' + b + ')。別の国にいる場合は ✕ を押して国を変えてください', 'هذه أرقام ' + a + ' (اتصالك يشير إلى ' + b + '). إذا كنت في بلد آخر فاضغط ✕ وغيّر البلد', 'Nombor ini untuk ' + a + ' (sambungan anda menunjukkan ' + b + '). Jika anda di negara lain, tekan ✕ dan tukar negara', '目前顯示的是' + a + '的號碼(連線位置為' + b + ')。若您在其他國家,請按 ✕ 變更國家'); }],
    [/^오류 (\d+)$/, function (m, l, T) { return T('오류') + ' ' + m[1]; }],
    [/^(.+?) (기상청|기상환경청|기상센터|수문기상청|수문기상센터)( \([A-Z]+\))?$/, function (m, l) { var c = country(m[1], l); return c && pick(l, W[m[2]][0] + ', ' + c, W[m[2]][1] + ' (' + c + ')', c + ' ' + W[m[2]][2], W[m[2]][3] + ' (' + c + ')', W[m[2]][4] + ' (' + c + ')', c + W[m[2]][5]) + (m[3] || ''); }],
    [/^([가-힣]+) ([A-Za-z][A-Za-z ]+)$/, function (m, l) { var c = country(m[1], l); return c && m[2] + ' (' + c + ')'; }]
  ];
  /* 확인 창의 작은 줄에만 — 이용자가 쓴 말(곳 이름 · 물건)이 섞여 있어 모르는 토막은 그대로 둔다 (번역 회사로 보내지 않음) */
  var LOOSE = [
    [/^(.+)까지$/, function (m, l) { return pick(l, 'to ' + m[1], 'hasta ' + m[1], m[1] + 'まで', 'إلى ' + m[1], 'ke ' + m[1], '到 ' + m[1]); }], [/^(.+) 출발$/, function (m, l) { return pick(l, 'from ' + m[1], 'desde ' + m[1], m[1] + '発', 'من ' + m[1], 'dari ' + m[1], m[1] + ' 出發'); }], [/^도착은 사이트에서$/, function (m, l) { return pick(l, 'destination on the site', 'destino en el sitio', '到着はサイトで', 'الوجهة في الموقع', 'destinasi di laman tersebut', '目的地請在網站選擇'); }],
    [/^(.+) 번호로$/, function (m, l) { return pick(l, 'to ' + m[1], 'al ' + m[1], m[1] + ' 宛て', 'إلى ' + m[1], 'kepada ' + m[1], '傳送至 ' + m[1]); }], [/^카카오맵 길찾기$/, function (m, l) { return pick(l, 'KakaoMap directions', 'Rutas en KakaoMap', 'カカオマップの経路', 'مسارات KakaoMap', 'Laluan KakaoMap', 'KakaoMap 路線'); }], [/^Google Maps 대중교통$/, function (m, l) { return pick(l, 'Google Maps public transport', 'Transporte público en Google Maps', 'Google マップの公共交通', 'النقل العام في خرائط Google', 'Pengangkutan awam Google Maps', 'Google 地圖大眾運輸'); }],
    [/^익스피디아 (항공권|렌터카)$/, function (m, l) { return 'Expedia ' + (m[1] === '항공권' ? pick(l, 'flights', 'vuelos', '航空券', 'رحلات جوية', 'penerbangan', '機票') : pick(l, 'car rental', 'coches de alquiler', 'レンタカー', 'استئجار سيارات', 'sewa kereta', '租車')); }], [/^쿠팡$/, function () { return 'Coupang'; }], [/^(.+)에서 더 찾아보기$/, function (m, l) { var n = m[1] === '쿠팡' ? 'Coupang' : m[1]; return pick(l, 'See more on ' + n, 'Ver más en ' + n, n + ' でもっと探す', 'المزيد على ' + n, 'Lihat lagi di ' + n, '在 ' + n + ' 查看更多'); }], [/^(쇼핑|[^·]+ (?:예약|예매|주문|보내기)) 확인$/, function (m, l, T) { var a = T(m[1]); return a && pick(l, 'Confirm: ', 'Confirmar: ', '確認:', 'تأكيد: ', 'Sahkan: ', '確認:') + a; }]
  ];
  function find(t, l, loose) {
    var P = D[l], i, m, v, T = function (x) { return tr(x, l, loose); };
    if (!KO.test(t)) return t;
    if (P && P[t]) return P[t];
    if ((v = country(t, l) || money(t, l))) return v;
    if (!P) return '';
    for (i = 0; i < R.length; i++) if ((m = R[i][0].exec(t)) && (v = R[i][1](m, l, T))) return v;
    if (loose) for (i = 0; i < LOOSE.length; i++) if ((m = LOOSE[i][0].exec(t)) && (v = LOOSE[i][1](m, l, T))) return v;
    if ((m = /^((?:ℹ️\s*)|[^\p{L}\p{N}“(]+)(.+)$/u.exec(t)) && m[1].indexOf('⚠️ 설정') < 0 && (v = tr(m[2], l, loose))) return m[1] + v;   /* 앞의 그림 */
    if ((m = /^(.+)( ›| ·)$/.exec(t)) && (v = tr(m[1], l, loose))) return v + m[2];
    var a = t.replace(/([가-힣)\d]\.)\s+/g, '$1\n').split('\n'); if (a.length > 1) { a = a.map(T); if (a.every(Boolean)) return a.join(CJ[l] ? '' : ' '); }
    if (/[가-힣)\d]\.$/.test(t) && a.length === 1 && (v = tr(t.slice(0, -1), l, loose))) return v + (CJ[l] ? '。' : '.');
    a = t.split(' · '); for (i = a.length - 1; i > 0; i--) { var x = tr(a.slice(0, i).join(' · '), l, false), y; if (x && (y = tr(a.slice(i).join(' · '), l, loose))) return x + ' · ' + y; }
    if (loose) return a.length > 1 ? a.map(function (s) { return tr(s, l, false) || tr(s, l, true) || s; }).join(' · ') : t;
    return '';
  }
  function tr(t, l, loose) { var k = l + (loose ? '~' : '|') + t; if (!(k in MEMO)) { MEMO[k] = ''; MEMO[k] = find(t, l, loose); } return MEMO[k]; }
  /* 고르는 칸의 나라 이름 — 이름을 바꾸고 그 말의 차례로 다시 늘어놓는다. 값은 그대로 */
  function selects(l) {
    if (!PAGE) return;
    [].forEach.call(document.querySelectorAll('select#co,select#nat'), function (s) {
      var o = [].slice.call(s.options); var sig = o.map(function (x) { return x.text; }).join('|'); if (s.__pk === sig || !KO.test(sig)) return;
      var v = s.value, me = o.filter(function (x) { return x.value === 'KR'; })[0], top = me && s.id === 'co' ? 'KR' : '';
      o.forEach(function (x) { var t = x.text.trim(), i = t.replace(/^🌍 /, ''), n = tr(t, l) || (EN[i] ? t.replace(i, EN[i]) : ''); if (n) x.text = n; });
      function nm(x) { return x.text.replace(/^[^\p{L}]+/u, ''); } function rank(x) { return x.value === '' ? 0 : x.value === top && top ? 1 : x.value === 'XX' ? 3 : 2; }
      o.sort(function (a, b) { return rank(a) - rank(b) || nm(a).localeCompare(nm(b), l); }).forEach(function (x) { s.appendChild(x); }); s.value = v; s.__pk = [].map.call(s.options, function (x) { return x.text; }).join('|');
    });
  }
  function labels(l) {   /* 화면 읽어 주기(접근성) 이름 · 확인 창의 예시 글 */
    if (!D[l]) return;
    [].forEach.call(document.querySelectorAll(PAGE ? '[aria-label]' : '.cf-sheet[aria-label],#cf-cfm[aria-label],#cf-cfm [aria-label]'), function (e) { var t = e.getAttribute('aria-label') || ''; if (!KO.test(t) || e.closest('[data-cf-noui]')) return; var v = tr(t, l, e.id === 'cf-cfm'); if (v && v !== t) e.setAttribute('aria-label', v); });
    var i = document.querySelector('#cf-cfm input[placeholder]'), p = i && i.getAttribute('placeholder'), c = { '예) 내일 부산': 'Busan', '예) 내일 제주': 'Jeju', '예) 내일 서울에서 부산': 'Seoul → Busan' }[p]; if (c) i.setAttribute('placeholder', pick(l, 'e.g. ', 'p. ej.: ', '例)', 'مثال: ', 'cth. ', '例)') + (({ ja: { Busan: '釜山', Jeju: '済州', 'Seoul → Busan': 'ソウル → 釜山' }, 'zh-TW': { Busan: '釜山', Jeju: '濟州', 'Seoul → Busan': '首爾 → 釜山' }, ar: { Busan: 'بوسان', Jeju: 'جيجو', 'Seoul → Busan': 'من سيول إلى بوسان' } }[l] || {})[c] || c));
  }
  /* v921 ℹ️ 자동 번역 안내 — 긴급 도움(맨 위 · SOS 화면)과 동의 창에. 한국어로 넣으면 이 파일이나 기계 번역이 바꾼다. 로컬 모드라 기계 번역을 못 하는 말은 영어로 */
  var N1 = '이 화면은 자동 번역(AI)이고 원어민이 확인하지 않아 틀린 곳이 있을 수 있어요. 급하거나 중요한 일은 현지 사람이나 긴급번호 안내원에게 직접 확인하세요.', N2 = '이해를 돕는 자동 번역(AI)이고 원어민이 확인하지 않았어요. 뜻이 다르면 한국어 원문이 기준이에요.';
  EN[N1] = 'This page is an automatic (AI) translation that no native speaker has checked, so it may contain mistakes. For anything urgent or important, confirm with local people or the emergency operator.';
  EN[N2] = 'This is an automatic (AI) translation to help you understand, not checked by a native speaker. If the meaning differs, the Korean original applies.';
  function note(l) {
    var lo = false; try { lo = !D[l] && window.cfMode && window.cfMode.get() === 'local'; } catch (e) {}
    function put(box, before, t, css) { if (!box || box.querySelector('.cf-pk-note')) return; var p = document.createElement('div'); p.className = 'cf-pk-note'; p.setAttribute('role', 'note'); p.style.cssText = 'font-size:12.5px;line-height:1.55;font-weight:400;' + css; p.textContent = 'ℹ️ ' + (lo ? EN[t] : t); box.insertBefore(p, before); }
    if (/^\/world\/help/.test(location.pathname)) {
      put(document.querySelector('main .warn > span:last-child'), null, N1, 'margin-top:8px');
      var q = document.getElementById('ovSrc'); if (q && q.parentNode) put(q.parentNode, q.nextSibling, N1, 'margin:8px 0 0;color:#5B6478');
    }
    put(document.querySelector('#cf-login .cf-where'), null, N2, 'margin-top:8px');
    [].forEach.call(document.querySelectorAll('#cf-mic-ask .b,#cf-qc-ask .b'), function (b) { put(b, b.querySelector('.r'), N2, 'margin-top:10px;color:#5a5078'); });
  }
  window.cfPack = {
    has: { en: 1, es: 1, ja: 1, ar: 1, ms: 1, 'zh-TW': 1 },
    /* 이 칸이 네 화면 안인가 */
    at: function (el) { return PAGE || !!(el && el.closest && el.closest(BOX)); },
    get: function (t, l, el) { var c = el && el.closest ? el.closest('#cf-cfm') : null; var s = String(t || '').trim(), k = s.replace(/(카카오(?:톡|맵|T| T))®/g, '$1'), v = tr(k, l, !!c);
      return v && k !== s ? v.replace(/(KakaoTalk|KakaoMap|Kakao T|カカオトーク|カカオマップ|カカオT|카카오톡|카카오맵)(?!®)/, '$1®') : v; },
    after: function (l) { selects(l); labels(l); try { note(l); } catch (e) {} },
    tr: tr
  };
})();
