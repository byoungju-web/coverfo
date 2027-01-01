// functions/api/ticket.js — coverfo 🎟️ 티켓팅 비서 · 후기 댓글 (v631) · v632 💜 덕질 후기도 같은 규칙으로 (board=fan)
// © 2026 coverfo All Rights Reserved
//
//   v663 🔔 알림 관리: GET ?op=notify → { on } · POST {op:'notify_set', on} (cf_trip_profile.board_notify · sql/cf_alarm_v1.sql)
//   v662 🔔 내 글에 댓글·답글·응원(♥)이 오면 글쓴이에게 웹 알림 (기존 ⏰ 알림 표 cf_remind 사용 · 무료 · 30분에 한 번 · 아래 notify)
//   v657 📷 사진(최대 5장) · 💬 댓글(인스타그램식: 글마다 댓글·답글) — 필요한 것: sql/cf_ticket_v4_media.sql 1회 실행 (media · parent_id · reply_to 칸)
//        · PUT  /api/ticket?board=ootd  (본문 = 사진 파일 jpg/webp · 폰에서 줄이고 위치정보 지운 뒤) → { u:'/media/tk/<id>/…' }  사진 게시판에서만
//        · POST {op:'add', board, body, media:[u…]}          → 글 (사진 있으면 글은 비어도 됨)
//        · POST {op:'add', parent:<글 id>, reply_to?:<댓글 id>, body} → 그 글의 댓글·답글
//        · GET  ?op=replies&id=<글 id>                      → 그 글의 댓글 (오래된 순)
//        · 목록의 글마다 media · cmts(댓글 수) · SQL 을 아직 안 돌렸으면 예전처럼 글만 보임
//   v656 🌍 board=world 세계 배틀 (나라·주제 저장 · op=rank 나라별 순위) — 아래 BOARDS 설명 참고
//   v632 board=ticket(기본) | fan | home1(v633 🏠 자취 후기) | due(v634 ⏰ 마감 후기) | brag(v635 🏆 자랑 배틀판) | short(v636 🎬 숏폼 후기) | ootd(v637 👗 코디 배틀판) | meme(v638 😂 밈 게시판) | taste(v639 🍇 취향 게시판) | roulette(v640 🎡 챌린지 후기) | duet(v641 🎤 듀엣 게시판) | cheer(v642 💌 익명 응원 · 닉네임 숨김) — 게시판 나눔 (GET 은 ?board= · POST add 는 {board}) · 필요한 것: sql/cf_ticket_v2.sql 1회 실행
//   GET  /api/ticket?op=list&view=me|all&sort=new|top&before=   → { ok, items, me }
//        · view=me  : 내가 있는 나라의 언어로 쓴 댓글만 (기본)  · view=all : 모든 언어
//        · me = { login, nick, has_profile, age_ok, country, need:{code,label} }
//        · v635 &span=day : 최근 24시간 안에 올라온 글만 (자랑 배틀 순위 = sort=top&span=day)
//   POST /api/ticket {op:'add', body}            → 댓글 올리기 (로그인 + 닉네임 + 만 18세 이상)
//   POST /api/ticket {op:'del', id}              → 내 댓글(또는 관리자) 지우기
//   POST /api/ticket {op:'like', id}             → 좋아요 켜기·끄기 (1명 1번)
//   POST /api/ticket {op:'report', id, reason}   → 신고 (1명 1번 · 3번이면 자동 숨김 → 관리자 확인)
//
//   댓글 규칙 (보통 커뮤니티가 쓰는 방식)
//   · 나라 = Cloudflare 가 알려 주는 접속 나라(request.cf.country) — 화면이 보내는 값은 믿지 않음 · 나라는 저장하지 않음
//   · 그 나라 언어의 글자로 써야 올라감 (한국=한글 · 일본=가나 · 중국·대만·홍콩=한자 · 태국=태국 문자 · 영어권·유럽 등=로마자)
//     같은 로마자를 쓰는 언어끼리(영어·프랑스어 등)는 구분하지 못함 — 화면에 그대로 적음 · 목록에 없는 나라는 언어 제한 없음
//   · 욕설·비하 / 부정적인 말 / 양도·판매·매크로·연락처·링크 는 서버에서 막음 (막힌 까닭을 화면에 바로 보여 줌)
//   · 1~120글자 · 20초에 1개 · 하루 30개까지 · 신고 3번이면 숨김
//   · 닉네임 · 만 18세 확인은 누리트립과 같은 cf_trip_profile (닉네임 정하기는 /api/trip {op:'profile'})
//   · 필요한 것: sql/cf_ticket.sql 1회 실행 · SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY (이미 있음)
//   · 결제·크레딧 코드는 건드리지 않음 (댓글은 무료)

import { charge as wCharge, rpc as wRpc, sb as wSb, frameVerdict } from './world.js';   // v729 🧳 영상 1크레딧 · 사진 자동 검사 (world.js 와 같은 함수)
const PAGE = 30, HIDE_AT = 3, MAX_LEN = 120, GAP_SEC = 20, MAX_DAY = 30;
const BOARDS = ['ticket', 'fan', 'home1', 'due', 'brag', 'short', 'ootd', 'meme', 'taste', 'roulette', 'duet', 'cheer', 'room', 'playlist', 'kortrip', 'world', 'wtask', 'wshop', 'wlearn', 'wmemory', 'wlive', 'wfriend', 'tripk', 'tripo', 'visit'];
// v729 🧳 여행 커뮤니티 (/tripc/ · 홈 🧳 여행 비서 · 🛬 Visit Korea 창의 📸 사진·영상 탭) — board=tripk 국내여행 · tripo 해외여행 · visit Visit Korea
//   · 글 하나 = 사진(최대 5장) 또는 영상 1개(30초 · 50MB · 1크레딧 = 누리트립 쇼츠와 같은 규칙) · 글은 '[P] 📍장소 | 한 줄' / '[V] …'
//   · 사진도 올릴 때 AI 자동 검사(성적 · 미성년자 · 잔혹) · 영상은 World Shorts 와 같은 자동 검사 통과표 · AI 자막(선택)은 World Shorts 와 같은 /api/world op=subs
//   · 어느 언어든 올라감(여행 중에 쓰므로) · 욕설 · 연락처 · 링크 · 판매 막기 그대로 · '불법 · 성적' 신고 1번이면 바로 숨김 · 탈퇴하면 자동 삭제(기존)
//   · GET ?op=list&board=tripall (= 국내+해외 같이) &kind=photo|video · GET ?op=one&id= (공유 링크로 글 하나)
// v707 💌 board=wfriend World Friend (/world/friend/) — 세계 친구(AI 비서)마다 남기는 한마디 '[친구 키] 글' · 연락처 · 링크 · 판매 막기 그대로
// v703 🎬 board=wlive World Shorts (/world/live/) — 짧은 영상 + 올린 사람이 적은 말의 AI 자막(json) · 글은 '[KO] 제목' · 신고 3번이면 숨김
// v702 🧠 board=wmemory World Memory (/world/memory/) — '[나라 · 주제 · ★별점] 장소 · 팁' 한 줄 · 다녀온 사람의 기억 · 연락처·링크·판매 막기 그대로
// v697 📚 board=wlearn World Learn 언어 교환 친구 찾기 (/world/learn/) — '가르칠 언어 · 배울 언어 · 한 줄 소개' · 연락처·링크·돈 막기 그대로 (댓글로만 이야기)
// v695 🛍 board=wshop World Shop 같이 사기 제안 (/world/shop/) — 사고 싶은 물건을 올리고 ♥ = '나도 살래' 관심 표시 · 돈·주문·대행 없음 · 판매·연락처·링크·계좌 막기 그대로
// v690 🤝 board=wtask World Task 부탁 게시판 (v691 화면 /world/task/) — 부탁만 올리고 댓글로 이야기 · 돈·대행·결제 없음 · 판매·연락처·링크·계좌 막기는 다른 게시판과 같음
// v656 🌍 세계 배틀(board=world) — 자랑마다 '올린 나라'(접속 나라 · 화면 값은 믿지 않음)와 주제를 같이 저장해 나라끼리 겨룸
//   · 필요한 것: sql/cf_ticket_v3_world.sql 1회 실행 (country · topic 칸)  · 다른 게시판은 지금처럼 나라를 저장하지 않음
//   · GET ...&board=world&topic=fashion|room|food|view|talent&mine=1&span=week
//   · GET /api/ticket?op=rank&board=world → 최근 7일 나라별 { country, name, posts, likes } (응원 ♥ 많은 순) — 실제 글·응원만 셈
const WORLD = 'world', TOPICS = ['fashion', 'room', 'food', 'view', 'talent'];
function topicOf(v) { return TOPICS.includes(String(v || '')) ? String(v) : ''; }
const PHOTO = new Set(['ootd', 'room', 'brag', 'world', 'roulette', 'kortrip', 'meme']);   // v657 📷 사진 올리는 게시판 (최대 5장)
const MAX_PHOTOS = 5, MAX_IMG = 6 * 1024 * 1024, REPLY_GAP_SEC = 8;
function mediaOf(v, uid, board) {   // 이 사람이 방금 올린 사진 주소만 받음
  if (!Array.isArray(v)) return [];
  if (VIDEO.has(board) || (MIX.has(board) && v.some((x) => /\.(mp4|webm|mov)$/.test(String(x || ''))))) {   /* v703 🎬 쇼츠: 영상 1개 + AI 자막 파일(json) 1개 · v729 여행 커뮤니티 영상 글도 */
    const vr = new RegExp('^/media/tk/' + uid + '/[a-z0-9-]{6,40}\\.(mp4|webm|mov)$'), jr = new RegExp('^/media/tk/' + uid + '/sub-[a-z0-9-]{6,40}\\.json$');
    const a = v.map((x) => String(x || ''));
    return [a.find((x) => vr.test(x)), a.find((x) => jr.test(x))].filter(Boolean);
  }
  const re = new RegExp('^/media/tk/' + uid + '/[a-z0-9-]{6,40}\\.(jpg|webp)$');
  return v.map((x) => String(x || '')).filter((x) => re.test(x)).slice(0, MAX_PHOTOS);
}
/* v703 🎬 board=wlive World Shorts — 60초 안쪽 영상 1개(30MB까지) · 하루 5개까지 · 영상이 꼭 있어야 글이 올라감 */
const VIDEO = new Set(['wlive']), MAX_VID = 30 * 1024 * 1024, MAX_VID_DAY = 5;
const MIX = new Set(['tripk', 'tripo', 'visit']), MIX_VID = 50 * 1024 * 1024, MIX_VID_DAY = 5, MIX_VID_TENTHS = 10;   // v934 World Shorts(wlive) 영상도 같은 값
/* v934 영상을 받기 전에 크레딧부터 확인 — 모자라면 저장소에 올리지도 않음 (차감은 글이 공개될 때). 확인을 못 하면 그냥 지나가고 공개할 때 다시 봄 */
async function poor(c, uid, tenths) {
  const [a, p] = await Promise.all([get(c, `cf_credits?user_id=eq.${uid}&select=balance,free_balance`), get(c, `cf_tr_pack?user_id=eq.${uid}&select=tenths`)]);
  if (!Array.isArray(a)) return false;
  const have = (a[0] ? (Number(a[0].balance) || 0) + (Number(a[0].free_balance) || 0) : 0) * 10 + (Array.isArray(p) && p[0] ? Number(p[0].tenths) || 0 : 0);
  return have < tenths;
}
const NO_CR = (t) => json({ error: '크레딧이 부족해요 (' + (t > MIX_VID_TENTHS ? '영상 1 + AI 자막 0.5 = 1.5크레딧' : '영상 1개 1크레딧') + ')', needCredit: true, need: t / 10 }, 402);   // v729 🧳 사진 또는 영상 · 영상 1개 1크레딧(누리트립 규칙)
const VID_EXT = { 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov' };
/* v704 🛡 쇼츠 자동 차단 — ① 제목 · 자막 글의 성적 · 불법촬영 · 성매매 낱말 막기  ② 영상 장면을 AI 가 검사해 통과한 영상만 올림 (functions/api/world.js op=vcheck)
   · 통과표(pass) = 서버만 아는 키로 서명한 '영상 주소 + 만료 시각' (30분) — 화면이 지어낼 수 없음 */
const SEX_SUB = ['몰카', '몰래카메라', '몰래 카메라', '도촬', '불법촬영', '불법 촬영', '불촬', '유출영상', '유출 영상', '야동', '19금', '성인방송', '벗방', '노출방', '몸캠', '섹스', '섹시댄스 노출', '자위', '야한', '음란', '포르노', 'porn', 'porno', 'xxx', 'nsfw', 'onlyfans', '온리팬스', '지인능욕', '능욕', '딥페이크', '딥페', '지인합성', 'n번방', '조건만남', '원나잇', '성매매', '스폰서 구함', '룸살롱', '노출사진', '나체', '누드', 'nude', 'sex'];
const SEX_WHY = '성적인 내용 · 불법촬영 · 성매매와 관련된 말은 올릴 수 없어요';
export function sexText(t) { const s = norm(t), q = squeeze(t), w = words(t); return SEX_SUB.some((x) => (/^[a-z]+$/.test(x) ? w.includes(x) : s.includes(x) || q.includes(squeeze(x)))); }
async function vidSig(env, msg) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(env.SUPABASE_SERVICE_ROLE_KEY || '') + ':wlive-pass'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const s = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(msg));
  return Array.from(new Uint8Array(s), (x) => x.toString(16).padStart(2, '0')).join('').slice(0, 40);
}
export async function vidPass(env, u) { const exp = Date.now() + 30 * 60e3; return exp + '.' + (await vidSig(env, u + '|' + exp)); }
async function vidOk(env, u, pass) {
  const m = /^(\d{12,14})\.([0-9a-f]{40})$/.exec(String(pass || ''));
  if (!u || !m || +m[1] < Date.now() || !env.SUPABASE_SERVICE_ROLE_KEY) return false;
  return (await vidSig(env, u + '|' + m[1])) === m[2];
}
function rand(n) { const a = new Uint8Array(n); crypto.getRandomValues(a); return Array.from(a, (x) => (x % 36).toString(36)).join(''); }
const ANYLANG = new Set(['kortrip', 'tripk', 'tripo', 'visit']);   // v645 ✈️ 한국 여행 후기 — 한국에 온 외국인이 쓰므로 접속 나라 언어 대신 어느 언어든(욕설·부정적인 말·판매 막기는 그대로)
const ANON = new Set(['cheer']);   // v642 💌 익명 응원 — 다른 사람에게는 닉네임 대신 '익명' (서버에는 신고·삭제 확인용으로 그대로 저장)   // v632 · v633 🏠 자취 후기 · v634 ⏰ 마감 후기 · v635 🏆 자랑 배틀판 · v636 🎬 숏폼 후기 · v637 👗 코디 배틀판 · v638 😂 밈 게시판 · v639 🍇 취향 게시판 · v640 🎡 챌린지 후기 · v641 🎤 듀엣 게시판 · v642 💌 익명 응원(닉네임 대신 '익명')
function boardOf(v) { return BOARDS.includes(String(v || '')) ? String(v) : 'ticket'; }
function mixCore(s) { return String(s || '').replace(/^\[(P|V)\]\s*/, ''); }   // v729 여행 커뮤니티 글의 표시([P] 사진 · [V] 영상)를 뺀 본문

/* ── 나라 → 써야 하는 글자 ── */
const LANGS = {
  ko: '한국어(한글)', ja: '일본어', zh: '중국어(한자)', th: '태국어', vi: '베트남어', latin: '그 나라 언어(로마자)',
};
const COUNTRY = {
  KR: 'ko', JP: 'ja', CN: 'zh', TW: 'zh', HK: 'zh', MO: 'zh', TH: 'th', VN: 'vi',
  US: 'latin', GB: 'latin', CA: 'latin', AU: 'latin', NZ: 'latin', IE: 'latin', PH: 'latin', ID: 'latin', MY: 'latin',
  FR: 'latin', DE: 'latin', ES: 'latin', IT: 'latin', PT: 'latin', NL: 'latin', BE: 'latin', CH: 'latin', AT: 'latin',
  MX: 'latin', BR: 'latin', AR: 'latin', CL: 'latin', CO: 'latin', PE: 'latin', SE: 'latin', NO: 'latin', DK: 'latin', FI: 'latin', PL: 'latin',
};
const CNAME = { KR: '한국', JP: '일본', CN: '중국', TW: '대만', HK: '홍콩', MO: '마카오', TH: '태국', VN: '베트남', US: '미국', GB: '영국', CA: '캐나다', AU: '호주', NZ: '뉴질랜드', IE: '아일랜드', PH: '필리핀', ID: '인도네시아', MY: '말레이시아', FR: '프랑스', DE: '독일', ES: '스페인', IT: '이탈리아', PT: '포르투갈', NL: '네덜란드', BE: '벨기에', CH: '스위스', AT: '오스트리아', MX: '멕시코', BR: '브라질', AR: '아르헨티나', CL: '칠레', CO: '콜롬비아', PE: '페루', SE: '스웨덴', NO: '노르웨이', DK: '덴마크', FI: '핀란드', PL: '폴란드' };

/* 글자로 언어 판단 (단어 뜻은 보지 않음) · 가수·공연 이름처럼 섞인 로마자는 허용 */
function counts(s) {
  s = String(s || '');
  const n = (re) => (s.match(re) || []).length;
  return { ko: n(/[\uAC00-\uD7A3\u3131-\u318E]/g), kana: n(/[\u3040-\u30FF]/g), han: n(/[\u4E00-\u9FFF\u3400-\u4DBF]/g),
    th: n(/[\u0E00-\u0E7F]/g), lat: n(/[A-Za-z\u00C0-\u024F\u1E00-\u1EFF]/g), vi: n(/[ăâđêôơưĂÂĐÊÔƠƯ\u1EA0-\u1EF9]/g) };
}
function detectLang(s) {
  const k = counts(s), total = k.ko + k.kana + k.han + k.th + k.lat;
  if (total < 2) return 'xx';
  const best = Math.max(k.ko, k.kana + k.han, k.th, k.lat);
  if (best === k.ko) return 'ko';
  if (best === k.kana + k.han) return k.kana > 0 ? 'ja' : 'zh';
  if (best === k.th) return 'th';
  return k.vi > 0 ? 'vi' : 'latin';
}
/* 그 나라에서 이 글을 받아도 되나 */
function langOk(country, text) {
  const need = COUNTRY[country] || '', k = counts(text);
  if (k.ko + k.kana + k.han + k.th + k.lat < 2) return { ok: false, need, why: 'letters' };
  if (!need) return { ok: true, need, got: detectLang(text) };
  let main = 0, other = 0, got = need;
  if (need === 'ko') { main = k.ko; other = k.kana + k.han + k.th; }
  else if (need === 'ja') { main = k.kana ? k.kana + k.han : 0; other = k.ko + k.th; }
  else if (need === 'zh') { main = k.kana ? 0 : k.han; other = k.ko + k.th + k.kana; }
  else if (need === 'th') { main = k.th; other = k.ko + k.kana + k.han; }
  else { main = k.lat; other = k.ko + k.kana + k.han + k.th; got = k.vi > 0 ? 'vi' : 'latin'; }
  if (main < 2) return { ok: false, need, why: 'lang' };
  if (other > main * 0.25) return { ok: false, need, why: 'mix' };
  return { ok: true, need, got };
}

/* ── 막는 말 (화면 public/ticket/index.html 의 같은 목록과 맞춤) ── */
const BAD_SUB = ['씨발', '시발', '씨바', 'ㅅㅂ', 'ㅆㅂ', '병신', 'ㅂㅅ', '븅신', '개새', '개세', '새끼', '좆', '존나', '졸라', 'ㅈㄴ', '미친놈', '미친년', '미친새', '꺼져', '닥쳐', '뒤져', '지랄', 'ㅈㄹ', '엿먹', '염병', '느금', '니애미', '김치녀', '된장녀', '틀딱', '급식충', '맘충',
  '死ね', 'しね', '殺す', 'ころす', 'クソ', 'くそ', 'バカ', 'ばか', '馬鹿', 'アホ', 'あほ', 'ブス', 'キモい', 'きもい', 'うざい', 'ウザい', 'カス',
  '傻逼', '傻b', '煞笔', '操你', '草你', '妈的', '他妈', '你妈', '去死', '废物', '白痴', '脑残', '婊子', '贱人',
  'เหี้ย', 'สัส', 'ควย', 'เย็ด', 'ไอ้สัตว์', 'อีดอก', 'แม่ง', 'มึง',
  'địt', 'đéo', 'lồn', 'cặc', 'óc chó', 'đồ khốn',
  'fuck', 'shit', 'bitch', 'asshole', 'bastard', 'cunt', 'nigger', 'nigga', 'faggot', 'retard', 'whore', 'slut', 'motherfucker',
  'scheiße', 'scheisse', 'arschloch', 'hurensohn', 'putain', 'connard', 'salope', 'enculé', 'mierda', 'pendejo', 'cabrón', 'joder', 'coño'];
const BAD_WORD = ['dick', 'kys', 'đm', 'vcl', 'ngu', 'chó', 'puta', 'merde', 'idiot', 'idiota', 'stupid', 'moron'];
const NEG_SUB = ['죽어', '죽여', '최악', '쓰레기', '망해라', '극혐', '혐오', '사기꾼', '먹튀', '빡쳐', '빡침', '노잼', '실망', '짜증', '구려', 'ㅗ',
  '最悪', 'ゴミ', '詐欺', '最差', '垃圾', '骗子', '滚开', 'ห่วย', 'lừa đảo', 'tệ nhất', 'kill yourself', 'go die', 'worst', 'garbage', 'trash', 'scam', 'sucks'];
const NEG_WORD = ['hate', 'awful', 'terrible', 'pathetic', 'loser'];
const SPAM_SUB = ['양도', '팝니다', '판매합니다', '판매해요', '삽니다', '구매합니다', '구해요', '웃돈', '프리미엄', '매크로', '대리티켓팅', '대리 티켓팅', '댈티', '선입금', '계좌', '오픈채팅', '오픈톡', '텔레그램', '카톡아이디', '카톡 아이디',
  'telegram', 'whatsapp', 'kakaotalk', 'macro', 'resell', 'for sale', '転売', '代抢', '黄牛'];
function norm(s) { return String(s || '').toLowerCase().normalize('NFC'); }
function squeeze(s) { return norm(s).replace(/[.,!?~\-_*·'"`^()[\]{}<>/\\|:;0-9]+/g, ''); }   // 띄어쓰기는 남김 (“다시 발매” 같은 말이 걸리지 않게)
function words(s) { return norm(s).split(/[^a-zÀ-ɏḀ-ỿ]+/).filter(Boolean); }
function screen(text) {
  const t = norm(text), q = squeeze(text), w = words(text);
  const hit = (list) => list.some((x) => t.includes(x) || q.includes(squeeze(x)));
  if (hit(BAD_SUB) || w.some((x) => BAD_WORD.includes(x))) return 'bad';
  if (words(text).some((x) => x === 'dm' || x === 'dms') || /(https?:\/\/|www\.|\.(com|net|kr|co|io|me|ly|gg)\b)/i.test(t) || /\d{2,4}[\s-]?\d{3,4}[\s-]?\d{4}/.test(t) || /@[a-z0-9_]{3,}/i.test(t) || hit(SPAM_SUB)) return 'spam';
  if (hit(NEG_SUB) || w.some((x) => NEG_WORD.includes(x))) return 'neg';
  return '';
}
const WHY = {
  bad: '욕설·비하 표현은 올릴 수 없어요',
  neg: '부정적인 말은 올릴 수 없어요 — 응원이나 후기로 바꿔 써 주세요',
  spam: '양도·판매·매크로·연락처·링크는 올릴 수 없어요',
};

export async function onRequestGet(context) {
  const { request, env } = context;
  const c = sb(env); if (!c) return json({ error: 'Supabase 설정이 없습니다' }, 500);
  try { context.waitUntil(sweepMediaTrash(env)); } catch { }   /* v700 🔒 탈퇴한 사람의 게시판 사진 파일 지우기 (응답을 늦추지 않게 뒤에서) */
  const url = new URL(request.url);
  const uid = await userId(request, c);
  const country = countryOf(request);
  if (url.searchParams.get('op') === 'rank') return json(await worldRank(c));   // v656 🌍 나라별 순위
  if (url.searchParams.get('op') === 'replies') return json(await replies(c, num(url.searchParams.get('id')), uid));   // v657 💬 글의 댓글
  if (url.searchParams.get('op') === 'notify') return json(await notifyGet(c, uid));
  if (url.searchParams.get('op') === 'one') return json(await oneMix(c, num(url.searchParams.get('id')), uid));   // v729 🧳 공유 링크로 글 하나   // v663 🔔 알림 관리: 게시판 반응 알림 켜짐·꺼짐
  const need = ANYLANG.has(boardOf(url.searchParams.get('board'))) ? '' : (COUNTRY[country] || '');
  const p = uid ? await profile(c, uid) : null;
  const me = { login: !!uid, nick: p ? p.nick : '', has_profile: !!p, age_ok: p ? (p.age_ok == null ? null : !!p.age_ok) : null /* v833 빈 값 = 만 18세 확인을 다시 받을 분 */, country, country_name: CNAME[country] || '', need: need ? { code: need, label: LANGS[need] } : null };
  const view = url.searchParams.get('view') === 'all' || !need ? 'all' : 'me';
  const sort = url.searchParams.get('sort') === 'top' ? 'top' : 'new';
  const before = num(url.searchParams.get('before'));
  const ALL = url.searchParams.get('board') === 'tripall';   // v729 🧳 국내 + 해외 같이
  const board = ALL ? 'tripk' : boardOf(url.searchParams.get('board'));
  const W = board === WORLD;
  let q = `cf_ticket_comments?status=eq.live&board=${ALL ? 'in.(tripk,tripo)' : 'eq.' + board}&select=id,user_id,nick,lang,body,likes,created_at,board${W ? ',country,topic' : ''}`;
  if (MIX.has(board)) { const kd = url.searchParams.get('kind'); if (kd === 'video') q += '&body=like.' + encodeURIComponent('[V]*'); else if (kd === 'photo') q += '&body=like.' + encodeURIComponent('[P]*'); }
  if (W && topicOf(url.searchParams.get('topic'))) q += `&topic=eq.${topicOf(url.searchParams.get('topic'))}`;
  if (W && url.searchParams.get('mine') === '1') { if (!uid) return json({ ok: true, items: [], me, view, sort, board, more: false }); q += `&user_id=eq.${uid}`; }
  if (url.searchParams.get('span') === 'week') q += `&created_at=gte.${new Date(Date.now() - 7 * 864e5).toISOString()}`;   // v656 최근 7일
  if (view === 'me') q += need === 'vi' || need === 'latin' ? '&lang=in.(vi,latin)' : `&lang=eq.${need}`;
  if (url.searchParams.get('span') === 'day') q += `&created_at=gte.${new Date(Date.now() - 864e5).toISOString()}`;   // v635 최근 24시간
  if (before && sort === 'new') q += `&id=lt.${before}`;
  /* v702 🔎 낱말 검색 (World Memory 등) — ?q=명동 떡볶이 → 낱말 3개까지 모두 들어간 글 · 특수문자는 빼고 찾음 */
  const qw = String(url.searchParams.get('q') || '').replace(/[*(),.:"'\\%_]/g, ' ').split(/\s+/).filter((w) => w.length >= 1).slice(0, 3).map((w) => w.slice(0, 20));
  if (qw.length) q += `&and=(${qw.map((w) => 'body.ilike.*' + encodeURIComponent(w) + '*').join(',')})`;
  q += sort === 'top' ? `&order=likes.desc,id.desc&limit=${PAGE}` : `&order=id.desc&limit=${PAGE}`;
  /* v657 사진 · 댓글 수 (sql/cf_ticket_v4_media.sql 을 안 돌렸으면 예전처럼) */
  let rows = await get(c, q.replace('&select=id,', '&parent_id=is.null&select=media,id,'));
  const v4 = Array.isArray(rows);
  if (!v4) rows = (await get(c, q)) || [];
  const cm = {};
  if (v4 && rows.length) ((await get(c, `cf_ticket_comments?status=eq.live&parent_id=in.(${rows.map((r) => r.id).join(',')})&select=parent_id&limit=5000`)) || []).forEach((x) => { cm[x.parent_id] = (cm[x.parent_id] || 0) + 1; });
  let liked = new Set();
  if (uid && rows.length) { const l = (await get(c, `cf_ticket_likes?user_id=eq.${uid}&comment_id=in.(${rows.map((r) => r.id).join(',')})&select=comment_id`)) || []; liked = new Set(l.map((x) => x.comment_id)); }
  const items = rows.map((r) => Object.assign({ id: r.id, nick: ANON.has(board) ? '익명' : r.nick, lang: r.lang, body: r.body, likes: r.likes, at: r.created_at, mine: !!uid && r.user_id === uid, liked: liked.has(r.id), media: Array.isArray(r.media) ? r.media : [], cmts: cm[r.id] || 0 }, MIX.has(board) ? { board: r.board } : {}, W ? { country: r.country || '', topic: r.topic || '' } : {}));
  return json({ ok: true, items, me, view, sort, board: ALL ? 'tripall' : board, more: rows.length === PAGE, photos: PHOTO.has(board) || MIX.has(board) ? MAX_PHOTOS : 0, v4 });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const wait = (pr) => { try { context.waitUntil(pr); } catch { } };   // v662 🔔 알림은 응답을 늦추지 않게 뒤에서
  const c = sb(env); if (!c) return json({ error: 'Supabase 설정이 없습니다' }, 500);
  wait(sweepMediaTrash(env));   /* v700 🔒 탈퇴한 사람의 게시판 사진 파일 지우기 */
  let b = {}; try { b = await request.json(); } catch { return json({ error: '잘못된 요청입니다' }, 400); }
  const op = String(b.op || '');
  const uid = await userId(request, c);
  if (!uid) return json({ error: '로그인하면 댓글을 쓸 수 있어요', login: true }, 401);
  if (op === 'notify_set') return json(await notifySet(c, uid, b.on === true));   // v663 🔔 알림 관리 (닉네임·나이 확인과 무관)

  if (op === 'del') {
    const id = num(b.id); if (!id) return json({ error: 'id 가 없습니다' }, 400);
    const row = ((await get(c, `cf_ticket_comments?id=eq.${id}&select=id,user_id`)) || [])[0];
    if (!row) return json({ ok: true });
    if (row.user_id !== uid && !(await isAdmin(request))) return json({ error: '내 댓글만 지울 수 있어요' }, 403);
    await patch(c, `cf_ticket_comments?id=eq.${id}`, { status: 'removed' });
    /* v657 글을 지우면 그 글의 댓글도 내리고 사진 파일도 지움 */
    await patch(c, `cf_ticket_comments?parent_id=eq.${id}&status=eq.live`, { status: 'removed' });
    const mrow = ((await get(c, `cf_ticket_comments?id=eq.${id}&select=media`)) || [])[0];
    const keys = (mrow && Array.isArray(mrow.media) ? mrow.media : []).filter((u) => typeof u === 'string' && u.startsWith('/media/tk/')).map((u) => u.slice(7));
    if (keys.length && env.MEDIA) { try { await env.MEDIA.delete(keys); } catch {} }
    return json({ ok: true });
  }

  const p = await profile(c, uid);
  if (!p) return json({ error: '닉네임을 먼저 정해 주세요', profile: true }, 403);
  if (op !== 'report' && !p.age_ok) return json({ error: '만 18세 미만은 댓글·좋아요를 할 수 없어요', age: true }, 403);

  if (op === 'add') {
    /* v657 💬 댓글·답글이면 그 글의 게시판을 따름 */
    const pid = num(b.parent);
    let par = null;
    if (pid) {
      par = ((await get(c, `cf_ticket_comments?id=eq.${pid}&status=eq.live&parent_id=is.null&select=id,board,user_id`)) || [])[0];
      if (!par) return json({ error: '없거나 내려간 글이에요' }, 404);
      b.board = par.board;
    }
    const media = pid || !(PHOTO.has(boardOf(b.board)) || VIDEO.has(boardOf(b.board)) || MIX.has(boardOf(b.board))) ? [] : mediaOf(b.media, uid, boardOf(b.board));
    const MX = !pid && MIX.has(boardOf(b.board)), MXV = MX && media.some((u) => /\.(mp4|webm|mov)$/.test(u));   // v729 🧳
    if (MX && !media.length) return json({ error: '사진이나 영상을 먼저 올려 주세요' }, 400);
    if (MXV) {   /* v729 영상 글: 자동 검사 통과표 · 성적 낱말 막기 */
      if (!(await vidOk(env, media.find((u) => /\.(mp4|webm|mov)$/.test(u)), b.pass))) return json({ error: '영상 자동 검사를 먼저 통과해야 올릴 수 있어요' }, 400);
      if (sexText(b.body)) return json({ error: SEX_WHY }, 400);
    }
    if (MX) b.body = (MXV ? '[V] ' : '[P] ') + mixCore(cleanText(b.body, MAX_LEN)).replace(/^\[(P|V)\]\s*/, '');
    if (!pid && VIDEO.has(boardOf(b.board)) && !media.some((u) => /\.(mp4|webm|mov)$/.test(u))) return json({ error: '영상을 먼저 올려 주세요' }, 400);   // v703
    if (!pid && VIDEO.has(boardOf(b.board))) {   /* v704 🛡 자동 검사를 통과한 영상만 (서버가 만든 통과표 확인) · 제목의 성적 · 불법촬영 낱말 막기 */
      const vu = media.find((u) => /\.(mp4|webm|mov)$/.test(u));
      if (!(await vidOk(env, vu, b.pass))) return json({ error: '영상 자동 검사를 먼저 통과해야 올릴 수 있어요' }, 400);
      if (sexText(b.body)) return json({ error: SEX_WHY }, 400);
    }
    const body = cleanText(b.body, MAX_LEN + 1);
    if (!body && !media.length) return json({ error: pid ? '댓글을 적어 주세요' : '사진이나 글을 넣어 주세요' }, 400);
    if (body.length > MAX_LEN) return json({ error: `${MAX_LEN}글자까지 쓸 수 있어요` }, 400);
    const country = countryOf(request);
    const core = MIX.has(boardOf(b.board)) ? mixCore(body).trim() : body;   // v729 표시만 있고 글이 없으면 글자 검사 안 함
    const L = core ? langOk(ANYLANG.has(boardOf(b.board)) ? '' : country, core) : { ok: true, got: COUNTRY[country] || 'xx' };
    if (!L.ok) {
      const nm = CNAME[country] || '이 나라';
      const msg = L.why === 'letters' ? '글자로 된 댓글만 올릴 수 있어요'
        : L.why === 'mix' ? `${nm}에서는 ${LANGS[L.need]}로 써 주세요 (다른 언어가 섞여 있어요)`
          : `${nm}에서는 ${LANGS[L.need]}로 써야 올라가요`;
      return json({ error: msg, lang: true, need: L.need }, 400);
    }
    const bad = core ? screen(core) : '';
    if (bad) return json({ error: WHY[bad], blocked: bad }, 400);
    const since = new Date(Date.now() - (pid ? REPLY_GAP_SEC : GAP_SEC) * 1000).toISOString(), day = new Date(Date.now() - 864e5).toISOString();
    if (await count(c, `cf_ticket_comments?user_id=eq.${uid}&created_at=gte.${since}`)) return json({ error: `${pid ? REPLY_GAP_SEC : GAP_SEC}초 뒤에 다시 써 주세요` }, 429);
    if ((await count(c, `cf_ticket_comments?user_id=eq.${uid}&created_at=gte.${day}`)) >= MAX_DAY) return json({ error: `하루 ${MAX_DAY}개까지 쓸 수 있어요` }, 429);
    const W = boardOf(b.board) === WORLD, tp = topicOf(b.topic);
    if (W && !pid && !tp) return json({ error: '배틀 주제를 골라 주세요' }, 400);
    const ins = { user_id: uid, nick: p.nick, lang: L.got, body, board: boardOf(b.board) };
    if (W && !pid) { ins.country = country; ins.topic = tp; }   // v656 🌍 세계 배틀만 나라·주제 저장
    if (media.length) ins.media = media;   // v657 📷
    let paidMix = false;
    const PV = MXV || (!pid && VIDEO.has(boardOf(b.board)));   // v934 World Shorts 도
    if (PV) {   /* v729 영상 1개 = 1크레딧 (누리트립 쇼츠와 같은 값 · 기존 크레딧 차감만 부름) */
      const pd = await wCharge(env, uid, MIX_VID_TENTHS, MXV ? '[여행 커뮤니티] 영상 올리기' : '[World Shorts] 영상 올리기').catch(() => ({ ok: false }));
      if (!pd.ok) return json({ error: '크레딧이 부족해요 (영상 1개 1크레딧)', needCredit: true }, 402);
      paidMix = true;
    }
    let rto = 0, rtoUid = '';
    if (pid) {   // v657 💬 답글은 같은 글의 댓글에만
      ins.parent_id = pid;
      rto = num(b.reply_to);
      const rrow = rto ? ((await get(c, `cf_ticket_comments?id=eq.${rto}&parent_id=eq.${pid}&select=id,user_id`)) || [])[0] : null;
      if (!rrow) rto = 0; else rtoUid = rrow.user_id;
      if (rto) ins.reply_to = rto;
    }
    const r = await fetch(`${c.url}/rest/v1/cf_ticket_comments`, { method: 'POST', headers: hdr(c, { Prefer: 'return=representation' }), body: JSON.stringify(ins) });
    if (!r.ok) {
      if (paidMix) { try { await wRpc(wSb(env), 'cf_tr_add', { p_user: uid, p_add: MIX_VID_TENTHS }); } catch {} }   // v729 못 올렸으면 크레딧 돌려줌
      return json({ error: '댓글을 올리지 못했어요 (' + r.status + ')' }, 500);
    }
    const row = (await r.json())[0];
    if (pid) {   // v662 🔔 글쓴이에게 '댓글이 달렸어요' · 답글이면 그 댓글 쓴 사람에게도
      wait(notify(c, par.user_id, uid, par.board, 'cmt'));
      if (rto && rtoUid && rtoUid !== par.user_id) wait(notify(c, rtoUid, uid, par.board, 'reply'));
    }
    return json({ ok: true, cost: paidMix ? MIX_VID_TENTHS / 10 : 0, item: Object.assign({ id: row.id, nick: ANON.has(boardOf(b.board)) ? '익명' : p.nick, lang: L.got, body, likes: 0, at: row.created_at, mine: true, liked: false, media, cmts: 0 }, pid ? { parent: pid, reply_to: rto || null } : {}, MX ? { board: boardOf(b.board) } : {}, W && !pid ? { country, topic: tp } : {}) });
  }

  if (op === 'like') {
    const id = num(b.id); if (!id) return json({ error: 'id 가 없습니다' }, 400);
    const row = ((await get(c, `cf_ticket_comments?id=eq.${id}&status=eq.live&select=id`)) || [])[0];
    if (!row) return json({ error: '없는 댓글이에요' }, 404);
    const had = ((await get(c, `cf_ticket_likes?comment_id=eq.${id}&user_id=eq.${uid}&select=comment_id`)) || []).length > 0;
    if (had) await fetch(`${c.url}/rest/v1/cf_ticket_likes?comment_id=eq.${id}&user_id=eq.${uid}`, { method: 'DELETE', headers: hdr(c, { Prefer: 'return=minimal' }) });
    else await fetch(`${c.url}/rest/v1/cf_ticket_likes`, { method: 'POST', headers: hdr(c, { Prefer: 'resolution=ignore-duplicates,return=minimal' }), body: JSON.stringify({ comment_id: id, user_id: uid }) });
    const n = await count(c, `cf_ticket_likes?comment_id=eq.${id}`);
    await patch(c, `cf_ticket_comments?id=eq.${id}`, { likes: n });
    if (!had) wait(notifyLike(c, id, uid));   // v662 🔔 글에 응원(♥)이 오면 글쓴이에게
    return json({ ok: true, liked: !had, likes: n });
  }

  if (op === 'report') {
    const id = num(b.id); if (!id) return json({ error: 'id 가 없습니다' }, 400);
    const row = ((await get(c, `cf_ticket_comments?id=eq.${id}&select=id,user_id,board`)) || [])[0];
    if (!row) return json({ error: '없는 댓글이에요' }, 404);
    if (row.user_id === uid) return json({ error: '내 댓글은 신고할 수 없어요' }, 400);
    /* v704 🛡 쇼츠를 '불법 · 성적인 영상'으로 신고하면 1번만으로 바로 숨김 (관리자가 확인할 때까지) */
    const urgent = (VIDEO.has(row.board) || MIX.has(row.board)) && /불법|성적/.test(String(b.reason || ''));   // v729 여행 커뮤니티도
    await fetch(`${c.url}/rest/v1/cf_ticket_reports`, { method: 'POST', headers: hdr(c, { Prefer: 'resolution=ignore-duplicates,return=minimal' }), body: JSON.stringify({ comment_id: id, user_id: uid, reason: clean(b.reason, 40) }) });
    const n = await count(c, `cf_ticket_reports?comment_id=eq.${id}`);
    const upd = { reports: n }; if (n >= HIDE_AT || urgent) upd.status = 'hidden';
    await patch(c, `cf_ticket_comments?id=eq.${id}&status=neq.removed`, upd);
    return json({ ok: true, hidden: n >= HIDE_AT || urgent });
  }

  return json({ error: '알 수 없는 요청입니다' }, 400);
}

/* v656 🌍 세계 배틀 나라별 순위 — 최근 7일 올라온 자랑(숨김·지운 글 빼고)의 실제 응원 수 합 · 지어낸 점수 없음 */
async function worldRank(c) {
  const since = new Date(Date.now() - 7 * 864e5).toISOString();
  const q = `cf_ticket_comments?status=eq.live&board=eq.${WORLD}&created_at=gte.${since}&select=country,likes&limit=5000`;
  const rows = (await get(c, q + '&parent_id=is.null')) || (await get(c, q)) || [];   // v657 댓글은 빼고 셈
  const m = {};
  rows.forEach((r) => { const k = /^[A-Z]{2}$/.test(String(r.country || '')) ? r.country : ''; if (!k) return; const x = m[k] || (m[k] = { country: k, name: CNAME[k] || k, posts: 0, likes: 0 }); x.posts += 1; x.likes += Number(r.likes) || 0; });
  const list = Object.values(m).sort((a, b) => b.likes - a.likes || b.posts - a.posts);
  return { ok: true, since, list };
}

/* v657 💬 글 하나의 댓글·답글 (오래된 순 · 답글은 reply_to 로 화면에서 들여 씀) */
async function replies(c, id, uid) {
  if (!id) return { error: 'id 가 없습니다' };
  const par = ((await get(c, `cf_ticket_comments?id=eq.${id}&select=id,board,status`)) || [])[0];
  if (!par || par.status !== 'live') return { ok: true, items: [], gone: true };
  const rows = (await get(c, `cf_ticket_comments?status=eq.live&parent_id=eq.${id}&select=id,user_id,nick,body,likes,created_at,reply_to&order=id.asc&limit=300`)) || [];
  let liked = new Set();
  if (uid && rows.length) { const l = (await get(c, `cf_ticket_likes?user_id=eq.${uid}&comment_id=in.(${rows.map((r) => r.id).join(',')})&select=comment_id`)) || []; liked = new Set(l.map((x) => x.comment_id)); }
  const anon = ANON.has(par.board);
  return { ok: true, items: rows.map((r) => ({ id: r.id, nick: anon ? '익명' : r.nick, body: r.body, likes: r.likes, at: r.created_at, reply_to: r.reply_to || null, mine: !!uid && r.user_id === uid, liked: liked.has(r.id) })) };
}

/* v657 📷 사진 올리기 — 본문이 사진 파일 그대로 (폰에서 줄이고 위치정보를 지운 jpg/webp) · 사진 게시판에서만 */
export async function onRequestPut(context) {
  const { request, env } = context;
  const c = sb(env); if (!c) return json({ error: 'Supabase 설정이 없습니다' }, 500);
  if (!env.MEDIA) return json({ error: '사진 저장소(R2)가 연결돼 있지 않습니다' }, 500);
  const uid = await userId(request, c); if (!uid) return json({ error: '로그인하면 사진을 올릴 수 있어요', login: true }, 401);
  const p = await profile(c, uid);
  if (!p) return json({ error: '닉네임을 먼저 정해 주세요', profile: true }, 403);
  if (!p.age_ok) return json({ error: '만 18세 미만은 사진을 올릴 수 없어요', age: true }, 403);
  const board = boardOf(new URL(request.url).searchParams.get('board'));
  const ct = String(request.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase();
  if (VIDEO.has(board)) {   /* v703 🎬 쇼츠 영상 올리기 */
    const vx = VID_EXT[ct]; if (!vx) return json({ error: '영상(mp4 · webm · mov)만 올릴 수 있어요' }, 415);
    const vl = Number(request.headers.get('Content-Length') || 0);
    if (vl && vl > MAX_VID) return json({ error: '영상이 너무 커요 (30MB까지)' }, 413);
    const nd = new URL(request.url).searchParams.get('sub') === '1' ? 15 : 10; if (await poor(c, uid, nd)) return NO_CR(nd);   // v934
    const vday = new Date(Date.now() - 864e5).toISOString();
    if ((await count(c, `cf_ticket_comments?user_id=eq.${uid}&board=eq.${board}&parent_id=is.null&created_at=gte.${vday}`)) >= MAX_VID_DAY) return json({ error: `쇼츠는 하루 ${MAX_VID_DAY}개까지 올릴 수 있어요` }, 429);
    const vb = await request.arrayBuffer();
    if (!vb.byteLength) return json({ error: '빈 파일이에요' }, 400);
    if (vb.byteLength > MAX_VID) return json({ error: '영상이 너무 커요 (30MB까지)' }, 413);
    const vk = `tk/${uid}/${Date.now().toString(36)}-${rand(8)}.${vx}`;
    await env.MEDIA.put(vk, vb, { httpMetadata: { contentType: ct } });
    return json({ ok: true, u: '/media/' + vk });
  }
  if (MIX.has(board)) return putMix(env, c, uid, board, ct, request);   // v729 🧳
  if (!PHOTO.has(board)) return json({ error: '이 게시판은 사진을 올리지 않아요' }, 400);
  const ext = ct === 'image/jpeg' ? 'jpg' : ct === 'image/webp' ? 'webp' : '';
  if (!ext) return json({ error: '사진(jpg)만 올릴 수 있어요' }, 415);
  const len = Number(request.headers.get('Content-Length') || 0);
  if (len && len > MAX_IMG) return json({ error: '사진이 너무 커요' }, 413);
  const day = new Date(Date.now() - 864e5).toISOString();
  if ((await count(c, `cf_ticket_comments?user_id=eq.${uid}&created_at=gte.${day}`)) >= MAX_DAY) return json({ error: `하루 ${MAX_DAY}개까지 쓸 수 있어요` }, 429);
  const buf = await request.arrayBuffer();
  if (!buf.byteLength) return json({ error: '빈 파일이에요' }, 400);
  if (buf.byteLength > MAX_IMG) return json({ error: '사진이 너무 커요' }, 413);
  const key = `tk/${uid}/${Date.now().toString(36)}-${rand(8)}.${ext}`;
  await env.MEDIA.put(key, buf, { httpMetadata: { contentType: ct } });
  return json({ ok: true, u: '/media/' + key });
}

/* v729 🧳 여행 커뮤니티 올리기 — 영상: 30초(화면에서 확인) · 50MB · 하루 5개 / 사진: jpg 만 · 올리기 전에 AI 자동 검사(통과 못 하면 저장 안 함) */
async function putMix(env, c, uid, board, ct, request) {
  const day = new Date(Date.now() - 864e5).toISOString();
  if (VID_EXT[ct]) {
    const vl = Number(request.headers.get('Content-Length') || 0);
    if (vl && vl > MIX_VID) return json({ error: '영상이 너무 커요 (50MB까지)' }, 413);
    if (await poor(c, uid, MIX_VID_TENTHS)) return NO_CR(MIX_VID_TENTHS);   // v934
    if ((await count(c, `cf_ticket_comments?user_id=eq.${uid}&board=in.(tripk,tripo,visit)&parent_id=is.null&body=like.${encodeURIComponent('[V]*')}&created_at=gte.${day}`)) >= MIX_VID_DAY) return json({ error: `영상은 하루 ${MIX_VID_DAY}개까지 올릴 수 있어요` }, 429);
    const vb = await request.arrayBuffer();
    if (!vb.byteLength) return json({ error: '빈 파일이에요' }, 400);
    if (vb.byteLength > MIX_VID) return json({ error: '영상이 너무 커요 (50MB까지)' }, 413);
    const vk = `tk/${uid}/${Date.now().toString(36)}-${rand(8)}.${VID_EXT[ct]}`;
    await env.MEDIA.put(vk, vb, { httpMetadata: { contentType: ct } });
    return json({ ok: true, u: '/media/' + vk });
  }
  if (ct !== 'image/jpeg') return json({ error: '사진(jpg) · 영상(mp4 · webm · mov)만 올릴 수 있어요' }, 415);
  const len = Number(request.headers.get('Content-Length') || 0);
  if (len && len > MAX_IMG) return json({ error: '사진이 너무 커요' }, 413);
  if ((await count(c, `cf_ticket_comments?user_id=eq.${uid}&created_at=gte.${day}`)) >= MAX_DAY) return json({ error: `하루 ${MAX_DAY}개까지 쓸 수 있어요` }, 429);
  const buf = await request.arrayBuffer();
  if (!buf.byteLength) return json({ error: '빈 파일이에요' }, 400);
  if (buf.byteLength > MAX_IMG) return json({ error: '사진이 너무 커요' }, 413);
  let bad = '';
  try { bad = await frameVerdict(env, ['data:image/jpeg;base64,' + b64(buf)]); } catch { return json({ error: '지금은 사진 자동 검사를 할 수 없어서 올리지 않았어요 — 잠시 뒤 다시 올려 주세요', blocked: true }, 503); }
  if (bad) return json({ error: '🛡 ' + bad, blocked: true }, 400);
  const key = `tk/${uid}/${Date.now().toString(36)}-${rand(8)}.jpg`;
  await env.MEDIA.put(key, buf, { httpMetadata: { contentType: ct } });
  return json({ ok: true, u: '/media/' + key });
}
function b64(buf) { const a = new Uint8Array(buf); let s = ''; for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s); }
/* v729 🧳 공유 링크로 연 글 하나 (여행 커뮤니티 게시판만) */
async function oneMix(c, id, uid) {
  if (!id) return { error: 'id 가 없습니다' };
  const r = ((await get(c, `cf_ticket_comments?id=eq.${id}&status=eq.live&parent_id=is.null&board=in.(tripk,tripo,visit)&select=id,user_id,nick,lang,body,likes,created_at,board,media`)) || [])[0];
  if (!r) return { ok: true, gone: true };
  const liked = uid ? (((await get(c, `cf_ticket_likes?user_id=eq.${uid}&comment_id=eq.${id}&select=comment_id`)) || []).length > 0) : false;
  const cm = await count(c, `cf_ticket_comments?status=eq.live&parent_id=eq.${id}`);
  return { ok: true, item: { id: r.id, nick: r.nick, lang: r.lang, body: r.body, likes: r.likes, at: r.created_at, mine: !!uid && r.user_id === uid, liked, media: Array.isArray(r.media) ? r.media : [], cmts: cm, board: r.board } };
}

/* ── 도우미 (trip.js 와 같은 방식) ── */
function countryOf(request) { const c = request.cf && request.cf.country; return /^[A-Z]{2}$/.test(String(c || '')) ? String(c) : ''; }
async function profile(c, uid) { const r = await get(c, `cf_trip_profile?user_id=eq.${uid}&select=nick,age_ok`); return r && r[0] ? r[0] : null; }
/* ── v662 🔔 내 글에 댓글·답글·응원(♥)이 오면 글쓴이에게 알림 ──
   · 기존 ⏰ 알림 표(cf_remind)에 '한 번짜리' 줄을 넣으면 hub.js 의 알림 보내기가 웹 알림으로 보낸다 (무료 · 크레딧 없음)
   · 알림을 켠 브라우저가 있는 사람에게만 · 내가 한 것은 알리지 않음 · 같은 문구는 30분에 한 번만(몰아서) · 댓글 내용은 알림에 넣지 않음
   · 알림을 누르면 그 게시판 화면이 열림 (sql/cf_remind_v2_url.sql 을 안 돌렸으면 홈이 열림) */
const BOARD_PAGE = {
  ticket: ['/ticket/', '🎟️ 티켓팅'], fan: ['/fan/', '💜 덕질'], home1: ['/home1/', '🏠 첫 자취'], due: ['/due/', '⏰ 마감'],
  brag: ['/brag/', '🏆 자랑 배틀'], short: ['/short/', '🎬 숏폼'], ootd: ['/ootd/', '👗 코디 배틀'], meme: ['/meme/', '😂 밈'],
  taste: ['/taste/', '🍇 취향 친구'], roulette: ['/roulette/', '🎡 챌린지 룰렛'], duet: ['/duet/', '🎤 듀엣'], cheer: ['/cheer/', '💌 익명 응원'],
  room: ['/room/', '🛋️ 방 자랑'], playlist: ['/playlist/', '🎧 플레이리스트'], kortrip: ['/kortrip/', '🇰🇷 Korea trip'], world: ['/world-battle/', '🌍 세계 배틀'], wtask: ['/world/task/', '🤝 World Task'], wshop: ['/world/shop/', '🛍 World Shop'], wlearn: ['/world/learn/', '📚 World Learn'], wmemory: ['/world/memory/', '🧠 World Memory'], wlive: ['/world/live/', '🎬 World Shorts'], wfriend: ['/world/friend/', '💌 World Friend'],
};
async function notify(c, owner, me, board, what) {
  try {
    if (!owner || owner === me) return;
    const pg = BOARD_PAGE[board]; if (!pg) return;
    if (!(await count(c, `hub_push?user_id=eq.${owner}`))) return;   // 알림 받을 브라우저가 없으면 넣지 않음
    if (await count(c, `cf_trip_profile?user_id=eq.${owner}&board_notify=eq.false`)) return;   // v663 🔔 알림 관리에서 끈 사람 (칸이 아직 없으면 0 → 켜짐)
    const text = (what === 'like' ? '♥ 내 글에 응원이 왔어요' : what === 'reply' ? '💬 내 댓글에 답글이 달렸어요' : '💬 내 글에 댓글이 달렸어요') + ' · ' + pg[1];
    const since = new Date(Date.now() - 30 * 60e3).toISOString();
    if (await count(c, `cf_remind?user_id=eq.${owner}&text=eq.${encodeURIComponent(text)}&created_at=gte.${since}`)) return;
    const base = { user_id: owner, text, kind: 'once', next_at: new Date(Date.now() + 30e3).toISOString(), off_min: 540, hh: 0, mm: 0, dow: 0, dom: 1, is_on: true };
    const r = await fetch(`${c.url}/rest/v1/cf_remind`, { method: 'POST', headers: hdr(c, { Prefer: 'return=minimal' }), body: JSON.stringify(Object.assign({ url: pg[0] }, base)) });
    if (!r.ok) await fetch(`${c.url}/rest/v1/cf_remind`, { method: 'POST', headers: hdr(c, { Prefer: 'return=minimal' }), body: JSON.stringify(base) });   // url 칸이 아직 없을 때
  } catch { }
}
/* v663 🔔 알림 관리: 게시판 반응 알림 켜짐·꺼짐 — cf_trip_profile.board_notify (sql/cf_alarm_v1.sql · 없으면 켜짐으로 보임) */
async function notifyGet(c, uid) {
  if (!uid) return { ok: true, login: false, on: true };
  const r = await get(c, `cf_trip_profile?user_id=eq.${uid}&select=board_notify`);
  if (r === null) return { ok: true, login: true, on: true, setup: true };   // 칸이 아직 없음
  return { ok: true, login: true, profile: !!r[0], on: !(r[0] && r[0].board_notify === false) };
}
async function notifySet(c, uid, on) {
  const have = await get(c, `cf_trip_profile?user_id=eq.${uid}&select=board_notify`);
  if (have === null) return { error: '알림 설정 칸이 아직 없어요. Supabase 에서 sql/cf_alarm_v1.sql 을 한 번 실행해 주세요.', setup: true };
  if (!have[0]) return { ok: true, on: true, profile: false, note: '게시판에 글을 올린 적이 없어서 받을 알림이 없어요' };
  const r = await fetch(`${c.url}/rest/v1/cf_trip_profile?user_id=eq.${uid}`, { method: 'PATCH', headers: hdr(c, { Prefer: 'return=minimal' }), body: JSON.stringify({ board_notify: on }) });
  if (!r.ok) return { error: '바꾸지 못했어요 (' + r.status + ')' };
  return { ok: true, on };
}
async function notifyLike(c, id, me) {
  let row = ((await get(c, `cf_ticket_comments?id=eq.${id}&select=user_id,board,parent_id`)) || [])[0];
  if (row === undefined) row = ((await get(c, `cf_ticket_comments?id=eq.${id}&select=user_id,board`)) || [])[0];   // v4 SQL 전
  if (!row || row.parent_id) return;   // 글에 온 응원만 (댓글 ♥ 는 알리지 않음)
  await notify(c, row.user_id, me, row.board, 'like');
}
async function get(c, path) { try { const r = await fetch(`${c.url}/rest/v1/${path}`, { headers: hdr(c) }); return r.ok ? await r.json() : null; } catch { return null; } }
async function patch(c, path, body) { try { await fetch(`${c.url}/rest/v1/${path}`, { method: 'PATCH', headers: hdr(c, { Prefer: 'return=minimal' }), body: JSON.stringify(body) }); } catch {} }
async function count(c, path) {
  try {
    const r = await fetch(`${c.url}/rest/v1/${path}${path.includes('?') ? '&' : '?'}select=*`, { method: 'HEAD', headers: hdr(c, { Prefer: 'count=exact', Range: '0-0' }) });
    const m = /\/(\d+)$/.exec(r.headers.get('Content-Range') || ''); return m ? Number(m[1]) : 0;
  } catch { return 0; }
}
async function isAdmin(request) {
  const a = request.headers.get('Authorization') || ''; if (!a) return false;
  try { const r = await fetch(new URL('/api/admin?summary=1', request.url).toString(), { headers: { Authorization: a } }); return r.ok; } catch { return false; }
}
function num(v) { const n = parseInt(v, 10); return n > 0 && n < 9e15 ? n : 0; }
function cleanText(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').replace(/\s{3,}/g, '  ').trim().slice(0, max); }
function clean(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max); }
function json(d, s = 200) { return new Response(JSON.stringify(d), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } }); }
function sb(env) { const u = String(env.SUPABASE_URL || '').replace(/\/+$/, ''); const k = env.SUPABASE_SERVICE_ROLE_KEY || ''; return u && k ? { url: u, svc: k } : null; }
function hdr(c, extra) { return Object.assign({ apikey: c.svc, Authorization: 'Bearer ' + c.svc, 'Content-Type': 'application/json' }, extra || {}); }
async function userId(request, c) {
  const token = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return '';
  try {
    const r = await fetch(c.url + '/auth/v1/user', { headers: { apikey: c.svc, Authorization: 'Bearer ' + token } });
    if (!r.ok) return '';
    const u = await r.json();
    return u && u.id && /^[0-9a-f-]{36}$/i.test(u.id) ? u.id : '';
  } catch { return ''; }
}

/* v692 🏆 World Battle 2.0(functions/api/world-battle.js)이 배틀 제목을 같은 기준(욕설·비하 / 부정적인 말 / 판매·연락처·링크)으로 거르도록 내보냄 */
export { screen as screenText, WHY as SCREEN_WHY };

/* ── v700 🔒 탈퇴하면 게시판 사진 파일도 자동으로 지우기 ──
   탈퇴(계정 삭제) → Supabase 의 cf_purge_user (sql/cf_privacy_purge_v1.sql) 가 글 · 댓글을 지우면서
   지울 사진을 cf_media_trash 에 적어 둠:  'prefix:tk/<사용자 id>/' · 'prefix:trip/<사용자 id>/' (그 사람이 올린 사진 전부)
                                          'key:tk/<남의 id>/<파일>' (그 사람 글에 남이 단 댓글의 사진)
   게시판 · 누리트립 화면이 열릴 때(GET · POST) 뒤에서 조금씩 R2(MEDIA)에서 지우고 목록에서 뺀다 — 이메일로 요청받아 손으로 지울 일 없음
   · 정해진 모양(tk/ · trip/ + 사용자 id)만 지움 — 다른 파일은 절대 안 건드림 · 한 서버에서 1분에 한 번만 · 실패하면 다음에 다시 */
let SWEEP_AT = 0, LENS_AT = 0;
const LENS_DAYS = 90;   /* v701 📷 사진 분석(Lens) 결과 · 만든 사진 · 영상 보관 기간 — 처음 만든 날부터 90일 뒤 자동 삭제 */
const LENS_FILE = /^\/media\/lens\/[\w.-]+$/;
/* v701 📷 Lens(LifeMovie · WorkTok) 오래된 결과 자동 삭제 — cf_lens 표 줄 + 그 줄이 쓰던 R2 lens/ 사진 · 영상 (다른 줄이 같은 파일을 쓰면 파일은 남김)
   · 영상을 만드는 중(running · finalizing)인 줄은 건드리지 않음 (실패 환불 기록이 걸려 있어서) · 한 서버에서 1시간에 한 번 · 50줄씩 */
async function sweepLens(env, c) {
  if (Date.now() - LENS_AT < 3600e3) return;
  LENS_AT = Date.now();
  const cut = new Date(Date.now() - LENS_DAYS * 864e5).toISOString();
  const rows = await get(c, `cf_lens?created_at=lt.${encodeURIComponent(cut)}&video_status=not.in.(running,finalizing)&select=id,video_url,photo_url&limit=50`);
  if (!Array.isArray(rows) || !rows.length) return;
  const ids = rows.map((r) => r.id).filter((x) => /^[0-9a-f-]{36}$/.test(String(x)));
  if (!ids.length) return;
  const urls = [...new Set(rows.flatMap((r) => [r.video_url, r.photo_url]).filter((u) => typeof u === 'string' && LENS_FILE.test(u)))];
  for (const u of urls) {
    const still = await get(c, `cf_lens?id=not.in.(${ids.join(',')})&or=(video_url.eq.${encodeURIComponent('"' + u + '"')},photo_url.eq.${encodeURIComponent('"' + u + '"')})&select=id&limit=1`);
    if (Array.isArray(still) && !still.length) await env.MEDIA.delete(u.slice(7));   // 남은 줄이 안 쓰는 파일만
  }
  await fetch(`${c.url}/rest/v1/cf_lens?id=in.(${ids.join(',')})`, { method: 'DELETE', headers: hdr(c, { Prefer: 'return=minimal' }) });
}
const TRASH_PREFIX = /^prefix:(?:(?:tk|trip|vnote)\/)?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/$/;   /* v905 🎨 '<사용자 id>/' = AI 스튜디오에서 만든 그림·영상 (gen.js) 도 탈퇴하면 지움 */
const TRASH_KEY = /^key:(?:(tk|trip)\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[\w.-]+|relay\/brief-[0-9a-f]{8}-\d{4}-\d{2}-\d{2}-[a-z0-9]{1,8}\.(?:mp3|wav))$/;   /* v828 ☀️ 아침 브리핑 음성 파일(relay/brief-…mp3 · v933 wav)도 — 기록이 지워질 때(30일 · 탈퇴) SQL 규칙이 적어 둠 (sql/v828_privacy_retention.sql) */
export async function sweepMediaTrash(env) {
  try {
    if (!env || !env.MEDIA || Date.now() - SWEEP_AT < 60e3) return;
    SWEEP_AT = Date.now();
    const c = sb(env); if (!c) return;
    try { await sweepLens(env, c); } catch { }   /* v701 📷 오래된 사진 분석 결과 자동 삭제 */
    const rows = await get(c, 'cf_media_trash?select=item&order=created_at.asc&limit=20');
    if (!Array.isArray(rows) || !rows.length) return;
    const done = [];
    for (const r of rows) {
      const it = String((r && r.item) || '');
      if (TRASH_KEY.test(it)) { await env.MEDIA.delete(it.slice(4)); done.push(it); continue; }
      if (!TRASH_PREFIX.test(it)) { done.push(it); continue; }   // 모양이 다르면 지우지 않고 목록에서만 뺌
      const ls = await env.MEDIA.list({ prefix: it.slice(7), limit: 1000 });
      const keys = ((ls && ls.objects) || []).map((o) => o.key);
      if (keys.length) await env.MEDIA.delete(keys);
      if (!(ls && ls.truncated)) done.push(it);   // 더 남았으면 다음에 이어서
    }
    if (done.length) {
      const inl = done.map((x) => '"' + x.replace(/["\\]/g, '') + '"').join(',');
      await fetch(`${c.url}/rest/v1/cf_media_trash?item=in.(${encodeURIComponent(inl)})`, { method: 'DELETE', headers: hdr(c, { Prefer: 'return=minimal' }) });
    }
  } catch { }
}
