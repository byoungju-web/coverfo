/* coverfo 화면 언어 — 포도톡(pt2.js)의 "화면 언어"와 같은 방식
   ① v919 말을 정하는 순서: 직접 고른 말 → 폰 언어 → 지금 있는 나라의 말(폰 언어를 지원하지 않을 때) → 영어
      · 한국어는 폰 언어가 한국어이거나 직접 골랐을 때만 (전에는 모르는 말이면 한국어로 보였음)
      · 지도·택시·긴급번호 같은 기능의 나라는 그대로 country() — 말과 따로 움직인다
   ② 화면의 한국어 글자를 모아 번역해 바꿔 넣고, 한 번 번역한 문장은 이 기기(localStorage)에 적어 둔다 → 다음부터 즉시
   ③ 번역기: 구글(무료) → MyMemory(무료) 순. 키 필요 없음
   ④ 같은 값을 답변 언어(cf-answer-lang)에도 넣어 AI 답변·렌즈 분석·음성 인식 언어가 함께 바뀐다
   홈(landing-html.ts)과 채팅(/chat, root.tsx)에서 같은 파일을 쓴다. */
(function () {
  if (window.cfUiLang) return;
  var LANGS = [
    ["auto", "🌐", "자동(폰 언어)"],
    ["ko", "🇰🇷", "한국어"],
    ["en", "🇺🇸", "English"],
    ["zh", "🇨🇳", "中文"],
    ["ja", "🇯🇵", "日本語"],   /* v767 일본·베트남·태국에서 그 나라 말로 (전에는 영어로 보였음) — 짧은 이름은 아래 용어집(일본어), 나머지는 기계 번역 */
    ["vi", "🇻🇳", "Tiếng Việt"],
    ["th", "🇹🇭", "ภาษาไทย"],
    ["hi", "🇮🇳", "हिन्दी"],
    ["es", "🇪🇸", "Español"],
    ["fr", "🇫🇷", "Français"],
    ["de", "🇩🇪", "Deutsch"],
    ["it", "🇮🇹", "Italiano"],   /* v772 이탈리아·튀르키예·인도네시아·말레이시아에서 그 나라 말로 (전에는 영어로 보였음) — 기계 번역 */
    ["tr", "🇹🇷", "Türkçe"],
    ["id", "🇮🇩", "Bahasa Indonesia"],
    ["ms", "🇲🇾", "Bahasa Melayu"],
    ["pt", "🇵🇹", "Português"],   /* v773 포르투갈·브라질·네덜란드·체코·그리스에서 그 나라 말로 — 기계 번역 */
    ["nl", "🇳🇱", "Nederlands"],
    ["cs", "🇨🇿", "Čeština"],
    ["el", "🇬🇷", "Ελληνικά"],
    ["hr", "🇭🇷", "Hrvatski"],   /* v774 크로아티아·헝가리·몽골·캄보디아·라오스·우즈베키스탄에서 그 나라 말로 — 기계 번역 */
    ["hu", "🇭🇺", "Magyar"],
    ["mn", "🇲🇳", "Монгол"],
    ["km", "🇰🇭", "ខ្មែរ"],
    ["lo", "🇱🇦", "ລາວ"],
    ["uz", "🇺🇿", "Oʻzbekcha"],
    ["da", "🇩🇰", "Dansk"],   /* v775 북유럽·네팔·스리랑카·카자흐스탄에서 그 나라 말로 — 기계 번역 */
    ["sv", "🇸🇪", "Svenska"],
    ["no", "🇳🇴", "Norsk"],
    ["fi", "🇫🇮", "Suomi"],
    ["is", "🇮🇸", "Íslenska"],
    ["ne", "🇳🇵", "नेपाली"],
    ["si", "🇱🇰", "සිංහල"],
    ["kk", "🇰🇿", "Қазақша"],
    ["pl", "🇵🇱", "Polski"],   /* v776 폴란드에서 폴란드어로 — 기계 번역 */
    ["ro", "🇷🇴", "Română"],   /* v777 루마니아·조지아·슬로베니아·에스토니아·케냐·탄자니아에서 그 나라 말로 — 기계 번역 */
    ["ka", "🇬🇪", "ქართული"],
    ["sl", "🇸🇮", "Slovenščina"],
    ["et", "🇪🇪", "Eesti"],
    ["sw", "🇰🇪", "Kiswahili"],
    ["bg", "🇧🇬", "Български"],   /* v778 불가리아·세르비아·슬로바키아·라트비아·리투아니아·아르메니아·아제르바이잔에서 그 나라 말로 — 기계 번역 */
    ["sr", "🇷🇸", "Srpski"],
    ["sk", "🇸🇰", "Slovenčina"],
    ["lv", "🇱🇻", "Latviešu"],
    ["lt", "🇱🇹", "Lietuvių"],
    ["hy", "🇦🇲", "Հայերեն"],
    ["az", "🇦🇿", "Azərbaycanca"],
    ["sq", "🇦🇱", "Shqip"],   /* v779 알바니아에서 알바니아어로 — 기계 번역 */
    ["zh-TW", "🇹🇼", "中文(繁體)"],   /* v919 번체 · 필리핀어 · 아랍어 · 히브리어 · 우크라이나어 · 우르두어 (맨 위 목록에 이미 있던 러시아어 · 벵골어 · 미얀마어도 함께) — 기계 번역 */
    ["tl", "🇵🇭", "Filipino"],
    ["ar", "🌍", "العربية"],
    ["he", "🇮🇱", "עברית"],
    ["uk", "🇺🇦", "Українська"],
    ["ur", "🇵🇰", "اردو"],
    ["ru", "🌍", "Русский"],
    ["bn", "🇧🇩", "বাংলা"],
    ["my", "🇲🇲", "မြန်မာ"],
    ["mk", "🇲🇰", "Македонски"]   /* v780 북마케도니아에서 마케도니아어로 — 기계 번역 */
  ];
  /* 시간대 도시 → [말, 나라 이름, 나라 코드]. 나라 코드는 cf-quick.js(빠른 실행: 지도·쇼핑·송금·숙소를 나라별 앱으로)가 쓴다 */
  var TZ = {
    Seoul: ["ko", "대한민국", "KR"], Pyongyang: ["ko", "조선", "KP"],
    Tokyo: ["ja", "일본", "JP"], Shanghai: ["zh", "중국", "CN"], Chongqing: ["zh", "중국", "CN"], Hong_Kong: ["zh", "홍콩", "HK"], Taipei: ["zh", "대만", "TW"], Macau: ["zh", "마카오", "MO"],
    Kolkata: ["hi", "인도", "IN"], Calcutta: ["hi", "인도", "IN"],
    Madrid: ["es", "스페인", "ES"], Mexico_City: ["es", "멕시코", "MX"], Bogota: ["es", "콜롬비아", "CO"], Buenos_Aires: ["es", "아르헨티나", "AR"], Santiago: ["es", "칠레", "CL"], Lima: ["es", "페루", "PE"],
    Paris: ["fr", "프랑스", "FR"], Brussels: ["fr", "벨기에", "BE"],
    Berlin: ["de", "독일", "DE"], Vienna: ["de", "오스트리아", "AT"], Zurich: ["de", "스위스", "CH"],
    New_York: ["en", "미국", "US"], Detroit: ["en", "미국", "US"], Chicago: ["en", "미국", "US"], Denver: ["en", "미국", "US"], Los_Angeles: ["en", "미국", "US"], Phoenix: ["en", "미국", "US"], Anchorage: ["en", "미국", "US"], Honolulu: ["en", "미국", "US"], Boise: ["en", "미국", "US"],
    Toronto: ["en", "캐나다", "CA"], Vancouver: ["en", "캐나다", "CA"], Edmonton: ["en", "캐나다", "CA"], Winnipeg: ["en", "캐나다", "CA"], Halifax: ["en", "캐나다", "CA"],
    London: ["en", "영국", "GB"], Dublin: ["en", "아일랜드", "IE"],
    Sydney: ["en", "호주", "AU"], Melbourne: ["en", "호주", "AU"], Brisbane: ["en", "호주", "AU"], Perth: ["en", "호주", "AU"], Adelaide: ["en", "호주", "AU"], Auckland: ["en", "뉴질랜드", "NZ"], Singapore: ["en", "싱가포르", "SG"], Manila: ["en", "필리핀", "PH"],
    Bangkok: ["th", "태국", "TH"], Ho_Chi_Minh: ["vi", "베트남", "VN"], Jakarta: ["id", "인도네시아", "ID"],
    Rome: ["it", "이탈리아", "IT"], Amsterdam: ["nl", "네덜란드", "NL"], Lisbon: ["pt", "포르투갈", "PT"], Sao_Paulo: ["pt", "브라질", "BR"], Dubai: ["ar", "아랍에미리트", "AE"],
    Riyadh: ["ar", "사우디아라비아", "SA"], Istanbul: ["tr", "튀르키예", "TR"], Warsaw: ["pl", "폴란드", "PL"], Stockholm: ["sv", "스웨덴", "SE"], Oslo: ["no", "노르웨이", "NO"], Copenhagen: ["da", "덴마크", "DK"], Helsinki: ["fi", "핀란드", "FI"],
    Athens: ["el", "그리스", "GR"], Budapest: ["hu", "헝가리", "HU"], Bratislava: ["sk", "슬로바키아", "SK"], Sofia: ["bg", "불가리아", "BG"], Zagreb: ["hr", "크로아티아", "HR"], Belgrade: ["sr", "세르비아", "RS"],
    Ljubljana: ["sl", "슬로베니아", "SI"], Sarajevo: ["bs", "보스니아 헤르체고비나", "BA"], Tirane: ["sq", "알바니아", "AL"], Skopje: ["mk", "북마케도니아", "MK"], Chisinau: ["ro", "몰도바", "MD"], Minsk: ["ru", "벨라루스", "BY"],
    Kuala_Lumpur: ["ms", "말레이시아", "MY"], Johannesburg: ["en", "남아프리카", "ZA"], Cairo: ["ar", "이집트", "EG"], Karachi: ["ur", "파키스탄", "PK"], Dhaka: ["bn", "방글라데시", "BD"],
    /* v317: 여행·외국인 근로자가 많은 곳 — 전에는 목록에 없어 한국으로 처리되던 시간대 */
    Guam: ["en", "괌", "GU"], Saipan: ["en", "사이판", "MP"], Makassar: ["id", "인도네시아", "ID"], Jayapura: ["id", "인도네시아", "ID"], Pontianak: ["id", "인도네시아", "ID"], Phnom_Penh: ["km", "캄보디아", "KH"], Yangon: ["my", "미얀마", "MM"], Rangoon: ["my", "미얀마", "MM"], Kathmandu: ["ne", "네팔", "NP"], Katmandu: ["ne", "네팔", "NP"], Tashkent: ["uz", "우즈베키스탄", "UZ"], Samarkand: ["uz", "우즈베키스탄", "UZ"], Ulaanbaatar: ["mn", "몽골", "MN"], Ulan_Bator: ["mn", "몽골", "MN"], Vientiane: ["lo", "라오스", "LA"], Saigon: ["vi", "베트남", "VN"], Colombo: ["si", "스리랑카", "LK"], Almaty: ["kk", "카자흐스탄", "KZ"], Moscow: ["ru", "러시아", "RU"], Vladivostok: ["ru", "러시아", "RU"]
  };
  function LS(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function LSS(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function tzGuess() {
    try { var tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; var city = tz.split("/").pop(); if (TZ[city]) return TZ[city]; } catch (e) {}
    try { var nl = (navigator.language || "").slice(0, 2).toLowerCase(); for (var i = 1; i < LANGS.length; i++) if (LANGS[i][0] === nl) return [nl, ""]; } catch (e2) {}
    return ["ko", "대한민국"];
  }
  function pick() { return LS("cf_ui") || "auto"; }
  function lang() {
    var p = pick(); if (p !== "auto") return p;
    return phoneLang() || countryLang() || "en";
  }
  function has(l) { for (var i = 1; i < LANGS.length; i++) if (LANGS[i][0] === l) return true; return false; }
  /* v919 폰 언어 — 폰에 적힌 순서대로 보고, 지원하는 첫 번째 말 */
  var SAME = { fil: "tl", nb: "no", nn: "no", iw: "he", "in": "id" };
  function norm(x) {
    var s = String(x || "").toLowerCase().replace(/_/g, "-"), p = s.split("-")[0];
    if (p === "zh") return /-(hant|tw|hk|mo)(-|$)/.test(s) ? "zh-TW" : "zh";
    p = SAME[p] || p; return has(p) ? p : "";
  }
  function phoneLang() {
    try { var a = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language]; for (var i = 0; i < a.length; i++) { var l = norm(a[i]); if (l) return l; } } catch (e) {}
    return "";
  }
  /* v919 지금 있는 나라의 말 — 폰 언어를 지원하지 않을 때만. 한국에 있다는 이유로 한국어를 보이지는 않는다 */
  var CL = { TW: "zh-TW", HK: "zh-TW", MO: "zh-TW", QA: "ar", KW: "ar", IQ: "ar", IL: "he", UA: "uk", AM: "hy", BN: "ms", SR: "nl", TL: "pt",
    PR: "es", GT: "es", SV: "es", HN: "es", NI: "es", CR: "es", PA: "es", BO: "es", UY: "es", PY: "es", DO: "es", EC: "es" };
  function countryLang() {
    try { var c = country(), l = CL[c] || ""; if (!l) for (var k in TZ) if (TZ[k][2] === c) { l = TZ[k][0]; break; } return l && l !== "ko" && has(l) ? l : ""; } catch (e) { return ""; }
  }
  /* v919 오른쪽에서 왼쪽으로 쓰는 말 */
  var RTL = { ar: 1, he: 1, ur: 1 };
  /* v317: 시간대로 못 맞추면 접속 나라(서버 /api/where — Cloudflare 가 알려주는 나라 코드. 위치(GPS)는 받지 않는다). 이 탭에서 한 번만 묻는다 */
  var CN = { KR: "대한민국", US: "미국", JP: "일본", CN: "중국", TW: "대만", HK: "홍콩", MO: "마카오", TH: "태국", VN: "베트남", PH: "필리핀", ID: "인도네시아", MY: "말레이시아", SG: "싱가포르", KH: "캄보디아", MM: "미얀마", LA: "라오스", NP: "네팔", UZ: "우즈베키스탄", MN: "몽골", KZ: "카자흐스탄", LK: "스리랑카", IN: "인도", BD: "방글라데시", PK: "파키스탄", GU: "괌", MP: "사이판", AU: "호주", NZ: "뉴질랜드", CA: "캐나다", GB: "영국", FR: "프랑스", DE: "독일", IT: "이탈리아", ES: "스페인", PT: "포르투갈", NL: "네덜란드", RU: "러시아", TR: "튀르키예", AE: "아랍에미리트", SA: "사우디아라비아", EG: "이집트", MX: "멕시코", BR: "브라질" };
  function ipCountry() { try { return sessionStorage.getItem("cf_ipc") || ""; } catch (e) { return ""; } }
  function askIp() {
    try { if (sessionStorage.getItem("cf_ipc") != null) return; sessionStorage.setItem("cf_ipc", ""); } catch (e) { return; }
    try { fetch("/api/where", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { var c = j && /^[A-Z]{2}$/.test(j.country || "") ? j.country : ""; try { sessionStorage.setItem("cf_ipc", c); } catch (e) {} }).catch(function () {}); } catch (e) {}
  }
  /* v757 🌍 전 세계 시간대 → 나라 (IANA zone.tab + 옛 이름 링크, 542개 시간대 · 공개 자료). 폰이 자동 시간대(통신망·위치)를 쓰면 그 나라로 맞춰짐 · GPS 는 받지 않음 */
  var ZCS = "AD:Europe/Andorra|AE:Asia/Dubai|AF:Asia/Kabul|AG:America/Antigua|AI:America/Anguilla|AL:Europe/Tirane|AM:Asia/Yerevan|AO:Africa/Luanda|AQ:Antarctica/Casey,Antarctica/Davis,Antarctica/DumontDUrville,Antarctica/Mawson,Antarctica/McMurdo,Antarctica/Palmer,Antarctica/Rothera,Antarctica/South_Pole,Antarctica/Syowa,Antarctica/Troll,Antarctica/Vostok|AR:America/Argentina/Buenos_Aires,America/Argentina/Catamarca,America/Argentina/ComodRivadavia,America/Argentina/Cordoba,America/Argentina/Jujuy,America/Argentina/La_Rioja,America/Argentina/Mendoza,America/Argentina/Rio_Gallegos,America/Argentina/Salta,America/Argentina/San_Juan,America/Argentina/San_Luis,America/Argentina/Tucuman,America/Argentina/Ushuaia,America/Buenos_Aires,America/Catamarca,America/Cordoba,America/Jujuy,America/Mendoza,America/Rosario|AS:Pacific/Pago_Pago,Pacific/Samoa,US/Samoa|AT:Europe/Vienna|AU:Antarctica/Macquarie,Australia/ACT,Australia/Adelaide,Australia/Brisbane,Australia/Broken_Hill,Australia/Canberra,Australia/Currie,Australia/Darwin,Australia/Eucla,Australia/Hobart,Australia/LHI,Australia/Lindeman,Australia/Lord_Howe,Australia/Melbourne,Australia/NSW,Australia/North,Australia/Perth,Australia/Queensland,Australia/South,Australia/Sydney,Australia/Tasmania,Australia/Victoria,Australia/West,Australia/Yancowinna|AW:America/Aruba|AX:Europe/Mariehamn|AZ:Asia/Baku|BA:Europe/Sarajevo|BB:America/Barbados|BD:Asia/Dacca,Asia/Dhaka|BE:Europe/Brussels|BF:Africa/Ouagadougou|BG:Europe/Sofia|BH:Asia/Bahrain|BI:Africa/Bujumbura|BJ:Africa/Porto-Novo|BL:America/St_Barthelemy|BM:Atlantic/Bermuda|BN:Asia/Brunei|BO:America/La_Paz|BQ:America/Kralendijk|BR:America/Araguaina,America/Bahia,America/Belem,America/Boa_Vista,America/Campo_Grande,America/Cuiaba,America/Eirunepe,America/Fortaleza,America/Maceio,America/Manaus,America/Noronha,America/Porto_Acre,America/Porto_Velho,America/Recife,America/Rio_Branco,America/Santarem,America/Sao_Paulo,Brazil/Acre,Brazil/DeNoronha,Brazil/East,Brazil/West|BS:America/Nassau|BT:Asia/Thimbu,Asia/Thimphu|BW:Africa/Gaborone|BY:Europe/Minsk|BZ:America/Belize|CA:America/Atikokan,America/Blanc-Sablon,America/Cambridge_Bay,America/Coral_Harbour,America/Creston,America/Dawson,America/Dawson_Creek,America/Edmonton,America/Fort_Nelson,America/Glace_Bay,America/Goose_Bay,America/Halifax,America/Inuvik,America/Iqaluit,America/Moncton,America/Montreal,America/Nipigon,America/Pangnirtung,America/Rainy_River,America/Rankin_Inlet,America/Regina,America/Resolute,America/St_Johns,America/Swift_Current,America/Thunder_Bay,America/Toronto,America/Vancouver,America/Whitehorse,America/Winnipeg,America/Yellowknife,Canada/Atlantic,Canada/Central,Canada/Eastern,Canada/Mountain,Canada/Newfoundland,Canada/Pacific,Canada/Saskatchewan,Canada/Yukon|CC:Indian/Cocos|CD:Africa/Kinshasa,Africa/Lubumbashi|CF:Africa/Bangui|CG:Africa/Brazzaville|CH:Europe/Zurich|CI:Africa/Abidjan|CK:Pacific/Rarotonga|CL:America/Coyhaique,America/Punta_Arenas,America/Santiago,Chile/Continental,Chile/EasterIsland,Pacific/Easter|CM:Africa/Douala|CN:Asia/Chongqing,Asia/Chungking,Asia/Harbin,Asia/Kashgar,Asia/Shanghai,Asia/Urumqi,PRC|CO:America/Bogota|CR:America/Costa_Rica|CU:America/Havana,Cuba|CV:Atlantic/Cape_Verde|CW:America/Curacao|CX:Indian/Christmas|CY:Asia/Famagusta,Asia/Nicosia,Europe/Nicosia|CZ:Europe/Prague|DE:Europe/Berlin,Europe/Busingen|DJ:Africa/Djibouti|DK:Europe/Copenhagen|DM:America/Dominica|DO:America/Santo_Domingo|DZ:Africa/Algiers|EC:America/Guayaquil,Pacific/Galapagos|EE:Europe/Tallinn|EG:Africa/Cairo,Egypt|EH:Africa/El_Aaiun|ER:Africa/Asmara,Africa/Asmera|ES:Africa/Ceuta,Atlantic/Canary,Europe/Madrid|ET:Africa/Addis_Ababa|FI:Europe/Helsinki|FJ:Pacific/Fiji|FK:Atlantic/Stanley|FM:Pacific/Chuuk,Pacific/Kosrae,Pacific/Pohnpei,Pacific/Ponape,Pacific/Truk,Pacific/Yap|FO:Atlantic/Faeroe,Atlantic/Faroe|FR:Europe/Paris|GA:Africa/Libreville|GB:Europe/Belfast,Europe/London,GB,GB-Eire|GD:America/Grenada|GE:Asia/Tbilisi|GF:America/Cayenne|GG:Europe/Guernsey|GH:Africa/Accra|GI:Europe/Gibraltar|GL:America/Danmarkshavn,America/Godthab,America/Nuuk,America/Scoresbysund,America/Thule|GM:Africa/Banjul|GN:Africa/Conakry|GP:America/Guadeloupe|GQ:Africa/Malabo|GR:Europe/Athens|GS:Atlantic/South_Georgia|GT:America/Guatemala|GU:Pacific/Guam|GW:Africa/Bissau|GY:America/Guyana|HK:Asia/Hong_Kong,Hongkong|HN:America/Tegucigalpa|HR:Europe/Zagreb|HT:America/Port-au-Prince|HU:Europe/Budapest|ID:Asia/Jakarta,Asia/Jayapura,Asia/Makassar,Asia/Pontianak,Asia/Ujung_Pandang|IE:Eire,Europe/Dublin|IL:Asia/Jerusalem,Asia/Tel_Aviv,Israel|IM:Europe/Isle_of_Man|IN:Asia/Calcutta,Asia/Kolkata|IO:Indian/Chagos|IQ:Asia/Baghdad|IR:Asia/Tehran,Iran|IS:Atlantic/Reykjavik,Iceland|IT:Europe/Rome|JE:Europe/Jersey|JM:America/Jamaica,Jamaica|JO:Asia/Amman|JP:Asia/Tokyo,Japan|KE:Africa/Nairobi|KG:Asia/Bishkek|KH:Asia/Phnom_Penh|KI:Pacific/Enderbury,Pacific/Kanton,Pacific/Kiritimati,Pacific/Tarawa|KM:Indian/Comoro|KN:America/St_Kitts|KP:Asia/Pyongyang|KR:Asia/Seoul,ROK|KW:Asia/Kuwait|KY:America/Cayman|KZ:Asia/Almaty,Asia/Aqtau,Asia/Aqtobe,Asia/Atyrau,Asia/Oral,Asia/Qostanay,Asia/Qyzylorda|LA:Asia/Vientiane|LB:Asia/Beirut|LC:America/St_Lucia|LI:Europe/Vaduz|LK:Asia/Colombo|LR:Africa/Monrovia|LS:Africa/Maseru|LT:Europe/Vilnius|LU:Europe/Luxembourg|LV:Europe/Riga|LY:Africa/Tripoli,Libya|MA:Africa/Casablanca|MC:Europe/Monaco|MD:Europe/Chisinau,Europe/Tiraspol|ME:Europe/Podgorica|MF:America/Marigot|MG:Indian/Antananarivo|MH:Kwajalein,Pacific/Kwajalein,Pacific/Majuro|MK:Europe/Skopje|ML:Africa/Bamako,Africa/Timbuktu|MM:Asia/Rangoon,Asia/Yangon|MN:Asia/Choibalsan,Asia/Hovd,Asia/Ulaanbaatar,Asia/Ulan_Bator|MO:Asia/Macao,Asia/Macau|MP:Pacific/Saipan|MQ:America/Martinique|MR:Africa/Nouakchott|MS:America/Montserrat|MT:Europe/Malta|MU:Indian/Mauritius|MV:Indian/Maldives|MW:Africa/Blantyre|MX:America/Bahia_Banderas,America/Cancun,America/Chihuahua,America/Ciudad_Juarez,America/Ensenada,America/Hermosillo,America/Matamoros,America/Mazatlan,America/Merida,America/Mexico_City,America/Monterrey,America/Ojinaga,America/Santa_Isabel,America/Tijuana,Mexico/BajaNorte,Mexico/BajaSur,Mexico/General|MY:Asia/Kuala_Lumpur,Asia/Kuching|MZ:Africa/Maputo|NA:Africa/Windhoek|NC:Pacific/Noumea|NE:Africa/Niamey|NF:Pacific/Norfolk|NG:Africa/Lagos|NI:America/Managua|NL:Europe/Amsterdam|NO:Atlantic/Jan_Mayen,Europe/Oslo|NP:Asia/Kathmandu,Asia/Katmandu|NR:Pacific/Nauru|NU:Pacific/Niue|NZ:NZ,NZ-CHAT,Pacific/Auckland,Pacific/Chatham|OM:Asia/Muscat|PA:America/Panama|PE:America/Lima|PF:Pacific/Gambier,Pacific/Marquesas,Pacific/Tahiti|PG:Pacific/Bougainville,Pacific/Port_Moresby|PH:Asia/Manila|PK:Asia/Karachi|PL:Europe/Warsaw,Poland|PM:America/Miquelon|PN:Pacific/Pitcairn|PR:America/Puerto_Rico|PS:Asia/Gaza,Asia/Hebron|PT:Atlantic/Azores,Atlantic/Madeira,Europe/Lisbon,Portugal|PW:Pacific/Palau|PY:America/Asuncion|QA:Asia/Qatar|RE:Indian/Reunion|RO:Europe/Bucharest|RS:Europe/Belgrade|RU:Asia/Anadyr,Asia/Barnaul,Asia/Chita,Asia/Irkutsk,Asia/Kamchatka,Asia/Khandyga,Asia/Krasnoyarsk,Asia/Magadan,Asia/Novokuznetsk,Asia/Novosibirsk,Asia/Omsk,Asia/Sakhalin,Asia/Srednekolymsk,Asia/Tomsk,Asia/Ust-Nera,Asia/Vladivostok,Asia/Yakutsk,Asia/Yekaterinburg,Europe/Astrakhan,Europe/Kaliningrad,Europe/Kirov,Europe/Moscow,Europe/Samara,Europe/Saratov,Europe/Ulyanovsk,Europe/Volgograd,W-SU|RW:Africa/Kigali|SA:Asia/Riyadh|SB:Pacific/Guadalcanal|SC:Indian/Mahe|SD:Africa/Khartoum|SE:Europe/Stockholm|SG:Asia/Singapore,Singapore|SH:Atlantic/St_Helena|SI:Europe/Ljubljana|SJ:Arctic/Longyearbyen|SK:Europe/Bratislava|SL:Africa/Freetown|SM:Europe/San_Marino|SN:Africa/Dakar|SO:Africa/Mogadishu|SR:America/Paramaribo|SS:Africa/Juba|ST:Africa/Sao_Tome|SV:America/El_Salvador|SX:America/Lower_Princes|SY:Asia/Damascus|SZ:Africa/Mbabane|TC:America/Grand_Turk|TD:Africa/Ndjamena|TF:Indian/Kerguelen|TG:Africa/Lome|TH:Asia/Bangkok|TJ:Asia/Dushanbe|TK:Pacific/Fakaofo|TL:Asia/Dili|TM:Asia/Ashgabat,Asia/Ashkhabad|TN:Africa/Tunis|TO:Pacific/Tongatapu|TR:Asia/Istanbul,Europe/Istanbul,Turkey|TT:America/Port_of_Spain|TV:Pacific/Funafuti|TW:Asia/Taipei,ROC|TZ:Africa/Dar_es_Salaam|UA:Europe/Kiev,Europe/Kyiv,Europe/Simferopol,Europe/Uzhgorod,Europe/Zaporozhye|UG:Africa/Kampala|UM:Pacific/Midway,Pacific/Wake|US:America/Adak,America/Anchorage,America/Atka,America/Boise,America/Chicago,America/Denver,America/Detroit,America/Fort_Wayne,America/Indiana/Indianapolis,America/Indiana/Knox,America/Indiana/Marengo,America/Indiana/Petersburg,America/Indiana/Tell_City,America/Indiana/Vevay,America/Indiana/Vincennes,America/Indiana/Winamac,America/Indianapolis,America/Juneau,America/Kentucky/Louisville,America/Kentucky/Monticello,America/Knox_IN,America/Los_Angeles,America/Louisville,America/Menominee,America/Metlakatla,America/New_York,America/Nome,America/North_Dakota/Beulah,America/North_Dakota/Center,America/North_Dakota/New_Salem,America/Phoenix,America/Shiprock,America/Sitka,America/Yakutat,Navajo,Pacific/Honolulu,Pacific/Johnston,US/Alaska,US/Aleutian,US/Arizona,US/Central,US/East-Indiana,US/Eastern,US/Hawaii,US/Indiana-Starke,US/Michigan,US/Mountain,US/Pacific|UY:America/Montevideo|UZ:Asia/Samarkand,Asia/Tashkent|VA:Europe/Vatican|VC:America/St_Vincent|VE:America/Caracas|VG:America/Tortola|VI:America/St_Thomas,America/Virgin|VN:Asia/Ho_Chi_Minh,Asia/Saigon|VU:Pacific/Efate|WF:Pacific/Wallis|WS:Pacific/Apia|YE:Asia/Aden|YT:Indian/Mayotte|ZA:Africa/Johannesburg|ZM:Africa/Lusaka|ZW:Africa/Harare", ZC = null;
  function zcode() { try { if (!ZC) { ZC = {}; ZCS.split("|").forEach(function (g) { var p = g.split(":"); p[1].split(",").forEach(function (z) { ZC[z] = p[0]; }); }); } var z = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; return ZC[z] || ""; } catch (e) { return ""; } }
  function where() { var z = zcode(); if (z) return countryName(z); var g = tzGuess(); if (g[2]) return g[1] || ""; var ip = ipCountry(); return ip ? countryName(ip) : (g[1] || ""); }
  /* 나라 코드 (US·KR…): 시간대로 어림. 못 맞추면 "" (cf-quick.js 가 KR 로 본다) */
  /* v856 📍 GPS 로 시간대가 틀렸다고 확인되면(cf-loc.js) 그 나라가 먼저 — 이 탭에서만 */
  function hereCc() { try { var c = sessionStorage.getItem("cf_here_cc") || ""; return /^[A-Z]{2}$/.test(c) ? c : ""; } catch (e) { return ""; } }
  function country() { var h = hereCc(); if (h) return h; var z = zcode(); if (z) return z; var g = tzGuess(); if (g[2]) return g[2]; return ipCountry(); }   /* v757 전 세계 시간대 먼저 */
  /* v856 📍 "항상 지금 있는 곳 기준": 설정에서 직접 고른 나라는 12시간만, 또는 폰이 다른 나라로 옮겨 갈 때까지만 쓰고 저절로 지금 위치로 돌아온다 */
  function pin() {
    var o = LS("cf_country"); if (!o) return "";
    if (o === "AUTO") { try { localStorage.removeItem("cf_country"); } catch (e) {} return ""; }
    var d = country(), m = String(LS("cf_country_at") || "").split("|"), now = Date.now();
    if (m[0] !== o || !(+m[2] > 0)) { LSS("cf_country_at", o + "|" + d + "|" + now); return o; }
    if ((d && m[1] && d !== m[1]) || now - m[2] > 43200000) { try { localStorage.removeItem("cf_country"); localStorage.removeItem("cf_country_at"); } catch (e) {} return ""; }
    return o;
  }
  /* 채팅·단계 비서 서버가 지금 나라를 알게 한다 — 나라 코드와 시간대 이름만(위도·경도·동네는 넣지 않음) */
  function tell() {
    try {
      var p = pin(), d = country(), c = p || d; if (!/^[A-Z]{2}$/.test(c)) return;
      var z = (!p || p === d) && !hereCc() ? (Intl.DateTimeFormat().resolvedOptions().timeZone || "") : "";
      document.cookie = "cf_here=" + encodeURIComponent(c + "|" + z) + ";path=/;max-age=43200;SameSite=Lax" + (location.protocol === "https:" ? ";Secure" : "");
    } catch (e) {}
  }
  /* v909 🌐 나라 이름은 국가 설정 엔진(functions/api/geo-config.js LIFE)이 먼저 — 못 읽었거나 표에 없는 나라는 전처럼 아래 표·브라우저 내장 이름 */
  var NM = {};
  function setNames(m) { if (m && typeof m === "object") for (var k in m) if (/^[A-Z]{2}$/.test(k) && typeof m[k] === "string" && m[k]) NM[k] = m[k].slice(0, 40); }
  function countryName(code) { if (Object.prototype.hasOwnProperty.call(NM, code)) return NM[code]; for (var k in TZ) if (TZ[k][2] === code) return TZ[k][1]; if (CN[code]) return CN[code]; try { var n = new Intl.DisplayNames(["ko"], { type: "region" }).of(code); if (n && n !== code) return n; } catch (e) {} return code; }   /* v757 모든 나라 이름 (브라우저 내장) */
  function cache(l) { try { return JSON.parse(LS("cf_uic_" + l) || "{}"); } catch (e) { return {}; } }
  /* v651 정해 둔 번역(용어집) — 짧은 이름·단추는 기계 번역이 엉뚱해서("포도야 비서" → "Grape, secretary") 사람이 고른 문장으로 바로 바꾼다.
     네트워크 없이 즉시 바뀌고, 예전에 저장된 엉뚱한 번역보다 우선한다. (v652: English · 日本語 · 简体中文 — 다른 말은 아래 이름 보호 + 기계 번역) */
  var GLOSS = {"en": {"로그인 / 가입": "Log in / Sign up", "나의 AI 비서": "My AI Assistant", "＋ 일정 추가": "＋ Add schedule", "🌤 오늘 날씨": "🌤 Today's weather", "무엇이든 시켜만 주세요!!": "Ask me to do anything!!", "무엇이든 물어보기": "Ask anything", "🧊 앱 생성하기 · 3D · 영상": "🧊 Make apps · 3D · Video", "앱 생성하기 · 3D · 영상": "Make apps · 3D · Video", "말로열기": "Voice Open", "릴레이": "Relay", "마켓": "Market", "소리": "Sori", "소리야": "Sori", "포도야 비서": "Podoya Assistant", "말 한마디로 맡기는 36가지 비서": "36 assistants you hand tasks to with one sentence", "AI 대화": "AI Chat", "AI 음성비서": "AI Voice Assistant", "AI 실행 비서": "AI Action Assistant", "실행비서": "Action Assistant", "실행 비서": "Action Assistant", "말로실행": "Voice Action", "포도야끼리 약속 · 수다": "Podoyas make plans · chat", "AI 예약": "AI Booking", "맛집 · 숙소 · 항공": "Food · Stays · Flights", "AI 전화걸기": "AI Call", "가게에 전화 예약": "Calls stores to book", "AI에게 시키기": "Let AI Do It", "더보기": "More", "접기": "Less", "전화·문자": "Call · Text", "유튜브": "YouTube", "쇼핑": "Shopping", "배달": "Delivery", "같이 정하기": "Decide Together", "AI 여행 파트너": "AI Travel Partner", "여행·나들이": "Travel & Outings", "AI 생활": "AI Life", "AI 생활비서": "AI Life Assistant", "내주변": "Nearby", "📍 내주변": "📍 Nearby", "길안내부터 숙소·항공·렌터카까지 말 한마디로": "Directions, stays, flights and car rental in one sentence", "길안내": "Directions", "맛집": "Restaurants", "축제·가볼 곳": "Festivals · Places", "숙소": "Stays", "AI에게 물어보기": "Ask AI", "궁금한 것, 사진 한 장, 택배까지 바로 물어보세요": "Ask anything — a photo, even a parcel", "영상통화 번역": "Video call translation", "오디오·스트림 번역": "Audio · Stream translation", "오디오 스트림": "Audio stream", "라이브 청취": "Live listening", "음성통화 번역": "Voice call translation", "AI와 함께 만들기 + 자동화 비서": "Create with AI + Automation", "AI로 만들기 + 업무비서": "Create with AI + Work Assistant", "말로 설명하면 앱·그림·영상·3D, 자주 쓰는 일도 한 번에": "Describe it and get apps, images, video, 3D — and routine tasks done at once", "앱 생성": "Make an app", "이미지": "Image", "영상": "Video", "3D": "3D", "아침 브리핑": "Morning briefing", "업무 비서": "Work assistant", "이용약관": "Terms of Use", "환불정책": "Refund Policy", "개인정보처리방침": "Privacy Policy", "coverfo 사업자정보": "coverfo Business Info", "홈": "Home", "스튜디오": "Studio", "통역": "Interpret", "내 정보": "My Info", "설정": "Settings", "말로 여는 생활서비스": "Everyday services, opened by voice", "흥정·문의": "Haggle · Inquiry", "부탁 비서": "Errand assistant", "AI 전화 예약": "AI phone booking", "대기·환불 대행": "Waiting · Refund help", "중고": "Used goods", "전화": "Call", "문자": "Text", "카톡": "KakaoTalk", "송금": "Send money", "내 연락처": "My contacts", "누리트립": "Nuritrip", "여행쇼츠": "Travel Shorts", "AI 전화 걸기": "AI Call", "일정짜기": "Plan a trip", "장소·후기": "Places · Reviews", "내 주변 명소": "Sights near me", "렌터카": "Car rental", "항공권": "Flights", "기차": "Train", "택시": "Taxi", "날씨": "Weather", "사진 번역": "Photo translation", "메뉴판·안내판": "Menus · Signs", "텍스트 번역": "Text translation", "이어서 하기": "Continue", "내 발자취": "My history", "주문·배송": "Orders · Delivery", "실시간 뉴스": "Live news", "📰 실시간 뉴스": "📰 Live news", "포도야 기능": "Podoya features", "내 작업함": "My works", "AI 쇼핑": "AI Shopping", "AI 건강비서": "AI Health", "알림 · 기념일": "Reminders · Dates", "내 비서 기억": "Assistant memory", "음성 메모·회의록": "Voice memos · Minutes", "뉴스 요약": "News summary", "저장루틴": "Saved routines", "고급기능": "Advanced", "커넥션 허브": "Connection hub", "자동화 비서": "Automation", "🤖 자동화 비서": "🤖 Automation", "친구랑 같이 정할 게 있어요?": "Something to decide with friends?", "링크 하나로 투표 만들기 →": "Make a poll with one link →", "닫기": "Close", "✕ 닫기": "✕ Close", "열기": "Open", "보기": "View", "방법 보기": "How it works", "채팅": "Chat", "일반채팅": "Chat", "통역톡": "Interpret Talk", "사진으로 물어보기": "Ask with a photo", "뉴스를 불러오는 중이에요…": "Loading the news…", "해외에서 접속하면 뉴스를 보여 주지 않아요.": "News isn't shown when you connect from abroad.", "오늘은 내가": "Today, I'll", "다 챙길게": "take care of it all", "오늘은 내가 다 챙길게": "Today, I'll take care of it all", "포도야, 오늘 일정 정리해줘 — 라고 말해보세요": "Try saying “Podoya, sort out my day”", "[+] 일정 추가": "[+] Add schedule", "#오늘 일정 정리": "#Sort my day", "#선물 골라줘": "#Pick a gift", "#룰렛 돌려줘": "#Spin the roulette", "전체": "All", "생활": "Life", "소통": "Social", "업무": "Work", "세계": "World", "눌러서 바로 써보기": "Tap to try", "포도야, ...라고 말해보세요": "Say “Podoya, …”", "맞는 비서를 못 찾았어요. 다른 말로 해 보거나 아래 탭에서 골라 보세요.": "No matching assistant. Try other words or pick from the tabs.", "비서를 누르면 그 화면이 바로 열려요. 위 칸에 하고 싶은 말을 적거나 🎙 말하면 맞는 비서를 찾아 드려요 (말소리는 브라우저의 음성 인식으로 글자가 되고, coverfo 서버로는 보내지 않아요).": "Tap an assistant to open it. Type or 🎙 say what you need above and I'll find the right one (your voice becomes text via the browser's speech recognition and is not sent to the coverfo server).", "비서 36개": "36 assistants", "비서 13개": "13 assistants", "세계 배틀": "World Battle", "내 자랑으로 다른 나라와 겨뤄요": "Battle other countries with your brag", "· 내 자랑으로 다른 나라와 겨뤄요": "· Battle other countries with your brag", "비서 11개": "11 assistants", "비서 12개": "12 assistants", "비서 5개": "5 assistants", "비서 6개": "6 assistants", "비서 7개": "7 assistants", "한국 앱 쓰는 법, 영어로 안내해요": "Korean apps, guided in English", "돈 찾아주기": "Find My Money", "기다림 + 예약": "Waiting + Booking", "기념일 + 선물": "Anniversary + Gifts", "병원 / 약": "Clinic / Medicine", "흥정 / 문의": "Haggle / Inquiry", "차 / 집수리": "Car / Home Repair", "외국어": "Languages", "냉장고 + 요리": "Fridge + Cooking", "날씨 + 옷": "Weather + Outfit", "교통 + 약속": "Transit + Meetups", "운동 + 건강": "Exercise + Health", "반려동물": "Pets", "시차 비서": "Time Zone Assistant", "해외 결제 비서": "Overseas Payment", "잠 비서": "Sleep Assistant", "글로벌 매너 비서": "Global Manners", "잃어버린 물건 비서": "Lost Items", "티켓팅 비서": "Ticketing Assistant", "덕질 / 취미 비서": "Fandom / Hobby", "첫 자취 비서": "First Apartment", "마감 비서": "Deadline Assistant", "자랑 배틀": "Brag Battle", "챌린지 룰렛": "Challenge Roulette", "숏폼 자동": "Auto Short-form", "코디 배틀": "Outfit Battle", "밈 비서": "Meme Assistant", "취향 친구": "Taste Friends", "익명 응원": "Anonymous Cheers", "듀엣": "Duet", "방 자랑 배틀": "Room Brag Battle", "플레이리스트 배틀": "Playlist Battle", "한국 여행": "Korea Trip", "해외여행": "Trip Abroad", "놓친 환급금·포인트, 찾는 곳 알려줘요": "Shows where to claim missed refunds & points", "· 놓친 환급금·포인트, 찾는 곳 알려줘요": "· Shows where to claim missed refunds & points", "웨이팅, 포도야가 전화로 물어봐요": "Podoya calls and asks about the wait", "· 웨이팅, 포도야가 전화로 물어봐요": "· Podoya calls and asks about the wait", "기념일 챙기고 선물까지 골라줘요": "Remembers dates and picks a gift", "· 기념일 챙기고 선물까지 골라줘요": "· Remembers dates and picks a gift", "병원 찾고, 물어보고, 약까지 챙겨요": "Find a clinic, ask questions, track meds", "· 병원 찾고, 물어보고, 약까지 챙겨요": "· Find a clinic, ask questions, track meds", "어렵게 말하기, 대신 해줄게요": "I'll say the awkward things for you", "· 어렵게 말하기, 대신 해줄게요": "· I'll say the awkward things for you", "자료 모아 핵심 3줄·PPT까지 만들어요": "Gathers info into 3 key lines and slides", "· 자료 모아 핵심 3줄·PPT까지 만들어요": "· Gathers info into 3 key lines and slides", "차 소리·집 고장, 원인 짚어줘요": "Pinpoints car noises and home breakdowns", "· 차 소리·집 고장, 원인 짚어줘요": "· Pinpoints car noises and home breakdowns", "말하고 싶은 문장, 바로 번역해요": "Translates what you want to say instantly", "· 말하고 싶은 문장, 바로 번역해요": "· Translates what you want to say instantly", "있는 재료로 오늘 메뉴 정해줘요": "Picks today's menu from what you have", "· 있는 재료로 오늘 메뉴 정해줘요": "· Picks today's menu from what you have", "오늘 날씨에 맞는 옷 골라줘요": "Picks clothes for today's weather", "· 오늘 날씨에 맞는 옷 골라줘요": "· Picks clothes for today's weather", "늦지 않게 출발 시간 알려줘요": "Tells you when to leave so you're on time", "· 늦지 않게 출발 시간 알려줘요": "· Tells you when to leave so you're on time", "오늘 할 운동, 같이 골라줘요": "Helps choose today's workout", "· 오늘 할 운동, 같이 골라줘요": "· Helps choose today's workout", "강아지·고양이 일정도 같이 챙겨요": "Keeps track of your dog's or cat's schedule", "· 강아지·고양이 일정도 같이 챙겨요": "· Keeps track of your dog's or cat's schedule", "시차 계산하고 연락 시간 잡아줘요": "Works out time differences and call times", "· 시차 계산하고 연락 시간 잡아줘요": "· Works out time differences and call times", "해외 결제, 환율·수수료 먼저 봐요": "Check exchange rates and fees first", "· 해외 결제, 환율·수수료 먼저 봐요": "· Check exchange rates and fees first", "잘 시각 정하고 시간 맞춰 알려줘요": "Sets a bedtime and reminds you on time", "· 잘 시각 정하고 시간 맞춰 알려줘요": "· Sets a bedtime and reminds you on time", "나라별 예절, 실수 전에 알려줘요": "Etiquette by country, before you slip up", "· 나라별 예절, 실수 전에 알려줘요": "· Etiquette by country, before you slip up", "찾을 곳·신고할 곳 같이 정리해요": "Lists where to look and where to report", "· 찾을 곳·신고할 곳 같이 정리해요": "· Lists where to look and where to report", "티켓팅 시간, 미리 준비해줘요": "Gets you ready before tickets open", "· 티켓팅 시간, 미리 준비해줘요": "· Gets you ready before tickets open", "좋아하는 거, 더 깊게 파줘요": "Digs deeper into what you love", "· 좋아하는 거, 더 깊게 파줘요": "· Digs deeper into what you love", "처음 자취, 할 일부터 정리해요": "Living alone? Start with a to-do list", "· 처음 자취, 할 일부터 정리해요": "· Living alone? Start with a to-do list", "마감 전에 끝내게 시간을 쪼개줘요": "Splits your time to finish before the deadline", "· 마감 전에 끝내게 시간을 쪼개줘요": "· Splits your time to finish before the deadline", "오늘 자랑, 배틀로 붙여줘요": "Put today's brag into a battle", "· 오늘 자랑, 배틀로 붙여줘요": "· Put today's brag into a battle", "오늘 챌린지, 룰렛으로 골라줘요": "Spin the roulette for today's challenge", "· 오늘 챌린지, 룰렛으로 골라줘요": "· Spin the roulette for today's challenge", "숏폼 아이디어·자막까지 만들어줘요": "Short-video ideas, even captions", "· 숏폼 아이디어·자막까지 만들어줘요": "· Short-video ideas, even captions", "오늘 코디, 배틀로 붙여줘요": "Put today's outfit into a battle", "· 오늘 코디, 배틀로 붙여줘요": "· Put today's outfit into a battle", "오늘 기분에 맞는 밈 만들어줘요": "Makes a meme that fits your mood", "· 오늘 기분에 맞는 밈 만들어줘요": "· Makes a meme that fits your mood", "취향 맞는 친구 찾아줘요": "Finds friends who share your taste", "· 취향 맞는 친구 찾아줘요": "· Finds friends who share your taste", "익명으로 응원 나눠요": "Share cheers anonymously", "· 익명으로 응원 나눠요": "· Share cheers anonymously", "듀엣 친구 찾고 영상 나란히 붙여요": "Find a duet partner and put videos side by side", "· 듀엣 친구 찾고 영상 나란히 붙여요": "· Find a duet partner and put videos side by side", "내 방 자랑, 배틀로 붙여줘요": "Put your room into a battle", "· 내 방 자랑, 배틀로 붙여줘요": "· Put your room into a battle", "플레이리스트로 대결해줘요": "Battle with your playlists", "· 플레이리스트로 대결해줘요": "· Battle with your playlists", "외국인 한국 여행, 공항부터 출국까지": "For visitors: from the airport to departure", "· 외국인 한국 여행, 공항부터 출국까지": "· For visitors: from the airport to departure", "해외여행, 출국부터 귀국까지 함께해요": "With you from departure to coming home", "· 해외여행, 출국부터 귀국까지 함께해요": "· With you from departure to coming home", "사진": "Photo", "마이크": "Mic", "보내기": "Send"}, "ja": {"로그인 / 가입": "ログイン / 登録", "나의 AI 비서": "私のAI秘書", "＋ 일정 추가": "＋ 予定を追加", "🌤 오늘 날씨": "🌤 今日の天気", "무엇이든 시켜만 주세요!!": "何でも頼んでください!!", "무엇이든 물어보기": "何でも聞く", "🧊 앱 생성하기 · 3D · 영상": "🧊 アプリ作成 · 3D · 動画", "앱 생성하기 · 3D · 영상": "アプリ作成 · 3D · 動画", "말로열기": "声で開く", "릴레이": "リレー", "마켓": "マーケット", "소리": "Sori", "소리야": "Sori", "포도야 비서": "Podoya アシスタント", "말 한마디로 맡기는 36가지 비서": "ひと言で任せられる36のアシスタント", "AI 대화": "AIトーク", "AI 음성비서": "AI音声アシスタント", "AI 실행 비서": "AI実行アシスタント", "실행비서": "実行アシスタント", "실행 비서": "実行アシスタント", "말로실행": "声で実行", "포도야끼리 약속 · 수다": "Podoya同士で約束 · おしゃべり", "AI 예약": "AI予約", "맛집 · 숙소 · 항공": "グルメ · 宿 · 航空券", "AI 전화걸기": "AI電話", "가게에 전화 예약": "お店に電話で予約", "AI에게 시키기": "AIにお任せ", "더보기": "もっと見る", "접기": "閉じる", "전화·문자": "電話 · SMS", "유튜브": "YouTube", "쇼핑": "ショッピング", "배달": "デリバリー", "같이 정하기": "みんなで決める", "AI 여행 파트너": "AI旅行パートナー", "여행·나들이": "旅行・おでかけ", "AI 생활": "AI生活", "AI 생활비서": "AI生活アシスタント", "내주변": "近く", "📍 내주변": "📍 近く", "길안내부터 숙소·항공·렌터카까지 말 한마디로": "道案内から宿・航空券・レンタカーまでひと言で", "길안내": "道案内", "맛집": "グルメ", "축제·가볼 곳": "お祭り · 観光地", "숙소": "宿泊", "AI에게 물어보기": "AIに聞く", "궁금한 것, 사진 한 장, 택배까지 바로 물어보세요": "気になること、写真1枚、宅配までその場で質問", "영상통화 번역": "ビデオ通話翻訳", "오디오·스트림 번역": "オーディオ · 配信翻訳", "오디오 스트림": "オーディオストリーム", "라이브 청취": "ライブ聴取", "음성통화 번역": "音声通話翻訳", "AI와 함께 만들기 + 자동화 비서": "AIと一緒に作る + 自動化アシスタント", "AI로 만들기 + 업무비서": "AIで作る + 業務アシスタント", "말로 설명하면 앱·그림·영상·3D, 자주 쓰는 일도 한 번에": "話すだけでアプリ・画像・動画・3D、いつもの作業もまとめて", "앱 생성": "アプリ作成", "이미지": "画像", "영상": "動画", "3D": "3D", "아침 브리핑": "朝のブリーフィング", "업무 비서": "仕事アシスタント", "이용약관": "利用規約", "환불정책": "返金ポリシー", "개인정보처리방침": "プライバシーポリシー", "coverfo 사업자정보": "coverfo 事業者情報", "홈": "ホーム", "스튜디오": "スタジオ", "통역": "通訳", "내 정보": "マイ情報", "설정": "設定", "말로 여는 생활서비스": "声で開く生活サービス", "흥정·문의": "値段交渉 · 問い合わせ", "부탁 비서": "お願いアシスタント", "AI 전화 예약": "AI電話予約", "대기·환불 대행": "待ち · 返金代行", "중고": "中古", "전화": "電話", "문자": "SMS", "카톡": "カカオトーク", "송금": "送金", "내 연락처": "連絡先", "누리트립": "Nuritrip", "여행쇼츠": "旅行ショート", "AI 전화 걸기": "AI電話", "일정짜기": "旅程作成", "장소·후기": "場所 · 口コミ", "내 주변 명소": "周辺の名所", "렌터카": "レンタカー", "항공권": "航空券", "기차": "電車", "택시": "タクシー", "날씨": "天気", "사진 번역": "写真翻訳", "메뉴판·안내판": "メニュー · 案内板", "텍스트 번역": "テキスト翻訳", "이어서 하기": "続きから", "내 발자취": "私の足あと", "주문·배송": "注文 · 配送", "실시간 뉴스": "リアルタイムニュース", "📰 실시간 뉴스": "📰 リアルタイムニュース", "포도야 기능": "Podoya 機能", "내 작업함": "マイ作品", "AI 쇼핑": "AIショッピング", "AI 건강비서": "AI健康アシスタント", "알림 · 기념일": "通知 · 記念日", "내 비서 기억": "アシスタントの記憶", "음성 메모·회의록": "音声メモ · 議事録", "뉴스 요약": "ニュース要約", "저장루틴": "保存ルーティン", "고급기능": "高度な機能", "커넥션 허브": "コネクションハブ", "자동화 비서": "自動化アシスタント", "🤖 자동화 비서": "🤖 自動化アシスタント", "친구랑 같이 정할 게 있어요?": "友だちと決めたいことはありますか?", "링크 하나로 투표 만들기 →": "リンク1つで投票を作る →", "닫기": "閉じる", "✕ 닫기": "✕ 閉じる", "열기": "開く", "보기": "見る", "방법 보기": "使い方", "채팅": "チャット", "일반채팅": "チャット", "통역톡": "通訳トーク", "사진으로 물어보기": "写真で質問", "뉴스를 불러오는 중이에요…": "ニュースを読み込み中…", "해외에서 접속하면 뉴스를 보여 주지 않아요.": "海外からの接続ではニュースを表示しません。", "오늘은 내가": "今日は私が", "다 챙길게": "全部まかせて", "오늘은 내가 다 챙길게": "今日は私が全部まかせて", "포도야, 오늘 일정 정리해줘 — 라고 말해보세요": "「Podoya、今日の予定をまとめて」と話してみて", "[+] 일정 추가": "[+] 予定を追加", "#오늘 일정 정리": "#今日の予定整理", "#선물 골라줘": "#プレゼント選んで", "#룰렛 돌려줘": "#ルーレット回して", "전체": "すべて", "생활": "生活", "소통": "交流", "업무": "仕事", "세계": "世界", "눌러서 바로 써보기": "タップしてすぐ使う", "포도야, ...라고 말해보세요": "「Podoya、…」と話してみて", "맞는 비서를 못 찾았어요. 다른 말로 해 보거나 아래 탭에서 골라 보세요.": "合うアシスタントが見つかりません。別の言葉で試すか、下のタブから選んでください。", "비서를 누르면 그 화면이 바로 열려요. 위 칸에 하고 싶은 말을 적거나 🎙 말하면 맞는 비서를 찾아 드려요 (말소리는 브라우저의 음성 인식으로 글자가 되고, coverfo 서버로는 보내지 않아요).": "アシスタントをタップするとすぐ開きます。上の欄に入力するか🎙で話すと、合うアシスタントを探します(音声はブラウザの音声認識で文字になり、coverfoのサーバーには送りません)。", "돈 찾아주기": "お金を見つける", "기다림 + 예약": "待ち時間 + 予約", "기념일 + 선물": "記念日 + プレゼント", "병원 / 약": "病院 / 薬", "흥정 / 문의": "値段交渉 / 問い合わせ", "차 / 집수리": "車 / 家の修理", "외국어": "外国語", "냉장고 + 요리": "冷蔵庫 + 料理", "날씨 + 옷": "天気 + 服", "교통 + 약속": "交通 + 待ち合わせ", "운동 + 건강": "運動 + 健康", "반려동물": "ペット", "시차 비서": "時差アシスタント", "해외 결제 비서": "海外決済アシスタント", "잠 비서": "睡眠アシスタント", "글로벌 매너 비서": "グローバルマナー", "잃어버린 물건 비서": "落とし物アシスタント", "티켓팅 비서": "チケット取りアシスタント", "덕질 / 취미 비서": "推し活 / 趣味", "첫 자취 비서": "初めての一人暮らし", "마감 비서": "締め切りアシスタント", "자랑 배틀": "自慢バトル", "챌린지 룰렛": "チャレンジルーレット", "숏폼 자동": "ショート動画自動", "코디 배틀": "コーデバトル", "밈 비서": "ミームアシスタント", "취향 친구": "好みが合う友だち", "익명 응원": "匿名で応援", "듀엣": "デュエット", "방 자랑 배틀": "お部屋自慢バトル", "플레이리스트 배틀": "プレイリストバトル", "한국 여행": "韓国旅行", "해외여행": "海外旅行", "놓친 환급금·포인트, 찾는 곳 알려줘요": "見落とした還付金・ポイントの探し先を教えます", "웨이팅, 포도야가 전화로 물어봐요": "待ち時間はPodoyaが電話で聞きます", "기념일 챙기고 선물까지 골라줘요": "記念日を覚えてプレゼントまで選びます", "병원 찾고, 물어보고, 약까지 챙겨요": "病院を探して、聞いて、薬まで管理", "어렵게 말하기, 대신 해줄게요": "言いにくいこと、代わりに伝えます", "자료 모아 핵심 3줄·PPT까지 만들어요": "資料を集めて要点3行・PPTまで作ります", "차 소리·집 고장, 원인 짚어줘요": "車の異音・家の故障、原因を見つけます", "말하고 싶은 문장, 바로 번역해요": "言いたい文をすぐ翻訳します", "있는 재료로 오늘 메뉴 정해줘요": "ある材料で今日の献立を決めます", "오늘 날씨에 맞는 옷 골라줘요": "今日の天気に合う服を選びます", "늦지 않게 출발 시간 알려줘요": "遅れないよう出発時間を教えます", "오늘 할 운동, 같이 골라줘요": "今日の運動を一緒に選びます", "강아지·고양이 일정도 같이 챙겨요": "犬・猫の予定も一緒に管理", "시차 계산하고 연락 시간 잡아줘요": "時差を計算して連絡時間を決めます", "해외 결제, 환율·수수료 먼저 봐요": "海外決済は為替・手数料を先にチェック", "잘 시각 정하고 시간 맞춰 알려줘요": "寝る時間を決めて時間通りに知らせます", "나라별 예절, 실수 전에 알려줘요": "国ごとのマナーを失敗する前に教えます", "찾을 곳·신고할 곳 같이 정리해요": "探す場所・届け出先を一緒に整理", "티켓팅 시간, 미리 준비해줘요": "チケット発売に向けて事前準備", "좋아하는 거, 더 깊게 파줘요": "好きなことをもっと深く掘り下げます", "처음 자취, 할 일부터 정리해요": "初めての一人暮らし、やることから整理", "마감 전에 끝내게 시간을 쪼개줘요": "締め切り前に終わるよう時間を分けます", "오늘 자랑, 배틀로 붙여줘요": "今日の自慢をバトルで勝負", "오늘 챌린지, 룰렛으로 골라줘요": "今日のチャレンジをルーレットで決めます", "숏폼 아이디어·자막까지 만들어줘요": "ショート動画のアイデア・字幕まで作ります", "오늘 코디, 배틀로 붙여줘요": "今日のコーデをバトルで勝負", "오늘 기분에 맞는 밈 만들어줘요": "今日の気分に合うミームを作ります", "취향 맞는 친구 찾아줘요": "好みが合う友だちを探します", "익명으로 응원 나눠요": "匿名で応援を送り合います", "듀엣 친구 찾고 영상 나란히 붙여요": "デュエット相手を探して動画を並べます", "내 방 자랑, 배틀로 붙여줘요": "自分の部屋をバトルで勝負", "플레이리스트로 대결해줘요": "プレイリストで対決します", "외국인 한국 여행, 공항부터 출국까지": "外国人の韓国旅行、空港から出国まで", "해외여행, 출국부터 귀국까지 함께해요": "海外旅行、出国から帰国まで一緒に", "· 놓친 환급금·포인트, 찾는 곳 알려줘요": "· 見落とした還付金・ポイントの探し先を教えます", "· 웨이팅, 포도야가 전화로 물어봐요": "· 待ち時間はPodoyaが電話で聞きます", "· 기념일 챙기고 선물까지 골라줘요": "· 記念日を覚えてプレゼントまで選びます", "· 병원 찾고, 물어보고, 약까지 챙겨요": "· 病院を探して、聞いて、薬まで管理", "· 어렵게 말하기, 대신 해줄게요": "· 言いにくいこと、代わりに伝えます", "· 자료 모아 핵심 3줄·PPT까지 만들어요": "· 資料を集めて要点3行・PPTまで作ります", "· 차 소리·집 고장, 원인 짚어줘요": "· 車の異音・家の故障、原因を見つけます", "· 말하고 싶은 문장, 바로 번역해요": "· 言いたい文をすぐ翻訳します", "· 있는 재료로 오늘 메뉴 정해줘요": "· ある材料で今日の献立を決めます", "· 오늘 날씨에 맞는 옷 골라줘요": "· 今日の天気に合う服を選びます", "· 늦지 않게 출발 시간 알려줘요": "· 遅れないよう出発時間を教えます", "· 오늘 할 운동, 같이 골라줘요": "· 今日の運動を一緒に選びます", "· 강아지·고양이 일정도 같이 챙겨요": "· 犬・猫の予定も一緒に管理", "· 시차 계산하고 연락 시간 잡아줘요": "· 時差を計算して連絡時間を決めます", "· 해외 결제, 환율·수수료 먼저 봐요": "· 海外決済は為替・手数料を先にチェック", "· 잘 시각 정하고 시간 맞춰 알려줘요": "· 寝る時間を決めて時間通りに知らせます", "· 나라별 예절, 실수 전에 알려줘요": "· 国ごとのマナーを失敗する前に教えます", "· 찾을 곳·신고할 곳 같이 정리해요": "· 探す場所・届け出先を一緒に整理", "· 티켓팅 시간, 미리 준비해줘요": "· チケット発売に向けて事前準備", "· 좋아하는 거, 더 깊게 파줘요": "· 好きなことをもっと深く掘り下げます", "· 처음 자취, 할 일부터 정리해요": "· 初めての一人暮らし、やることから整理", "· 마감 전에 끝내게 시간을 쪼개줘요": "· 締め切り前に終わるよう時間を分けます", "· 오늘 자랑, 배틀로 붙여줘요": "· 今日の自慢をバトルで勝負", "· 오늘 챌린지, 룰렛으로 골라줘요": "· 今日のチャレンジをルーレットで決めます", "· 숏폼 아이디어·자막까지 만들어줘요": "· ショート動画のアイデア・字幕まで作ります", "· 오늘 코디, 배틀로 붙여줘요": "· 今日のコーデをバトルで勝負", "· 오늘 기분에 맞는 밈 만들어줘요": "· 今日の気分に合うミームを作ります", "· 취향 맞는 친구 찾아줘요": "· 好みが合う友だちを探します", "· 익명으로 응원 나눠요": "· 匿名で応援を送り合います", "· 듀엣 친구 찾고 영상 나란히 붙여요": "· デュエット相手を探して動画を並べます", "· 내 방 자랑, 배틀로 붙여줘요": "· 自分の部屋をバトルで勝負", "· 플레이리스트로 대결해줘요": "· プレイリストで対決します", "· 외국인 한국 여행, 공항부터 출국까지": "· 外国人の韓国旅行、空港から出国まで", "· 해외여행, 출국부터 귀국까지 함께해요": "· 海外旅行、出国から帰国まで一緒に", "비서 36개": "アシスタント36件", "비서 13개": "アシスタント13件", "세계 배틀": "世界バトル", "내 자랑으로 다른 나라와 겨뤄요": "自慢で他の国と対決", "· 내 자랑으로 다른 나라와 겨뤄요": "· 自慢で他の国と対決", "비서 11개": "アシスタント11件", "비서 12개": "アシスタント12件", "비서 5개": "アシスタント5件", "비서 6개": "アシスタント6件", "비서 7개": "アシスタント7件", "한국 앱 쓰는 법, 영어로 안내해요": "韓国アプリの使い方を英語で案内", "사진": "写真", "마이크": "マイク", "보내기": "送信"}, "zh": {"로그인 / 가입": "登录 / 注册", "나의 AI 비서": "我的AI助理", "＋ 일정 추가": "＋ 添加日程", "🌤 오늘 날씨": "🌤 今日天气", "무엇이든 시켜만 주세요!!": "有什么尽管吩咐!!", "무엇이든 물어보기": "随便问", "🧊 앱 생성하기 · 3D · 영상": "🧊 生成应用 · 3D · 视频", "앱 생성하기 · 3D · 영상": "生成应用 · 3D · 视频", "말로열기": "语音打开", "릴레이": "接力", "마켓": "市场", "소리": "Sori", "소리야": "Sori", "포도야 비서": "Podoya 助理", "말 한마디로 맡기는 36가지 비서": "一句话就能交给的36个助理", "AI 대화": "AI 对话", "AI 음성비서": "AI 语音助手", "AI 실행 비서": "AI 执行助手", "실행비서": "执行助手", "실행 비서": "执行助手", "말로실행": "语音执行", "포도야끼리 약속 · 수다": "Podoya之间约定 · 聊天", "AI 예약": "AI 预约", "맛집 · 숙소 · 항공": "美食 · 住宿 · 机票", "AI 전화걸기": "AI 打电话", "가게에 전화 예약": "打电话给店家预约", "AI에게 시키기": "交给AI", "더보기": "更多", "접기": "收起", "전화·문자": "电话 · 短信", "유튜브": "YouTube", "쇼핑": "购物", "배달": "外卖", "같이 정하기": "一起决定", "AI 여행 파트너": "AI 旅行伙伴", "여행·나들이": "旅行·出游", "AI 생활": "AI 生活", "AI 생활비서": "AI 生活助理", "내주변": "附近", "📍 내주변": "📍 附近", "길안내부터 숙소·항공·렌터카까지 말 한마디로": "从导航到住宿·机票·租车，一句话搞定", "길안내": "导航", "맛집": "美食", "축제·가볼 곳": "节庆 · 景点", "숙소": "住宿", "AI에게 물어보기": "问AI", "궁금한 것, 사진 한 장, 택배까지 바로 물어보세요": "想知道的、一张照片、快递，马上问", "영상통화 번역": "视频通话翻译", "오디오·스트림 번역": "音频 · 直播翻译", "오디오 스트림": "音频流", "라이브 청취": "实时收听", "음성통화 번역": "语音通话翻译", "AI와 함께 만들기 + 자동화 비서": "和AI一起创作 + 自动化助理", "AI로 만들기 + 업무비서": "用AI创作 + 工作助理", "말로 설명하면 앱·그림·영상·3D, 자주 쓰는 일도 한 번에": "说一说就能做应用·图片·视频·3D，常用的事一次搞定", "앱 생성": "生成应用", "이미지": "图片", "영상": "视频", "3D": "3D", "아침 브리핑": "早间简报", "업무 비서": "工作助理", "이용약관": "使用条款", "환불정책": "退款政策", "개인정보처리방침": "隐私政策", "coverfo 사업자정보": "coverfo 商家信息", "홈": "首页", "스튜디오": "工作室", "통역": "口译", "내 정보": "我的信息", "설정": "设置", "말로 여는 생활서비스": "用语音打开的生活服务", "흥정·문의": "砍价 · 咨询", "부탁 비서": "委托助理", "AI 전화 예약": "AI 电话预约", "대기·환불 대행": "排队 · 退款代办", "중고": "二手", "전화": "电话", "문자": "短信", "카톡": "KakaoTalk", "송금": "转账", "내 연락처": "我的联系人", "누리트립": "Nuritrip", "여행쇼츠": "旅行短片", "AI 전화 걸기": "AI 打电话", "일정짜기": "规划行程", "장소·후기": "地点 · 评价", "내 주변 명소": "附近景点", "렌터카": "租车", "항공권": "机票", "기차": "火车", "택시": "出租车", "날씨": "天气", "사진 번역": "拍照翻译", "메뉴판·안내판": "菜单 · 指示牌", "텍스트 번역": "文本翻译", "이어서 하기": "继续", "내 발자취": "我的足迹", "주문·배송": "订单 · 配送", "실시간 뉴스": "实时新闻", "📰 실시간 뉴스": "📰 实时新闻", "포도야 기능": "Podoya 功能", "내 작업함": "我的作品", "AI 쇼핑": "AI 购物", "AI 건강비서": "AI 健康助理", "알림 · 기념일": "提醒 · 纪念日", "내 비서 기억": "助理记忆", "음성 메모·회의록": "语音备忘 · 会议记录", "뉴스 요약": "新闻摘要", "저장루틴": "已存流程", "고급기능": "高级功能", "커넥션 허브": "连接中心", "자동화 비서": "自动化助理", "🤖 자동화 비서": "🤖 自动化助理", "친구랑 같이 정할 게 있어요?": "有要和朋友一起决定的事吗?", "링크 하나로 투표 만들기 →": "一个链接就能发起投票 →", "닫기": "关闭", "✕ 닫기": "✕ 关闭", "열기": "打开", "보기": "查看", "방법 보기": "查看方法", "채팅": "聊天", "일반채팅": "聊天", "통역톡": "口译聊天", "사진으로 물어보기": "拍照提问", "뉴스를 불러오는 중이에요…": "正在加载新闻…", "해외에서 접속하면 뉴스를 보여 주지 않아요.": "从海外访问时不显示新闻。", "오늘은 내가": "今天的事", "다 챙길게": "都交给我", "오늘은 내가 다 챙길게": "今天的事都交给我", "포도야, 오늘 일정 정리해줘 — 라고 말해보세요": "试着说「Podoya，整理一下今天的日程」", "[+] 일정 추가": "[+] 添加日程", "#오늘 일정 정리": "#整理今日日程", "#선물 골라줘": "#帮我挑礼物", "#룰렛 돌려줘": "#转一下轮盘", "전체": "全部", "생활": "生活", "소통": "社交", "업무": "工作", "세계": "世界", "눌러서 바로 써보기": "点一下马上用", "포도야, ...라고 말해보세요": "试着说「Podoya，…」", "맞는 비서를 못 찾았어요. 다른 말로 해 보거나 아래 탭에서 골라 보세요.": "没有找到合适的助理。换个说法，或从下方标签中选择。", "비서를 누르면 그 화면이 바로 열려요. 위 칸에 하고 싶은 말을 적거나 🎙 말하면 맞는 비서를 찾아 드려요 (말소리는 브라우저의 음성 인식으로 글자가 되고, coverfo 서버로는 보내지 않아요).": "点一下助理就会打开。在上方输入或🎙说出想做的事，就会帮你找到合适的助理(语音由浏览器的语音识别转成文字，不会发送到coverfo服务器)。", "돈 찾아주기": "找回钱", "기다림 + 예약": "排队 + 预约", "기념일 + 선물": "纪念日 + 礼物", "병원 / 약": "医院 / 药", "흥정 / 문의": "砍价 / 咨询", "차 / 집수리": "汽车 / 房屋维修", "외국어": "外语", "냉장고 + 요리": "冰箱 + 做饭", "날씨 + 옷": "天气 + 穿搭", "교통 + 약속": "交通 + 约会", "운동 + 건강": "运动 + 健康", "반려동물": "宠物", "시차 비서": "时差助理", "해외 결제 비서": "海外支付助理", "잠 비서": "睡眠助理", "글로벌 매너 비서": "国际礼仪助理", "잃어버린 물건 비서": "失物助理", "티켓팅 비서": "抢票助理", "덕질 / 취미 비서": "追星 / 爱好助理", "첫 자취 비서": "第一次独居助理", "마감 비서": "截止日期助理", "자랑 배틀": "晒一晒对决", "챌린지 룰렛": "挑战轮盘", "숏폼 자동": "短视频自动", "코디 배틀": "穿搭对决", "밈 비서": "表情包助理", "취향 친구": "兴趣好友", "익명 응원": "匿名加油", "듀엣": "合唱", "방 자랑 배틀": "房间晒一晒对决", "플레이리스트 배틀": "歌单对决", "한국 여행": "韩国旅行", "해외여행": "出国旅行", "놓친 환급금·포인트, 찾는 곳 알려줘요": "告诉你去哪找回遗漏的退款和积分", "웨이팅, 포도야가 전화로 물어봐요": "排队情况由Podoya打电话问", "기념일 챙기고 선물까지 골라줘요": "记住纪念日，连礼物也帮你挑", "병원 찾고, 물어보고, 약까지 챙겨요": "找医院、问问题、管好用药", "어렵게 말하기, 대신 해줄게요": "难开口的话，我替你说", "자료 모아 핵심 3줄·PPT까지 만들어요": "收集资料，做成3行重点和PPT", "차 소리·집 고장, 원인 짚어줘요": "车的异响、家里故障，帮你找原因", "말하고 싶은 문장, 바로 번역해요": "想说的话马上翻译", "있는 재료로 오늘 메뉴 정해줘요": "用现有食材决定今天的菜单", "오늘 날씨에 맞는 옷 골라줘요": "挑选适合今天天气的衣服", "늦지 않게 출발 시간 알려줘요": "提醒你出发时间，不迟到", "오늘 할 운동, 같이 골라줘요": "一起挑选今天的运动", "강아지·고양이 일정도 같이 챙겨요": "狗狗、猫咪的日程也一起管", "시차 계산하고 연락 시간 잡아줘요": "计算时差，安排联系时间", "해외 결제, 환율·수수료 먼저 봐요": "海外支付，先看汇率和手续费", "잘 시각 정하고 시간 맞춰 알려줘요": "定好睡觉时间并按时提醒", "나라별 예절, 실수 전에 알려줘요": "各国礼仪，出错前提醒你", "찾을 곳·신고할 곳 같이 정리해요": "一起整理寻找和报失的地方", "티켓팅 시간, 미리 준비해줘요": "抢票时间，提前帮你准备", "좋아하는 거, 더 깊게 파줘요": "把喜欢的东西挖得更深", "처음 자취, 할 일부터 정리해요": "第一次独居，先整理要做的事", "마감 전에 끝내게 시간을 쪼개줘요": "拆分时间，赶在截止前完成", "오늘 자랑, 배틀로 붙여줘요": "把今天的得意事拿来对决", "오늘 챌린지, 룰렛으로 골라줘요": "用轮盘决定今天的挑战", "숏폼 아이디어·자막까지 만들어줘요": "短视频创意连字幕都帮你做", "오늘 코디, 배틀로 붙여줘요": "把今天的穿搭拿来对决", "오늘 기분에 맞는 밈 만들어줘요": "做一个符合今天心情的表情包", "취향 맞는 친구 찾아줘요": "帮你找兴趣相投的朋友", "익명으로 응원 나눠요": "匿名互相加油", "듀엣 친구 찾고 영상 나란히 붙여요": "找合唱伙伴，把视频并排拼接", "내 방 자랑, 배틀로 붙여줘요": "把我的房间拿来对决", "플레이리스트로 대결해줘요": "用歌单来对决", "외국인 한국 여행, 공항부터 출국까지": "外国人韩国旅行，从机场到出境", "해외여행, 출국부터 귀국까지 함께해요": "出国旅行，从出发到回国一路陪伴", "· 놓친 환급금·포인트, 찾는 곳 알려줘요": "· 告诉你去哪找回遗漏的退款和积分", "· 웨이팅, 포도야가 전화로 물어봐요": "· 排队情况由Podoya打电话问", "· 기념일 챙기고 선물까지 골라줘요": "· 记住纪念日，连礼物也帮你挑", "· 병원 찾고, 물어보고, 약까지 챙겨요": "· 找医院、问问题、管好用药", "· 어렵게 말하기, 대신 해줄게요": "· 难开口的话，我替你说", "· 자료 모아 핵심 3줄·PPT까지 만들어요": "· 收集资料，做成3行重点和PPT", "· 차 소리·집 고장, 원인 짚어줘요": "· 车的异响、家里故障，帮你找原因", "· 말하고 싶은 문장, 바로 번역해요": "· 想说的话马上翻译", "· 있는 재료로 오늘 메뉴 정해줘요": "· 用现有食材决定今天的菜单", "· 오늘 날씨에 맞는 옷 골라줘요": "· 挑选适合今天天气的衣服", "· 늦지 않게 출발 시간 알려줘요": "· 提醒你出发时间，不迟到", "· 오늘 할 운동, 같이 골라줘요": "· 一起挑选今天的运动", "· 강아지·고양이 일정도 같이 챙겨요": "· 狗狗、猫咪的日程也一起管", "· 시차 계산하고 연락 시간 잡아줘요": "· 计算时差，安排联系时间", "· 해외 결제, 환율·수수료 먼저 봐요": "· 海外支付，先看汇率和手续费", "· 잘 시각 정하고 시간 맞춰 알려줘요": "· 定好睡觉时间并按时提醒", "· 나라별 예절, 실수 전에 알려줘요": "· 各国礼仪，出错前提醒你", "· 찾을 곳·신고할 곳 같이 정리해요": "· 一起整理寻找和报失的地方", "· 티켓팅 시간, 미리 준비해줘요": "· 抢票时间，提前帮你准备", "· 좋아하는 거, 더 깊게 파줘요": "· 把喜欢的东西挖得更深", "· 처음 자취, 할 일부터 정리해요": "· 第一次独居，先整理要做的事", "· 마감 전에 끝내게 시간을 쪼개줘요": "· 拆分时间，赶在截止前完成", "· 오늘 자랑, 배틀로 붙여줘요": "· 把今天的得意事拿来对决", "· 오늘 챌린지, 룰렛으로 골라줘요": "· 用轮盘决定今天的挑战", "· 숏폼 아이디어·자막까지 만들어줘요": "· 短视频创意连字幕都帮你做", "· 오늘 코디, 배틀로 붙여줘요": "· 把今天的穿搭拿来对决", "· 오늘 기분에 맞는 밈 만들어줘요": "· 做一个符合今天心情的表情包", "· 취향 맞는 친구 찾아줘요": "· 帮你找兴趣相投的朋友", "· 익명으로 응원 나눠요": "· 匿名互相加油", "· 듀엣 친구 찾고 영상 나란히 붙여요": "· 找合唱伙伴，把视频并排拼接", "· 내 방 자랑, 배틀로 붙여줘요": "· 把我的房间拿来对决", "· 플레이리스트로 대결해줘요": "· 用歌单来对决", "· 외국인 한국 여행, 공항부터 출국까지": "· 外国人韩国旅行，从机场到出境", "· 해외여행, 출국부터 귀국까지 함께해요": "· 出国旅行，从出发到回国一路陪伴", "비서 36개": "36个助理", "비서 13개": "13个助理", "세계 배틀": "世界对战", "내 자랑으로 다른 나라와 겨뤄요": "用你的骄傲和其他国家比拼", "· 내 자랑으로 다른 나라와 겨뤄요": "· 用你的骄傲和其他国家比拼", "비서 11개": "11个助理", "비서 12개": "12个助理", "비서 5개": "5个助理", "비서 6개": "6个助理", "비서 7개": "7个助理", "한국 앱 쓰는 법, 영어로 안내해요": "用英语介绍韩国App的用法", "사진": "照片", "마이크": "麦克风", "보내기": "发送"}};
  /* v651 이름 보호: 서비스 이름은 번역기에 보내기 전에 영문 이름으로 바꿔 둔다 (포도야 → "Grape" 같은 직역 막기) */
  function prot(t) { return String(t).replace(/포도야/g, "Podoya").replace(/포도톡/g, "Podotalk").replace(/포도랑/g, "Podolang").replace(/포도다/g, "Pododa").replace(/누리트립/g, "Nuritrip").replace(/소리야/g, "Sori"); }
  function cacheSave(l, o) { LSS("cf_uic_" + l, JSON.stringify(o)); }

  /* ── 번역기 (무료) ── */
  function trGoogle(text, to, ok, fail) {
    try {
      var u = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=ko&tl=" + encodeURIComponent(to) + "&dt=t&q=" + encodeURIComponent(prot(text));
      var t = setTimeout(function () { t = null; fail(); }, 8000);
      fetch(u).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
        if (t === null) return; clearTimeout(t);
        var seg = d && d[0]; if (!seg || !seg.length) { fail(); return; }
        var out = ""; for (var i = 0; i < seg.length; i++) out += (seg[i][0] || "");
        out = out.trim(); if (!out) { fail(); return; } ok(out);
      })["catch"](function () { if (t === null) return; clearTimeout(t); fail(); });
    } catch (e) { fail(); }
  }
  function trMyMemory(text, to, ok, fail) {
    try {
      var u = "https://api.mymemory.translated.net/get?q=" + encodeURIComponent(prot(text)) + "&langpair=" + encodeURIComponent("ko|" + to);
      var t = setTimeout(function () { t = null; fail(); }, 8000);
      fetch(u).then(function (r) { return r.json(); }).then(function (d) {
        if (t === null) return; clearTimeout(t);
        var x = d && d.responseData && d.responseData.translatedText;
        if (x && !/MYMEMORY WARNING|INVALID|NO QUERY/i.test(x)) ok(String(x).trim()); else fail();
      })["catch"](function () { if (t === null) return; clearTimeout(t); fail(); });
    } catch (e) { fail(); }
  }
  function translateOne(text, to, done) { trGoogle(text, to, done, function () { trMyMemory(text, to, done, function () { done(""); }); }); }
  /* 한 문장 번역(밖에서도 씀 — cf-quick.js 가 한국 밖에서 지도·쇼핑 검색어를 영어로 바꿀 때). 실패하면 "" */
  function translate(text, to, done) { var gl = GLOSS[to] && GLOSS[to][String(text || "").trim()]; if (gl) { done(gl); return; } if (window.cfMode && window.cfMode.get() === "local") { done(""); return; }   /* v910 로컬 모드: 이용자가 쓴 말은 번역 회사로 보내지 않음 */ var key = "cf_tr_" + to + "|" + text; var hit = LS(key); if (hit) { done(hit); return; } translateOne(String(text || ""), to || "en", function (out) { if (out) LSS(key, out); done(out || ""); }); }

  /* v322: 처음 번역도 빠르게 — 예전에는 한 문장씩 차례로(한 번에 1개) 물어서 첫 화면이 오래 걸렸다.
     · 여러 문장을 줄바꿈으로 묶어 한 번에 묻고(최대 25문장·1,800자), 묶음 4개를 동시에 보낸다.
     · 돌아온 줄 수가 맞지 않으면 그 묶음만 예전처럼 한 문장씩 다시 묻는다 (틀린 줄에 엉뚱한 번역이 붙지 않게).
     · 저장소(localStorage)는 한 번만 읽고, 쓰기는 모아서 0.4초 뒤에 한 번. 두 번째부터는 저장된 번역으로 바로 바뀐다(예전과 같음). */
  var Q = [], busy = false, seen = {}, paintT = null, active = 0, MAXA = 8, MC = {}, saveT = null;   /* v652 동시에 8묶음 (v651 6 · 전에는 4) */
  function memCache(l) { if (!MC[l]) { MC[l] = cache(l); var g = GLOSS[l]; if (g) for (var k in g) MC[l][k] = g[k]; } return MC[l]; }
  function memPut(l, k, v) { memCache(l)[k] = v; if (saveT) clearTimeout(saveT); saveT = setTimeout(function () { saveT = null; for (var x in MC) cacheSave(x, MC[x]); }, 400); }
  function trGoogleBatch(texts, to, ok, fail) {
    try {
      var u = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=ko&tl=" + encodeURIComponent(to) + "&dt=t&q=" + encodeURIComponent(texts.map(prot).join("\n"));
      var t = setTimeout(function () { t = null; fail(); }, 9000);
      fetch(u).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
        if (t === null) return; clearTimeout(t);
        var seg = d && d[0]; if (!seg || !seg.length) { fail(); return; }
        var out = ""; for (var i = 0; i < seg.length; i++) out += (seg[i][0] || "");
        var lines = out.split(/\r?\n/);
        while (lines.length > texts.length && !lines[lines.length - 1].trim()) lines.pop();
        if (lines.length !== texts.length) { fail(); return; }
        for (var j = 0; j < lines.length; j++) { lines[j] = lines[j].trim(); if (!lines[j]) { fail(); return; } }
        ok(lines);
      })["catch"](function () { if (t === null) return; clearTimeout(t); fail(); });
    } catch (e) { fail(); }
  }
  function got(l, k, out) { if (!out) return; memPut(l, k, out); if (paintT) clearTimeout(paintT); paintT = setTimeout(paintNow, 120); }
  function pump() {
    while (active < MAXA && Q.length) {
      var l = Q[0].l, batch = [], chars = 0;
      while (Q.length && Q[0].l === l && batch.length < 25 && chars + Q[0].t.length < 1800) { var j = Q.shift(); if (j.one) { if (!batch.length) batch.push(j); else Q.unshift(j); break; } batch.push(j); chars += j.t.length; }
      if (!batch.length) batch.push(Q.shift());
      active++;
      (function (b, l) {
        var fin = function () { active--; pump(); };
        if (b.length === 1) { translateOne(b[0].t, l, function (out) { got(l, b[0].t, out); fin(); }); return; }
        var texts = b.map(function (x) { return x.t; });
        trGoogleBatch(texts, l, function (outs) {
            /* 그대로 돌아온 줄(번역 안 된 줄)은 저장하지 않고 한 문장씩 다시 묻는다 */
            for (var i = b.length - 1; i >= 0; i--) { if (outs[i] === b[i].t) Q.unshift({ t: b[i].t, l: l, one: 1 }); else got(l, b[i].t, outs[i]); }
            fin(); },
          function () { /* 묶음이 안 맞으면 한 문장씩 (앞쪽에 다시 넣어 먼저 처리) */ for (var i = b.length - 1; i >= 0; i--) Q.unshift({ t: b[i].t, l: l, one: 1 }); fin(); });
      })(batch, l);
    }
    busy = active > 0 || Q.length > 0;
  }
  function step() { pump(); }
  var KO = /[가-힣]/;
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, SELECT: 1, OPTION: 1, CODE: 1, PRE: 1, NOSCRIPT: 1 };
  function skipEl(pn) {
    if (!pn) return true;
    if (SKIP[pn.nodeName]) return true;
    try {
      if (pn.closest && pn.closest("[data-cf-noui], .cm-editor, .cm-content, [contenteditable=true], pre, code")) return true;
    } catch (e) {}
    return false;
  }
  /* v920 📚 정해 둔 번역(cf-pack.js · en·es·ja·ar·ms·zh-TW) — 긴급 도움 · 이 나라 생활 · 동의 창 · 실행 전 확인 창에서만. 받는 동안에는 번역 회사에 묻지 않고 기다리고, 못 받으면 하던 대로 */
  var PKP = /^\/(life|world\/help)(\/|$)/.test(location.pathname), PKB = "#cf-login,.cf-sheet,#cf-cfm,#cf-did", pk = 0;   /* 0 아직 · 1 받는 중 · 2 됨 · 3 못 받음 */
  function pkIn(el) { try { return PKP || !!(el && el.closest && el.closest(PKB)); } catch (e) { return false; } }
  function pkLoad(l) {
    if (pk) return; pk = 1; var F = ["/cf-pack.js?v=921"], left; if (/^(en|es|ja|ar|ms|zh-TW)$/.test(l)) F.push("/cf-pack-" + l.replace("zh-TW", "tw") + ".js?v=921"); left = F.length;
    function end(ok) { if (pk !== 1) return; if (!ok) pk = 3; else if (!--left) pk = window.cfPack ? 2 : 3; if (pk > 1) paintNow(); }
    F.forEach(function (u) { var s = document.createElement("script"); s.src = u; s.onload = function () { end(1); }; s.onerror = function () { end(0); }; (document.head || document.documentElement).appendChild(s); });
    setTimeout(function () { end(0); }, 6000);
  }
  /* 정해 둔 번역 · 없으면 "" · 아직 받는 중이면 null */
  function pkGet(t, l, el) { if (!pkIn(el)) return ""; if (!pk) pkLoad(l); if (pk === 1) return null; if (pk !== 2) return ""; try { return window.cfPack.get(t, l, el) || ""; } catch (e) { return ""; } }
  function paintNow() {
    var l = lang(); if (l === "ko") return;
    if (PKP && !pk) pkLoad(l);
    var c = memCache(l), miss = [];
    var walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: function (n) {
      if (!n.nodeValue || !KO.test(n.nodeValue)) return NodeFilter.FILTER_REJECT;
      if (skipEl(n.parentNode)) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    } });
    var n, list = []; while ((n = walk.nextNode())) list.push(n);
    /* v321: 지금 화면에 보이는 글자를 먼저 번역 (숨은 창의 글자는 나중에) */
    var vis = [], hid = {};
    list.forEach(function (node) {
      var raw = node.__ko || node.nodeValue, key = raw.trim(); if (!key) return;
      node.__ko = raw;
      var pv = pkGet(key, l, node.parentNode); if (pv === null) return;   /* v920 */
      if (pv) { if (pv !== key) node.nodeValue = raw.replace(key, function () { return pv; }); if (RTL[l] && node.parentNode && /^(|auto|rtl)$/.test(node.parentNode.getAttribute("dir") || "")) node.parentNode.setAttribute("dir", /[\u0590-\u08ff]/.test(pv) ? "rtl" : "auto"); return; }   /* v921 ℹ️·국기로 시작하면 auto 가 왼쪽부터로 잡혀 숫자 차례가 뒤집힘 */
      if (c[key]) { node.nodeValue = raw.replace(key, c[key]); if (RTL[l] && node.parentNode && !node.parentNode.hasAttribute("dir")) node.parentNode.setAttribute("dir", "auto"); return; }
      if (seen[l + "|" + key]) return;
      var shown = false; try { shown = node.parentNode.getClientRects().length > 0; } catch (e) {}
      if (shown) { if (vis.indexOf(key) < 0) vis.push(key); } else hid[key] = 1;
    });
    for (var hk in hid) { if (vis.indexOf(hk) < 0) miss.push(hk); }
    [].forEach.call(document.querySelectorAll("input[placeholder],textarea[placeholder],[title]"), function (el) {
      /* v321: 번역 제외 칸(data-cf-noui)은 안내 글자·제목도 그대로 둔다 (홈 입력칸은 다른 기능들이 안내 글자로 찾는다) */
      try { if (el.closest && el.closest("[data-cf-noui]")) return; } catch (e) {}
      var isTitle = !el.hasAttribute("placeholder");
      var raw = el.__ko || el.getAttribute(isTitle ? "title" : "placeholder") || "";
      if (!KO.test(raw)) return;
      el.__ko = raw;
      var pv = pkGet(raw, l, el); if (pv === null) return; if (pv) { if (el.getAttribute(isTitle ? "title" : "placeholder") !== pv) el.setAttribute(isTitle ? "title" : "placeholder", pv); return; }   /* v920 */
      if (c[raw]) { el.setAttribute(isTitle ? "title" : "placeholder", c[raw]); return; }
      if (!seen[l + "|" + raw] && miss.indexOf(raw) < 0) miss.push(raw);
    });
    /* v321: 맡긴 것만 '봤음' 표시 — 예전에는 한 번에 80개만 맡기고 나머지도 '봤음'으로 표시해 영영 번역되지 않았다.
       보이는 글자는 줄 맨 앞에, 나머지는 80개씩 (한 개 번역될 때마다 다시 훑으므로 남은 것은 다음 차례에 맡긴다) */
    vis.slice(0, 80).reverse().forEach(function (t) { seen[l + "|" + t] = 1; Q.unshift({ t: t, l: l, one: /\n/.test(t) ? 1 : 0 }); });
    var room = Math.max(0, 80 - Q.length);
    miss.slice(0, room).forEach(function (t) { if (seen[l + "|" + t]) return; seen[l + "|" + t] = 1; Q.push({ t: t, l: l, one: /\n/.test(t) ? 1 : 0 }); });
    if (Q.length) pump();
    if (pk === 2) try { window.cfPack.after(l); } catch (e) {}   /* v920 나라 고르는 칸 · 읽어 주기 이름 */
  }
  var obs = null, obsT = null;
  function watch() {
    if (lang() === "ko") return;
    if (obs) return;
    /* v919 화면 전체를 오른쪽부터로 뒤집는 것은 확인한 화면(<html data-cf-rtl>)만. 나머지는 글자만 방향을 맞춘다 */
    try { var de = document.documentElement; if (RTL[lang()] && de.hasAttribute("data-cf-rtl")) de.dir = "rtl"; } catch (e) {}
    try {
      obs = new MutationObserver(function () { if (obsT) clearTimeout(obsT); obsT = setTimeout(paintNow, 160); });
      obs.observe(document.body, { childList: true, subtree: true, characterData: true });
    } catch (e) {}
    paintNow();
  }
  function set(v) {
    LSS("cf_ui", v);
    /* 답변 언어도 같이 — 채팅 답변·렌즈 분석·음성 인식이 같은 말을 쓴다 */
    LSS("cf-answer-lang", v === "auto" ? "auto" : v);
    seen = {}; MC = {};
    if (obs) { try { obs.disconnect(); } catch (e) {} obs = null; }
    /* v652 말을 바꾸면 늘 새로 고친다 — 이미 다른 말(예: 영어)로 바뀐 글자는 한국어가 아니라서 새 말(일본어)로 다시 번역되지 않았다 */
    location.reload();
  }
  /* 관리자가 빠른 실행 나라를 시험용으로 바꿔 두었으면 표시 (cf-quick.js 의 localStorage cf_country) */
  function overrideNote() { var o = pin(); return o ? ' · 앱은 <b>' + esc(countryName(o)) + "</b> 기준 (직접 고름 · 12시간 뒤 지금 위치로)" : ""; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  /* 설정 칸에 넣는 칩 HTML (홈 사이드바·채팅 사이드바 공용). data-cf-noui: 이 칸 글자는 번역하지 않는다 */
  function chipsHtml() {
    var p = pick();
    return '<div class="cf-ui-lang" data-cf-noui="1">' +
      LANGS.map(function (x) { return '<button type="button" class="cf-ui-chip' + (p === x[0] ? " on" : "") + '" data-cf-ui="' + x[0] + '">' + x[1] + " " + x[2] + "</button>"; }).join("") +
      "</div>" + (where() ? '<div class="cf-ui-where" data-cf-noui="1">🕐 지금 있는 나라 (택시·지도·긴급번호) · <b>' + esc(where()) + "</b>" + overrideNote() + "</div>" : "");
  }
  function mount(el) {
    if (!el) return;
    el.innerHTML = chipsHtml();
    el.addEventListener("click", function (e) {
      var b = e.target && e.target.closest ? e.target.closest("[data-cf-ui]") : null; if (!b) return;
      e.preventDefault(); e.stopPropagation();
      set(b.getAttribute("data-cf-ui"));
      el.innerHTML = chipsHtml();
    });
  }
  if (!document.getElementById("cf-ui-lang-css")) {
    var st = document.createElement("style"); st.id = "cf-ui-lang-css";
    st.textContent = ".cf-ui-lang{display:flex;flex-wrap:wrap;gap:6px;padding:4px 0 2px}" +
      ".cf-ui-chip{border:1.5px solid transparent;background:#f1edfb;color:#222;border-radius:999px;padding:7px 11px;font-size:12.5px;font-weight:600;cursor:pointer;font-family:inherit}" +
      ".cf-ui-chip.on{background:#fff;border-color:#6d28d9;color:#5b21b6}" +
      ".cf-ui-where{font-size:11.5px;color:#777;margin-top:6px}" +
      "html[data-theme=dark] .cf-ui-chip{background:#2a2540;color:#eee}html[data-theme=dark] .cf-ui-chip.on{background:#1b1533;border-color:#a78bfa;color:#e9d5ff}html[data-theme=dark] .cf-ui-where{color:#aaa}";
    (document.head || document.documentElement).appendChild(st);
  }
  window.cfUiLang = { LANGS: LANGS, pick: pick, lang: lang, phone: phoneLang, where: where, country: country, pin: pin, tell: tell, countryName: countryName, setNames: setNames, translate: translate, set: set, chipsHtml: chipsHtml, mount: mount, paint: paintNow, watch: watch };
  if (window.__cfLocal) return;   /* v910 📱 로컬 화면(/local/)에서는 나라·말만 알려 주고 번역·서버 요청은 하지 않음 */
  try { if (!tzGuess()[2]) askIp(); } catch (e) {}
  tell(); document.addEventListener("visibilitychange", function () { if (!document.hidden) tell(); }); document.addEventListener("pointerdown", tell, true); document.addEventListener("keydown", function (e) { if (e.key === "Enter") tell(); }, true);
  if (document.body) watch(); else document.addEventListener("DOMContentLoaded", watch);
})();

/* v902 🌍 나라별 준비 현황 — 설정의 📍 위치기반서비스 이용약관 바로 아래 (운영자로 로그인했을 때만 · 화면 /manage/)
   홈의 '빠른 실행 나라 (관리자 시험용)' 줄이 보이는지로 운영자인지 알고, 그 줄은 숨겨 새 화면으로 모음. 내용은 서버가 다시 확인해야 받아짐 */
(function () {
  function put() {
    var q = document.querySelector(".sb-f.sb-quickc"), l = document.querySelector('.sb-f[data-cf-doc="lbs"]'); if (!q || !l) return false;
    if (document.getElementById("cf-manage")) return true;
    var c = document.createElement("style"); c.textContent = ".sb-f.sb-quickc{display:none!important}#cf-sb.v4-me .sb-sub>#cf-manage{order:34}";   /* 설정 화면은 줄 순서를 order 로 정함: 33 = 위치기반서비스 이용약관 */ document.head.appendChild(c);
    var b = document.createElement("button"); b.type = "button"; b.className = "sb-f"; b.id = "cf-manage"; b.setAttribute("data-cf-noui", "");
    b.innerHTML = '<span>🌍</span><span>나라별 준비 현황 <small style="color:#6d4fc2;font-weight:700">운영자만 보여요</small></span><span class="sb-r">›</span>';
    b.onclick = function (e) { e.preventDefault(); if (!(window.cfPageOpen && window.cfPageOpen("/manage/"))) location.href = "/manage/"; };
    l.parentNode.insertBefore(b, l.nextSibling);
    function sync() { b.style.display = q.style.display === "none" ? "none" : ""; }
    sync(); new MutationObserver(sync).observe(q, { attributes: true, attributeFilter: ["style"] }); return true;
  }
  function go() { if (put()) return; var o = new MutationObserver(function () { if (put()) o.disconnect(); }); o.observe(document.body, { childList: true }); }
  if (window.top !== window) return;
  if (document.body) go(); else document.addEventListener("DOMContentLoaded", go);
})();

/* v904 🛡 구글로 새로 가입하다 막혔을 때 이유 알려 주기 — 주소에 붙어 온 글을 그대로 쓰지 않고 정해 둔 두 문장만 보여 줌 (막는 곳: sql/v904_signup_guard.sql) */
(function () {
  if (window.top !== window) return;
  var u = ""; try { u = decodeURIComponent((location.search + location.hash).replace(/\+/g, " ")); } catch (e) {}
  if (!/error_description=/.test(u)) return;
  var t = /Temporary email addresses/.test(u) ? "임시 메일로는 가입할 수 없어요. 자주 쓰는 메일로 가입해 주세요." : /Too many new accounts/.test(u) ? "이 인터넷에서 오늘 새로 가입한 계정이 너무 많아요. 내일 다시 하거나 다른 인터넷에서 가입해 주세요." : ""; if (!t) return;
  function show() {
    var d = document.createElement("div"); d.id = "cf-nojoin"; d.setAttribute("role", "alert");
    d.style.cssText = "position:fixed;left:12px;right:12px;bottom:84px;z-index:2147483000;max-width:480px;margin:0 auto;display:flex;align-items:center;gap:12px;padding:14px 16px;border-radius:16px;background:#1c1440;color:#fff;font:600 15px/1.5 inherit;font-family:inherit;font-size:15px;box-shadow:0 8px 28px rgba(28,20,64,.3)";
    var s = document.createElement("span"); s.style.flex = "1"; s.textContent = t; var b = document.createElement("button"); b.type = "button"; b.textContent = "닫기"; b.style.cssText = "min-height:44px;padding:0 14px;border:0;border-radius:12px;background:#fff;color:#1c1440;font-weight:700;font-size:14px;font-family:inherit;white-space:nowrap;cursor:pointer"; b.onclick = function () { d.remove(); };
    d.appendChild(s); d.appendChild(b); document.body.appendChild(d);
    try { history.replaceState(history.state, "", location.pathname); } catch (e) {}
  }
  if (document.body) show(); else document.addEventListener("DOMContentLoaded", show);
})();

/* v887 📝 동의 화면(로그인 필수 동의 나눔 · 🎙 마이크 첫 설명) 불러오기 — 한 번만 */
(function () {
  if (window.cfConsent || window.__cfLocal || document.getElementById("cf-consent-js")) return;
  var s = document.createElement("script"); s.id = "cf-consent-js"; s.async = true; s.src = "/cf-consent.js?v=910";
  (document.head || document.documentElement).appendChild(s);
})();

/* v937 🛑 열어 둔 화면으로 5분 넘게 지나 돌아왔을 때만: 꺼 둔 예약 연결·나이 확인이 있는지 한 번 물어봄 (평소에는 화면을 열 때 서버가 넣음 — functions/_middleware.js) */
(function () {
  if (window.__cfLocal || window.__cfStopW || /^\/(manage|admin|health|world\/help)(\/|$)/.test(location.pathname)) return;
  window.__cfStopW = 1; var at = Date.now();
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState !== "visible" || Date.now() - at < 3e5) return; at = Date.now();
    fetch("/api/geo-policy", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (g) {
      if (!g || !g.ok) return; if (window.cfStop) { window.cfStop.set(g.stop); return; } if (!g.stop) return;
      window.__cfStop = g.stop; var s = document.createElement("script"); s.src = "/cf-stop.js?v=937"; (document.head || document.documentElement).appendChild(s);
    })["catch"](function () {});
  });
})();

/* v910 🔌 연결 문(cf-gate.js) — functions/_middleware.js 가 넣지 않는 화면(채팅·릴레이 등)에서만 여기서 부름 */
(function () {
  if (window.cfMode || window.__cfLocal || document.getElementById("cf-gate-js")) return;
  var s = document.createElement("script"); s.id = "cf-gate-js"; s.src = "/cf-gate.js?v=910";
  (document.head || document.documentElement).appendChild(s);
})();
