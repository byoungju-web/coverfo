// functions/api/partner.js — coverfo 🤝 제휴 · 국가 파트너 (v646)
// © 2026 coverfo All Rights Reserved
//
// GET  /api/partner?op=me                    → { ok, login, admin, partner:{status, code, name, country, …}|null, stats|null }
// POST /api/partner {op:'apply', name, country, email, plan, agree:true, adult:true, ver}
//      {op:'attach', code}                   ← /cf-partner-ref.js 가 로그인 뒤 1번 (파트너 링크로 들어와 7일 안에 가입한 사람만)
//      {op:'quit'}                           ← 해지 요청 기록 (약정서 제9조 · 실제 종료는 운영자가)
//      관리자: {op:'admin_list'} · {op:'admin_decide', id, status:'approved'|'rejected'|'ended', note} · {op:'admin_open', open:true|false}
//
// · 🔒 제휴 닫기 (관리자만): 닫혀 있으면 신청한 적 없는 사람에게는 내용을 주지 않고(open:false), 새 신청·새 귀속을 받지 않는다.
//   이미 신청·허가된 파트너는 계약 관계라 자기 진행 상황·대시보드는 계속 볼 수 있다
// · 관리자 = 아래 ADMIN_EMAILS 로그인 계정 또는 기존 /api/admin 이 열리는 계정
//
// · 표: cf_partners · cf_partner_refs (sql/cf_partner.sql)
// · 대시보드 숫자는 모두 실제 기록: 가입 수 = cf_partner_refs · 크레딧 매출 = 귀속된 이용자의 cf_orders(paid, 귀속 뒤 결제)
//   − cf_refunds(done) · 파트너 본인 결제는 귀속 자체가 안 됨 (약정서 제6조)
// · 수익률은 약정서 제7조 그대로 계산한 "예상" — 실제 정산은 운영자가 확정 (제8조)
// · 결제 · 충전 · 환불 코드는 건드리지 않고 표를 읽기만 한다. 정산 계좌 · 신분증은 받지 않는다

const AGREE_VER = '2026-12';
const COUNTRY = { US: '미국', JP: '일본', VN: '베트남', TH: '태국', PH: '필리핀', ID: '인도네시아', CA: '캐나다', AU: '호주' };
const ATTACH_DAYS = 7;
const ADMIN_EMAILS = ['hasin7jk@gmail.com'];   // 가입하고 7일 안에 처음 들어온 파트너 링크만 귀속

export async function onRequestGet(context) {
  const { request, env } = context;
  const c = sb(env); if (!c) return json({ error: 'Supabase 설정이 없습니다' }, 500);
  const u = await user(request, c);
  if (!u) return json({ ok: true, login: false, admin: false, open: await isOpen(c), partner: null, stats: null });
  const admin = await adminOf(request, u);
  const open = await isOpen(c);
  const rows = await get(c, `cf_partners?user_id=eq.${u.id}&select=id,name,country,email,plan,status,code,admin_note,quit_req_at,created_at,decided_at,ended_at`);
  if (rows === null) return json({ error: '제휴 표가 아직 없어요 (sql/cf_partner.sql 을 먼저 실행해 주세요)' }, 500);
  const p = rows[0] || null;
  if (!open && !admin && !p) return json({ ok: true, login: true, admin: false, open: false, partner: null, stats: null });
  const stats = p && (p.status === 'approved' || p.status === 'ended') && p.code ? await statsOf(c, p, u.id) : null;
  return json({ ok: true, login: true, admin, open, email: u.email || '', partner: p, stats, ver: AGREE_VER });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const c = sb(env); if (!c) return json({ error: 'Supabase 설정이 없습니다' }, 500);
  let b = {}; try { b = await request.json(); } catch { return json({ error: '잘못된 요청입니다' }, 400); }
  const u = await user(request, c);
  if (!u) return json({ error: '로그인이 필요합니다', login: true }, 401);
  const op = String(b.op || '');

  if (op === 'apply') {
    const name = clean(b.name, 40), country = COUNTRY[b.country] ? b.country : '', email = clean(b.email, 120), plan = clean(b.plan, 600);
    if (name.length < 2) return json({ error: '이름을 2글자 이상 적어 주세요' }, 400);
    if (!country) return json({ error: '나라를 골라 주세요' }, 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json({ error: '연락받을 이메일을 정확히 적어 주세요' }, 400);
    if (plan.length < 10) return json({ error: '홍보 계획을 10글자 이상 적어 주세요' }, 400);
    if (b.adult !== true) return json({ error: '만 19세 이상(성년)만 신청할 수 있어요' }, 400);
    if (b.agree !== true || b.ver !== AGREE_VER) return json({ error: '파트너 약정서를 읽고 동의해 주세요' }, 400);
    if (!(await isOpen(c))) return json({ error: '지금은 제휴 신청을 받지 않아요', closed: true }, 403);
    const cur = await get(c, `cf_partners?user_id=eq.${u.id}&select=id,status`);
    if (cur && cur[0]) {
      if (cur[0].status !== 'rejected') return json({ error: '이미 신청했어요 — 아래에서 진행 상황을 볼 수 있어요' }, 409);
      await patch(c, `cf_partners?id=eq.${cur[0].id}`, { name, country, email, plan, agree_ver: AGREE_VER, agreed_at: new Date().toISOString(), status: 'pending', admin_note: '', decided_at: null, created_at: new Date().toISOString() });
      return json({ ok: true });
    }
    const ok = await insert(c, 'cf_partners', { user_id: u.id, name, country, email, plan, agree_ver: AGREE_VER, agreed_at: new Date().toISOString() });
    return ok ? json({ ok: true }) : json({ error: '신청을 저장하지 못했어요 — 잠시 뒤 다시 해 주세요' }, 500);
  }

  if (op === 'attach') {
    const code = String(b.code || '').toUpperCase().trim();
    if (!/^[A-Z]{2}-\d{3,4}$/.test(code)) return json({ ok: true, attached: false, why: 'code' });
    const made = Date.parse(u.created_at || '');
    if (!made || Date.now() - made > ATTACH_DAYS * 864e5) return json({ ok: true, attached: false, why: 'old' });
    if (!(await isOpen(c))) return json({ ok: true, attached: false, why: 'closed' });
    const have = await get(c, `cf_partner_refs?user_id=eq.${u.id}&select=code`);
    if (have && have[0]) return json({ ok: true, attached: false, why: 'already', code: have[0].code });
    const p = await get(c, `cf_partners?code=eq.${encodeURIComponent(code)}&status=eq.approved&select=id,user_id`);
    if (!p || !p[0]) return json({ ok: true, attached: false, why: 'inactive' });
    if (p[0].user_id === u.id) return json({ ok: true, attached: false, why: 'self' });
    const ok = await insert(c, 'cf_partner_refs', { user_id: u.id, code, partner_id: p[0].id });
    return json({ ok: true, attached: !!ok });
  }

  if (op === 'quit') {
    const r = await get(c, `cf_partners?user_id=eq.${u.id}&status=eq.approved&select=id`);
    if (!r || !r[0]) return json({ error: '활동 중인 파트너만 해지를 요청할 수 있어요' }, 400);
    await patch(c, `cf_partners?id=eq.${r[0].id}`, { quit_req_at: new Date().toISOString() });
    return json({ ok: true });
  }

  if (op.startsWith('admin_')) {
    if (!(await adminOf(request, u))) return json({ error: '관리자만 할 수 있어요' }, 403);
    if (op === 'admin_open') {
      const open = b.open === true;
      const ok = await upsertSetting(c, { id: 1, open, updated_at: new Date().toISOString() });
      return ok ? json({ ok: true, open }) : json({ error: '저장하지 못했어요 (sql/cf_partner.sql 을 먼저 실행해 주세요)' }, 500);
    }
    if (op === 'admin_list') {
      const list = (await get(c, 'cf_partners?select=id,name,country,email,plan,status,code,admin_note,quit_req_at,created_at,decided_at&order=created_at.desc&limit=200')) || [];
      return json({ ok: true, list });
    }
    if (op === 'admin_decide') {
      const id = parseInt(b.id, 10), st = String(b.status || ''), note = clean(b.note, 200);
      if (!(id > 0) || !['approved', 'rejected', 'ended'].includes(st)) return json({ error: '잘못된 요청입니다' }, 400);
      const r = await get(c, `cf_partners?id=eq.${id}&select=id,country,code,status`);
      if (!r || !r[0]) return json({ error: '신청을 찾지 못했어요' }, 404);
      const row = r[0], now = new Date().toISOString(), up = { status: st, admin_note: note };
      if (st === 'approved') {
        if (!row.code) up.code = await nextCode(c, row.country);
        up.decided_at = now; up.ended_at = null;
      } else if (st === 'rejected') up.decided_at = now;
      else up.ended_at = now;   // 해지 — 코드는 남지만 status 가 approved 가 아니라 새 가입이 붙지 않음 (제9조)
      await patch(c, `cf_partners?id=eq.${id}`, up);
      return json({ ok: true, code: up.code || row.code || null });
    }
  }
  return json({ error: '알 수 없는 요청입니다' }, 400);
}

/* 다음 코드: 나라 + 3자리 (US-001, US-002 …) */
async function nextCode(c, country) {
  const r = (await get(c, `cf_partners?code=like.${country}-*&select=code`)) || [];
  let n = 0; r.forEach((x) => { const m = /-(\d+)$/.exec(x.code || ''); if (m) n = Math.max(n, +m[1]); });
  return `${country}-${String(n + 1).padStart(3, '0')}`;
}

/* ── 대시보드 · 정산 리포트 (모두 실제 기록 · 한국 시각 기준 달) ── */
function kstMonth(d) { const k = new Date(d.getTime() + 9 * 36e5); return { y: k.getUTCFullYear(), m: k.getUTCMonth() }; }
function kstStart(y, m, day) { return new Date(Date.UTC(y, m, day || 1) - 9 * 36e5); }
async function statsOf(c, p, partnerUid) {
  const refs = (await get(c, `cf_partner_refs?code=eq.${encodeURIComponent(p.code)}&select=user_id,created_at&order=created_at.asc&limit=5000`)) || [];
  const now = new Date(), cm = kstMonth(now);
  const thisM = kstStart(cm.y, cm.m), lastM = kstStart(cm.y, cm.m - 1), prevM = kstStart(cm.y, cm.m - 2);
  const k = new Date(now.getTime() + 9 * 36e5), today = kstStart(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate());
  const inR = (t, a, b) => { const x = Date.parse(t); return x >= a.getTime() && (!b || x < b.getTime()); };
  const signups = { today: refs.filter((r) => inR(r.created_at, today)).length, thisMonth: refs.filter((r) => inR(r.created_at, thisM)).length, lastMonth: refs.filter((r) => inR(r.created_at, lastM, thisM)).length, prevMonth: refs.filter((r) => inR(r.created_at, prevM, lastM)).length, total: refs.length };
  /* 크레딧 매출: 귀속된 이용자의 결제 완료 주문 중 귀속 뒤 결제분 (파트너 본인은 귀속 자체가 안 됨) */
  const since = {}; refs.forEach((r) => { if (r.user_id !== partnerUid) since[r.user_id] = Date.parse(r.created_at); });
  const ids = Object.keys(since);
  let orders = [], refunds = [];
  for (let i = 0; i < ids.length; i += 100) {
    const chunk = ids.slice(i, i + 100).join(',');
    orders = orders.concat((await get(c, `cf_orders?user_id=in.(${chunk})&status=eq.paid&select=order_id,user_id,amount,paid_at,created_at&paid_at=gte.${prevM.toISOString()}`)) || []);
  }
  const oids = orders.filter((o) => Date.parse(o.paid_at || o.created_at) >= (since[o.user_id] || 0)).map((o) => o.order_id);
  for (let i = 0; i < oids.length; i += 100) {
    refunds = refunds.concat((await get(c, `cf_refunds?order_id=in.(${oids.slice(i, i + 100).map((x) => '"' + String(x).replace(/"/g, '') + '"').join(',')})&status=eq.done&select=order_id,amount`)) || []);
  }
  const refundOf = {}; refunds.forEach((r) => { refundOf[r.order_id] = (refundOf[r.order_id] || 0) + (r.amount || 0); });
  const month = (a, b) => {
    let gross = 0, ref = 0;
    orders.forEach((o) => { const t = o.paid_at || o.created_at; if (Date.parse(t) < (since[o.user_id] || 0) || !inR(t, a, b)) return; gross += o.amount || 0; ref += Math.min(o.amount || 0, refundOf[o.order_id] || 0); });
    return { gross, refunded: ref, net: Math.max(0, gross - ref), refundRate: gross ? ref / gross : 0 };
  };
  const salesThis = month(thisM), salesLast = month(lastM, thisM), salesPrev = month(prevM, lastM);
  /* 제7조: 지난달 조건 → 이번 달 등급 (골드는 그달 환불율 3% 넘으면 실버로 정산 · 2개월 연속 미달 하락은 운영자가 확정) */
  const tier = (sign, rr) => (sign >= 500 && rr <= 0.03 ? 'gold' : sign >= 100 ? 'silver' : 'start');
  const RATE = { start: 0.05, silver: 0.07, gold: 0.1 };
  let cur = tier(signups.lastMonth, salesLast.refundRate);
  if (cur === 'gold' && salesThis.refundRate > 0.03) cur = 'silver';
  const lastTier = tier(signups.prevMonth, salesPrev.refundRate);
  return {
    signups, sales: { thisMonth: salesThis, lastMonth: salesLast },
    tier: cur, rate: RATE[cur], lastTier, lastRate: RATE[lastTier],
    estimate: Math.floor(salesThis.net * RATE[cur]), lastEstimate: Math.floor(salesLast.net * RATE[lastTier]),
    month: `${cm.y}-${String(cm.m + 1).padStart(2, '0')}`,
  };
}

/* ── 공통 (ticket.js 와 같은 방식) ── */
async function get(c, path) { try { const r = await fetch(`${c.url}/rest/v1/${path}`, { headers: hdr(c) }); return r.ok ? await r.json() : null; } catch { return null; } }
async function patch(c, path, body) { try { await fetch(`${c.url}/rest/v1/${path}`, { method: 'PATCH', headers: hdr(c, { Prefer: 'return=minimal' }), body: JSON.stringify(body) }); } catch {} }
async function insert(c, table, row) { try { const r = await fetch(`${c.url}/rest/v1/${table}`, { method: 'POST', headers: hdr(c, { Prefer: 'return=minimal' }), body: JSON.stringify(row) }); return r.ok; } catch { return false; } }
async function isOpen(c) { const r = await get(c, 'cf_partner_settings?id=eq.1&select=open'); return !(r && r[0] && r[0].open === false); }
async function upsertSetting(c, row) { try { const r = await fetch(`${c.url}/rest/v1/cf_partner_settings?on_conflict=id`, { method: 'POST', headers: hdr(c, { Prefer: 'resolution=merge-duplicates,return=minimal' }), body: JSON.stringify(row) }); return r.ok; } catch { return false; } }
async function adminOf(request, u) { if (u && ADMIN_EMAILS.includes(String(u.email || '').toLowerCase())) return true; return isAdmin(request); }
async function isAdmin(request) {
  const a = request.headers.get('Authorization') || ''; if (!a) return false;
  try { const r = await fetch(new URL('/api/admin?summary=1', request.url).toString(), { headers: { Authorization: a } }); return r.ok; } catch { return false; }
}
function clean(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max); }
function json(d, s = 200) { return new Response(JSON.stringify(d), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } }); }
function sb(env) { const u = String(env.SUPABASE_URL || '').replace(/\/+$/, ''); const k = env.SUPABASE_SERVICE_ROLE_KEY || ''; return u && k ? { url: u, svc: k } : null; }
function hdr(c, extra) { return Object.assign({ apikey: c.svc, Authorization: 'Bearer ' + c.svc, 'Content-Type': 'application/json' }, extra || {}); }
async function user(request, c) {
  const token = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return null;
  try {
    const r = await fetch(c.url + '/auth/v1/user', { headers: { apikey: c.svc, Authorization: 'Bearer ' + token } });
    if (!r.ok) return null;
    const u = await r.json();
    return u && u.id && /^[0-9a-f-]{36}$/i.test(u.id) ? u : null;
  } catch { return null; }
}
