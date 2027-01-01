// functions/api/audio-len.js — coverfo 🎧 받아쓰기 길이 (v930) · stt.js · vnote.js 가 같이 씀 (주소로는 열리지 않음)
//   · realSec: 받아쓰기 회사가 답에 적어 준 실제 길이(초). 화면이 보낸 길이는 바꿔 보낼 수 있어 이것으로 다시 확인
//   · transcribeWith: 쓰던 모델이 종료돼 거절되면 새 모델(gpt-transcribe)로 한 번 더. OpenAI 는 whisper-1 · gpt-4o-transcribe 를 2027-02-26 에 종료

/* 글자 단위(토큰)로만 알려 주는 모델은 길이를 짧게 잡는다 (1초 17개) — 정직하게 보낸 사람에게 더 받지 않도록 */
export function realSec(j) {
  const u = (j && j.usage) || {}, a = (u.input_token_details || u.input_tokens_details || {}).audio_tokens;
  for (const v of [j && j.duration, u.seconds]) { const n = Number(v); if (Number.isFinite(n) && n > 0) return n; }
  return Number(a) > 0 ? Number(a) / 17 : 0;
}

/* 값을 낸 길이까지만 남기기: 시간표(segments)가 있으면 그것으로, 없으면 글자 비율로 */
export function cutText(j, text, paidSec, sec) {
  const g = Array.isArray(j && j.segments) ? j.segments.filter((x) => x && Number(x.start) < paidSec).map((x) => String(x.text || '')) : null;
  return (g && g.length ? g.join('') : text.slice(0, Math.floor((text.length * paidSec) / Math.max(sec, paidSec)))).trim();
}

const GONE = (st, t) => st === 404 || (st === 400 && /model|deprecat|shut ?down|retire/i.test(t));
export async function transcribeWith(key, model, file, name, { format, language, ms } = {}) {
  const ask = (m) => {
    const fd = new FormData(), neu = m === 'gpt-transcribe'; fd.append('file', file, name); fd.append('model', m); fd.append('response_format', neu ? 'json' : format || 'json');
    if (language) fd.append(neu ? 'languages[]' : 'language', language);
    return fetch('https://api.openai.com/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: 'Bearer ' + key }, body: fd, signal: AbortSignal.timeout(ms || 240000) });
  };
  let r = await ask(model), t = await r.text();
  if (!r.ok && model !== 'gpt-transcribe' && GONE(r.status, t)) { r = await ask('gpt-transcribe'); t = await r.text(); }
  let j = null; try { j = JSON.parse(t); } catch {}
  return { ok: r.ok && !!j, status: r.status, j: j || {}, t };
}
