// functions/api/live-watch.js — coverfo ⏱ 말로 대화(소리) 시간 확인 (v930) · talk-live.js · guard.js 가 씀 (주소로는 열리지 않음)
//   1분마다 크레딧을 빼는 신호(tick)는 화면이 보낸다. 화면을 고쳐 신호를 안 보내면 1크레딧으로 오래 쓸 수 있어서, 서버가 따로 확인한다.
//   · OpenAI 통화: 시작할 때 통화 번호를 R2 의 sys/live/ (밖에서 못 여는 칸)에 적어 두고, 5분마다(guard.js) 값을 낸 분 수보다 오래 쓰고 있으면 끊는다
//   · Gemini: 10분쯤마다 새 임시 키를 받을 때, 값을 낸 분 수가 맞아야 준다
//   · 낸 분 수 = 그 통화를 시작한 뒤 이 사람의 'live:start' + 'live:minute' 기록 수. 3분까지는 봐줌(신호가 늦거나 화면이 잠깐 멈춘 경우)
//   · 확인하다 오류가 나면 끊지 않는다 (값을 낸 사람이 끊기지 않게). 적는 것: 사용자 번호 · 시작 시각뿐, 통화가 끝나면 지움
const DIR = 'sys/live/', GRACE = 3, MAX_MIN = 65;
const sb = (env) => ({ url: String(env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').replace(/\/+$/, ''), svc: env.SUPABASE_SERVICE_ROLE_KEY || '' });
const free = (env) => { const v = String(env.LIVE_COST_PER_MIN ?? '').trim(); return v !== '' && Number(v) < 0; };

export async function livePaid(env, uid, since, now = Date.now()) {
  const c = sb(env), min = (now - since) / 6e4; if (!c.url || !c.svc || free(env) || min <= GRACE + 1) return true;
  try {
    const r = await fetch(c.url + '/rest/v1/cf_jobs?select=id&user_id=eq.' + encodeURIComponent(uid) + '&prompt=like.live:*&status=neq.refunded&created_at=gte.' + encodeURIComponent(new Date(since - 15e3).toISOString()) + '&limit=200', { headers: { apikey: c.svc, Authorization: 'Bearer ' + c.svc }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) return true; const a = await r.json(); return !Array.isArray(a) || a.length + GRACE >= min;
  } catch { return true; }
}
export async function liveNote(env, call, uid) { if (call && uid && env.MEDIA) try { await env.MEDIA.put(DIR + call, JSON.stringify({ u: uid, t: Date.now() })); } catch {} }
export async function liveDrop(env, call) { if (call && env.MEDIA) try { await env.MEDIA.delete(DIR + call); } catch {} }

export async function liveSweep(env, now = Date.now()) {
  if (!env.MEDIA || !env.OPENAI_API_KEY) return { seen: 0, cut: 0 }; let cut = 0;
  const l = await env.MEDIA.list({ prefix: DIR, limit: 300 }), L = (l && l.objects) || [];
  for (let i = 0; i < L.length; i += 20) await Promise.all(L.slice(i, i + 20).map(async (o) => {
    try {
      const call = o.key.slice(DIR.length), x = await env.MEDIA.get(o.key), v = x ? JSON.parse(await x.text()) : null; if (!v) return;
      const old = now - v.t > MAX_MIN * 6e4; if (!old && (await livePaid(env, v.u, v.t, now))) return;
      await fetch('https://api.openai.com/v1/realtime/calls/' + encodeURIComponent(call) + '/hangup', { method: 'POST', headers: { Authorization: 'Bearer ' + env.OPENAI_API_KEY }, signal: AbortSignal.timeout(8000) });
      await env.MEDIA.delete(o.key); cut++;
    } catch {}
  }));
  return { seen: L.length, cut };
}
