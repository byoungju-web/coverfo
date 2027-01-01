// functions/api/tts-google.js — coverfo 🗣 글 읽어 주기 (v931) · tts.js · voice.js · podcast.js 가 같이 씀 (주소로는 열리지 않음)
//   OpenAI 가 읽기 모델(tts-1 · tts-1-hd · gpt-4o-mini-tts)을 2027-01-06 에 종료 → 구글 Gemini 3.8 Flash-Lite TTS
//   · 공식 문서: ai.google.dev/gemini-api/docs/speech-generation — POST /v1beta/interactions, 글은 적힌 그대로 읽고 말투는 style 에 따로
//   · 답은 WAV(24kHz · 16비트 · 한 채널). 긴 글은 문장 끝에서 나눠 읽고 이어 붙인다 (한 번에 큰 소리를 받으면 서버 메모리가 모자람)
//   · 값: 소리 1분에 약 26원 (100만 토큰에 $12 · 1초 25토큰, 2027-01-01부터). 모델 바꾸기: Cloudflare 변수 TTS_MODEL
//   · 읽은 글을 구글에 저장하지 않게 store:false
import { tellOps } from './ai-models.js';
const MODEL = 'gemini-3.8-flash-lite-tts', RATE = 24000, MAX = 600;
/* 예전 목소리 이름 → 비슷한 구글 목소리 (화면의 설명: 밝은 · 따뜻한 · 맑은 … 에 맞춤) */
const VOICE = { coral: 'Laomedeia', nova: 'Sulafat', shimmer: 'Erinome', sage: 'Vindemiatrix', ash: 'Iapetus', echo: 'Algieba', onyx: 'Charon', verse: 'Puck', ballad: 'Enceladus', alloy: 'Schedar', fable: 'Sadaltager' };

/* 문장 끝(없으면 쉼표 · 빈칸)에서 600자 안쪽으로 나누기. 글자는 하나도 버리지 않음 */
export function splitText(t) {
  const out = []; let s = String(t || '').trim();
  while (s.length > MAX + 80) {   // 끝에 몇 글자만 남는 조각이 생기지 않게 80자까지 봐줌
    const w = s.slice(0, MAX); let i = -1;
    for (const re of [/[.!?。!?…\n]["'”’)\]]*(?=\s|$)|[。!?\n]/g, /[,,、;:]/g, /\s/g]) { let m; while ((m = re.exec(w))) i = m.index + m[0].length; if (i > MAX / 3) break; i = -1; }
    if (i < 1) { i = MAX; if (/[\uD800-\uDBFF]/.test(s[i - 1])) i--; }
    out.push(s.slice(0, i).trim()); s = s.slice(i).trim();
  }
  if (s) out.push(s); return out.filter(Boolean);
}
function b64(v) { if (typeof Uint8Array.fromBase64 === 'function') return Uint8Array.fromBase64(v); const s = atob(v), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
function findAudio(d) {
  const S = Array.isArray(d && d.steps) ? d.steps.filter((x) => x && x.type === 'model_output') : []; let a = null;
  for (const s of S) for (const c of Array.isArray(s.content) ? s.content : []) if (c && c.type === 'audio' && c.data) a = c; return a;
}
/* WAV 머리표를 떼고 소리만. 머리표가 없으면(audio/l16) 그대로 */
export function pcmOf(u, mime) {
  const v = new DataView(u.buffer, u.byteOffset, u.byteLength), id = (i) => String.fromCharCode(u[i], u[i + 1], u[i + 2], u[i + 3]);
  if (u.length < 44 || id(0) !== 'RIFF') { const m = /rate=(\d+)/.exec(mime || ''); if (m && +m[1] !== RATE) throw new Error('소리 형식 ' + mime); return u.subarray(0, u.length & ~1); }
  for (let i = 12; i + 8 <= u.length;) {
    const n = v.getUint32(i + 4, true);
    if (id(i) === 'fmt ' && (v.getUint16(i + 8, true) === 7 || v.getUint16(i + 10, true) !== 1 || v.getUint32(i + 12, true) !== RATE || v.getUint16(i + 22, true) !== 16)) throw new Error('소리 형식이 달라요');
    if (id(i) === 'data') return u.subarray(i + 8, i + 8 + (Math.min(n, u.length - i - 8) & ~1));
    i += 8 + n + (n & 1);
  }
  throw new Error('소리 조각이 없어요');
}
function gfetch(env, path, init) {
  const h = new Headers(init.headers || {}); h.set('x-goog-api-key', env.GOOGLE_GENERATIVE_AI_API_KEY || env.GEMINI_API_KEY || ''); h.set('Content-Type', 'application/json');
  let u = 'https://generativelanguage.googleapis.com' + path; const sb = String(env.SUPABASE_URL || '').replace(/\/+$/, ''), svc = env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (sb && svc && (env.ENGINE_PROXY || env.GOOGLE_PROXY || 'on') !== 'off') { u = sb + '/functions/v1/google-proxy' + path; h.set('Authorization', 'Bearer ' + svc); h.set('apikey', svc); h.set('x-region', env.GOOGLE_PROXY_REGION || 'ap-northeast-2'); }
  return fetch(u, { ...init, headers: h });
}
async function one(env, p) {
  const c = { type: 'text', text: p.text }; if (p.style) c.annotations = [{ type: 'speech_metadata', style: p.style }];
  const body = { model: env.TTS_MODEL || MODEL, input: [{ type: 'user_input', content: [c] }], response_format: { type: 'audio' }, generation_config: { speech_config: [{ voice: VOICE[p.voice] || VOICE.nova }] }, store: false };
  let err = '';
  for (let i = 0; i < 3; i++) {
    const r = await gfetch(env, '/v1beta/interactions', { method: 'POST', body: JSON.stringify(body), signal: AbortSignal.timeout(90000) });
    const t = await r.text(); let d = null; try { d = JSON.parse(t); } catch {}
    if (r.ok) { const a = findAudio(d); if (a) { const u = pcmOf(b64(a.data), a.mime_type); if (u.length > 2000) return u; } err = '소리가 비었어요 (' + String((d && d.status) || '') + ')'; }
    else { err = r.status + ': ' + t.slice(0, 200); if (r.status === 400 && body.store !== undefined && /store/i.test(t)) { delete body.store; continue; } if (r.status < 500 && r.status !== 429) break; }
    if (i < 2) await new Promise((ok) => setTimeout(ok, 800 * (i + 1)));
  }
  throw new Error('Google TTS ' + err);
}
/* parts: [{ text, voice, style, gap }] → { total, body() } · gap = 뒤에 붙일 조용한 시간(초). body() 는 WAV 를 흘려보내는 길 (부를 때마다 새로) */
export async function speak(env, parts) {
  if (!env.GOOGLE_GENERATIVE_AI_API_KEY && !env.GEMINI_API_KEY) throw new Error('구글 열쇠가 없어요');
  const L = []; for (const p of parts) { const a = splitText(p.text); a.forEach((text, i) => L.push({ text, voice: p.voice, style: p.style, gap: i === a.length - 1 ? p.gap || 0 : 0 })); }
  const out = new Array(L.length); let n = 0, bad = null;
  await Promise.all([0, 1, 2].map(async () => { while (n < L.length && !bad) { const i = n++; try { out[i] = await one(env, L[i]); } catch (e) { bad = bad || e; } } }));
  if (bad) throw bad;
  const B = []; out.forEach((u, i) => { B.push(u); if (L[i].gap) B.push(new Uint8Array(Math.round(RATE * L[i].gap) * 2)); });
  const size = B.reduce((a, u) => a + u.length, 0), h = new Uint8Array(44), v = new DataView(h.buffer), s = (o, t) => { for (let i = 0; i < 4; i++) h[o + i] = t.charCodeAt(i); };
  s(0, 'RIFF'); v.setUint32(4, 36 + size, true); s(8, 'WAVE'); s(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, RATE, true); v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, size, true);
  B.unshift(h); const total = 44 + size;
  return { total, sec: size / 2 / RATE, body() {
    const t = typeof FixedLengthStream === 'function' ? new FixedLengthStream(total) : new TransformStream(), w = t.writable.getWriter();
    (async () => { try { for (const u of B) await w.write(u); await w.close(); } catch { try { await w.abort(); } catch {} } })(); return t.readable;
  } };
}
/* 만들어 보관하고 답까지. 구글이 안 되면 null → 부른 쪽이 옛 모델로 (1월 6일까지만 됨) + 운영자 알림 */
export async function speakOut(env, parts, name, extra, finish) {
  let a; try { a = await speak(env, parts); } catch (e) { await tellOps(env, 'tts', '새 목소리 모델이 안 돼서 옛 모델로 했어요', String((e && e.message) || e) + '\n옛 모델은 1월 6일에 종료돼요. 이 알림을 Claude 에게 보여 주세요.'); return null; }
  await finish(); let url = '';
  if (env.MEDIA) { const k = 'relay/' + name + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7) + '.wav'; try { await env.MEDIA.put(k, a.body(), { httpMetadata: { contentType: 'audio/wav' } }); url = '/media/' + k; } catch {} }
  return new Response(a.body(), { headers: Object.assign({ 'Content-Type': 'audio/wav', 'Content-Length': String(a.total), 'X-Relay-Url': url, 'Cache-Control': 'no-store' }, extra || {}) });
}
