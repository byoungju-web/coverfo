// functions/api/tg.js — coverfo 📨 텔레그램 연결 · 알림 (v803) · 💬 봇과 대화 (v804) · 📱 미니앱 (v805) · 🔌 날씨·환율·검색 연결 (v806)
// © 2026 coverfo All Rights Reserved
//
// 하는 일
//   · 내 coverfo 계정 ↔ 내 텔레그램(봇 대화방)을 연결한다 (1회용 코드 · 15분)
//   · 일정 알림: 화면이 보낸 "앞으로 2일 안의 내 일정 알림"을 시각이 되면 텔레그램으로 보낸다
//     (coverfo-tg-cron 워커가 1분마다 GET /api/tg?op=due 로 깨움 · 보낸 알림은 바로 지움)
//   · 보내기: coverfo 에서 만든 결과(문서 글 · 워드 파일)를 "나에게만" 보낸다 (남에게 보내지 않음)
//   · 대화 내용은 저장하지 않는다. 구글·카카오 장소 정보는 보내지 않는다 (이 서버는 화면이 준 일정 글·문서만 다룸)
//   · 연결 끊기 · 봇에서 /stop · 계정 탈퇴(auth.users 삭제 → cascade) 때 연결·알림이 자동으로 지워진다
//   · v804 💬 봇 대화: 연결한 사람이 봇에게 글을 보내면 포도야(AI)가 답한다 — 답 1번 TG_CHAT_COST(기본 1)크레딧 · AI 가 실패하면 돌려줌
//     (크레딧은 다른 기능과 같은 cf_spend · cf_refund — 결제·충전 코드는 건드리지 않음)
//     대화는 저장하지 않는다. 봇의 답에 "답장"으로 이어 물으면 그 답 1개만 함께 AI 에 보낸다 (텔레그램이 보내 주는 것 · 서버에 안 남김)
//     글자만 · 1,500자까지 · 카드·계좌 같은 긴 숫자는 받지 않음 · 웹훅은 바로 200 을 돌려주고 답은 뒤에서(waitUntil) 보낸다
//   · v805 📱 미니앱(/tg/app/): 봇 대화방 [coverfo] 메뉴 단추로 텔레그램 안에서 열리는 작은 화면
//     로그인은 텔레그램이 준 initData 를 봇 토큰으로 서명 확인(24시간 안) → 연결한 사람(cf_tg.chat_id = 텔레그램 사용자 id)만
//     💬 포도야 묻기(앞 대화 6개까지 화면이 보냄 · 서버 저장 안 함) · ⏰ 보낼 일정 알림 보기 · 알림 켜기/끄기 · coverfo 웹 열기
//     텔레그램 규칙(디지털 상품은 Telegram Stars 로만 판매)에 맞게 미니앱·봇 안에서는 크레딧을 팔거나 충전 화면으로 보내지 않음
//   · v806 🔌 봇·미니앱 대화에 연결 (AI 가 혼자 모르는 "지금" 정보)
//     🌤 날씨: 기상청 단기예보(tour.js 와 같은 것) — 지역 이름으로만 (v898 텔레그램 📎 위치는 쓰지 않음) · 지역이 없으면 되물음 · 무료(AI 안 씀)
//     💱 환율: 유럽중앙은행 기준환율(Frankfurter · fx.js 와 같은 곳) — 금액·통화를 코드로 계산 · 무료(AI 안 씀)
//     🔎 웹 검색: 최신 정보가 필요해 보이면 Brave 검색(채팅과 같은 BRAVE_API_KEY) 결과 5개를 AI 에 주고, 쓴 결과는 출처 링크로 붙임
//     💸 AI 가 실제로 답하지 못하고 안내만 하면([NOANSWER]) 크레딧을 돌려줌 → "0크레딧" 표시
//     구글·카카오 장소 정보는 텔레그램으로 넘기지 않음 (연결하지 않음)
//
// 환경변수 (Cloudflare Pages → 설정 → 변수)
//   TG_BOT_TOKEN  @BotFather 가 준 토큰 (비밀)
//   TG_BOT_NAME   봇 아이디 (@ 빼고, 예: coverfo_bot)
//   TG_SECRET     아무도 모르는 긴 영문·숫자 (웹훅 확인 · 깨우기 열쇠)
//   TG_CHAT_COST  (선택) 봇 대화 답 1번 크레딧 · 기본 1
//
// POST /api/tg   (Authorization: Bearer coverfo 로그인키)
//   { op:'status' }                 → { ok, ready, linked, alarm, chatCost, bot }
//   { op:'link' }                   → { ok, url }       (t.me/봇?start=코드)
//   { op:'alarm', on }              → { ok, alarm }
//   { op:'test' }                   → { ok, sent }
//   { op:'off' }                    → { ok }
//   { op:'sync', items:[{at,t}] }   → { ok, n, linked, alarm }   (앞으로 50시간 · 40개까지)
//   { op:'send', text }             → { ok, sent }
//   { op:'file', name, b64 }        → { ok, sent }       (워드 .docx · 3MB 까지)
// POST /api/tg   { tgInit, op:'app_me' }                     → { ok, linked, alarm, chatCost, alarms:[{at,t}] }   (v805 미니앱 · initData)
//                { tgInit, op:'app_chat', text, history }   → { ok, text, cost, note } | { error, credit }
//                { tgInit, op:'app_alarm', on }              → { ok, alarm }
// POST /api/tg   (텔레그램 웹훅 · X-Telegram-Bot-Api-Secret-Token = TG_SECRET)
// GET  /api/tg?op=due    (헤더 x-tg-key: TG_SECRET) → { ok, sent }
// GET  /api/tg?op=setup&key=TG_SECRET                → 웹훅 등록 (배포 후 1번)
// GET  /api/tg                                       → { ok, ready }

import { watch, aiStopped } from './guard.js';   // v906 🚨 데이터베이스가 멈추면 운영자에게 알림 · 🛑 긴급 멈춤
import { aiText } from './ai-router.js';   // v804 💬 봇 대화 (AI 라우터 · 한 AI 가 실패하면 다음 AI)
import { tourWhere, tourCenter, tourWeather } from './tour.js';   // v806 🌤 기상청 단기예보
import { geoStatus, countryOf, GEO_MSG } from './geo-policy.js';   // v807 🌍 지역 제한 (미니앱은 로그인키 없이 와서 여기서 따로 확인)

const AHEAD = 50 * 3600e3;
const MAXQ = 40;

export async function onRequestGet(context) {
  const env = context.env || {};
  const u = new URL(context.request.url);
  const op = u.searchParams.get('op') || '';
  if (op === 'due') {
    if (!keyOk(env, context.request.headers.get('x-tg-key'))) return json({ error: '열쇠가 맞지 않아요' }, 403);
    try { context.waitUntil(watch(env).catch(() => {})); } catch { }   // v906 이중 감시 (5분마다)
    try { return json(await due(env)); } catch { return json({ ok: false, sent: 0 }); }   // v906 데이터베이스가 멈춰도 위의 이중 감시는 끝까지
  }
  if (op === 'setup') {
    if (!keyOk(env, u.searchParams.get('key'))) return json({ error: '열쇠가 맞지 않아요' }, 403);
    const hook = u.origin + '/api/tg';
    const r = await tg(env, 'setWebhook', { url: hook, secret_token: env.TG_SECRET, allowed_updates: ['message'], drop_pending_updates: true });
    await tg(env, 'setMyCommands', { commands: [{ command: 'app', description: '📱 coverfo 미니앱 열기' }, { command: 'help', description: '포도야 쓰는 법' }, { command: 'stop', description: 'coverfo 연결 끊기' }] });
    const mb = await tg(env, 'setChatMenuButton', { menu_button: { type: 'web_app', text: 'coverfo', web_app: { url: u.origin + '/tg/app/' } } });   /* v805 📱 */
    return json({ ok: !!(r && r.ok), webhook: hook, telegram: r && (r.description || r.ok), miniapp: !!(mb && mb.ok) });
  }
  return json({ ok: true, ready: ready(env), chatCost: chatCost(env) });
}

export async function onRequestPost(context) {
  const env = context.env || {};
  const req = context.request;
  const hookKey = req.headers.get('X-Telegram-Bot-Api-Secret-Token');
  if (hookKey != null) {
    if (!keyOk(env, hookKey)) return new Response('no', { status: 403 });
    let up = {};
    try { up = await req.json(); } catch {}
    const job = onHook(env, up, new URL(req.url).origin).catch(() => {});   /* v804 바로 200 을 돌려주고(텔레그램이 다시 보내지 않게) 답은 뒤에서 */
    if (context.waitUntil) context.waitUntil(job); else await job;
    return new Response('ok');
  }
  const c = sb(env);
  if (!c) return json({ error: '서버 설정이 아직 없어요' }, 500);
  let b = {};
  try { b = await req.json(); } catch { return json({ error: '잘못된 요청입니다' }, 400); }
  if (b && b.tgInit != null) {
    if (geoStatus(countryOf(req)) !== 'ok') return json({ ok: false, geo: true, error: GEO_MSG });   /* v807 🌍 */
    return json(await miniApp(env, c, b));
  }   /* v805 📱 미니앱 — 텔레그램 initData 로 확인 */
  const uid = await userId(req, env);
  if (!uid) return json({ error: '로그인이 필요합니다', login: true }, 401);
  const op = String(b.op || '');
  if (!ready(env)) return json({ ok: false, ready: false, error: '텔레그램 봇 설정이 아직 없어요' });
  const me = await linkOf(c, uid);

  if (op === 'status') return json({ ok: true, ready: true, linked: !!me, alarm: !!(me && me.on_alarm), chatCost: chatCost(env), bot: 'https://t.me/' + botName(env) });

  if (op === 'link') {
    const code = rand(24);
    await q(c, 'DELETE', 'cf_tg_code?exp=lt.' + encodeURIComponent(new Date().toISOString()));
    await q(c, 'POST', 'cf_tg_code', { code, user_id: uid, exp: new Date(Date.now() + 15 * 60e3).toISOString() });
    return json({ ok: true, url: 'https://t.me/' + botName(env) + '?start=' + code });
  }

  if (!me) return json({ ok: false, linked: false, error: '텔레그램이 아직 연결되지 않았어요' });

  if (op === 'alarm') {
    const on = !!b.on;
    await q(c, 'PATCH', 'cf_tg?user_id=eq.' + uid, { on_alarm: on });
    if (!on) await q(c, 'DELETE', 'cf_tg_q?user_id=eq.' + uid);
    return json({ ok: true, alarm: on });
  }
  if (op === 'test') {
    const r = await tg(env, 'sendMessage', { chat_id: me.chat_id, text: '✅ coverfo 알림 시험이에요. 일정 알림과 coverfo 에서 보낸 결과가 여기로 와요.' });
    return json({ ok: true, sent: !!(r && r.ok) });
  }
  if (op === 'off') {
    await unlink(c, uid);
    await tg(env, 'sendMessage', { chat_id: me.chat_id, text: 'coverfo 연결을 끊었어요. 이제 알림이 오지 않아요.' });
    return json({ ok: true });
  }
  if (op === 'sync') {
    if (!me.on_alarm) return json({ ok: true, n: 0, linked: true, alarm: false });
    const now = Date.now(), seen = {};
    const rows = (Array.isArray(b.items) ? b.items : []).map((x) => ({ at: Number(x && x.at), t: clean(x && x.t, 120) }))
      .filter((x) => x.t && x.at > now && x.at < now + AHEAD && !seen[x.at + x.t] && (seen[x.at + x.t] = 1))
      .sort((a, z) => a.at - z.at).slice(0, MAXQ)
      .map((x) => ({ user_id: uid, at: new Date(x.at).toISOString(), txt: x.t }));
    await q(c, 'DELETE', 'cf_tg_q?user_id=eq.' + uid);
    if (rows.length) await q(c, 'POST', 'cf_tg_q', rows);
    return json({ ok: true, n: rows.length, linked: true, alarm: true });
  }
  if (op === 'send') {
    const text = String(b.text || '').replace(/\r/g, '').trim().slice(0, 3800);
    if (!text) return json({ error: '보낼 내용이 없어요' }, 400);
    const r = await tg(env, 'sendMessage', { chat_id: me.chat_id, text, disable_web_page_preview: true });
    return json({ ok: !!(r && r.ok), sent: !!(r && r.ok), error: r && r.ok ? undefined : '보내지 못했어요' });
  }
  if (op === 'file') {
    const name = (String(b.name || 'coverfo.docx').replace(/[\\/:*?"<>|\r\n]+/g, '_').slice(0, 60).replace(/\.docx$/i, '') || 'coverfo') + '.docx';
    const b64 = String(b.b64 || '');
    if (!b64 || b64.length > 4.2e6) return json({ error: '파일이 너무 커요 (3MB 까지)' }, 400);
    let bin;
    try { bin = Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0)); } catch { return json({ error: '파일을 읽지 못했어요' }, 400); }
    if (bin[0] !== 0x50 || bin[1] !== 0x4b) return json({ error: '워드 파일만 보낼 수 있어요' }, 400);
    const fd = new FormData();
    fd.append('chat_id', String(me.chat_id));
    fd.append('caption', '📄 coverfo 문서 만들기 · ' + name);
    fd.append('document', new Blob([bin], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), name);
    let r = null;
    try { r = await (await fetch('https://api.telegram.org/bot' + env.TG_BOT_TOKEN + '/sendDocument', { method: 'POST', body: fd })).json(); } catch {}
    return json({ ok: !!(r && r.ok), sent: !!(r && r.ok), error: r && r.ok ? undefined : '보내지 못했어요' });
  }
  return json({ error: '알 수 없는 요청입니다' }, 400);
}

/* ── 텔레그램 → 서버 (봇 대화방에서 누른 것) ── */
const NOLOC = '📍 텔레그램으로 보내신 위치는 쓰지 않고 저장하지도 않아요.\n날씨는 지역 이름으로 물어봐 주세요. 예) "부산 날씨"\n보낸 위치를 지우려면 그 메시지를 길게 눌러 삭제하세요. 실시간 위치를 보내셨다면 [공유 중지]를 눌러 주세요.';
async function onHook(env, up, origin) {
  const m = up && up.message;
  if (!m || !m.chat || m.chat.type !== 'private') return;
  const chat = m.chat.id, text = String(m.text || '').trim();
  /* v898 📎 위치(현재 위치·실시간 위치·장소)는 어느 나라에서 왔든 쓰지 않는다 — 좌표를 읽지 않고, 저장하지 않고, 밖으로 보내지 않고 여기서 끝낸다 */
  if (m.location || m.venue) return say(env, chat, NOLOC);
  const c = sb(env);
  if (!c) return;
  const st = /^\/start(?:@\w+)?(?:\s+([A-Za-z0-9]{8,64}))?$/.exec(text);
  if (st) {
    const code = st[1] || '';
    let row = null;
    if (code) {
      const a = await q(c, 'GET', 'cf_tg_code?select=user_id,exp&code=eq.' + code);
      row = Array.isArray(a) && a[0] && Date.parse(a[0].exp) > Date.now() ? a[0] : null;
      await q(c, 'DELETE', 'cf_tg_code?code=eq.' + code);
    }
    if (!row) return say(env, chat, 'coverfo 설정 → 📨 텔레그램 연결 화면에서 [텔레그램 연결하기]를 다시 눌러 주세요. (연결 코드는 15분 동안만 써요)');
    await q(c, 'DELETE', 'cf_tg?chat_id=eq.' + chat);
    await q(c, 'DELETE', 'cf_tg?user_id=eq.' + row.user_id);
    await q(c, 'POST', 'cf_tg', { user_id: row.user_id, chat_id: chat, on_alarm: true });
    return say(env, chat, '✅ coverfo 와 연결됐어요.\n· 일정 알림이 여기로 와요 (coverfo 를 한 번 열면 앞으로 2일 일정이 맞춰져요)\n· coverfo 에서 [📨 내 텔레그램으로]를 누르면 결과가 여기로 와요\n· 여기에 글을 쓰면 포도야가 답해요 (답 1번 ' + chatCost(env) + '크레딧)\n끊으려면 /stop 을 보내세요.');
  }
  if (/^\/stop(?:@\w+)?$/.test(text)) {
    const a = await q(c, 'GET', 'cf_tg?select=user_id&chat_id=eq.' + chat);
    if (Array.isArray(a) && a[0]) await unlink(c, a[0].user_id);
    return say(env, chat, 'coverfo 연결을 끊었어요. 이제 알림이 오지 않아요.');
  }
  if (/^\/app(?:@\w+)?$/.test(text) && origin) {   /* v805 📱 */
    return tg(env, 'sendMessage', { chat_id: chat, text: '📱 아래 단추를 누르면 텔레그램 안에서 coverfo 미니앱이 열려요.', reply_markup: { inline_keyboard: [[{ text: '📱 coverfo 미니앱 열기', web_app: { url: origin + '/tg/app/' } }]] } });
  }
  if (/^\/help(?:@\w+)?$/.test(text)) {
    return say(env, chat, '💬 포도야에게 궁금한 걸 글로 보내 주세요. 답 1번에 ' + chatCost(env) + '크레딧이 들고, 답을 못 만들면 돌려드려요.\n· 이어서 물으려면 포도야의 답을 길게 눌러 [답장]으로 보내세요\n· 대화 내용은 저장하지 않아요\n· 예약·결제는 직접 하셔야 해요 (포도야가 대신 하지 않아요)\n· 🌤 날씨(예: 내일 부산 날씨)·💱 환율(예: 100달러 얼마)은 무료 · 📎 위치는 쓰지 않아요, 지역 이름으로 물어보세요\n· 최신 정보는 웹 검색해서 출처와 함께 답해요 · 답을 못 하면 크레딧을 받지 않아요\n· 📱 미니앱: 아래 [coverfo] 단추 또는 /app\n· 연결 끊기: /stop');
  }
  return chatReply(env, c, m, chat, text);   /* v804 💬 */
}

/* ── v804 💬 봇과 대화 — 연결한 사람만 · 답 1번 크레딧 · 저장 안 함 ── */
const CHAT_SYS = [
  '너는 coverfo 의 AI 비서 "포도야"야. 지금은 텔레그램 봇 대화방에서 답하고 있어.',
  '- 사용자가 쓴 말과 같은 언어로, 친절하고 짧게(보통 3~8줄, 길어도 1,200자) 답해.',
  '- 텔레그램이라 마크다운(**, #, 표)은 쓰지 말고 그냥 글과 줄바꿈, "·" 목록만 써.',
  '- 모르는 것·최신 가격·영업시간·재고처럼 확인이 필요한 것은 지어내지 말고 "확인이 필요해요"라고 말해. 숫자·사실을 꾸며내지 마.',
  '- 예약·결제·주문·전화·송금은 네가 할 수 없어. 했다고 말하지 말고, 사용자가 coverfo.com 이나 해당 사이트에서 직접 하도록 안내해.',
  '- 장소를 물으면 일반적인 안내만 하고, 정확한 장소·지도·길안내는 coverfo.com 에서 찾아보라고 해.',
  '- 의료·법률·투자는 일반 정보만 주고 전문가 확인을 권해. 위험하거나 불법인 부탁은 정중히 거절해.',
  '- 질문에 실제로 답하지 못하고 "확인이 필요해요"·"다른 곳에서 보세요" 같은 안내만 하게 되면, 답 맨 앞에 [NOANSWER] 를 꼭 붙여. (그러면 크레딧을 받지 않아)',
].join('\n');
function chatCost(env) { const n = parseInt(env.TG_CHAT_COST, 10); return n > 0 ? n : 1; }
async function chatReply(env, c, m, chat, text) {
  const a = await q(c, 'GET', 'cf_tg?select=user_id&chat_id=eq.' + chat);
  const uid = Array.isArray(a) && a[0] ? a[0].user_id : '';
  if (!uid) return say(env, chat, '먼저 coverfo 와 연결해 주세요: coverfo.com → 설정 → 📨 텔레그램 연결 → [텔레그램 연결하기]');
  if (!text) return say(env, chat, '지금은 글자만 알아들어요. 사진·음성은 coverfo.com 에서 써 주세요.');
  if (text.startsWith('/')) return say(env, chat, '모르는 명령이에요. 도움말은 /help 예요.');
  if (text.length > 1500) return say(env, chat, '글이 너무 길어요. 1,500자 안으로 줄여서 보내 주세요.');
  if (/(?:\d[ -]?){13,19}/.test(text)) return say(env, chat, '카드·계좌 번호 같은 긴 숫자는 보내지 마세요. 그 부분을 빼고 다시 보내 주세요.');
  if (await aiStopped(env)) return say(env, chat, '지금은 AI 답을 잠시 멈췄어요. 조금 뒤 다시 보내 주세요. (크레딧은 쓰지 않았어요)');   // v906
  const rp = m.reply_to_message;
  const history = rp && rp.from && rp.from.is_bot && rp.text ? [{ role: 'assistant', content: String(rp.text).slice(0, 1500) }] : [];
  await tg(env, 'sendChatAction', { chat_id: chat, action: 'typing' });
  const a2 = await smart(env, uid, text, history);
  if (a2.err) return say(env, chat, a2.err);
  const sent = await tg(env, 'sendMessage', { chat_id: chat, text: a2.text + '\n\n· ' + a2.note, disable_web_page_preview: true, reply_to_message_id: m.message_id });
  if (!(sent && sent.ok)) { if (a2.job != null) await refund(env, a2.job); return null; }
  if (a2.job != null) await doneJob(env, a2.job);
  return sent;
}

/* ── v806 🔌 똑똑한 답: 날씨(무료) → 환율(무료) → AI(+웹 검색) ──
   돌려줌 { text, note, cost, job? } 또는 { err, credit? } — job 이 있으면 부른 쪽이 보낸 뒤 doneJob / 못 보내면 refund */
async function smart(env, uid, text, history) {
  if (isWx(text)) { const w = await wxAnswer(env, wxPlace(text), text); if (w) return w; }
  if (isFx(text)) { const f = await fxAnswer(text); if (f) return f; }
  return ask(env, uid, text, history);
}

/* 🌤 날씨 */
const WX_CITY = ['서울', '부산', '대구', '인천', '광주', '대전', '울산', '세종', '제주', '서귀포', '수원', '성남', '고양', '용인', '부천', '안산', '안양', '화성', '평택', '의정부', '파주', '김포', '남양주', '청주', '충주', '천안', '아산', '전주', '군산', '익산', '목포', '여수', '순천', '광양', '포항', '경주', '구미', '안동', '김천', '창원', '김해', '진주', '통영', '거제', '양산', '사천', '남해', '춘천', '원주', '강릉', '속초', '양양', '동해', '삼척', '평창', '태백', '홍천', '가평', '단양', '보령', '태안', '공주', '부여', '여주', '이천', '울릉', '독도', '해운대', '경기', '강원', '충북', '충남', '전북', '전남', '경북', '경남'];
function isWx(t) { return /날씨|기온|일기\s*예보|예보|비\s*(가\s*)?(와|오|올|내리)|눈\s*(이\s*)?(와|오|올|내리)|우산|weather|forecast/i.test(t); }
function wxPlace(t) {
  const x = String(t || '');
  for (const c of WX_CITY) if (x.includes(c)) return c === '해운대' ? '부산 해운대' : c;
  const stop = /^(오늘|내일|모레|글피|이번|주말|다음|주|지금|현재|날씨|기온|일기|예보|일기예보|어때|어때요|어떄|어떤가요|어떨까|알려|알려줘|알려줘요|좀|비|눈|와|와요|오나|오나요|올까|올까요|내려|내리나|우산|챙겨|챙겨야|필요|해|해요|줘|요|돼|될까|많이|추워|더워|춥|덥|나|니|까)$/;
  const toks = x.replace(/[?!.,~]/g, ' ').split(/\s+/).map((w) => w.replace(/(의|은|는|에|에서|도|이|가|쪽|쪽은|쪽에)$/, '')).filter((w) => /[가-힣]{2,}/.test(w) && !stop.test(w));
  return toks.slice(0, 2).join(' ');
}
const SKY = { 1: '맑음', 3: '구름 많음', 4: '흐림' }, PTY = { 1: '비', 2: '비 또는 눈', 3: '눈', 4: '소나기' };
function kstYmd(off) { const d = new Date(Date.now() + 9 * 3600e3 + (off || 0) * 864e5); return d.toISOString().slice(0, 10).replace(/-/g, ''); }
function dLabel(d) {
  const t = { [kstYmd(0)]: '오늘', [kstYmd(1)]: '내일', [kstYmd(2)]: '모레' }[d] || '';
  const dt = new Date(Date.UTC(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6, 8)));
  return (t ? t + ' ' : '') + (+d.slice(4, 6)) + '/' + (+d.slice(6, 8)) + '(' + '일월화수목금토'[dt.getUTCDay()] + ')';
}
async function wxAnswer(env, place, text) {
  const link = 'https://www.weather.go.kr/w/index.do';
  if (!place) return { text: '어느 지역 날씨를 알려 드릴까요?\n예) "내일 부산 날씨" · "제주 주말 비 와?"', note: '무료', cost: 0 };
  let c = null, label = place;
  {
    try { const g = await tourWhere(env, place); if (g) { c = await tourCenter(env, g); label = g.label || place; } } catch {}
  }
  if (!c) return { text: '「' + place + '」 날씨를 찾지 못했어요. 시·군 이름으로 다시 물어봐 주세요. (예: 강릉 날씨)\n한국 밖은 아직 기상청 날씨를 알려 드릴 수 없어요.', note: '무료', cost: 0 };
  let w = null;
  try { w = await tourWeather(env, c); } catch {}
  if (!w || w.err || !Array.isArray(w.days) || !w.days.length) {
    return { text: '지금 기상청 예보를 받지 못했어요. 잠시 뒤 다시 물어봐 주세요.\n기상청: ' + link, note: '무료', cost: 0 };
  }
  const want = /모레/.test(text) ? kstYmd(2) : /내일/.test(text) ? kstYmd(1) : /오늘|지금/.test(text) ? kstYmd(0) : '';
  let days = w.days.filter((d) => d.d >= kstYmd(0));
  if (want) { const one = days.filter((d) => d.d === want); if (one.length) days = one; }
  days = days.slice(0, 3);
  const lines = days.map((d) => '· ' + dLabel(d.d) + ': ' + (d.pty ? PTY[d.pty] || '비' : SKY[d.sky] || '맑음') + ' · ' + d.lo + '~' + d.hi + '℃ · 비 올 확률 ' + (d.pop || 0) + '%');
  const wet = days.find((d) => d.pty || d.pop >= 60);
  let now = '';
  if (!want || want === kstYmd(0)) {
    const H = Array.isArray(w.hours) ? w.hours : [], kh = new Date(Date.now() + 9 * 3600e3).getUTCHours();
    const h = H.find((x) => x.d === kstYmd(0) && +x.h >= kh) || null;
    if (h && h.tmp != null) now = '지금 무렵(' + h.h + '시) ' + Math.round(h.tmp) + '℃\n';
  }
  return {
    text: '🌤 ' + label + ' 날씨\n' + now + lines.join('\n') + (wet ? '\n☂️ ' + dLabel(wet.d).split(' ')[0] + ' 비·눈 소식이 있어요. 우산을 챙기세요.' : '') + '\n\n출처: 기상청 단기예보 (' + link + ')',
    note: '무료 · 기상청', cost: 0,
  };
}

/* 💱 환율 */
const CUR = [
  ['HKD', /홍콩\s*달러|HKD/i], ['SGD', /싱가포르\s*달러|싱가폴\s*달러|SGD/i], ['AUD', /호주\s*달러|AUD/i], ['CAD', /캐나다\s*달러|CAD/i], ['NZD', /뉴질랜드\s*달러|NZD/i],
  ['USD', /미국\s*달러|달러|USD|US\$|\$/i], ['JPY', /엔화|\d\s*엔|JPY|円|¥/i], ['EUR', /유로|EUR|€/i], ['CNY', /위안|CNY|人民币/i], ['THB', /바트|THB|฿/i],
  ['GBP', /파운드|GBP|£/i], ['PHP', /필리핀\s*페소|PHP/i], ['MXN', /멕시코\s*페소|MXN/i], ['IDR', /루피아|IDR/i], ['INR', /루피|INR/i], ['MYR', /링깃|MYR/i],
  ['CHF', /스위스\s*프랑|CHF/i], ['TRY', /리라|TRY/i], ['BRL', /헤알|BRL/i],
];
const CUR_KO = { USD: '달러', JPY: '엔', EUR: '유로', CNY: '위안', THB: '바트', GBP: '파운드', HKD: '홍콩달러', SGD: '싱가포르달러', AUD: '호주달러', CAD: '캐나다달러', NZD: '뉴질랜드달러', PHP: '필리핀페소', MXN: '멕시코페소', IDR: '루피아', INR: '루피', MYR: '링깃', CHF: '스위스프랑', TRY: '리라', BRL: '헤알' };
function curOf(t) { for (const [k, re] of CUR) if (re.test(t)) return k; return ''; }
function isFx(t) { return !!curOf(t) && (/환율|얼마|원화|원으로|원이면|몇\s*원|환전|바꾸|계산/.test(t) || (t.length <= 16 && /\d/.test(t))); }
function numOf(s) { const m = /(\d[\d,]*(?:\.\d+)?)\s*(만|천)?/.exec(s); if (!m) return 0; return parseFloat(m[1].replace(/,/g, '')) * (m[2] === '만' ? 1e4 : m[2] === '천' ? 1e3 : 1); }
const won = (n) => Math.round(n).toLocaleString('ko-KR');
async function fxAnswer(text) {
  const cur = curOf(text);
  if (!cur) return null;
  let rate = 0, date = '';
  try {
    const r = await fetch('https://api.frankfurter.dev/v1/latest?base=' + cur + '&symbols=KRW', { headers: { Accept: 'application/json' } });
    if (r.ok) { const j = await r.json(); rate = Number(j && j.rates && j.rates.KRW) || 0; date = String((j && j.date) || ''); }
  } catch {}
  if (!(rate > 0)) return { text: '지금 환율을 받지 못했어요. 잠시 뒤 다시 물어봐 주세요.', note: '무료', cost: 0 };
  const ko = CUR_KO[cur] || cur, unit = cur === 'JPY' || cur === 'IDR' ? 100 : 1;
  const wonM = /(\d[\d,]*(?:\.\d+)?)\s*(만|천)?\s*원/.exec(text);
  const curNum = text.replace(wonM ? wonM[0] : '\u0000', ' ');
  const a = numOf(curNum.replace(/20\d\d년/g, ' '));
  let line;
  if (wonM && !a) { const w = numOf(wonM[0]); line = won(w) + '원 ≈ ' + (w / rate).toLocaleString('ko-KR', { maximumFractionDigits: 2 }) + ko; }
  else if (a) line = a.toLocaleString('ko-KR') + ko + ' ≈ ' + won(a * rate) + '원';
  else line = unit + ko + ' = ' + (rate * unit).toLocaleString('ko-KR', { maximumFractionDigits: 2 }) + '원';
  return {
    text: '💱 ' + line + '\n(기준: ' + unit + ko + ' = ' + (rate * unit).toLocaleString('ko-KR', { maximumFractionDigits: 2 }) + '원)\n\n유럽중앙은행 기준환율' + (date ? ' · ' + date : '') + '\n은행·카드가 실제로 적용하는 환율·수수료와는 달라요.',
    note: '무료 · 환율', cost: 0,
  };
}

/* 🔎 웹 검색 (Brave · 채팅과 같은 키) — 최신 정보가 필요해 보일 때만 */
function needSearch(t) { return /오늘|어제|이번|요즘|최근|최신|지금|현재|뉴스|속보|가격|얼마|시세|주가|영업|휴무|운영\s*시간|몇\s*시|언제|개봉|발표|출시|결과|순위|우승|경기|선거|누가|누구|대표|장관|대통령|20\d\d|어디서|판매|재고|오픈|폐업|행사|축제|공연|latest|news|today|price|who is|when/i.test(t); }
async function webSearch(env, qy) {
  const key = env.BRAVE_API_KEY;
  if (!key) return [];
  const ko = /[가-힣]/.test(qy);
  const p = new URLSearchParams({ q: qy.slice(0, 200), count: '5', search_lang: ko ? 'ko' : 'en', country: ko ? 'KR' : 'US', safesearch: 'moderate', text_decorations: 'false' });
  try {
    const r = await fetch('https://api.search.brave.com/res/v1/web/search?' + p, { headers: { Accept: 'application/json', 'X-Subscription-Token': key }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) return [];
    const d = await r.json();
    return ((d && d.web && d.web.results) || []).slice(0, 5).map((x) => ({ title: clean(x.title, 120), url: String(x.url || ''), desc: clean(String(x.description || '').replace(/<[^>]+>/g, ''), 300), age: clean(x.age, 40) })).filter((x) => /^https?:\/\//.test(x.url));
  } catch { return []; }
}

/* 포도야에게 묻기 (봇·미니앱) — 크레딧 차감 → (검색) → AI → 실패하면 돌려줌 · [NOANSWER] 면 돌려주고 0크레딧 */
async function ask(env, uid, text, history) {
  const cost = chatCost(env);
  let job = null;
  try { job = await spend(env, uid, cost, 'telegram chat'); } catch { return { err: '크레딧을 확인하지 못했어요. 잠시 뒤 다시 보내 주세요.' }; }
  if (job === false) return { err: '크레딧이 부족해요. (텔레그램 안에서는 크레딧을 충전할 수 없어요)', credit: true };
  const R = needSearch(text) ? await webSearch(env, text) : [];
  let sys = CHAT_SYS;
  if (R.length) {
    sys += '\n\n[웹 검색 결과 — 오늘 ' + new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10) + ']\n' + R.map((x, i) => '[' + (i + 1) + '] ' + x.title + (x.age ? ' (' + x.age + ')' : '') + '\n' + x.desc).join('\n')
      + '\n\n- 최신 정보는 위 검색 결과에 있는 것만 근거로 답하고, 쓴 결과 번호를 문장 끝에 [1] 처럼 붙여. 결과에 없으면 지어내지 마.';
  }
  let out = '';
  try {
    const r = await aiText(env, 'chat', { system: sys, user: text, history: history || [], maxTokens: 700, timeout: 13000 });
    out = String(r.text || '').replace(/\*\*/g, '').replace(/^#+\s*/gm, '').trim().slice(0, 3500);
  } catch {}
  if (!out) { await refund(env, job); return { err: '지금 답을 만들지 못했어요. 크레딧은 돌려드렸어요. 잠시 뒤 다시 보내 주세요.' }; }
  if (/^\s*\[NOANSWER\]/i.test(out) || /\[NOANSWER\]/i.test(out.slice(0, 40))) {
    await refund(env, job);
    return { text: out.replace(/\[NOANSWER\]\s*/gi, '').trim() || '이 질문에는 답을 드리지 못했어요.', note: '0크레딧 (답을 못 드려서 받지 않았어요)', cost: 0 };
  }
  out = out.replace(/\[NOANSWER\]\s*/gi, '');
  const used = [...new Set([...out.matchAll(/\[(\d)\]/g)].map((x) => +x[1]).filter((n) => n >= 1 && n <= R.length))].sort();
  if (used.length) out += '\n\n출처:\n' + used.map((n) => '[' + n + '] ' + R[n - 1].url).join('\n');
  return { text: out, note: cost + '크레딧' + (used.length ? ' · 웹 검색' : ''), cost, job };
}

/* ── v805 📱 미니앱 — initData 확인 → 연결한 사람만 ── */
async function miniApp(env, c, b) {
  if (!ready(env)) return { ok: false, ready: false, error: '텔레그램 봇 설정이 아직 없어요' };
  const tu = await checkInit(env, String(b.tgInit || ''));
  if (!tu) return { ok: false, bad: true, error: '텔레그램 확인이 안 됐어요. 미니앱을 닫았다가 다시 열어 주세요.' };
  const a = await q(c, 'GET', 'cf_tg?select=user_id,on_alarm&chat_id=eq.' + tu);
  const me = Array.isArray(a) && a[0] ? a[0] : null;
  if (!me) return { ok: true, linked: false, chatCost: chatCost(env) };
  const op = String(b.op || '');
  if (op === 'app_me') {
    const L = await q(c, 'GET', 'cf_tg_q?select=at,txt&user_id=eq.' + me.user_id + '&order=at.asc&limit=40');
    return { ok: true, linked: true, alarm: !!me.on_alarm, chatCost: chatCost(env), alarms: (Array.isArray(L) ? L : []).map((x) => ({ at: Date.parse(x.at), t: x.txt })) };
  }
  if (op === 'app_alarm') {
    const on = !!b.on;
    await q(c, 'PATCH', 'cf_tg?user_id=eq.' + me.user_id, { on_alarm: on });
    if (!on) await q(c, 'DELETE', 'cf_tg_q?user_id=eq.' + me.user_id);
    return { ok: true, alarm: on };
  }
  if (op === 'app_chat') {
    const text = String(b.text || '').trim();
    if (!text) return { error: '물어볼 내용을 적어 주세요' };
    if (text.length > 1500) return { error: '글이 너무 길어요. 1,500자 안으로 줄여 주세요.' };
    if (/(?:\d[ -]?){13,19}/.test(text)) return { error: '카드·계좌 번호 같은 긴 숫자는 보내지 마세요.' };
    const history = (Array.isArray(b.history) ? b.history : []).slice(-6)
      .map((h) => ({ role: h && h.role === 'assistant' ? 'assistant' : 'user', content: String((h && h.content) || '').slice(0, 1500) }))
      .filter((h) => h.content);
    const r = await smart(env, me.user_id, text, history);   /* v806 날씨·환율(무료) → AI(+웹 검색) */
    if (r.err) return { error: r.err, credit: !!r.credit };
    if (r.job != null) await doneJob(env, r.job);
    return { ok: true, text: r.text, cost: r.cost, note: r.note };
  }
  return { error: '알 수 없는 요청입니다' };
}
/* 텔레그램 미니앱 initData 확인 (core.telegram.org/bots/webapps — secret = HMAC("WebAppData", 봇 토큰)) → 텔레그램 사용자 id */
async function checkInit(env, raw) {
  try {
    if (!raw || raw.length > 4096) return 0;
    const p = new URLSearchParams(raw), hash = p.get('hash') || '';
    if (!/^[0-9a-f]{64}$/.test(hash)) return 0;
    p.delete('hash');
    const dcs = [...p.entries()].map(([k, v]) => k + '=' + v).sort().join('\n');
    const enc = new TextEncoder();
    const k1 = await crypto.subtle.importKey('raw', enc.encode('WebAppData'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const sec = await crypto.subtle.sign('HMAC', k1, enc.encode(env.TG_BOT_TOKEN || ''));
    const k2 = await crypto.subtle.importKey('raw', sec, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const sig = new Uint8Array(await crypto.subtle.sign('HMAC', k2, enc.encode(dcs)));
    const hex = [...sig].map((x) => x.toString(16).padStart(2, '0')).join('');
    let d = 0;
    for (let i = 0; i < 64; i++) d |= hex.charCodeAt(i) ^ hash.charCodeAt(i);
    if (d !== 0) return 0;
    const at = parseInt(p.get('auth_date') || '0', 10) * 1000;
    if (!(at > 0) || Date.now() - at > 24 * 3600e3) return 0;
    const u = JSON.parse(p.get('user') || '{}');
    return u && Number.isSafeInteger(u.id) && u.id > 0 ? u.id : 0;
  } catch { return 0; }
}

/* ── 시각이 된 일정 알림 보내기 (cron) ── */
async function due(env) {
  const c = sb(env);
  if (!c || !ready(env)) return { ok: false, sent: 0 };
  const now = new Date().toISOString();
  const a = await q(c, 'GET', 'cf_tg_q?select=id,user_id,at,txt&at=lte.' + encodeURIComponent(now) + '&order=at.asc&limit=60');
  if (!Array.isArray(a) || !a.length) return { ok: true, sent: 0 };
  const ids = [...new Set(a.map((x) => x.user_id))];
  const L = await q(c, 'GET', 'cf_tg?select=user_id,chat_id,on_alarm&user_id=in.(' + ids.join(',') + ')');
  const chat = {};
  (Array.isArray(L) ? L : []).forEach((x) => { if (x.on_alarm) chat[x.user_id] = x.chat_id; });
  let sent = 0;
  for (const x of a) {
    if (chat[x.user_id] && Date.now() - Date.parse(x.at) < 30 * 60e3) {   /* 30분 넘게 늦은 알림은 보내지 않음 */
      const r = await tg(env, 'sendMessage', { chat_id: chat[x.user_id], text: '⏰ ' + x.txt });
      if (r && r.ok) sent++;
    }
  }
  await q(c, 'DELETE', 'cf_tg_q?id=in.(' + a.map((x) => x.id).join(',') + ')');
  return { ok: true, sent };
}

/* ───────────── 도움 함수 ───────────── */
function ready(env) { return !!(env.TG_BOT_TOKEN && botName(env) && env.TG_SECRET); }
function botName(env) { return String(env.TG_BOT_NAME || '').replace(/^@/, '').replace(/[^\w]/g, ''); }
function keyOk(env, k) {
  const a = String(env.TG_SECRET || ''), b = String(k || '');
  if (a.length < 16 || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
function rand(n) {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789', v = crypto.getRandomValues(new Uint8Array(n));
  let s = '';
  for (let i = 0; i < n; i++) s += A[v[i] % A.length];
  return s;
}
function clean(v, n) { return String(v || '').replace(/[\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); }
async function linkOf(c, uid) {
  const a = await q(c, 'GET', 'cf_tg?select=chat_id,on_alarm&user_id=eq.' + uid);
  return Array.isArray(a) && a[0] ? a[0] : null;
}
async function unlink(c, uid) {
  await q(c, 'DELETE', 'cf_tg_q?user_id=eq.' + uid);
  await q(c, 'DELETE', 'cf_tg?user_id=eq.' + uid);
}
function say(env, chat, text) { return tg(env, 'sendMessage', { chat_id: chat, text }); }
async function tg(env, method, body) {
  if (!env.TG_BOT_TOKEN) return null;
  try {
    const r = await fetch('https://api.telegram.org/bot' + env.TG_BOT_TOKEN + '/' + method, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return await r.json();
  } catch { return null; }
}
async function q(c, method, path, body) {
  const h = { apikey: c.svc, Authorization: 'Bearer ' + c.svc };
  if (body !== undefined) h['Content-Type'] = 'application/json';
  if (method === 'POST') h.Prefer = 'return=minimal';
  const r = await fetch(c.url + '/rest/v1/' + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  if (!r.ok) throw new Error('db ' + r.status + ': ' + (await r.text()).slice(0, 160));
  if (method !== 'GET') return null;
  return r.json();
}

/* ───────────── 공통 (hub.js 와 같은 방식) ───────────── */
function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}
function sb(env) {
  const url = String(env.SUPABASE_URL || '').replace(/\/+$/, '');
  const svc = env.SUPABASE_SERVICE_ROLE_KEY || '';
  return url && svc ? { url, svc } : null;
}
async function userId(request, env) {
  const c = sb(env);
  const token = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!c || !token) return '';
  if (token.startsWith('sd1.')) return checkDevice(env, token);
  try {
    const r = await fetch(c.url + '/auth/v1/user', { headers: { apikey: c.svc, Authorization: 'Bearer ' + token } });
    if (!r.ok) return '';
    const u = await r.json();
    return u && u.id && /^[0-9a-f-]{36}$/i.test(u.id) ? String(u.id) : '';
  } catch { return ''; }
}
async function checkDevice(env, token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return '';
    const base = env.SUPABASE_SERVICE_ROLE_KEY || '';
    if (!base) return '';
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode('coverfo-sori-device:' + base), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify('HMAC', k, fromB64u(parts[2]), new TextEncoder().encode('sd1.' + parts[1]));
    if (!ok) return '';
    const p = JSON.parse(new TextDecoder().decode(fromB64u(parts[1])));
    if (!p || !p.u || !(p.e > Date.now()) || !/^[0-9a-f-]{36}$/i.test(String(p.u))) return '';
    return String(p.u);
  } catch { return ''; }
}
/* 크레딧 (plan.js 와 같은 방식): kind 'relay' 가 안 되면 'chat'. 반환 job_id · false(부족) · null(설정 없음) */
async function rpc(c, name, args) {
  const r = await fetch(c.url + '/rest/v1/rpc/' + name, {
    method: 'POST',
    headers: { apikey: c.svc, Authorization: 'Bearer ' + c.svc, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  const t = await r.text();
  if (!r.ok) throw new Error('rpc ' + name + ' ' + r.status + ': ' + t.slice(0, 200));
  try { return JSON.parse(t); } catch { return t; }
}
async function spend(env, uid, cost, label) {
  const c = sb(env);
  if (!c || !cost) return null;
  for (const kind of ['relay', 'chat']) {
    try {
      const res = await rpc(c, 'cf_spend', { p_user: uid, p_cost: cost, p_kind: kind, p_prompt: label });
      if (res && res.ok) return res.job_id != null ? res.job_id : null;
      return false;
    } catch {}
  }
  throw new Error('크레딧 처리 실패');
}
async function refund(env, job) {
  const c = sb(env);
  if (c && job != null && job !== false) await rpc(c, 'cf_refund', { p_job: job }).catch(() => {});
}
async function doneJob(env, job) {
  const c = sb(env);
  if (!c || job == null || job === false) return;
  await fetch(c.url + '/rest/v1/cf_jobs?id=eq.' + encodeURIComponent(job), {
    method: 'PATCH',
    headers: { apikey: c.svc, Authorization: 'Bearer ' + c.svc, 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'done', updated_at: new Date().toISOString() }),
  }).catch(() => {});
}
function fromB64u(v) {
  v = String(v).replace(/-/g, '+').replace(/_/g, '/'); while (v.length % 4) v += '=';
  return Uint8Array.from(atob(v), (c) => c.charCodeAt(0));
}
