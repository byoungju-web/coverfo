// functions/api/activity.js — coverfo 📒 활동 기록 (v598) — 내 크레딧 잔액과 최근 크레딧 사용 내역 (읽기만)
// © 2026 coverfo All Rights Reserved
//
// GET /api/activity   (Authorization: Bearer coverfo 로그인키)
//   → { ok, balance:{ paid, free }, jobs:[{ kind, label, cost, at, status }] }   최근 60줄
// · cf_credits(잔액) · cf_jobs(크레딧을 쓸 때마다 cf_spend 가 남기는 줄)를 읽기만 한다. 결제·충전·차감 코드는 쓰지도 건드리지도 않는다.
// · 화면(/activity/)이 이것과 AI 전화 기록(이 기기)·받은 결과(포도랑 통화 서버)·AI 대화(/api/pal)를 한 줄로 모아 보여 준다.

export async function onRequestGet(context) {
  const env = context.env || {};
  const url = String(env.SUPABASE_URL || '').replace(/\/+$/, ''), svc = env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!url || !svc) return json({ error: 'Supabase 설정이 없습니다' }, 500);
  const token = (context.request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return json({ error: '로그인이 필요합니다', login: true }, 401);
  const H = { apikey: svc, Authorization: 'Bearer ' + svc };
  let uid = '';
  try {
    const r = await fetch(url + '/auth/v1/user', { headers: { apikey: svc, Authorization: 'Bearer ' + token } });
    const u = r.ok ? await r.json() : null; uid = u && u.id || '';
  } catch {}
  if (!uid) return json({ error: '로그인이 필요합니다', login: true }, 401);
  try {
    const [cr, jr] = await Promise.all([
      fetch(url + '/rest/v1/cf_credits?select=balance,free_balance&user_id=eq.' + uid, { headers: H }),
      fetch(url + '/rest/v1/cf_jobs?select=kind,prompt,cost,status,created_at&user_id=eq.' + uid + '&status=neq.deleted&order=created_at.desc&limit=60', { headers: H }),
    ]);
    const c = cr.ok ? (await cr.json())[0] : null;
    const J = jr.ok ? await jr.json() : [];
    const jobs = J.map((x) => ({ kind: String(x.kind || ''), label: String(x.prompt || '').replace(/\s+/g, ' ').trim().slice(0, 60), cost: Number(x.cost || 0), at: x.created_at, status: x.status || '' }));
    return json({ ok: true, balance: { paid: c ? Number(c.balance || 0) : 0, free: c ? Number(c.free_balance || 0) : 0 }, jobs });
  } catch (e) {
    return json({ error: '기록을 불러오지 못했어요' }, 500);
  }
}

function json(data, status) {
  return new Response(JSON.stringify(data), { status: status || 200, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}
