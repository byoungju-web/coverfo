/*
 * coverfo 🪜 chat 단계 모드 (서버 전용) — v674 (2026-12-11)
 *
 * 무엇을 하나
 *   chat 글 답변(discuss)에서 "여행 코스 짜 줘", "알아봐 줘", 포도야 비서 일(선물·냉장고·날씨 + 옷 …) 같은 부탁이면
 *   AI 에게 묻기 전에 서버가 자료를 먼저 모은다 (AI 크레딧 없음):
 *     · 여행 코스: 한국관광공사(관광지·음식점·숙박·축제 — functions/api/tour.js 를 그대로 부름), 카카오 관광명소, 기상청 예보, Brave 검색 1번
 *     · 날씨 + 옷: 기상청 예보
 *     · 그 밖의 일: Brave 검색 1~2번 (chat 과 같은 검색)
 *   모은 자료를 사용자 메시지 뒤에 붙여 chat 과 같은 모델(CHAT_DISCUSS_MODEL)이 한 번만 답하게 하고,
 *   자료(장소 이름·주소·사진·좌표·기간)는 답에 'cfstep' 주석으로 붙여 화면(CfStepCard)이 지도·장소 카드로 그린다.
 *   AI 는 코스에 장소의 id 만 쓰고, 화면은 목록에 있는 id 만 그린다 → 지어낸 장소·주소·사진이 카드에 나오지 않음.
 *
 * 크레딧 (2026-12-11 결정: 원가만, 30% 수수료 감안, 이익 없음)
 *   원가 ≈ 25원 (gpt-6-luna 입력 약 14k·출력 약 3k 토큰 ≈ $0.003 + Brave 검색 최대 3번 $0.015, 1달러 1,400원으로 넉넉히)
 *   1크레딧 순수입 = 가장 싼 묶음 82.5원 × 0.7 = 57.75원 → 25 ÷ 57.75 = 0.43크레딧 (COST_CHAT_STEP, 기본 0.5로 넉넉히)
 *   v675: cf_spend 는 정수로만 차감 → chat 답 묶음 횟수로 냄: 1번 0.2 이므로 0.43 을 넘는 가장 가까운 값 = 3번 = 0.6크레딧
 *   (chat 문지기가 1번을 이미 썼으니 2번 더). 묶음이 꺼져 있으면 chat 이 이미 1크레딧을 빼므로 더 빼지 않음.
 *   답을 못 만들면 더 쓴 횟수를 돌려준다 (cf_chat_pack_undo). 결제·충전 코드는 건드리지 않음.
 *
 * 하지 않는 것
 *   · 건강·고민(병원/약 · 운동 + 건강 · 잠 · 익명 응원)과 놀이·배틀 비서는 단계 모드로 받지 않는다 (chat 대화는 서버에 저장되므로 · 12-10 결정)
 *   · 예약·결제·전화는 하지 않는다 (카드의 단추가 기존 화면으로 넘긴다)
 */
import { braveSearch, type BraveResult } from '~/lib/.server/brave';

// @ts-ignore — Pages Functions 파일(JS)을 그대로 부른다 (관광공사 지역 찾기·캐시·출처 규칙을 한 곳에서 쓰려고)
import { onRequestPost as tourApi } from '../../../functions/api/tour.js';

type Env = Record<string, any>;

/* ── 비서 (public/cf-pa-route.js 와 같은 낱말 규칙) ──
   g: 1 = chat 안에서 끝 · 2 = chat 에서 시작하고 실행은 기존 화면 · 3 = 단계 모드로 받지 않음 */
const PA: Array<[string, string, RegExp, 1 | 2 | 3]> = [
  ['money', '💰 돈 찾아주기', /(환급금|미환급|놓친\s*돈|숨은\s*돈|잠자는\s*돈|카드\s*포인트\s*(찾|조회)|안\s*쓰는\s*구독)/, 1],
  ['waiting', '⏳ 기다림 + 예약', /(웨이팅|줄\s*서|대기\s*(몇|팀|시간)|몇\s*팀)/, 2],
  ['gift', '🎁 기념일 + 선물', /(선물\s*(골라|추천|챙겨|사\s|살|뭐)|기념일\s*(챙겨|선물)|생일\s*선물|어버이날|결혼\s*기념일|집들이\s*선물)/, 1],
  ['clinic', '🩺 병원 / 약', /(아파(?!트)|아프|감기|기침|열이\s*나|열나|두통|복통|목이\s*아|병원\s*(찾아|예약|가야|알려)|약\s*(챙겨|먹을\s*시간)|진료\s*예약)/, 3],
  ['haggle', '💬 흥정 / 문의', /(흥정|깎아\s*줘|가격\s*(깎|흥정|문의)|할인\s*(받아|요청|부탁))/, 1],
  ['work', '📚 업무', /(회의\s*자료|ppt|피피티|발표\s*자료|보고서\s*(써|만들|작성)|회의록)/i, 1],
  ['fix', '🔧 차 / 집수리', /(고장|수리\s*(해|불러|기사)|누수|물이\s*새|안\s*켜져|작동\s*(안|이\s*안)|소리가\s*나|소리\s*나)/, 1],
  ['lang', '🗣 외국어', /(번역해|통역해|(영어|일본어|중국어|태국어|베트남어|외국어)로\s*(말|뭐|번역|바꿔)|뭐라고\s*해)/, 1],
  ['fridge', '🍳 냉장고 + 요리', /(냉장고|뭐\s*해\s*먹|해\s*먹을|반찬\s*(뭐|추천)|있는\s*재료로)/, 1],
  ['wear', '👕 날씨 + 옷', /(뭐\s*입|입을\s*옷|옷\s*(골라|추천)|코디\s*추천)/, 1],
  ['go', '🚌 교통 + 약속', /(약속\s*(시간|늦|장소까지)|출발\s*(시간|해야)|몇\s*시에\s*(출발|나가)|늦지\s*않게)/, 1],
  ['move', '🏃 운동 + 건강', /(운동\s*(뭐|추천|골라|할까|루틴)|스트레칭|홈트)/, 3],
  ['pet', '🐾 반려동물', /(강아지|고양이|반려\s*(견|묘|동물)|댕댕이|냥이|사료|산책\s*시간)/, 2],
  ['tz', '🌐 시차 비서', /(시차|(뉴욕|런던|파리|도쿄|베를린|시드니|엘에이|두바이|방콕|싱가포르|밴쿠버|토론토)\s*(은|는)?\s*(지금\s*)?몇\s*시|해외\s*(회의|미팅)\s*시간)/, 1],
  ['pay', '💳 해외 결제', /(해외\s*결제|환전|해외\s*카드\s*수수료|달러로\s*결제)/, 1],
  ['sleep', '🌙 잠 비서', /(잠이\s*안|잠\s*안\s*와|수면\s*(계획|시간)|잘\s*시간|몇\s*시에\s*자|불면)/, 3],
  ['manner', '🤝 글로벌 매너', /(매너|예절|팁\s*문화|금기)/, 1],
  ['lost', '🔎 잃어버린 물건', /(잃어버|분실|두고\s*(왔|내렸)|어디\s*뒀는지)/, 1],
  ['ticket', '🎟️ 티켓팅', /(티켓팅|예매\s*(오픈|준비)|콘서트\s*예매|팬미팅\s*예매)/, 2],
  ['fan', '💜 덕질 / 취미', /(최애|덕질|컴백\s*(언제|소식)|굿즈)/, 1],
  ['home1', '🏠 첫 자취', /(자취|첫\s*이사|원룸\s*(구|계약)|전입\s*신고)/, 1],
  ['due', '⏰ 마감 비서', /(마감|과제\s*(해야|제출|계획)|제출\s*(기한|까지|해야))/, 1],
  ['meme', '😂 밈 비서', /(밈\s*(만들|골라|추천))/, 3],
  ['roulette', '🎡 챌린지 룰렛', /(룰렛|오늘\s*챌린지)/, 3],
  ['duet', '🎤 듀엣', /(듀엣)/, 3],
  ['cheer', '💌 익명 응원', /(익명\s*(응원|으로\s*위로)|위로\s*받고\s*싶)/, 3],
  ['brag', '🏆 자랑 배틀', /(자랑\s*(배틀|하고\s*싶|할래))/, 3],
  ['world', '🌍 세계 배틀', /(세계\s*배틀|나라\s*대결)/, 3],
];
/* 실행은 기존 화면에서 (g2) — 그 화면이 ?q= 로 문장을 받는지 (public/cf-pa-kit.js QOK 와 같음) */
const PAGE_Q: Record<string, boolean> = { waiting: true, ticket: true, pet: true };

const ITIN_T = /(가는데|갈\s*건데|놀러|여행|관광|투어|나들이|데이트|출장|휴가|소풍|드라이브|당일\s*치기|\d+\s*박)/;
const ITIN_D =
  /(코스|일정|동선|루트|스케줄|여정|일정표)\s*(을|를|좀|도|로)?\s*(짜|만들|세워|잡아|추천|구성|정리|계획|부탁|알아|찾아|조사|검색|비교|해\s*줘|줘)/;
const EXPLAIN = /(뜻이|뜻\s*(알려|뭐|좀)|의미|역사|이유|왜\s|^왜|설명\s*해|원리|궁금|이란\s|이란\?|란\s*뭐)/;
const RESEARCH =
  /(알아\s*봐|알아\s*보|알아\s*내|찾아\s*봐|찾아\s*줘|찾아\s*주|검색|서치|조사|비교\s*해|비교\s*좀|비교\s*분석|확인\s*해\s*줘|확인\s*좀|체크\s*해|살펴\s*봐|뒤져|모아\s*줘|추려|골라\s*줘|추천\s*해|추천\s*좀|정보\s*(알려|좀|찾|모아)|(방법|조건|절차|서류|자격|요금|가격|일정|순서|후기|리뷰)\s*(좀\s*)?(알려|정리))/;
const CHATY =
  /(안녕|고마워|감사|ㅋㅋ|ㅎㅎ|심심|사랑해|잘\s*자|반가|(글|시|소설|가사|편지|이메일|메일|자기소개서|댓글|문장)\s*(을|를)?\s*(써|지어|작성)|써\s*줘|작성해|요약해|번역|코드|프로그램\s*짜|함수|뭐야\s*\??$|어때\s*\??$|할까\s*\??$|\?\s*$)/;
const DOIT = /(해\s*줘|해\s*주세요|해\s*줄래|줘\s*$|주세요\s*$|준비|챙겨|정리해|계획|짜\s*줘|찾아\s*줘|맡길|맡겨|알아서|부탁)/;

export type StepKind = 'trip' | 'assist' | 'research';
export type StepDetect = { kind: StepKind; pa?: { k: string; n: string; g: 1 | 2 } };

function plainText(s: string) {
  return String(s || '')
    .replace(/\[Model:[^\]]*\]\s*/g, '')
    .replace(/\[Provider:[^\]]*\]\s*/g, '')
    .replace(/포도야[,，]?\s*/g, '')
    .trim();
}

/** 이 문장이 단계 모드로 받을 부탁인지 (null 이면 지금 chat 그대로) — 홈(cf-pa-route.js)과 같은 규칙 */
export function cfStepDetect(raw: string): StepDetect | null {
  const t = plainText(raw);

  if (t.length < 4 || t.length > 400) {
    return null;
  }

  if (ITIN_T.test(t) && ITIN_D.test(t) && !EXPLAIN.test(t)) {
    return { kind: 'trip' };
  }

  for (const [k, n, re, g] of PA) {
    if (re.test(t)) {
      if (g === 3) {
        return null; /* 건강·고민·놀이 비서는 받지 않음 */
      }

      if (EXPLAIN.test(t)) {
        return null;
      }

      return { kind: 'assist', pa: { k, n, g } };
    }
  }

  if (EXPLAIN.test(t)) {
    return null;
  }

  if (RESEARCH.test(t)) {
    return { kind: 'research' };
  }

  if (CHATY.test(t)) {
    return null;
  }

  return DOIT.test(t) ? { kind: 'research' } : null;
}

/* ── 문장에서 지역·날짜 뽑기 (지역 찾기 자체는 tour.js 의 where() 가 관광정보로 한다) ──
   날짜·여행 낱말을 먼저 지우고, 조사(은·는·이·가·로 …)는 낱말 끝에서만 뗀다 ("가평"·"이천"·"에버랜드"가 깨지지 않게) */
const STOPW =
  /(\d{1,2}\s*월\s*\d{1,2}\s*일|\d{1,2}\s*월|\d{1,2}\s*일|\d+\s*박\s*\d*\s*일?|당일\s*치기|내일\s*모레|오늘|내일|모레|이번|다음|주말|평일|여행|관광|투어|나들이|데이트|출장|휴가|소풍|드라이브|코스|일정표|일정|동선|루트|스케줄|여정|짜\s*줘|만들어\s*줘|만들어|세워\s*줘|잡아\s*줘|추천\s*해\s*줘|추천|구성|정리|계획|부탁|알아\s*봐\s*줘|알아\s*봐|찾아\s*줘|조사|검색|비교|해\s*줘|가려는데|가려고|가면|가서|가요|갈래|가는데|갈\s*건데|놀러|가족|아이랑|커플|친구들|친구|혼자|부모님|\d+\s*명|크리스마스|이브|연말|새해)/g;
const TAIL = /(으로|에서|에게|하고|이랑|랑|에|의|을|를|은|는|이|가|로|도|좀|짜|줘)$/;
function regionOf(t: string): string {
  const toks = t
    .replace(STOPW, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .map((w) => (w.length > 2 ? w.replace(TAIL, '') : w).trim())
    .filter((w) => w.length >= 2 && w.length <= 10 && !/^\d+$/.test(w));

  return toks.slice(0, 2).join(' ').slice(0, 30);
}
function whenOf(t: string): string {
  const m = t.match(/\d{1,2}\s*월(\s*\d{1,2}\s*일)?|오늘|내일모레|내일|모레|다음\s*주\s*말|이번\s*주\s*말|주말|다음\s*주|이번\s*주|다음\s*달|이번\s*달/);

  return m ? m[0] : '';
}

/* ── tour.js 를 그대로 부름 (로그인 확인·캐시·출처 규칙 그대로) ── */
async function tour(env: Env, auth: string, body: any): Promise<any> {
  try {
    const r: Response = await tourApi({
      request: new Request('https://coverfo.local/api/tour', {
        method: 'POST',
        headers: { Authorization: auth, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
      env,
    });

    return await r.json().catch(() => null);
  } catch {
    return null;
  }
}

type Place = { id: string; k: string; n: string; a: string; img: string; x: number; y: number; tel: string; s: string; e: string; u: string; c?: string; ct?: string };

function cut(v: any, n: number) {
  return String(v == null ? '' : v)
    .replace(/[\u0000-\u001f<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, n);
}
function okUrl(u: any) {
  const s = String(u || '').trim();

  return /^https:\/\/[^\s<>"']{3,300}$/.test(s) ? s : '';
}
function toPlaces(items: any[], k: string, prefix: string, max: number): Place[] {
  const out: Place[] = [];

  for (const it of Array.isArray(items) ? items : []) {
    const n = cut(it && it.title, 60);

    if (!n) {
      continue;
    }

    const x = Number(it.x),
      y = Number(it.y);
    out.push({
      id: prefix + (out.length + 1),
      k,
      n,
      a: cut(it.addr, 80),
      img: okUrl(String(it.img || '').replace(/^http:\/\//, 'https://')),
      x: x > 124 && x < 132 ? x : 0,
      y: y > 33 && y < 39.5 ? y : 0,
      tel: cut(it.tel, 30),
      s: cut(it.start, 10),
      e: cut(it.end, 10),
      u: okUrl(it.url || it.link || ''),
      /* v676 관광공사 콘텐츠 번호·종류 → 카드에서 사진을 누르면 📖 자세히 (사진 여러 장·설명·이용 시간) */
      ...(prefix !== 'K' && /^\d{1,12}$/.test(String(it.id || '')) && /^\d{2}$/.test(String(it.ct || ''))
        ? { c: String(it.id), ct: String(it.ct) }
        : {}),
    });

    if (out.length >= max) {
      break;
    }
  }

  return out;
}

function webOf(rs: BraveResult[]) {
  return rs.slice(0, 8).map((r: any) => ({ t: cut(r.title, 120), u: okUrl(r.url), d: cut(r.description, 300), age: cut(r.age, 30) })).filter((r) => r.u);
}

/* ── 크레딧: 문지기가 뺀 것에서 모자란 만큼만 더 (cf_spend) · 실패하면 돌려줌 (cf_refund) ── */
async function rpc(env: Env, name: string, args: any) {
  const url = String(env.SUPABASE_URL || '').replace(/\/+$/, '');
  const key = String(env.SUPABASE_SERVICE_ROLE_KEY || '');

  if (!url || !key) {
    return null;
  }

  const r = await fetch(`${url}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });

  if (!r.ok) {
    throw new Error(`rpc ${name} ${r.status}`);
  }

  return r.json().catch(() => null);
}

export function cfStepCost(env: Env) {
  const n = Number(env.COST_CHAT_STEP);

  return Number.isFinite(n) && n >= 0 ? n : 0.5;
}

/* v675: cf_spend 는 정수로만 차감되므로(chat-gate.ts · sql/cf_wallet.sql 기록) 소수(0.3) 차감을 쓰지 않는다.
   chat 답 묶음(1크레딧 = CHAT_PACK 번, 기본 5번 → 1번 0.2)을 더 쓰는 방식으로: 원가 0.43 을 넘는 가장 가까운 값 = 3번(0.6크레딧)
   → 문지기(chat-gate)가 이미 1번을 썼으니 2번을 더 쓴다. 묶음이 비면 정수 1크레딧(cf_spend)으로 새 묶음을 연다 (chat-gate 와 같은 방식).
   묶음이 꺼져 있으면(COST_CHAT 1크레딧) 이미 원가보다 많이 냈으므로 더 빼지 않는다. 답을 못 만들면 더 쓴 횟수를 cf_chat_pack_undo 로 돌려준다. */
function packPlan(env: Env, charge: any): { extra: number; size: number; total: number } {
  if (!charge || !charge.userId) {
    return { extra: 0, size: 1, total: 0 };
  }

  if (!charge.pack) {
    return { extra: 0, size: 1, total: Number(charge.cost || 0) };
  }

  const size = Math.max(1, Number(charge.pack.size || 5));
  const need = Math.max(1, Math.ceil(cfStepCost(env) * size - 1e-9));

  return { extra: need - 1, size, total: Math.round((need / size) * 100) / 100 };
}

async function balance(env: Env, user: string): Promise<{ free: number; paid: number } | null> {
  try {
    const url = String(env.SUPABASE_URL || '').replace(/\/+$/, '');
    const key = String(env.SUPABASE_SERVICE_ROLE_KEY || '');
    const r = await fetch(`${url}/rest/v1/cf_credits?select=free_balance,balance&user_id=eq.${encodeURIComponent(user)}&limit=1`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    const a: any = await r.json();

    return a && a[0] ? { free: Number(a[0].free_balance || 0), paid: Number(a[0].balance || 0) } : null;
  } catch {
    return null;
  }
}

/** 묶음 extra 번 더 쓰기 → { ok, taken } (실패하면 이미 쓴 것은 돌려놓고 ok:false) */
async function takeUses(env: Env, charge: any, plan: { extra: number; size: number }): Promise<{ ok: boolean; taken: number; why?: string }> {
  let taken = 0;
  const giveBack = async () => {
    for (let i = 0; i < taken; i++) {
      await rpc(env, 'cf_chat_pack_undo', { p_user: charge.userId }).catch(() => null);
    }
  };

  try {
    for (let i = 0; i < plan.extra; i++) {
      const t: any = await rpc(env, 'cf_chat_pack_take', { p_user: charge.userId });

      if (t && t.ok) {
        taken++;
        continue;
      }

      /* 묶음이 비었으면 정수 1크레딧으로 새 묶음 (이번 1번은 지금 쓰고 나머지를 넣음) */
      const before = await balance(env, charge.userId);
      const sp: any = await rpc(env, 'cf_spend', { p_user: charge.userId, p_cost: 1, p_kind: 'chat', p_prompt: '[chat] 🪜 단계 모드' });

      if (!sp || !sp.ok) {
        await giveBack();
        return { ok: false, taken: 0, why: 'credit' };
      }

      const src = before && before.free - Number(sp.free || 0) > 0 ? 'free' : 'paid';
      await rpc(env, 'cf_chat_pack_fill', { p_user: charge.userId, p_n: plan.size - 1, p_src: src });
      taken++;
    }

    return { ok: true, taken };
  } catch (e: any) {
    await giveBack();
    return { ok: false, taken: 0, why: String(e?.message || e).slice(0, 80) };
  }
}

export type StepRun = { undo: () => Promise<void>; cost: number };

/**
 * 단계 모드 실행: 자료를 모아 마지막 사용자 메시지 뒤에 붙이고, 'cfstep' 주석을 보낸다.
 * 단계 모드가 아니거나 더 뺄 크레딧이 모자라면 null (그때는 chat 이 지금처럼 답함)
 */
export async function cfStepRun(o: {
  env: Env;
  request: Request;
  messages: any[];
  charge: any;
  progress: (label: string, msg: string, done: boolean) => void;
  annotate: (a: any) => void;
}): Promise<StepRun | null> {
  const { env, messages } = o;
  const users = messages.filter((m) => m && m.role === 'user');
  const last = users[users.length - 1];

  if (!last) {
    return null;
  }

  const textOf = (m: any) =>
    typeof m.content === 'string'
      ? m.content
      : Array.isArray(m.content)
        ? String((m.content.find((x: any) => x && x.type === 'text') || {}).text || '')
        : '';
  const lastText = plainText(textOf(last));
  let det = cfStepDetect(lastText);
  let base = lastText;
  let redo = '';
  let prevNames: string[] = [];

  /* 이어서 고치기: 앞의 답이 여행 코스(cfstep)였고 이번 말이 짧은 고치기면 같은 여행으로 다시 짠다 */
  if (!det && lastText.length <= 120) {
    const prevAsst = messages.filter((m) => m && m.role === 'assistant').slice(-1)[0];

    if (prevAsst && /```cfstep/.test(textOf(prevAsst))) {
      for (let i = users.length - 2; i >= 0; i--) {
        const u = plainText(textOf(users[i]));
        const d = cfStepDetect(u);

        if (d && d.kind === 'trip') {
          det = d;
          base = u + ' ' + lastText;
          redo = lastText.replace(/^\[Model:[^\]]*\]\s*\[Provider:[^\]]*\]\s*/, '').slice(0, 200);

          /* v676 다시 짜기: 앞 코스에 쓴 장소 이름 (글의 "**HH:MM | 장소**") — 이번엔 겹치지 않게 */
          const pt = textOf(prevAsst);
          const re = /\*\*\s*\d{1,2}:\d{2}\s*\|\s*([^*\n]{2,60}?)\s*\*\*/g;
          let mm: RegExpExecArray | null;

          while ((mm = re.exec(pt)) && prevNames.length < 40) {
            prevNames.push(mm[1].trim());
          }

          break;
        }
      }
    }
  }

  if (!det) {
    return null;
  }

  /* 크레딧: 모자라면 단계 모드 없이 지금 chat 그대로 — 그때는 진행 표시로 이유를 알려 줌 */
  const plan = packPlan(env, o.charge);
  let taken = 0;

  if (plan.extra > 0) {
    const r = await takeUses(env, o.charge, plan);

    if (!r.ok) {
      o.progress(
        'cfs0',
        r.why === 'credit'
          ? `🪜 단계 모드는 ${plan.total}크레딧이 필요해서, 이번에는 평소 chat으로 답해요`
          : '🪜 단계 모드를 준비하지 못해 평소 chat으로 답해요',
        true,
      );
      return null;
    }

    taken = r.taken;
  }

  let undone = false;
  const undo = async () => {
    if (undone) {
      return;
    }

    undone = true;

    for (let i = 0; i < taken; i++) {
      await rpc(env, 'cf_chat_pack_undo', { p_user: o.charge.userId }).catch(() => null);
    }
  };

  try {
    const auth = o.request.headers.get('Authorization') || '';
    const region = regionOf(base);
    const when = whenOf(base);
    const card: any = {
      type: 'cfstep',
      v: 1,
      kind: det.kind,
      pa: det.pa || null,
      page: det.pa && det.pa.g === 2 ? { k: det.pa.k, q: !!PAGE_Q[det.pa.k] } : null,
      ask: lastText.slice(0, 200),
      region: '',
      when,
      cost: plan.total || cfStepCost(env),
      js: /^[A-Za-z0-9_-]{16,80}$/.test(String(env.KAKAO_JS_KEY || '').trim()) ? String(env.KAKAO_JS_KEY).trim() : '',
      places: [] as Place[],
      wx: null as any,
      web: [] as any[],
      src: [] as string[],
    };
    let note = '';
    let webP: Promise<any[]> | null = null;

    if (det.kind === 'trip') {
      o.progress('cfs1', '🪜 1 부탁 이해 · 지역 "' + (region || '?') + '"' + (when ? ' · ' + when : ''), true)

      if (region) {
        o.progress('cfs2', '🪜 2 관광지·음식점·숙소·축제 찾는 중 (한국관광공사)', false)

        /* v676 한꺼번에 기다리지 않게: 6곳을 동시에 묻고, 하나 올 때마다 진행 표시에 바로 알림 (웹 검색도 함께 시작) */
        const step = (label: string, n: (j: any) => number) => (j: any) => {
          const c = j && j.ok !== false ? n(j) : 0;
          o.progress('cfs2-' + label, '　· ' + label + (c ? ' ' + c + '곳' : ' 없음'), true)

          return j;
        };
        const cnt = (j: any) => (Array.isArray(j && j.items) ? j.items.length : 0);
        webP = env.BRAVE_API_KEY
          ? braveSearch(env, (region + ' ' + (when ? when + ' ' : '') + '행사 축제 여행 코스').trim(), 6).catch(() => [])
          : null;

        const [sp, ks, fd, st, fe, wx] = await Promise.all([
          tour(env, auth, { op: 'trip', kind: 'spot', region }).then(step('관광지', cnt)),
          tour(env, auth, { op: 'spot', region }).then(step('카카오 관광명소', cnt)),
          tour(env, auth, { op: 'trip', kind: 'food', region }).then(step('음식점', cnt)),
          tour(env, auth, { op: 'trip', kind: 'stay', region }).then(step('숙소', cnt)),
          tour(env, auth, { op: 'festival', region, when: when || '' }).then(step('축제·행사', cnt)),
          tour(env, auth, { op: 'wx', region }).then(step('날씨', (j) => (j && j.wx && Array.isArray(j.wx.days) ? j.wx.days.length : 0))),
        ]);
        const label = (sp && sp.region) || (fe && fe.region) || region;
        card.region = cut(label, 40);

        /* 카카오 관광명소(사진 없음)와 관광공사(사진 있음)에 같은 이름이 있으면 관광공사 것만 */
        const tourSpots = toPlaces(sp && sp.items, 'spot', 'S', 30);
        const names = new Set(tourSpots.map((p) => p.n.replace(/\s+/g, '')));
        const kakao = toPlaces(ks && ks.items, 'spot', 'K', 20).filter((p) => !names.has(p.n.replace(/\s+/g, '')));
        card.places = tourSpots
          .concat(kakao)
          .concat(toPlaces(fd && fd.items, 'food', 'F', 20))
          .concat(toPlaces(st && st.items, 'stay', 'H', 12))
          .concat(toPlaces(fe && fe.items, 'fest', 'E', 12));

        if (wx && wx.ok && wx.wx && Array.isArray(wx.wx.days) && wx.wx.days.length) {
          card.wx = { label: cut(wx.label, 40), days: Array.isArray(wx.wx.days) ? wx.wx.days.slice(0, 4) : [], src: cut(wx.src, 60) };
        }

        card.src.push('한국관광공사 TourAPI');

        if (kakao.length) {
          card.src.push('카카오맵 관광명소');
        }

        if (card.wx) {
          card.src.push('기상청 단기예보');
        }

        o.progress('cfs2', '🪜 2 자료 ' + card.places.length + '곳 찾음', true)
      }

      if (env.BRAVE_API_KEY) {
        o.progress('cfs3', '🪜 3 행사·소식 웹 검색 중', false)

        const q = (card.region || region || '') + ' ' + (when ? when + ' ' : '') + '행사 축제 여행 코스';
        const rs = await (webP || braveSearch(env, q.trim(), 6)).catch(() => []);
        card.web = webOf(rs);

        if (card.web.length) {
          card.src.push('Brave 웹 검색');
        }

        o.progress('cfs3', '🪜 3 웹 검색 ' + card.web.length + '건', true)
      }

      /* v676 다시 짜기: 앞 코스에 쓴 곳은 목록 뒤로 보내고 (앞 코스) 표시 — 같은 코스가 또 나오지 않게 */
      const norm = (t: string) => String(t || '').replace(/\s+/g, '');
      const prevSet = new Set(prevNames.map(norm));
      const inPrev = (p: Place) => prevSet.has(norm(p.n));
      const ordered = redo ? card.places.filter((p: Place) => !inPrev(p)).concat(card.places.filter(inPrev)) : card.places;
      const list = ordered
        .map(
          (p: Place) =>
            `${p.id} | ${{ spot: '관광지', food: '음식점', stay: '숙소', fest: '축제·행사' }[p.k] || p.k} | ${p.n} | ${p.a}` +
            (p.s ? ` | ${p.s}~${p.e}` : '') +
            (redo && inPrev(p) ? ' | (앞 코스)' : ''),
        )
        .join('\n');
      const web = card.web.map((w: any, i: number) => `[${i + 1}] ${w.t}${w.age ? ' (' + w.age + ')' : ''} — ${w.d} (${w.u})`).join('\n');
      const wxs = card.wx ? JSON.stringify(card.wx.days) : '없음 (3일 넘게 남았거나 받지 못함)';

      note = [
        '',
        '',
        '[포도야 🪜 단계 모드 자료 — 서버가 모은 것. 이 자료만 근거로 쓰세요]',
        `오늘: ${new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)} (한국)`,
        `지역: ${card.region || '(못 찾음)'} · 날짜 말: ${when || '(없음)'}`,
        '장소 목록 (id | 종류 | 이름 | 주소 | 기간):',
        list || '(없음)',
        '웹 검색:',
        web || '(없음)',
        `날씨(기상청): ${wxs}`,
        ...(redo
          ? [
              '',
              `[다시 짜기] 사용자가 앞 코스를 이 조건으로 바꿔 달라고 했어요: "${redo}"`,
              prevNames.length ? `앞 코스에 쓴 곳: ${prevNames.slice(0, 20).join(', ')}` : '',
              '- 앞 코스를 그대로 되풀이하지 마세요. 조건에 맞게 동선·장소·시간을 실제로 바꾸고, 앞 코스에 없던 곳을 절반 넘게 넣으세요 ("(앞 코스)" 표시가 없는 곳 우선).',
              '- 요약 바로 아래에 "### 바뀐 점" 소제목과 2~4줄로 무엇을 왜 바꿨는지 쓰세요.',
              '- ask 에는 이미 고른 조건을 다시 묻지 마세요.',
            ].filter((x) => x !== '')
          : []),
        '',
        '답 쓰는 법:',
        '1) 먼저 읽기 좋은 글 (마크다운):',
        '   - 첫 줄 제목: "## 지역 N박 M일 코스 — 날짜" (날짜를 모르면 빼기)',
        '   - 요약 2~3줄: 이 코스의 흐름과 숙소 지역 추천 이유',
        '   - 날짜마다 소제목 "### 1일 차 — 12월 24일(목), 동네 이름" 과 목록 4~6줄: "- **HH:MM | 장소 이름** 그곳에서 할 일·이동 방법 한두 문장"',
        '   - 끝에 "### 이동·예약 팁" 2~4줄 (붐빔·예약·날씨·준비물 — 자료에 근거한 것만)',
        '   - 글에 쓰는 장소도 아래 장소 목록에 있는 것만. 목록에 없는 곳을 지어내지 마세요.',
        '2) 글 끝에 반드시 ```cfstep 코드 블록 하나 (JSON):',
        '{"days":[{"d":"12/24(목)","title":"남포동·광안리","items":[{"t":"12:00","id":"S3","note":"한 줄"}]}],"stay":[{"area":"해운대","why":"이유"}],"tips":["준비물·주의"],"ask":[{"q":"여행 인원","opts":["혼자","커플 2명","가족 3~4명","친구들"]},{"q":"이동 수단","opts":["자가용","KTX + 대중교통","버스 + 대중교통"]}]}',
        '- items 의 id 는 위 목록의 id 만 쓰세요. 목록에 없는 장소는 코스에 넣지 마세요.',
        '- 하루 4~6곳, 시간은 제안 시각(HH:MM). 축제(E…)는 기간 안의 날짜에만 넣으세요.',
        '- 가격·평점·운영시간·예약 가능 여부는 자료에 없으면 쓰지 말고 "방문 전 확인"이라고만 하세요. 예상 경비 표는 만들지 마세요.',
        '- 지역을 못 찾았거나 목록이 비었으면 코스를 지어내지 말고, 어느 지역인지 묻는 ask 만 넣으세요.',
        '- ask 는 코스를 더 맞추는 데 필요한 것 2~4개 (이미 말한 것은 묻지 마세요).',
      ].join('\n');
    } else {
      /* 비서 일 · 알아보기: Brave 검색 (chat 과 같은 검색) · 날씨 + 옷은 기상청 예보 */
      const nm = det.pa ? det.pa.n : '🔍 알아보기';
      o.progress('cfs1', '🪜 1 부탁 이해 · ' + nm, true)

      /* 날씨 + 옷: 옷 낱말을 빼고 남은 지역 이름이 있을 때만 날씨 (없으면 AI 가 어느 지역인지 묻게) */
      const wearRegion = det.pa && det.pa.k === 'wear' ? regionOf(base.replace(/(뭐\s*입\S*|입을\s*옷|입\S*|옷\S*|골라\s*줘?|코디\S*|추천\S*|날씨\S*|오늘|내일|모레)/g, ' ')) : '';

      if (wearRegion) {
        o.progress('cfs2', '🪜 2 날씨 확인 중 (기상청)', false)

        const wx = await tour(env, auth, { op: 'wx', region: wearRegion });

        if (wx && wx.ok && wx.wx && Array.isArray(wx.wx.days) && wx.wx.days.length) {
          card.wx = { label: cut(wx.label, 40), days: Array.isArray(wx.wx.days) ? wx.wx.days.slice(0, 4) : [], src: cut(wx.src, 60) };
          card.src.push('기상청 단기예보');
        }

        o.progress('cfs2', '🪜 2 날씨 ' + (card.wx ? '확인' : '받지 못함'), true)
      }

      if (env.BRAVE_API_KEY && !(det.pa && (det.pa.k === 'wear' || det.pa.k === 'lang' || det.pa.k === 'tz'))) {
        o.progress('cfs2', '🪜 2 웹 검색 중', false)

        const q = lastText.replace(/(알아\s*봐\s*줘?|찾아\s*줘|조사해\s*줘?|검색해\s*줘?|정리해\s*줘?|해\s*줘|부탁해)/g, ' ').replace(/\s+/g, ' ').trim();
        const qs = det.kind === 'research' ? [q, q + ' ' + new Date().getUTCFullYear()] : [q];
        const seen = new Set<string>();

        for (const one of qs) {
          const rs = await braveSearch(env, one.slice(0, 200), 6).catch(() => []);

          for (const w of webOf(rs)) {
            if (!seen.has(w.u)) {
              seen.add(w.u);
              card.web.push(w);
            }
          }
        }

        card.web = card.web.slice(0, 10);

        if (card.web.length) {
          card.src.push('Brave 웹 검색');
        }

        o.progress('cfs2', '🪜 2 웹 검색 ' + card.web.length + '건', true)
      }

      const web = card.web.map((w: any, i: number) => `[${i + 1}] ${w.t}${w.age ? ' (' + w.age + ')' : ''} — ${w.d} (${w.u})`).join('\n');
      note = [
        '',
        '',
        `[포도야 🪜 단계 모드 자료 — ${nm} · 서버가 모은 것]`,
        `오늘: ${new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)} (한국)`,
        '웹 검색:',
        web || '(없음)',
        card.wx ? `날씨(기상청, ${card.wx.label}): ${JSON.stringify(card.wx.days)}` : '',
        '',
        det.pa && det.pa.k === 'wear' && !card.wx ? '날씨 자료가 없어요: 어느 지역인지 모르면 날씨를 지어내지 말고 지역을 물어보세요.' : '',
        '답 쓰는 법 (마크다운): "## 제목" → 결론 2~3줄 → "### 단계별로 할 일" 1. 2. 3. (각 단계에 무엇을·어디서·주의할 점) → "### 확인할 것". 웹 검색에서 온 사실은 문장 끝에 [번호]로 출처를 붙이세요.',
        '가격·날짜·조건은 자료에 있을 때만 쓰고, 없으면 "확인 필요"라고 하세요. 지어내지 마세요.',
        det.pa && det.pa.g === 2 ? `실제 실행(전화·알림·예매 준비)은 ${nm} 화면에서 하니, 마지막에 그 화면에서 이어서 하라고 안내하세요.` : '',
      ]
        .filter((x) => x !== '')
        .join('\n');
      note = '\n\n' + note.replace(/^\n+/, '');
    }

    /* 사용자 메시지 뒤에 자료를 붙임 (화면의 내 메시지는 그대로 — Brave 자동 검색과 같은 방식) */
    if (typeof last.content === 'string') {
      last.content = last.content + note;
    } else if (Array.isArray(last.content)) {
      const t = last.content.find((x: any) => x && x.type === 'text');

      if (t) {
        t.text = String(t.text || '') + note;
      }
    }

    if (Array.isArray(last.parts)) {
      const p = last.parts.find((x: any) => x && x.type === 'text');

      if (p) {
        p.text = String(p.text || '') + note;
      }
    }

    o.annotate(card);
    o.progress('cfs4', '🪜 ' + (det.kind === 'trip' ? '4 코스 짜는 중' : '3 답 정리 중') + ' · 단계 모드 ' + card.cost + '크레딧', true)

    return { undo, cost: card.cost };
  } catch (e) {
    await undo();
    throw e;
  }
}

