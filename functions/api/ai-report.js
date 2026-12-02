// functions/api/ai-report.js — coverfo 🚩 AI 답 신고 (v543)
// © 2026 coverfo All Rights Reserved
//   구글 플레이 'AI 생성 콘텐츠' 정책: 앱 밖으로 나가지 않고 불쾌하거나 틀린 AI 답을 신고할 수 있어야 함
//   POST /api/ai-report {place, reason, text, note?}   (로그인은 있으면 계정 번호만 같이 저장 · 없어도 신고 가능)
//   POST /api/ai-report {op:'admin_list'}  · {op:'admin_seen', id}   (운영자만 — /api/admin 이 열리면 운영자, trip.js 와 같은 방식)
//   표: cf_ai_reports (sql/cf_ai_reports.sql)

const REASONS = ['bad', 'wrong', 'danger', 'etc'];

function json(d, s = 200) { return new Response(JSON.stringify(d), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } }); }
function sb(env) { const u = String(env.SUPABASE_URL || '').replace(/\/+$/, ''); const k = env.SUPABASE_SERVICE_ROLE_KEY || ''; return u && k ? { url: u, svc: k } : null; }
function hdr(c, extra) { return Object.assign({ apikey: c.svc, Authorization: 'Bearer ' + c.svc, 'Content-Type': 'application/json' }, extra || {}); }
function clean(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, max); }

async function userId(request, c) {
  const token = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return null;
  try {
    const r = await fetch(c.url + '/auth/v1/user', { headers: { apikey: c.svc, Authorization: 'Bearer ' + token } });
    if (!r.ok) return null;
    const u = await r.json();
    return u && u.id ? u.id : null;
  } catch { return null; }
}
async function isAdmin(request) {
  const a = request.headers.get('Authorization') || ''; if (!a) return false;
  try { const r = await fetch(new URL('/api/admin?summary=1', request.url).toString(), { headers: { Authorization: a } }); return r.ok; } catch { return false; }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const c = sb(env);
  if (!c) return json({ error: 'Supabase 설정이 없어요' }, 500);
  let b = {};
  try { b = await request.json(); } catch { b = {}; }

  if (b.op === 'admin_list' || b.op === 'admin_seen') {
    if (!(await isAdmin(request))) return json({ error: '관리자만 볼 수 있어요' }, 403);
    if (b.op === 'admin_seen') {
      const id = parseInt(b.id, 10); if (!(id > 0)) return json({ error: 'id' }, 400);
      await fetch(c.url + '/rest/v1/cf_ai_reports?id=eq.' + id, { method: 'PATCH', headers: hdr(c, { Prefer: 'return=minimal' }), body: JSON.stringify({ status: 'seen' }) });
      return json({ ok: true });
    }
    const r = await fetch(c.url + '/rest/v1/cf_ai_reports?select=id,place,reason,text,note,status,created_at&order=created_at.desc&limit=100', { headers: hdr(c) });
    if (!r.ok) return json({ error: '불러오기 실패 (' + r.status + ') — sql/cf_ai_reports.sql 을 Run 했는지 확인해 주세요' }, 500);
    return json({ reports: await r.json() });
  }

  const text = clean(b.text, 1000);
  if (!text) return json({ error: '신고할 답이 없어요' }, 400);
  const reason = REASONS.indexOf(b.reason) >= 0 ? b.reason : 'etc';
  const row = { user_id: await userId(request, c), place: clean(b.place, 20) || 'sori', reason, text, note: clean(b.note, 300) };
  const r = await fetch(c.url + '/rest/v1/cf_ai_reports', { method: 'POST', headers: hdr(c, { Prefer: 'return=minimal' }), body: JSON.stringify(row) });
  if (!r.ok) return json({ error: '신고를 저장하지 못했어요 (' + r.status + ')' }, 500);
  return json({ ok: true });
}
