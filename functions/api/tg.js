// functions/api/tg.js — coverfo 📨 텔레그램 연결 · 알림 (v803) · 💬 봇과 대화 (v804) · 📱 미니앱 (v805)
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
//                { tgInit, op:'app_chat', text, history }   → { ok, text, cost } | { error, credit }
//                { tgInit, op:'app_alarm', on }              → { ok, alarm }
// POST /api/tg   (텔레그램 웹훅 · X-Telegram-Bot-Api-Secret-Token = TG_SECRET)
// GET  /api/tg?op=due    (헤더 x-tg-key: TG_SECRET) → { ok, sent }
// GET  /api/tg?op=setup&key=TG_SECRET                → 웹훅 등록 (배포 후 1번)
// GET  /api/tg                                       → { ok, ready }

import { aiText } from './ai-router.js';   // v804 💬 봇 대화 (AI 라우터 · 한 AI 가 실패하면 다음 AI)

const AHEAD = 50 * 3600e3;
const MAXQ = 40;

export async function onRequestGet(context) {
  const env = context.env || {};
  const u = new URL(context.request.url);
  const op = u.searchParams.get('op') || '';
  if (op === 'due') {
    if (!keyOk(env, context.request.headers.get('x-tg-key'))) return json({ error: '열쇠가 맞지 않아요' }, 403);
    return json(await due(env));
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
  if (b && b.tgInit != null) return json(await miniApp(env, c, b));   /* v805 📱 미니앱 — 텔레그램 initData 로 확인 */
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
async function onHook(env, up, origin) {
  const m = up && up.message;
  if (!m || !m.chat || m.chat.type !== 'private') return;
  const chat = m.chat.id, text = String(m.text || '').trim();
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
    return say(env, chat, '💬 포도야에게 궁금한 걸 글로 보내 주세요. 답 1번에 ' + chatCost(env) + '크레딧이 들고, 답을 못 만들면 돌려드려요.\n· 이어서 물으려면 포도야의 답을 길게 눌러 [답장]으로 보내세요\n· 대화 내용은 저장하지 않아요\n· 예약·결제는 직접 하셔야 해요 (포도야가 대신 하지 않아요)\n· 📱 미니앱: 아래 [coverfo] 단추 또는 /app\n· 연결 끊기: /stop');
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
  const rp = m.reply_to_message;
  const history = rp && rp.from && rp.from.is_bot && rp.text ? [{ role: 'assistant', content: String(rp.text).slice(0, 1500) }] : [];
  await tg(env, 'sendChatAction', { chat_id: chat, action: 'typing' });
  const a2 = await ask(env, uid, text, history);
  if (a2.err) return say(env, chat, a2.err);
  const sent = await tg(env, 'sendMessage', { chat_id: chat, text: a2.text + '\n\n· ' + a2.cost + '크레딧', disable_web_page_preview: true, reply_to_message_id: m.message_id });
  if (!(sent && sent.ok)) { await refund(env, a2.job); return null; }
  await doneJob(env, a2.job);
  return sent;
}

/* 포도야에게 묻기 (봇·미니앱 같이 씀) — 크레딧 차감 → AI → 실패하면 돌려줌. 성공하면 { text, cost, job } (doneJob 은 부른 쪽이) */
async function ask(env, uid, text, history) {
  const cost = chatCost(env);
  let job = null;
  try { job = await spend(env, uid, cost, 'telegram chat'); } catch { return { err: '크레딧을 확인하지 못했어요. 잠시 뒤 다시 보내 주세요.' }; }
  if (job === false) return { err: '크레딧이 부족해요. (텔레그램 안에서는 크레딧을 충전할 수 없어요)', credit: true };
  let out = '';
  try {
    const r = await aiText(env, 'chat', { system: CHAT_SYS, user: text, history: history || [], maxTokens: 700, timeout: 13000 });
    out = String(r.text || '').replace(/\*\*/g, '').replace(/^#+\s*/gm, '').trim().slice(0, 3800);
  } catch {}
  if (!out) { await refund(env, job); return { err: '지금 답을 만들지 못했어요. 크레딧은 돌려드렸어요. 잠시 뒤 다시 보내 주세요.' }; }
  return { text: out, cost, job };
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
    const r = await ask(env, me.user_id, text, history);
    if (r.err) return { error: r.err, credit: !!r.credit };
    await doneJob(env, r.job);
    return { ok: true, text: r.text, cost: r.cost };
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
