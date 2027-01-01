// functions/api/ai-models.js — coverfo 🔁 OpenAI 글 모델 바꾸기 (v931) · 번역·비서·요약 서버들이 같이 씀 (주소로는 열리지 않음)
//   · OpenAI 가 gpt-4o-mini 를 2027-01-14 에 종료 → gpt-6-luna 로. Cloudflare 변수에 옛 이름(gpt-4o…)이 남아 있어도 새 모델로 바꿔 부른다
//   · 새 모델은 max_tokens 를 받지 않고, 먼저 생각하는 기능을 꺼야 temperature 를 받는다 (reasoning_effort: none)
//   · 새 모델이 요청을 거절하면(400 · 404) 종료일까지는 옛 모델로 한 번 더 하고, 운영자에게 하루 한 번 알린다 (보낸 글은 적지 않음)
export const LITE = 'gpt-6-luna';
const OLD = /^gpt-4o(-mini)?(-20\d\d-\d\d-\d\d)?$/;
const NONE = /^gpt-(5\.[456](-sol|-terra|-luna)?|6-sol|6-luna|6\.1-terra)$/;   // '생각 안 함'을 받는 모델

export function gptBody(b) {
  const o = Object.assign({}, b); if (!o.model || OLD.test(o.model)) o.model = LITE;
  if (!/^gpt-[5-9]/.test(o.model)) return o;
  if (o.max_tokens !== undefined) { o.max_completion_tokens = o.max_tokens; delete o.max_tokens; }
  if (NONE.test(o.model)) { if (o.reasoning_effort === undefined) o.reasoning_effort = 'none'; }
  else { delete o.temperature; if (o.max_completion_tokens) o.max_completion_tokens += 2000; }   // 늘 생각하는 모델: 생각하는 글 자리를 더 줌
  return o;
}
export async function gptFetch(env, body, ms) {
  const ask = (b) => fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', headers: { Authorization: 'Bearer ' + env.OPENAI_API_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(b), signal: AbortSignal.timeout(ms || 40000) });
  const neu = gptBody(body), r = await ask(neu); if (r.ok || (r.status !== 400 && r.status !== 404)) return r;
  const t = await r.text(); if (Date.now() < Date.UTC(2027, 0, 15)) {
    const q = await ask(Object.assign({}, body, { model: 'gpt-4o-mini' }));
    if (q.ok) { await tellOps(env, 'gpt', '새 글 모델이 거절해서 옛 모델로 했어요', neu.model + ' ' + r.status + ': ' + t.slice(0, 200) + '\n옛 모델은 1월 14일에 종료돼요. 이 알림을 Claude 에게 보여 주세요.'); return q; }
  }
  return new Response(t, { status: r.status, headers: { 'Content-Type': 'application/json' } });
}
/* v932 🖼 그림 만들기: gpt-image-2 (2027-02-10 종료) → gpt-image-2.6-flare. 변수에 옛 이름이 있어도 새 모델로.
   모델을 거절하면(400 · 404, 안전 검사에 걸린 것은 아님) 종료일까지는 옛 모델로 한 번 더 */
export const IMAGE = 'gpt-image-2.6-flare';
export async function imageFetch(env, body, ms) {
  const ask = (b) => fetch('https://api.openai.com/v1/images/generations', Object.assign({ method: 'POST', headers: { Authorization: 'Bearer ' + env.OPENAI_API_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(b) }, ms ? { signal: AbortSignal.timeout(ms) } : {}));
  const model = !body.model || /^gpt-image-(1|1\.5|2)(-|$)/.test(body.model) ? IMAGE : body.model, r = await ask(Object.assign({}, body, { model }));
  if (r.ok || (r.status !== 400 && r.status !== 404)) return r;
  const t = await r.text(); if (!/safety|moderation|content_policy|policy/i.test(t) && Date.now() < Date.UTC(2027, 1, 11)) {
    const q = await ask(Object.assign({}, body, { model: 'gpt-image-2' }));
    if (q.ok) { await tellOps(env, 'image', '새 그림 모델이 거절해서 옛 모델로 했어요', model + ' ' + r.status + ': ' + t.slice(0, 200) + '\n옛 모델은 2월 10일에 종료돼요. 이 알림을 Claude 에게 보여 주세요.'); return q; }
  }
  return new Response(t, { status: r.status, headers: { 'Content-Type': 'application/json' } });
}
/* 운영자 알림 (v906 보안 알림과 같은 길: 5분 안에 텔레그램 · 이메일). 종류마다 하루 한 번 */
export async function tellOps(env, k, title, body) {
  const url = String(env.SUPABASE_URL || '').replace(/\/+$/, ''), svc = env.SUPABASE_SERVICE_ROLE_KEY || ''; if (!url || !svc) return;
  const d = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
  try { await fetch(url + '/rest/v1/rpc/cf_guard_add', { method: 'POST', headers: { apikey: svc, Authorization: 'Bearer ' + svc, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_k: 'model:' + k + ':' + d, p_kind: 'db', p_title: title, p_body: String(body || '').slice(0, 800) }), signal: AbortSignal.timeout(6000) }); } catch {}
}
