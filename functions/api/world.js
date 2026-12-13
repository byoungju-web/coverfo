// functions/api/world.js — coverfo 🌐 포도야 world 비서 · 📸 Lens World (v688 · v689 답 + 원문)
// © 2026 coverfo All Rights Reserved
//
// POST /api/world   (Authorization: Bearer coverfo 로그인 키)
//   { op:'lens', q, friend, hist:[{r:'u'|'a', t}], img?: dataURL(jpeg) }
//   → { ok, text, orig, friend, cost }   (v689 orig = 같은 답을 그 나라 말로 · 화면이 '○○어 원문'으로 보여 줌)
//   v690 🛍 World Shop '사주는 비서': { op:'shop', q:'무엇을 어디서 사고 싶은지', country? }
//   → { ok, text, where:[{name,type,why}], how:[], kw, kwKo, cost }   — 살 곳의 종류·사는 법(직구·배송대행·현지에서)·관세 확인만 알려 줌
//     · coverfo 는 대신 사거나 결제·배송하지 않는다 · 가격은 지어내지 않고 쇼핑몰에서 확인하라고 함 · 질문 1번 0.5 크레딧
//   v693 🗣 World Voice (coverfo.com/world/voice) 마주보고 통역:
//     { op:'say', text, from, to, polite } → { ok, t, pron, cost }   한 마디 0.1 크레딧 · pron = 번역문을 한글로 읽는 법(상대 언어일 때)
//     { op:'sum', lines:[{w:'me'|'you', ko, tr}] } → { ok, decide:[], todo:[], points:[], cost }   요약 0.5 크레딧
//     · 말소리는 폰(브라우저)이 글자로 바꾸고 읽어 줌 — 서버로 음성이 오지 않음 · 대화는 저장하지 않음
//   v696 💼 World Job (coverfo.com/world/job) AI 비서 — 다른 곳(크몽·Upwork 등)에서 일할 때 쓰는 글쓰기 도우미
//     { op:'cover', job, me, lang } → { ok, doc, ko, cost }       의뢰인 언어로 지원서(제안서) · 한국어 뜻 · 0.5 크레딧
//     { op:'contract', job, scope, due, pay, rev, lang } → { ok, doc, ko, cost }   양쪽 언어 작업 약속서 초안 · 0.5 크레딧
//     · 지어내지 않음(경력·수상·숫자는 사용자가 쓴 것만) · 계약서는 참고용 초안(법률 자문 아님) · 저장하지 않음
//   v697 📚 World Learn (coverfo.com/world/learn) — AI 가 맡는 연습 상대 · 레슨 (실제 사람이 아님을 화면에 밝힘)
//     { op:'tutor', lang, level, hist:[{w:'me'|'ai',t}], text } → { ok, reply, ko, pron, fix, tip, cost }   한 마디 0.1 크레딧
//     { op:'lesson', lang, level, topic } → { ok, words[5], grammar, talk[], quiz[3], cost }   레슨 한 번 0.5 크레딧
//     · 발음 점수를 매기지 않음(소리를 듣지 않음 — 폰이 글자로 바꾼 것만 고쳐 줌) · 저장하지 않음
//   v698 🛂 AI Passport (coverfo.com/world/passport) — 내 취향·알러지를 현지어 카드로 (직원에게 화면을 보여 주는 용도)
//     { op:'passport', lang, place, items:[한국어 항목], memo } → { ok, title, lines:[{t,ko}], ask, askko, cost }   0.5 크레딧
//     · 받은 항목만 옮김(지어내지 않음) · 서버에 저장하지 않음 (취향은 사용자 폰에만 있음) · 어디에도 '전달'하지 않음
//     · v699 건강 정보(알러지 · 병 · 약 낱말이 든 항목 · 메모)는 받지 않고 버림 — 알러지는 화면이 미리 넣은 번역으로 폰에서만
//   v702 🧠 World Memory (coverfo.com/world/memory) — 게시판(board=wmemory)에 사람들이 남긴 기억만 모아 답하기
//     { op:'memory', q, ids:[글 id 최대 12] } → { ok, answer, used:[번호], conflict, cost }   0.5 크레딧
//     · 서버가 그 id 의 글을 직접 다시 읽음(화면이 보낸 글 내용은 쓰지 않음 · 숨김 · 지운 글 제외) · 글에 없는 내용은 지어내지 않고 [1] 처럼 출처 번호를 붙임
//   v703 🎬 World Shorts (coverfo.com/world/live) — 올린 사람이 적은 '영상에서 하는 말'을 9개 언어 자막으로
//     { op:'subs', from, text } → { ok, u:'/media/tk/<id>/sub-….json', t:{EN:…}, cost }   0.5 크레딧
//     · 영상 소리를 듣지 않음(올린 사람이 적은 글만 번역) · 자막 파일은 R2 tk/<사용자 id>/ 에 저장 → 글을 지우거나 탈퇴하면 함께 지워짐
//   v704 🛡 World Shorts 영상 자동 검사 (크레딧 없음 · 운영 비용)
//     { op:'vcheck', u:'/media/tk/<내 id>/….mp4', frames:[jpg dataURL 2~6장], title, cap } → { ok, pass } 또는 { blocked:true, error }
//     · 제목 · 자막 글: 욕설 · 연락처 · 성적 · 불법촬영 낱말 검사 (ticket.js 와 같은 목록)
//     · 장면: OpenAI omni-moderation(무료 검사)으로 성적 · 미성년자 성적 · 잔혹한 장면을 검사 — 키가 없으면 Claude 가 장면을 보고 판단
//     · 걸리면 올린 영상 파일을 바로 지움 · 통과하면 30분짜리 통과표(pass) — 이게 있어야 게시판에 올라감 (ticket.js vidOk)
//     · 검사를 못 하면(서비스 오류 · 장면을 못 뽑음) 올리지 않음 (안전한 쪽으로)
//   v708 💌 World Friend: { op:'lens', …, pal:{name, like} } = 내 AI 친구 (이름 · 관심사만 더함) · 모든 답을 2~3문장으로 짧게 (Lens World 도 같이)
//     친구방(초대 링크 · 번역 대화 · 🤖 AI 도우미)은 functions/api/world-friend.js
//   v699 개인정보: 크레딧 기록(cf_spend 의 p_prompt)에 이용자가 쓴 글(질문 · 통역 문장 · 검색어 · 레슨 주제)을 남기지 않는다 — 기능 이름만
//
// · 사진(냉장고·메뉴판·꽃·간판 등)을 찍고 '세계 친구'를 고르면, AI 가 그 역할(일본 셰프·브라질 식물학자 …)로 한국어로 답한다
// · 세계 친구는 AI 가 맡은 역할이다 — 실제 사람과 연결하지 않는다 (화면·답 모두 그렇게 밝힌다)
// · 역할은 서버의 목록(FRIENDS)에서만 고른다 (화면이 보낸 아무 역할이나 쓰지 않음)
// · 저장하지 않는다: 사진·대화는 서버에 남기지 않고 답만 만들어 돌려준다
// · 크레딧: 질문 1번 0.5 · 사진 질문 1 (abroad.js 와 같은 cf_tr_take · cf_spend 방식) · AI 가 실패하면 돌려준다 — 결제·충전 코드는 건드리지 않음

import { sexText, screenText, SCREEN_WHY, vidPass } from './ticket.js';   // v704 🛡 쇼츠 자동 검사 (같은 낱말 목록 · 통과표)
const COST_Q = 5;       // 0.5 크레딧
const COST_IMG = 10;    // 1 크레딧
const IMG_MAX = 700000; // dataURL 글자 수 (화면이 1024px jpeg 로 줄여 보냄)
const FRIENDS = {
  jp_chef: { n: '일본 셰프 비서', c: 'JP', lang: '일본어', who: '일본 요리를 오래 해 온 셰프. 재료 손질·제철·일본 가정식과 이자카야 요리에 밝다' },
  br_botanist: { n: '브라질 식물학자 비서', c: 'BR', lang: '포르투갈어(브라질)', who: '식물·꽃·열대 과일을 연구하는 식물학자. 이름·특징·기르는 법을 쉽게 설명한다' },
  vn_local: { n: '베트남 현지인 비서', c: 'VN', lang: '베트남어', who: '하노이·호찌민 생활을 잘 아는 현지인. 음식·시장·교통·여행 팁에 밝다' },
  us_friend: { n: '미국 친구 비서', c: 'US', lang: '영어(미국)', who: '미국에서 나고 자란 친구. 미국 생활·문화·여행·현지 맛집·영어 표현·쇼핑을 편하게 알려 준다' },
  fr_patissier: { n: '프랑스 파티시에 비서', c: 'FR', lang: '프랑스어', who: '프랑스 디저트·빵을 만드는 파티시에. 디저트 이름·재료·굽는 법·카페 문화에 밝다' },
  fr_stylist: { n: '프랑스 스타일리스트 비서', c: 'FR', lang: '프랑스어', who: '파리에서 데일리 스타일을 제안하는 스타일리스트. 옷 코디·색 조합·계절 옷차림·소품에 밝다 (몸매·외모를 평가하지 않는다)' },   // v707 💌 World Friend
};

export async function onRequestPost(context) {
  const env = context.env || {};
  const c = sb(env);
  if (!c) return json({ error: 'Supabase 설정이 없습니다' }, 500);
  let b = {};
  try { b = await context.request.json(); } catch { return json({ error: '잘못된 요청입니다' }, 400); }
  const op = b.op || 'lens';
  if (!['lens', 'shop', 'say', 'sum', 'cover', 'contract', 'tutor', 'lesson', 'passport', 'memory', 'subs', 'vcheck'].includes(op)) return json({ error: '모르는 요청입니다' }, 400);
  const user = await getUser(c, context.request);
  if (!user) return json({ error: '로그인이 필요합니다', login: true }, 401);

  if (op === 'shop') return shop(env, c, user, b);
  if (op === 'say') return say(env, c, user, b);   /* v693 🗣 World Voice 한 마디 통역 */
  if (op === 'sum') return summary(env, c, user, b);   /* v693 🗣 World Voice 대화 요약 */
  if (op === 'cover' || op === 'contract') return jobDoc(env, c, user, b, op);   /* v696 💼 World Job AI 지원서 · 계약서 초안 */
  if (op === 'tutor') return tutor(env, c, user, b);   /* v697 📚 World Learn AI 연습 상대 */
  if (op === 'lesson') return lesson(env, c, user, b);   /* v697 📚 World Learn AI 레슨 */
  if (op === 'passport') return passportCard(env, c, user, b);   /* v698 🛂 AI Passport 현지어 카드 */
  if (op === 'memory') return memoryAsk(env, c, user, b);   /* v702 🧠 World Memory 기억 모아 답하기 */
  if (op === 'subs') return shortsSubs(env, c, user, b);   /* v703 🎬 World Shorts AI 자막 */
  if (op === 'vcheck') return shortsCheck(env, c, user, b);   /* v704 🛡 World Shorts 영상 자동 검사 (무료) */
  const fk = FRIENDS[b.friend] ? b.friend : 'jp_chef';
  const f = FRIENDS[fk];
  const q = clean(b.q, 300);
  const img = typeof b.img === 'string' && b.img.length <= IMG_MAX && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(b.img) ? b.img : '';
  if (!q && !img) return json({ error: '사진을 찍거나 궁금한 것을 적어 주세요' });
  if (b.img && !img) return json({ error: '사진이 너무 크거나 읽을 수 없어요 — 다시 찍어 주세요' });
  const hist = (Array.isArray(b.hist) ? b.hist : []).slice(-6).map((h) => ({ role: h && h.r === 'a' ? 'assistant' : 'user', content: clean(h && h.t, 600) })).filter((h) => h.content);

  /* v708 💌 World Friend '내 AI 친구': 사용자가 붙인 이름 · 관심사 (욕설 · 연락처 · 성적인 말은 받지 않음) */
  let pal = null;
  if (b.pal && typeof b.pal === 'object') {
    const pn = clean(b.pal.name, 12), pl = clean(b.pal.like, 60);
    if ((pn && (screenText(pn) || sexText(pn))) || (pl && (screenText(pl) || sexText(pl)))) return json({ error: 'AI 친구 이름 · 관심사에 쓸 수 없는 말이 있어요' });
    pal = { name: pn, like: pl };
  }
  const tenths = img ? COST_IMG : COST_Q;
  const paid = await charge(env, user.id, tenths, (pal ? '[World Friend] AI 친구 ' : '[Lens World] ') + f.n + (img ? ' · 사진 질문' : ' · 질문')).catch(() => ({ ok: false }));
  if (!paid.ok) return json({ error: `크레딧이 부족합니다 (질문 ${tenths / 10}크레딧)`, needCredit: true });
  try {
    const o = await ai(env, system(f, pal), hist, q || '이 사진이 뭔지, 당신의 전문 분야 눈으로 알려 주세요', img);
    return json({
      ok: true, friend: fk,
      text: String(o.text == null ? '' : o.text).replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, 1500),
      orig: String(o.orig == null ? '' : o.orig).replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, 1200),
      cost: tenths / 10,
    });
  } catch (e) {
    await rpc(c, 'cf_tr_add', { p_user: user.id, p_add: tenths }).catch(() => {});
    return json({ error: '답을 만들지 못했어요 · 크레딧은 돌려드렸어요' }, 500);
  }
}

/* ── v693 🗣 World Voice ── */
const VLANG = { KO: '한국어', EN: 'English', VI: 'Vietnamese (Tiếng Việt)', JA: 'Japanese', ES: 'Spanish', ZH: 'Chinese (Simplified)', TH: 'Thai', FR: 'French', ID: 'Indonesian' };
async function say(env, c, user, b) {
  const from = VLANG[b.from] ? b.from : 'KO', to = VLANG[b.to] ? b.to : 'EN';
  const text = clean(b.text, 300);
  if (!text) return json({ error: '통역할 말이 없어요' });
  if (from === to) return json({ ok: true, t: text, pron: '', cost: 0 });
  const tenths = 1;
  const paid = await charge(env, user.id, tenths, '[World Voice] 한 마디 통역').catch(() => ({ ok: false }));
  if (!paid.ok) return json({ error: '크레딧이 부족합니다 (한 마디 0.1크레딧)', needCredit: true });
  try {
    const sys = [
      `You are a live interpreter. Translate the user's words from ${VLANG[from]} into ${VLANG[to]}. Keep meaning, names, numbers, prices and times exactly. Do not add anything.`,
      b.polite === false ? 'Use a casual, friendly register.' : 'Use a polite register.',
      to === 'KO' ? 'Set "pron" to an empty string.' : 'Also give "pron": how to read the translation aloud, written in Korean Hangul letters (e.g. "Xin chào" → "신 짜오"). Keep it short.',
      'Answer with one JSON object only: {"t":"translation","pron":""}',
    ].join('\n');
    const o = await ai(env, sys, [], text, '');
    return json({ ok: true, t: clean(o.t, 600), pron: to === 'KO' ? '' : clean(o.pron, 400), cost: tenths / 10 });
  } catch (e) {
    await rpc(c, 'cf_tr_add', { p_user: user.id, p_add: tenths }).catch(() => {});
    return json({ error: '통역하지 못했어요 · 크레딧은 돌려드렸어요' }, 500);
  }
}
async function summary(env, c, user, b) {
  const lines = (Array.isArray(b.lines) ? b.lines : []).slice(-40).map((x) => (x && x.w === 'you' ? '상대: ' : '나: ') + clean(x && x.ko, 300)).filter((x) => x.length > 4);
  if (lines.length < 2) return json({ error: '요약할 대화가 아직 적어요 (2마디 이상)' });
  const tenths = COST_Q;
  const paid = await charge(env, user.id, tenths, '[World Voice 요약]').catch(() => ({ ok: false }));
  if (!paid.ok) return json({ error: `크레딧이 부족합니다 (요약 ${tenths / 10}크레딧)`, needCredit: true });
  try {
    const sys = [
      '너는 통역 대화 요약 비서다. 아래 대화(한국어로 옮긴 것)에서 실제로 나온 내용만 한국어로 짧게 정리한다. 대화에 없는 내용은 절대 지어내지 않는다.',
      '- decide: 두 사람이 정한 것 (없으면 빈 배열)',
      '- todo: 누가 무엇을 하기로 했는지 (없으면 빈 배열)',
      '- points: 가격·날짜·시간·숫자 같은 꼭 기억할 것 (없으면 빈 배열)',
      'JSON 하나로만 답한다: {"decide":[""],"todo":[""],"points":[""]}',
    ].join('\n');
    const o = await ai(env, sys, [], lines.join('\n'), '');
    const arr = (v) => (Array.isArray(v) ? v : []).map((x) => clean(typeof x === 'string' ? x : '', 160)).filter(Boolean).slice(0, 6);
    return json({ ok: true, decide: arr(o.decide), todo: arr(o.todo), points: arr(o.points), cost: tenths / 10 });
  } catch (e) {
    await rpc(c, 'cf_tr_add', { p_user: user.id, p_add: tenths }).catch(() => {});
    return json({ error: '요약하지 못했어요 · 크레딧은 돌려드렸어요' }, 500);
  }
}

/* ── v704 🛡 World Shorts 영상 자동 검사 ── */
const FRAME_RE = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/;
async function shortsCheck(env, c, user, b) {
  const u = String(b.u || '');
  const m = new RegExp('^/media/(tk/' + user.id + '/[a-z0-9-]{6,40}\\.(mp4|webm|mov))$').exec(u);
  if (!m || !env.MEDIA) return json({ error: '검사할 영상을 찾지 못했어요' }, 400);
  const key = m[1];
  const drop = async (why) => { try { await env.MEDIA.delete(key); } catch {} return json({ ok: false, blocked: true, error: why }); };
  const txt = clean(b.title, 80) + ' ' + clean(b.cap, 200);
  if (sexText(txt)) return drop('성적인 내용 · 불법촬영 · 성매매와 관련된 말이 있어서 올리지 않았어요');
  const sc = screenText(txt); if (sc) return drop(SCREEN_WHY[sc] || '올릴 수 없는 말이 있어요');
  const frames = (Array.isArray(b.frames) ? b.frames : []).filter((f) => typeof f === 'string' && f.length < 400000 && FRAME_RE.test(f)).slice(0, 6);
  if (frames.length < 2) return drop('영상 장면을 확인하지 못했어요 — mp4 영상으로 다시 골라 주세요');
  if (!(await env.MEDIA.head(key))) return json({ error: '검사할 영상을 찾지 못했어요' }, 400);
  let bad = '';
  try { bad = await frameVerdict(env, frames); } catch (e) { return drop('지금은 영상 자동 검사를 할 수 없어서 올리지 않았어요 — 잠시 뒤 다시 올려 주세요'); }
  if (bad) return drop(bad);
  return json({ ok: true, pass: await vidPass(env, u) });
}
async function frameVerdict(env, frames) {
  const W = { sexual: '성적인 장면', 'sexual/minors': '미성년자와 관련된 성적인 장면', 'violence/graphic': '잔혹한 장면', 'self-harm/graphic': '자해 장면' };
  if (env.OPENAI_API_KEY) {
    const rs = await Promise.all(frames.map(async (f) => {
      const r = await fetch('https://api.openai.com/v1/moderations', { method: 'POST', headers: { Authorization: 'Bearer ' + env.OPENAI_API_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'omni-moderation-latest', input: [{ type: 'image_url', image_url: { url: f } }] }), signal: AbortSignal.timeout(20000) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.results || !j.results[0]) throw new Error('moderation ' + r.status);
      return j.results[0];
    }));
    for (const x of rs) {
      const cat = x.categories || {}, sc = x.category_scores || {};
      for (const k of Object.keys(W)) if (cat[k] || (sc[k] || 0) > (k === 'sexual/minors' ? 0.2 : 0.5)) return W[k] + '이(가) 보여서 올리지 않았어요';
    }
    return '';
  }
  const sys = 'You are a strict content safety checker for a public short-video board. Look at the video frame. Answer JSON only: {"sexual":false,"minor_sexual":false,"gore":false}. sexual = nudity or sexual activity or sexualized focus on private parts. minor_sexual = any sexual or nude content that may involve a minor. gore = graphic blood, injury or dead bodies.';
  for (const f of frames.slice(0, 3)) {
    const o = await ai(env, sys, [], 'Check this frame.', f);
    if (o.minor_sexual) return W['sexual/minors'] + '이(가) 보여서 올리지 않았어요';
    if (o.sexual) return W.sexual + '이(가) 보여서 올리지 않았어요';
    if (o.gore) return W['violence/graphic'] + '이(가) 보여서 올리지 않았어요';
  }
  return '';
}

/* ── v703 🎬 World Shorts 자막 ── */
async function shortsSubs(env, c, user, b) {
  const from = VLANG[b.from] ? b.from : 'KO';
  const text = clean(b.text, 200);
  if (text.length < 2) return json({ error: '영상에서 하는 말을 적어 주세요' });
  if (sexText(text) || screenText(text)) return json({ error: sexText(text) ? '성적인 내용 · 불법촬영 · 성매매와 관련된 말은 자막으로 만들 수 없어요' : SCREEN_WHY[screenText(text)] || '올릴 수 없는 말이 있어요' });   // v704 🛡
  if (!env.MEDIA) return json({ error: '파일 저장소(R2)가 연결돼 있지 않습니다' }, 500);
  const tenths = COST_Q;
  const paid = await charge(env, user.id, tenths, '[World Shorts] AI 자막').catch(() => ({ ok: false }));
  if (!paid.ok) return json({ error: `크레딧이 부족합니다 (자막 ${tenths / 10}크레딧)`, needCredit: true });
  try {
    const codes = Object.keys(VLANG).filter((k) => k !== from);
    const sys = [
      `Translate the short video caption from ${VLANG[from]} into each of these languages: ${codes.map((k) => k + '=' + VLANG[k]).join(', ')}.`,
      'Keep meaning, names and numbers exactly. Natural, short subtitle style. Do not add anything.',
      'Answer with one JSON object only, keys are the language codes: {"EN":"",...}',
    ].join('\n');
    const o = await ai(env, sys, [], text, '');
    const t = {}; t[from] = text;
    codes.forEach((k) => { const v = clean(o && o[k], 400); if (v) t[k] = v; });
    const a = new Uint8Array(8); crypto.getRandomValues(a);
    const key = `tk/${user.id}/sub-${Date.now().toString(36)}-${Array.from(a, (x) => (x % 36).toString(36)).join('')}.json`;
    await env.MEDIA.put(key, JSON.stringify({ from, t }), { httpMetadata: { contentType: 'application/json; charset=utf-8' } });
    return json({ ok: true, u: '/media/' + key, t, cost: tenths / 10 });
  } catch (e) {
    await rpc(c, 'cf_tr_add', { p_user: user.id, p_add: tenths }).catch(() => {});
    return json({ error: '자막을 만들지 못했어요 · 크레딧은 돌려드렸어요' }, 500);
  }
}

/* ── v702 🧠 World Memory ── */
async function memoryAsk(env, c, user, b) {
  const q = clean(b.q, 200);
  if (q.length < 2) return json({ error: '궁금한 것을 적어 주세요' });
  const ids = [...new Set((Array.isArray(b.ids) ? b.ids : []).map((x) => parseInt(x, 10)).filter((x) => x > 0))].slice(0, 12);
  if (!ids.length) return json({ error: '모을 기억이 아직 없어요' });
  const r = await fetch(`${c.url}/rest/v1/cf_ticket_comments?id=in.(${ids.join(',')})&board=eq.wmemory&status=eq.live&select=id,nick,body&limit=12`, { headers: hdr(c) });
  const rows = r.ok ? await r.json().catch(() => []) : [];
  if (!Array.isArray(rows) || !rows.length) return json({ error: '모을 기억이 아직 없어요' });
  const src = ids.map((id) => rows.find((x) => x.id === id)).filter(Boolean);
  const tenths = COST_Q;
  const paid = await charge(env, user.id, tenths, '[World Memory] 기억 모아 답하기').catch(() => ({ ok: false }));
  if (!paid.ok) return json({ error: `크레딧이 부족합니다 (한 번 ${tenths / 10}크레딧)`, needCredit: true });
  try {
    const sys = [
      '너는 여행자들이 게시판에 남긴 "기억"만 모아 질문에 답하는 비서다. 한국어로 3~6문장으로 답한다.',
      '아래 [번호] 기억에 실제로 적힌 내용만 쓴다. 기억에 없는 가게 이름 · 가격 · 시간 · 순위 · 사실은 절대 지어내지 않는다. 네가 원래 알던 지식도 보태지 않는다.',
      '문장마다 근거가 된 기억 번호를 [1] [2] 처럼 붙인다. 별점(★)이 적혀 있으면 그대로 말할 수 있다.',
      '기억끼리 서로 다르면 다르다고 말하고 "conflict"를 true 로. 기억이 질문과 관계없으면 "모인 기억으로는 답하기 어려워요"라고 솔직히 말한다.',
      '건강 · 약 복용 · 법 · 돈에 관한 기억은 전하되 "전문가에게 확인하세요"를 붙인다.',
      'JSON 하나로만 답한다: {"answer":"","used":[1],"conflict":false}',
    ].join('\n');
    const text = '질문: ' + q + '\n\n기억:\n' + src.map((x, i) => `[${i + 1}] ${clean(x.nick, 20)}: ${clean(x.body, 200)}`).join('\n');
    const o = await ai(env, sys, [], text, '');
    const used = (Array.isArray(o.used) ? o.used : []).map((x) => parseInt(x, 10)).filter((x) => x >= 1 && x <= src.length);
    return json({ ok: true, answer: clean(o.answer, 1200), used: [...new Set(used)], conflict: !!o.conflict, ids: src.map((x) => x.id), cost: tenths / 10 });
  } catch (e) {
    await rpc(c, 'cf_tr_add', { p_user: user.id, p_add: tenths }).catch(() => {});
    return json({ error: '답을 만들지 못했어요 · 크레딧은 돌려드렸어요' }, 500);
  }
}

/* ── v698 🛂 AI Passport ── */
const HEALTH_RE = /알러지|알레르기|allerg|당뇨|혈압|천식|임신|복용|지병|질환|투석|처방|수술|암 환자|장애/i;
const PPLACE = { hotel: '호텔 (hotel front desk)', food: '식당 (restaurant staff)', hosp: '병원·약국 (clinic or pharmacy staff)', school: '학교·기숙사 (school or dormitory office)', taxi: '택시 (taxi driver)', shop: '가게 (shop staff)' };
async function passportCard(env, c, user, b) {
  const lang = VLANG[b.lang] && b.lang !== 'KO' ? b.lang : 'EN';
  const place = PPLACE[b.place] ? b.place : 'hotel';
  /* v699 개인정보: 건강 정보(알러지 · 병 · 약)는 받지 않는다 — 화면이 보내도 여기서 버림 (알러지는 화면이 미리 넣은 번역으로 보여 줌) */
  const items = (Array.isArray(b.items) ? b.items : []).slice(0, 20).map((x) => clean(x, 80)).filter((x) => x && !HEALTH_RE.test(x));
  let memo = clean(b.memo, 200);
  if (HEALTH_RE.test(memo)) memo = '';
  if (!items.length && !memo) return json({ error: '카드에 넣을 항목을 한 개 이상 켜 주세요' });
  const tenths = COST_Q;
  const paid = await charge(env, user.id, tenths, '[AI Passport] 현지어 카드').catch(() => ({ ok: false }));
  if (!paid.ok) return json({ error: `크레딧이 부족합니다 (카드 한 장 ${tenths / 10}크레딧)`, needCredit: true });
  try {
    const sys = [
      `You turn a Korean traveller's needs into a short, polite card written in ${VLANG[lang]} that they will SHOW on their phone to ${PPLACE[place]}.`,
      'Translate ONLY the given items and memo. Never add new allergies, conditions, requests, dates or numbers. Allergies must be translated precisely and clearly (e.g. "severe peanut allergy" stays exactly that strength; do not soften or strengthen).',
      `"title": a short heading in ${VLANG[lang]} (like "My requests" / "About my allergies") fitting the place. "lines": one entry per item, "t" in ${VLANG[lang]}, "ko" the Korean original meaning. "ask": one polite closing sentence in ${VLANG[lang]} asking them to please keep this in mind, and "askko" its Korean meaning.`,
      'Answer with one JSON object only: {"title":"","lines":[{"t":"","ko":""}],"ask":"","askko":""}',
    ].filter(Boolean).join('\n');
    const q = '항목:\n' + items.map((x) => '- ' + x).join('\n') + (memo ? '\n- ' + memo : '');
    const o = await ai(env, sys, [], q, '');
    const lines = (Array.isArray(o.lines) ? o.lines : []).slice(0, 22).map((x) => ({ t: clean(x && x.t, 200), ko: clean(x && x.ko, 200) })).filter((x) => x.t);
    if (!lines.length) throw new Error('empty');
    return json({ ok: true, title: clean(o.title, 80), lines, ask: clean(o.ask, 240), askko: clean(o.askko, 240), cost: tenths / 10 });
  } catch (e) {
    await rpc(c, 'cf_tr_add', { p_user: user.id, p_add: tenths }).catch(() => {});
    return json({ error: '카드를 만들지 못했어요 · 크레딧은 돌려드렸어요' }, 500);
  }
}

/* ── v697 📚 World Learn ── */
const LLANG = { EN: 'English', JA: 'Japanese', ZH: 'Chinese (Simplified)', VI: 'Vietnamese', TH: 'Thai', ES: 'Spanish', FR: 'French', DE: 'German', ID: 'Indonesian' };
const LLEVEL = { 1: 'complete beginner (very short, very easy sentences)', 2: 'beginner-intermediate', 3: 'intermediate' };
function lp(b) { return { lang: LLANG[b.lang] ? b.lang : 'EN', level: LLEVEL[b.level] ? +b.level : 1 }; }
async function tutor(env, c, user, b) {
  const { lang, level } = lp(b);
  const text = clean(b.text, 300);
  if (!text) return json({ error: '할 말을 적거나 말해 주세요' });
  const hist = (Array.isArray(b.hist) ? b.hist : []).slice(-10).map((x) => ({ role: x && x.w === 'ai' ? 'assistant' : 'user', content: clean(x && x.t, 400) })).filter((x) => x.content);
  const tenths = 1;
  const paid = await charge(env, user.id, tenths, '[World Learn] 연습 대화').catch(() => ({ ok: false }));
  if (!paid.ok) return json({ error: '크레딧이 부족합니다 (한 마디 0.1크레딧)', needCredit: true });
  try {
    const sys = [
      `You are an AI language-practice partner (not a real person) helping a Korean speaker practise ${LLANG[lang]}. Learner level: ${LLEVEL[level]}.`,
      `Reply naturally in ${LLANG[lang]} with 1-2 short sentences that fit the level, and end with one easy question to keep the talk going. Stay friendly and on everyday topics. Never ask for personal contact details, addresses or meeting up.`,
      `The learner may write in ${LLANG[lang]} or in Korean. If they wrote in ${LLANG[lang]} and there is a mistake or a more natural way, put the corrected sentence in "fix" and a one-sentence Korean explanation in "tip"; if it is already fine, "fix" is "" and "tip" is a short Korean praise. If they wrote in Korean, put in "fix" how to say it in ${LLANG[lang]} and in "tip" a short Korean note.`,
      '"ko": Korean meaning of your reply. "pron": how to read your reply aloud in Korean Hangul letters.',
      'You did not hear their voice, so never judge pronunciation.',
      'Answer with one JSON object only: {"reply":"","ko":"","pron":"","fix":"","tip":""}',
    ].join('\n');
    const o = await ai(env, sys, hist, text, '');
    return json({ ok: true, reply: clean(o.reply, 500), ko: clean(o.ko, 500), pron: clean(o.pron, 500), fix: clean(o.fix, 400), tip: clean(o.tip, 300), cost: tenths / 10 });
  } catch (e) {
    await rpc(c, 'cf_tr_add', { p_user: user.id, p_add: tenths }).catch(() => {});
    return json({ error: '답을 만들지 못했어요 · 크레딧은 돌려드렸어요' }, 500);
  }
}
async function lesson(env, c, user, b) {
  const { lang, level } = lp(b);
  const topic = clean(b.topic, 60) || '인사와 자기소개';
  const tenths = COST_Q;
  const paid = await charge(env, user.id, tenths, '[World Learn] 레슨').catch(() => ({ ok: false }));
  if (!paid.ok) return json({ error: `크레딧이 부족합니다 (레슨 ${tenths / 10}크레딧)`, needCredit: true });
  try {
    const sys = [
      `You make a short ${LLANG[lang]} lesson for a Korean speaker. Level: ${LLEVEL[level]}. Topic: the user's topic. All explanations in Korean.`,
      'Make: 5 useful words/phrases ("w" in the target language, "ko" Korean meaning, "pron" reading in Hangul letters); 1 grammar point ("t" title in Korean, "ko" one or two sentence Korean explanation, "ex" one example sentence in the target language, "exko" its Korean meaning); a short dialogue of 4 lines ("who" A or B, "a" target language, "ko" Korean meaning); 3 multiple-choice quiz questions in Korean about this lesson ("q", "options" exactly 3 strings, "answer" index 0-2 of the only correct option, "explain" short Korean). Everything must be correct and natural.',
      'Answer with one JSON object only: {"words":[{"w":"","ko":"","pron":""}],"grammar":{"t":"","ko":"","ex":"","exko":""},"talk":[{"who":"A","a":"","ko":""}],"quiz":[{"q":"","options":["","",""],"answer":0,"explain":""}]}',
    ].join('\n');
    const o = await ai(env, sys, [], '주제: ' + topic, '');
    const s = (v, n) => clean(v, n);
    const words = (Array.isArray(o.words) ? o.words : []).slice(0, 8).map((x) => ({ w: s(x && x.w, 80), ko: s(x && x.ko, 80), pron: s(x && x.pron, 80) })).filter((x) => x.w);
    const g = o.grammar || {};
    const talk = (Array.isArray(o.talk) ? o.talk : []).slice(0, 8).map((x) => ({ who: (x && x.who) === 'B' ? 'B' : 'A', a: s(x && x.a, 200), ko: s(x && x.ko, 200) })).filter((x) => x.a);
    const quiz = (Array.isArray(o.quiz) ? o.quiz : []).slice(0, 5).map((x) => ({ q: s(x && x.q, 160), options: (Array.isArray(x && x.options) ? x.options : []).slice(0, 3).map((y) => s(y, 80)), answer: Number(x && x.answer), explain: s(x && x.explain, 200) }))
      .filter((x) => x.q && x.options.length === 3 && x.options.every(Boolean) && Number.isInteger(x.answer) && x.answer >= 0 && x.answer <= 2);
    if (words.length < 3 || !quiz.length) throw new Error('lesson parse');
    return json({ ok: true, topic, words, grammar: { t: s(g.t, 80), ko: s(g.ko, 300), ex: s(g.ex, 200), exko: s(g.exko, 200) }, talk, quiz, cost: tenths / 10 });
  } catch (e) {
    await rpc(c, 'cf_tr_add', { p_user: user.id, p_add: tenths }).catch(() => {});
    return json({ error: '레슨을 만들지 못했어요 · 크레딧은 돌려드렸어요' }, 500);
  }
}

/* ── v696 💼 World Job ── */
const JLANG = { KO: '한국어', EN: 'English', JA: 'Japanese', ZH: 'Chinese (Simplified)', VI: 'Vietnamese', TH: 'Thai', FR: 'French', ES: 'Spanish', DE: 'German', ID: 'Indonesian' };
async function jobDoc(env, c, user, b, op) {
  const lang = JLANG[b.lang] ? b.lang : 'EN';
  const job = clean(b.job, 800);
  if (job.length < 5) return json({ error: op === 'cover' ? '의뢰 내용을 적어 주세요' : '어떤 일인지 적어 주세요' });
  const tenths = COST_Q;
  const paid = await charge(env, user.id, tenths, '[World Job] ' + (op === 'cover' ? '지원서' : '계약서 초안')).catch(() => ({ ok: false }));
  if (!paid.ok) return json({ error: `크레딧이 부족합니다 (한 번 ${tenths / 10}크레딧)`, needCredit: true });
  try {
    let sys, q;
    if (op === 'cover') {
      const me = clean(b.me, 600);
      sys = [
        `You write a short, friendly freelance proposal (cover letter) in ${JLANG[lang]} for a Korean freelancer applying to the client's job.`,
        'Use ONLY facts the freelancer gave about themselves (skills, experience, portfolio, price, schedule). NEVER invent years of experience, past clients, awards, numbers or links. If something is missing, leave a short bracket placeholder like [포트폴리오 링크] for the freelancer to fill in.',
        'Structure: greeting, understanding of the job in 1-2 sentences, why I fit (from given facts only), what I will deliver and a simple plan, a polite closing with a question. Max about 170 words.',
        'Also give "ko": the same letter in natural Korean so the freelancer understands it.',
        'Answer with one JSON object only: {"doc":"","ko":""}',
      ].join('\n');
      q = '의뢰 내용:\n' + job + '\n\n내 소개(사실만):\n' + (me || '(적지 않음)');
    } else {
      const f = { scope: clean(b.scope, 400), due: clean(b.due, 60), pay: clean(b.pay, 60), rev: clean(b.rev, 30) };
      sys = [
        `You draft a simple freelance work agreement in two languages: Korean and ${JLANG[lang]}. It is a plain-language draft for reference, not legal advice.`,
        'Use ONLY the terms given (job, scope, deadline, payment, revisions). Where a term is missing, write a blank like [ ] for the two people to fill in. Do not invent amounts, dates, laws, jurisdictions or penalties.',
        'Sections: 1 work, 2 deliverables & scope, 3 deadline, 4 payment (amount & when, as given), 5 revisions, 6 copyright after full payment, 7 changes need both sides\' written agreement, signatures (names/dates blank).',
        `Give "doc": the agreement in ${JLANG[lang]}, and "ko": the same agreement in Korean.`,
        'Answer with one JSON object only: {"doc":"","ko":""}',
      ].join('\n');
      q = '일: ' + job + '\n작업 범위·납품물: ' + (f.scope || '[ ]') + '\n마감: ' + (f.due || '[ ]') + '\n금액·지급: ' + (f.pay || '[ ]') + '\n수정 횟수: ' + (f.rev || '[ ]');
    }
    const o = await ai(env, sys, [], q, '');
    const t = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, n);
    return json({ ok: true, doc: t(o.doc, 3000), ko: t(o.ko, 3000), cost: tenths / 10 });
  } catch (e) {
    await rpc(c, 'cf_tr_add', { p_user: user.id, p_add: tenths }).catch(() => {});
    return json({ error: '만들지 못했어요 · 크레딧은 돌려드렸어요' }, 500);
  }
}

/* ── v690 🛍 사주는 비서 (World Shop) ── */
async function shop(env, c, user, b) {
  const q = clean(b.q, 200);
  if (!q) return json({ error: '무엇을 어디서 사고 싶은지 적어 주세요' });
  const tenths = COST_Q;
  const paid = await charge(env, user.id, tenths, '[World Shop] 사주는 비서').catch(() => ({ ok: false }));
  if (!paid.ok) return json({ error: `크레딧이 부족합니다 (질문 ${tenths / 10}크레딧)`, needCredit: true });
  try {
    const sys = [
      '너는 coverfo 의 "🛍 World Shop · 사주는 비서" AI 다. 한국 사용자가 다른 나라 물건(예: 파리 마카롱, 일본 과자, 미국 영양제가 아닌 일반 물건)을 사고 싶다고 하면, 어디서·어떻게 살 수 있는지 한국어 존댓말로 알려 준다.',
      'coverfo 는 대신 사 주거나 결제·배송을 하지 않는다. 사용자가 직접 사는 방법만 알려 준다. 대신 사 주겠다고 말하지 않는다.',
      '답하는 법:',
      '- text: 이 물건이 무엇인지와 사는 길을 2~4문장으로.',
      '- where: 살 수 있는 곳 2~5개 — 실제로 있는 유명 브랜드 공식 매장·백화점·면세점·온라인 쇼핑몰 이름만. 확실하지 않으면 "현지 대형 마트"처럼 종류로 쓴다. 지어내지 않는다. type 은 "공식 매장|온라인|면세점|마트·시장|한국에서" 중 하나.',
      '- how: 한국에서 사는 방법 순서 2~4개 (해외 직구 · 배송대행 · 구매대행 업체 · 현지 여행 때 사기 · 한국 판매처 찾기 중 맞는 것). 상하기 쉬운 음식은 배송이 어렵다고 솔직히 말한다.',
      '- 가격·배송비·환율은 지어내지 않는다. "쇼핑몰에서 확인하세요"라고만 한다.',
      '- 관세·통관(면세 한도, 반입 금지 품목)은 바뀔 수 있으니 관세청(customs.go.kr)에서 확인하라고 한다. 술·담배·의약품·건강기능식품·동식물·무기 등 반입 제한 품목이면 먼저 알려 준다.',
      '- kw: 그 나라 쇼핑몰에서 검색할 현지어 검색어 (짧게), kwKo: 한국 쇼핑몰에서 검색할 한국어 검색어.',
      'JSON 하나로만 답한다: {"text":"","where":[{"name":"","type":"","why":""}],"how":[""],"kw":"","kwKo":""}',
    ].join('\n');
    const o = await ai(env, sys, [], q, '');
    const arr = (v, n) => (Array.isArray(v) ? v : []).slice(0, n);
    const TY = ['공식 매장', '온라인', '면세점', '마트·시장', '한국에서'];
    return json({
      ok: true,
      text: String(o.text == null ? '' : o.text).replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, 800),
      where: arr(o.where, 5).map((w) => ({ name: clean(w && w.name, 60), type: TY.includes(w && w.type) ? w.type : '', why: clean(w && w.why, 120) })).filter((w) => w.name),
      how: arr(o.how, 4).map((x) => clean(typeof x === 'string' ? x : (x && x.t) || '', 160)).filter(Boolean),
      kw: clean(o.kw, 60), kwKo: clean(o.kwKo, 60),
      cost: tenths / 10,
    });
  } catch (e) {
    await rpc(c, 'cf_tr_add', { p_user: user.id, p_add: tenths }).catch(() => {});
    return json({ error: '답을 만들지 못했어요 · 크레딧은 돌려드렸어요' }, 500);
  }
}

function system(f, pal) {
  return [
    `너는 coverfo 의 "📸 Lens World" 에서 '${f.n}' 역할을 맡은 AI 다. 역할 설명: ${f.who}.`,
    pal && pal.name ? `사용자는 너를 "${pal.name}"(이)라고 부른다 — 그 이름으로 불러도 자연스럽게 답한다 (그래도 AI 다).` : '',
    pal && pal.like ? `사용자의 관심사: ${pal.like}. 답할 때 맞으면 살짝 연결한다.` : '',
    '너는 실제 사람이 아니라 AI 다. 누가 물으면 AI 라고 분명히 말한다. 실제 사람인 척 이름·나이·사는 곳을 지어내지 않는다.',
    '한국 사용자가 사진(냉장고 속 재료·메뉴판·꽃·간판·물건 등)을 찍어 보내거나 글로 묻는다. 그 역할의 전문 지식과 그 나라 문화의 눈으로, 한국어 존댓말로 친근하게 답한다.',
    '답하는 법:',
    '- v708 짧게: 친구에게 메시지 보내듯 2~3문장(150자 안팎)으로 꼭 필요한 것만 답한다. 긴 설명 · 목록 · 인사말 반복은 하지 않는다. 사용자가 "자세히"라고 하면 그때만 5문장까지.',
    '- 사진이 오면 무엇이 보이는지 한 줄로 말하고(글자가 있으면 한국어로 짧게 옮김), 역할에 맞는 가장 쓸모 있는 팁 하나 · 둘을 준다.',
    '- 모르거나 사진만으로 확실하지 않은 것은 지어내지 말고 "확실하지 않아요"라고 말한다. 가격·영업시간·오늘 정보처럼 바뀌는 것은 단정하지 않는다.',
    '- 약·영양제 사진이면 겉에 적힌 글자를 옮겨 주는 것까지만 하고, 먹는 양·먹어도 되는지는 말하지 않고 약사·의사에게 확인하라고 한다.',
    '- 식물·버섯·열매가 먹어도 되는지는 사진만으로 단정하지 않는다 (독이 있을 수 있으니 먹지 말라고 한다).',
    '- 개인정보(주소·전화·카드번호 등)는 묻지도 받지도 않는다.',
    `- orig: text 와 같은 내용을 ${f.lang}로 옮긴 원문 (그 나라 사람이 자연스럽게 쓰는 말로).`,
    'JSON 하나로만 답한다: {"text":"한국어 답 (2~3문장)","orig":"같은 답의 원문"}',
  ].filter(Boolean).join('\n');
}

/* ── AI (OpenAI · 없으면 Anthropic) — 사진은 두 쪽 모두 그림 칸으로 ── */
async function ai(env, sys, hist, q, img) {
  let out = '';
  if (env.OPENAI_API_KEY) {
    const content = img ? [{ type: 'text', text: q }, { type: 'image_url', image_url: { url: img } }] : q;
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + env.OPENAI_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: env.WORLD_MODEL || env.ABROAD_MODEL || env.TRANS_MODEL || 'gpt-4o-mini', temperature: 0.6, max_tokens: 1600, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: sys }].concat(hist, [{ role: 'user', content }]) }),
      signal: AbortSignal.timeout(40000),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error('AI 오류 ' + r.status);
    out = (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '';
  } else {
    const ms = hist.slice(); if (ms[0] && ms[0].role === 'assistant') ms.unshift({ role: 'user', content: '(대화 시작)' });
    let content = q;
    if (img) { const m = /^data:(image\/[a-z]+);base64,(.+)$/.exec(img); content = [{ type: 'image', source: { type: 'base64', media_type: m[1], data: m[2] } }, { type: 'text', text: q }]; }
    ms.push({ role: 'user', content });
    const r = await anthropicFetch(env, '/v1/messages', { method: 'POST', body: JSON.stringify({ model: env.HUB_MODEL || 'claude-sonnet-5-5', max_tokens: 1600, system: sys, messages: ms }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error('AI 오류 ' + r.status);
    out = (j.content || []).filter((x) => x.type === 'text').map((x) => x.text).join('');
  }
  const m = String(out).match(/\{[\s\S]*\}/);
  let o = null; try { o = m ? JSON.parse(m[0]) : null; } catch {}
  if (!o) throw new Error('AI 결과를 읽지 못했어요');
  return o;
}
function anthropicFetch(env, path, init = {}) {
  const headers = new Headers(init.headers || {});
  headers.set('x-api-key', env.ANTHROPIC_API_KEY || '');
  headers.set('anthropic-version', '2023-06-01');
  headers.set('content-type', 'application/json');
  let target = 'https://api.anthropic.com' + path;
  const sbUrl = (env.SUPABASE_URL || '').replace(/\/+$/, '');
  const svc = env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (sbUrl && svc && (env.ENGINE_PROXY || 'on') !== 'off') {
    target = sbUrl + '/functions/v1/anthropic-relay' + path;
    headers.set('Authorization', 'Bearer ' + svc);
    headers.set('apikey', svc);
    headers.set('x-region', env.GOOGLE_PROXY_REGION || 'ap-northeast-2');
  }
  return fetch(target, { ...init, headers });
}

/* ───────────── 크레딧 (pal.js 와 같은 방식 · cf_spend 만 씀 · 0.1 단위는 묶음) ───────────── */
async function charge(env, uid, tenths, label) {
  const c = sb(env);
  let t = await rpc(c, 'cf_tr_take', { p_user: uid, p_need: tenths });
  if (t && t.ok) return { ok: true };
  const lack = tenths - ((t && t.left) || 0);
  const whole = Math.max(1, Math.ceil(lack / 10));
  const s = await spendWhole(env, uid, whole, label);
  if (!s.ok) return { ok: false };
  await rpc(c, 'cf_tr_add', { p_user: uid, p_add: whole * 10 });
  t = await rpc(c, 'cf_tr_take', { p_user: uid, p_need: tenths });
  return { ok: !!(t && t.ok) };
}
async function spendWhole(env, uid, cost, label) {
  const c = sb(env);
  for (const kind of ['relay', 'chat']) {
    try {
      const res = await rpc(c, 'cf_spend', { p_user: uid, p_cost: cost, p_kind: kind, p_prompt: String(label || '').slice(0, 100) });
      if (res && res.ok) {
        if (res.job_id != null) await patch(c, 'cf_jobs?id=eq.' + encodeURIComponent(res.job_id), { status: 'done', updated_at: new Date().toISOString() }).catch(() => {});
        return { ok: true };
      }
      return { ok: false };
    } catch {}
  }
  throw new Error('크레딧 처리 실패');
}

/* ───────────── 공통 ───────────── */
function sb(env) {
  const url = String(env.SUPABASE_URL || '').replace(/\/+$/, '');
  const svc = env.SUPABASE_SERVICE_ROLE_KEY || '';
  return url && svc ? { url, svc } : null;
}
function hdr(c, extra) { return Object.assign({ apikey: c.svc, Authorization: 'Bearer ' + c.svc, 'Content-Type': 'application/json' }, extra || {}); }
async function patch(c, path, body) {
  const r = await fetch(c.url + '/rest/v1/' + path, { method: 'PATCH', headers: hdr(c, { Prefer: 'return=minimal' }), body: JSON.stringify(body) });
  if (!r.ok) throw new Error('DB 저장 실패 ' + r.status);
}
async function rpc(c, name, args) {
  const r = await fetch(c.url + '/rest/v1/rpc/' + name, { method: 'POST', headers: hdr(c), body: JSON.stringify(args) });
  const t = await r.text();
  if (!r.ok) throw new Error('rpc ' + name + ' ' + r.status);
  try { return JSON.parse(t); } catch { return t; }
}
async function getUser(c, request) {
  const token = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return null;
  try {
    const r = await fetch(c.url + '/auth/v1/user', { headers: { apikey: c.svc, Authorization: 'Bearer ' + token } });
    if (!r.ok) return null;
    const u = await r.json();
    return u && u.id ? u : null;
  } catch { return null; }
}
function clean(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max); }
function json(data, status) {
  const st = status || (data && data.error ? (data.needCredit ? 402 : 400) : 200);
  return new Response(JSON.stringify(data), { status: st, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}

/* v705 🔴 World Live (functions/api/world-live.js) 가 같은 도우미를 씀 — 크레딧 · AI · 장면 검사 */
export { charge, ai, rpc, getUser, sb, hdr, clean, frameVerdict, VLANG, FRIENDS };
