// functions/api/stt.js — Coverfo Relay v2: Speech-to-Text (OpenAI Whisper API)
// © 2026 coverfo All Rights Reserved — Coverfo Creator Engine™ v2
import { realSec, cutText, transcribeWith } from './audio-len.js';

/**
 * POST /api/stt
 * Body: FormData  — file (audio/webm, audio/mp4, audio/mpeg 등), language? (ko, en, ja …), sec? (화면이 잰 길이)
 * Response: { text, language, cost, sec, cut?, note? }
 *
 * 크레딧: 15분마다 2 (v930 · 실패 시 환불). 화면이 길이를 안 보냈거나 짧게 보냈으면 실제 길이로 모자란 만큼 더 빼고,
 *         크레딧이 모자라면 낸 만큼의 글만 돌려준다
 */
export async function onRequestPost(context) {
  const env = context.env || {};
  const OPENAI_KEY = env.OPENAI_API_KEY;

  if (!OPENAI_KEY) return _json({ error: 'OPENAI_API_KEY 가 설정되지 않았습니다' }, 500);

  const authErr = await _requireAuth(context.request, env);
  if (authErr) return authErr;

  let form;
  try { form = await context.request.formData(); }
  catch { return _json({ error: '음성 파일을 올려 주세요 (FormData)' }, 400); }

  const file = form.get('file');
  if (!file || !(file instanceof File || file instanceof Blob)) {
    return _json({ error: '음성 파일(file)이 없습니다' }, 400);
  }

  // OpenAI 받아쓰기는 25MB 까지
  if (file.size > 25 * 1024 * 1024) {
    return _json({ error: '파일이 너무 큽니다 (최대 25 MB)' }, 400);
  }

  const language = form.get('language') || ''; // 비어 있으면 자동 감지
  const said = Math.max(0, Math.min(86400, Number(form.get('sec')) || 0));
  let paid = sttCost(said);

  // 크레딧 차감
  const uid = await _getUserId(context.request, env);
  const spent = await _spend(env, uid, paid, 'stt');
  if (spent === false) return _json({ error: `크레딧이 부족합니다 (받아쓰기 ${paid}크레딧)`, need: paid }, 402);
  if (spent === 'err') return _json({ error: '크레딧을 확인하지 못했어요. 잠시 뒤 다시 해 주세요. 크레딧은 빠지지 않았어요.' }, 503);   // v930

  try {
    // 파일 확장자로 포맷을 인식하므로 이름을 넣어줍니다
    const r = await transcribeWith(OPENAI_KEY, env.STT_MODEL || 'whisper-1', file, `audio.${guessExt(file.type)}`, { format: 'verbose_json', language });
    if (!r.ok) {
      await _refund(env, spent);
      return _json({ error: `STT 실패 (${r.status}): ${r.t.slice(0, 200)}` }, 502);
    }

    const data = r.j, sec = realSec(data), need = sttCost(sec);
    let text = data.text || '', cut = false;
    if (need > paid && spent !== null) {
      const more = await _spend(env, uid, need - paid, 'stt');
      if (more !== false && more !== 'err') { await _done(env, more); paid = need; }
      else { cut = true; text = cutText(data, text, (paid / 2) * STT_MIN * 60, sec); }
    }
    await _done(env, spent);
    const lang = data.language || (Array.isArray(data.languages) && typeof data.languages[0] === 'string' ? data.languages[0] : '') || language || 'auto';
    const min = Math.ceil(sec / 60);
    return _json({ text, language: lang, cost: paid, sec: Math.round(sec), ...(cut ? { cut: true, note: `음성이 ${min}분이라 ${need}크레딧이 필요한데 크레딧이 모자라서 앞 ${(paid / 2) * STT_MIN}분만 적었어요.` } : {}) });
  } catch (e) {
    await _refund(env, spent);
    return _json({ error: `STT 오류: ${e.message}` }, 500);
  }
}

/* v930 15분마다 2크레딧 (15초까지는 봐줌) */
const STT_MIN = 15;
function sttCost(sec) { return 2 * Math.max(1, Math.ceil((sec - 15) / (STT_MIN * 60))); }

function guessExt(mime) {
  if (!mime) return 'webm';
  if (mime.includes('mp3') || mime.includes('mpeg')) return 'mp3';
  if (mime.includes('mp4')) return 'mp4';
  if (mime.includes('wav')) return 'wav';
  if (mime.includes('ogg')) return 'ogg';
  if (mime.includes('flac')) return 'flac';
  return 'webm';
}

/* ── 공용 도우미 ──────────────────────────────────────────── */

function _json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

async function _requireAuth(request, env) {
  const sbUrl = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
  const sbKey = env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY;
  if (!sbUrl || !sbKey) return null;
  const auth = request.headers.get('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!token) return _json({ error: '로그인이 필요합니다' }, 401);
  try {
    const r = await fetch(`${sbUrl}/auth/v1/user`, {
      headers: { apikey: sbKey, Authorization: `Bearer ${token}` },
    });
    if (!r.ok) return _json({ error: '로그인이 만료되었습니다. 다시 로그인해 주세요.' }, 401);
  } catch { return _json({ error: '로그인 확인 실패' }, 500); }
  return null;
}

async function _getUserId(request, env) {
  const sbUrl = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
  const sbKey = env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY;
  const auth = request.headers.get('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!sbUrl || !sbKey || !token) return null;
  try {
    const r = await fetch(`${sbUrl}/auth/v1/user`, {
      headers: { apikey: sbKey, Authorization: `Bearer ${token}` },
    });
    if (!r.ok) return null;
    const u = await r.json();
    return u?.id || null;
  } catch { return null; }
}

/* 크레딧 — studio(gen.js)·yt-top.js 와 같은 방식: cf_spend(p_user, p_cost, p_kind, p_prompt) → { ok, job_id }
   kind 허용 목록에 'relay' 가 없으면 'chat' 으로 한 번 더. 반환: job_id(성공) · false(크레딧 부족) · 'err'(빼지 못함 → 멈춤) · null(개발 환경) */
async function _spend(env, uid, amount, label) {
  const sbUrl = (env.SUPABASE_URL || '').replace(/\/+$/, '');
  const svc = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!sbUrl && !svc && !env.VITE_SUPABASE_URL) return null;   // 개발 환경(데이터베이스 없음)만 그냥 통과
  if (!sbUrl || !svc || !uid) return 'err';
  for (const kind of ['relay', 'chat']) {
    try {
      const r = await fetch(`${sbUrl}/rest/v1/rpc/cf_spend`, {
        method: 'POST',
        headers: { apikey: svc, Authorization: `Bearer ${svc}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_user: uid, p_cost: amount, p_kind: kind, p_prompt: `relay-${label}` }),
      });
      if (!r.ok) continue;
      const res = await r.json();
      if (res && res.ok) return res.job_id != null ? res.job_id : true;
      return false;
    } catch {}
  }
  return 'err';   // v930 크레딧을 빼지 못하면 공짜로 하지 않고 멈춤
}

async function _refund(env, job) {
  const sbUrl = (env.SUPABASE_URL || '').replace(/\/+$/, '');
  const svc = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!sbUrl || !svc || job == null || job === true || job === false) return;
  try {
    await fetch(`${sbUrl}/rest/v1/rpc/cf_refund`, {
      method: 'POST',
      headers: { apikey: svc, Authorization: `Bearer ${svc}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_job: job }),
    });
  } catch {}
}

async function _done(env, job) {
  const sbUrl = (env.SUPABASE_URL || '').replace(/\/+$/, '');
  const svc = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!sbUrl || !svc || job == null || job === true || job === false) return;
  try {
    await fetch(`${sbUrl}/rest/v1/cf_jobs?id=eq.${encodeURIComponent(job)}`, {
      method: 'PATCH',
      headers: { apikey: svc, Authorization: `Bearer ${svc}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'done', updated_at: new Date().toISOString() }),
    });
  } catch {}
}
