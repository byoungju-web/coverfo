// functions/api/cost.js — coverfo 💸 돈이 나가는 검색의 크레딧 (v922)
// © 2026 coverfo All Rights Reserved
//
//   GET /api/cost → { ok, places, near, more, search }   1번 크레딧 (화면 표시용)
//
// · 원가(2026-12 구글·Brave 가격표, 1달러 1,450원): 구글 장소 검색 1번 약 51원 · 구글 상세+사진 약 39원 · Brave 웹 검색 약 7원
//   충전 크레딧은 가장 싸게 팔 때 1개 79원(부가세·결제 수수료를 빼면 약 69원) → 그 값으로도 원가가 나오게 정함
// · 바꾸기(코드 수정 없이): Cloudflare 변수 COST_PLACES · COST_NEAR · COST_MORE · COST_SEARCH (0.1 단위, 0 이면 무료)
// · 0.1 크레딧 단위는 통역톡과 같은 묶음(cf_tr_pack)에서 꺼낸다 → 새 SQL 없음. 결제·충전 코드는 건드리지 않음 (cf_spend 만 부름)
// · 크레딧 기록에는 기능 이름만 남기고 찾은 말은 적지 않는다
const BASE = { places: 1, near: 1, more: 0.7, search: 0.2 };
const NAME = { places: '해외 장소 목록', near: '해외 내주변', more: '해외 장소 사진·영업시간', search: '웹 검색' };
const KEY = { places: 'COST_PLACES', near: 'COST_NEAR', more: 'COST_MORE', search: 'COST_SEARCH' };

export function costOf(env, k) {
  const v = env[KEY[k]], n = Number(v);
  return v !== undefined && String(v).trim() !== '' && Number.isFinite(n) && n >= 0 ? Math.round(n * 10) / 10 : BASE[k];
}
/* 부르기 전에 뺀다. n = 바깥 회사를 부르는 횟수. 돌려줌: { ok, cost, undo } 또는 { ok:false, out } (out = 화면에 그대로 줄 답) */
export async function pay(env, uid, k, n = 1) {
  const tenths = Math.round(costOf(env, k) * 10) * n, cost = tenths / 10;
  if (!tenths) return { ok: true, cost: 0, undo: async () => {} };
  const c = sb(env), no = (error, extra) => ({ ok: false, out: Object.assign({ ok: false, error, note: error, items: [] }, extra || {}) });
  if (!c || !uid) return no('크레딧을 확인하지 못했어요. 잠시 뒤 다시 해 주세요.');
  try {
    let t = await rpc(c, 'cf_tr_take', { p_user: uid, p_need: tenths });
    if (!(t && t.ok)) {
      const whole = Math.max(1, Math.ceil((tenths - ((t && t.left) || 0)) / 10));
      if (!(await spend(c, uid, whole, '[' + NAME[k] + ']'))) return no('크레딧이 부족해요 (' + NAME[k] + ' ' + cost + '크레딧)', { needCredit: true, need: cost });
      await rpc(c, 'cf_tr_add', { p_user: uid, p_add: whole * 10 });
      t = await rpc(c, 'cf_tr_take', { p_user: uid, p_need: tenths });
      if (!(t && t.ok)) return no('크레딧을 확인하지 못했어요. 잠시 뒤 다시 해 주세요.');
    }
    let back = false;
    return { ok: true, cost, undo: async () => { if (back) return; back = true; await rpc(c, 'cf_tr_add', { p_user: uid, p_add: tenths }).catch(() => {}); } };
  } catch { return no('크레딧을 확인하지 못했어요. 잠시 뒤 다시 해 주세요.'); }
}
async function spend(c, uid, cost, label) {
  for (const kind of ['relay', 'chat']) {
    let r; try { r = await rpc(c, 'cf_spend', { p_user: uid, p_cost: cost, p_kind: kind, p_prompt: label }); } catch { continue; }
    if (!r || !r.ok) return false;
    if (r.job_id != null) await fetch(c.url + '/rest/v1/cf_jobs?id=eq.' + encodeURIComponent(r.job_id), { method: 'PATCH', headers: { ...hdr(c), Prefer: 'return=minimal' }, body: JSON.stringify({ status: 'done', updated_at: new Date().toISOString() }) }).catch(() => {});
    return true;
  }
  throw new Error('spend');
}
function sb(env) { const url = String(env.SUPABASE_URL || '').replace(/\/+$/, ''), svc = env.SUPABASE_SERVICE_ROLE_KEY || ''; return url && svc ? { url, svc } : null; }
function hdr(c) { return { apikey: c.svc, Authorization: 'Bearer ' + c.svc, 'Content-Type': 'application/json' }; }
async function rpc(c, name, args) {
  const r = await fetch(c.url + '/rest/v1/rpc/' + name, { method: 'POST', headers: hdr(c), body: JSON.stringify(args), signal: AbortSignal.timeout(8000) });
  const t = await r.text(); if (!r.ok) throw new Error('rpc ' + r.status);
  return JSON.parse(t);
}
export function onRequestGet({ env }) {
  return new Response(JSON.stringify({ ok: true, places: costOf(env, 'places'), near: costOf(env, 'near'), more: costOf(env, 'more'), search: costOf(env, 'search') }), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}
