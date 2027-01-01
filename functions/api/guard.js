// functions/api/guard.js — coverfo 🚨 운영자 보안 알림 · 아침 보고 · 🛑 긴급 멈춤 (v906)
// © 2026 coverfo All Rights Reserved
//   POST { op:'tick' }  (헤더 X-Cf-Tick = cf_cron_key.token · Supabase 가 5분마다) → 살피고 못 보낸 알림을 텔레그램·이메일로
//   운영자(이메일 + 6자리 인증번호 — admin-gate.js)만:
//   GET                                   → 지금 상태 · 최근 알림 30개
//   POST { op:'test' }                    → 시험 알림을 바로 보내고 결과를 알려 줌
//   POST { op:'conf', tg, mail }          → 받는 방법 켜고 끄기
//   POST { op:'stop', signup, ai }        → 긴급 멈춤 켜고 끄기 (이것도 알림으로 감)
//   Cloudflare 비밀값:  RESEND_API_KEY (이메일 · 없으면 텔레그램만)
//     선택: ALERT_EMAIL (받을 메일 · 없으면 ADMIN_EMAILS 의 첫 번째) · ALERT_FROM (보내는 메일 · 없으면 Resend 시험 주소)
//   텔레그램은 이미 쓰는 봇(TG_BOT_TOKEN)으로, 운영자가 설정 → 📨 텔레그램 연결 을 해 둔 대화방에 보냄
//   · 알림에 회원의 이메일·이름을 넣지 않음. 결제·충전 코드는 건드리지 않음
//   · 긴급 멈춤 표시는 R2 의 sys/stop.json (밖에서 못 여는 칸) — functions/_middleware.js 가 읽음
import { otpNeed, OTP_MSG } from './admin-gate.js';
import { costTick } from './cost-guard.js';   // v926 💰
import { swTick } from './switch.js';   // v936 🛑 안전 스위치
import { liveSweep } from './live-watch.js';   // v930 ⏱ 크레딧이 안 나가는 말로 대화 끊기

const STOP = 'sys/stop.json', STATE = 'sys/guard.json', WATCH = 'sys/guard-watch.json';
export const STOP_MSG = '지금은 AI 기능을 잠시 멈췄어요. 조금 뒤 다시 해 주세요. (AI features are paused for now.)';
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const cfg = (env) => ({ url: String(env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').replace(/\/+$/, ''), svc: env.SUPABASE_SERVICE_ROLE_KEY || '', admins: String(env.ADMIN_EMAILS || '').toLowerCase().split(/[,\s]+/).filter(Boolean) });
async function db(c, method, path, body) {
  const r = await fetch(c.url + '/rest/v1/' + path, { method, headers: { apikey: c.svc, Authorization: 'Bearer ' + c.svc, 'Content-Type': 'application/json', Prefer: method === 'GET' || path.startsWith('rpc/') ? '' : 'return=minimal' }, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error('db ' + r.status); const t = await r.text(); return t ? JSON.parse(t) : null;
}
const getJ = async (env, k) => { try { const o = env.MEDIA && (await env.MEDIA.get(k)); return o ? JSON.parse(await o.text()) : null; } catch { return null; } };
const putJ = async (env, k, v) => { try { await env.MEDIA.put(k, JSON.stringify(v), { httpMetadata: { contentType: 'application/json' } }); return true; } catch { return false; } };
const same = (a, b) => { a = String(a || ''); b = String(b || ''); if (a.length < 16 || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };

/* ── 긴급 멈춤 (미들웨어가 요청마다 물어봄 · 서버마다 15초 기억) ── */
let SEEN = { at: 0, ai: false };
export async function aiStopped(env) {
  if (Date.now() - SEEN.at < 15e3) return SEEN.ai;
  const s = await getJ(env, STOP); SEEN = { at: Date.now(), ai: !!(s && s.ai) }; return SEEN.ai;
}

/* ── 보내기 ── */
async function sendTg(env, chats, text) {
  if (!env.TG_BOT_TOKEN) return 'no-bot'; if (!chats || !chats.length) return 'no-link';
  let ok = false;
  for (const id of chats) { try { const r = await fetch('https://api.telegram.org/bot' + env.TG_BOT_TOKEN + '/sendMessage', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: id, text: text.slice(0, 3900), disable_web_page_preview: true }), signal: AbortSignal.timeout(10000) }); const j = await r.json(); if (j && j.ok) ok = true; } catch {} }
  return ok ? 'ok' : 'fail';
}
const mailTo = (env) => String(env.ALERT_EMAIL || '').trim() || cfg(env).admins[0] || '';
async function sendMail(env, subject, text) {
  const key = String(env.RESEND_API_KEY || '').trim(), to = mailTo(env); if (!key) return 'no-key'; if (!to) return 'no-to';
  try {
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: String(env.ALERT_FROM || '').trim() || 'coverfo <onboarding@resend.dev>', to: [to], subject: subject.slice(0, 150), text }), signal: AbortSignal.timeout(10000) });
    return r.ok ? 'ok' : r.status === 401 ? 'bad-key' : r.status === 403 ? 'not-own' : r.status === 429 ? 'limit' : 'fail';
  } catch { return 'fail'; }
}
const ICON = { login: '🔑', otp: '🔐', mfa: '🔐', signup: '👥', users: '👥', block: '🛡', credit: '💸', cost: '💰', manual: '💳', report: '📋', stop: '🛑', test: '🔔', db: '🚨' };
const line = (a) => (ICON[a.kind] || '🚨') + ' ' + a.title + (a.body ? '\n' + a.body : '');
const FOOT = '\n\n확인: coverfo → 설정 → 🌍 나라별 준비 현황 → 🚨 보안 · 💰 비용';

async function deliver(env, c, s) {
  const L = s.pending || []; if (!L.length) return { sent: 0 };
  const tl = s.tg_on ? L.filter((a) => !a.tg) : [], ml = s.mail_on ? L.filter((a) => !a.mail) : [];
  const [t, m] = await Promise.all([
    tl.length ? sendTg(env, s.chats, tl.map(line).join('\n\n') + FOOT) : '',
    ml.length ? sendMail(env, '[coverfo] ' + (ICON[ml[0].kind] || '🚨') + ' ' + ml[0].title + (ml.length > 1 ? ' 외 ' + (ml.length - 1) + '건' : ''), ml.map(line).join('\n\n') + FOOT) : '']);
  /* 받는 곳을 아직 준비하지 않은 쪽은 기다리지 않음 */
  const td = ['ok', 'no-bot', 'no-link'].includes(t), md = ['ok', 'no-key', 'no-to'].includes(m);
  if (td) await db(c, 'PATCH', 'cf_guard_log?id=in.(' + tl.map((a) => a.id).join(',') + ')', { tg_ok: true });
  if (md) await db(c, 'PATCH', 'cf_guard_log?id=in.(' + ml.map((a) => a.id).join(',') + ')', { mail_ok: true });
  return { sent: L.length, tg: t, mail: m };
}
async function run(env, c) {
  const s = await db(c, 'POST', 'rpc/cf_guard_scan', { p_admins: c.admins }); await costTick(env, s.pending);   // v926 💰 한도 맞추기 · 아침 보고에 원가 한 줄
  await liveSweep(env).catch(() => {});   // v930
  await swTick(env).catch(() => {});   // v936 시간이 다 된 스위치 지우기 · 데이터베이스와 맞춤
  const d = await deliver(env, c, s);
  const cur = await getJ(env, STOP); if (!cur || !!cur.ai !== !!s.stop_ai) await putJ(env, STOP, { ai: !!s.stop_ai, at: Date.now() });   // 데이터베이스에 적힌 것과 맞춤
  await putJ(env, STATE, { at: Date.now(), chats: s.tg_on ? s.chats : [], mail: !!s.mail_on, d });
  return { ok: true, errs: s.errs, ...d };
}

/* ── 이중 감시: 텔레그램 깨우기 워커(1분마다 /api/tg?op=due)가 부름. 데이터베이스나 살피기가 멈추면 알림 ── */
export async function watch(env) {
  if (!env.MEDIA || new Date().getUTCMinutes() % 5) return;
  const st = await getJ(env, STATE); if (!st || !st.at) return;   // 아직 시작 전
  const w = (await getJ(env, WATCH)) || {}, c = cfg(env), now = Date.now(); let bad = '';
  try { await db(c, 'GET', 'cf_guard_conf?select=id&limit=1'); if (now - st.at > 25 * 6e4) bad = 'scan'; } catch { bad = 'db'; }
  const n = bad ? (w.n || 0) + 1 : 0, was = w.told || 0; let told = bad ? was : 0;
  if (bad && n >= 2 && now - was > 3 * 36e5) {
    const a = bad === 'db' ? { kind: 'db', title: '데이터베이스가 응답하지 않아요', body: '로그인과 회원 기능이 안 될 수 있어요. Supabase 화면과 status.supabase.com 을 확인하세요.' } : { kind: 'db', title: '보안 살피기가 멈췄어요', body: '25분 넘게 살피지 못했어요. Supabase 의 예약 실행(coverfo-guard)이 켜져 있는지 확인하세요.' };
    const [t, m] = await Promise.all([sendTg(env, st.chats, line(a)), st.mail ? sendMail(env, '[coverfo] 🚨 ' + a.title, line(a)) : '']); if (t === 'ok' || m === 'ok') told = now;
  }
  if (!bad && was) await Promise.all([sendTg(env, st.chats, '✅ 다시 정상이에요. 데이터베이스와 보안 살피기가 돌아가고 있어요.'), st.mail ? sendMail(env, '[coverfo] ✅ 다시 정상이에요', '데이터베이스와 보안 살피기가 돌아가고 있어요.') : '']);
  await putJ(env, WATCH, { at: now, n, told });
}

async function operator(c, request) {
  const a = request.headers.get('Authorization') || ''; if (!/^Bearer\s+\S/i.test(a)) return { err: J({ error: '로그인이 필요해요' }, 401) };
  const r = await fetch(c.url + '/auth/v1/user', { headers: { apikey: c.svc, Authorization: a } }); const u = r.ok ? await r.json() : null;
  if (!u || !u.id) return { err: J({ error: '로그인이 필요해요' }, 401) };
  if (!u.email || !c.admins.includes(String(u.email).toLowerCase())) return { err: J({ error: '운영자만 쓸 수 있어요' }, 403) };
  const need = otpNeed(request, u); return need ? { err: J({ error: OTP_MSG[need], need }, 403) } : { user: u };
}
async function status(env, c, uid) {
  let conf = null, log = [], tg = [];
  try { [conf, log, tg] = await Promise.all([db(c, 'GET', 'cf_guard_conf?id=eq.1&select=*').then((x) => x && x[0]), db(c, 'GET', 'cf_guard_log?select=id,kind,title,body,at,tg_ok,mail_ok&order=id.desc&limit=30'), db(c, 'GET', 'cf_tg?select=chat_id&user_id=eq.' + uid)]); } catch {}
  const w = await getJ(env, WATCH), s = await getJ(env, STOP), to = mailTo(env);
  return { ok: true, ready: !!conf, conf, log: log || [], bot: !!env.TG_BOT_TOKEN, linked: !!(tg && tg.length), key: !!env.RESEND_API_KEY, to: to.replace(/^(.{2})[^@]*/, '$1***'), watch: w && w.at ? Date.now() - w.at < 20 * 6e4 : false, stop: { ai: !!(s && s.ai), signup: !!(conf && conf.stop_signup) }, media: !!env.MEDIA };
}

export async function onRequestGet({ request, env }) {
  try { const c = cfg(env); if (!c.url || !c.svc) return J({ error: '서버 설정이 없어요' }, 500); const o = await operator(c, request); return o.err || J(await status(env, c, o.user.id)); } catch { return J({ error: '불러오지 못했어요' }, 500); }
}
export async function onRequestPost({ request, env }) {
  try {
    const c = cfg(env); if (!c.url || !c.svc) return J({ error: '서버 설정이 없어요' }, 500);
    let b = {}; try { b = (await request.json()) || {}; } catch {}
    if (b.op === 'tick') { const k = request.headers.get('X-Cf-Tick') || ''; if (k.length < 32) return J({ error: '열쇠가 맞지 않아요' }, 403); const a = await db(c, 'GET', 'cf_cron_key?id=eq.1&select=token'); return a && a[0] && same(k, a[0].token) ? J(await run(env, c)) : J({ error: '열쇠가 맞지 않아요' }, 403); }
    const o = await operator(c, request); if (o.err) return o.err; const now = new Date().toISOString();
    if (b.op === 'test') {
      const t = await db(c, 'GET', 'cf_tg?select=chat_id&user_id=eq.' + o.user.id), a = { kind: 'test', title: '시험 알림이에요', body: '이 글이 보이면 위험할 때도 여기로 와요.' };
      const [x, y] = await Promise.all([sendTg(env, (t || []).map((v) => v.chat_id), line(a)), sendMail(env, '[coverfo] 🔔 시험 알림이에요', line(a))]);
      await db(c, 'POST', 'cf_guard_log', { k: 'test:' + Date.now(), kind: 'test', title: a.title, body: '', tg_ok: true, mail_ok: true }); return J({ ok: true, tg: x, mail: y });
    }
    if (b.op === 'conf') { const p = {}; if (typeof b.tg === 'boolean') p.tg_on = b.tg; if (typeof b.mail === 'boolean') p.mail_on = b.mail; if (Object.keys(p).length) await db(c, 'PATCH', 'cf_guard_conf?id=eq.1', p); return J(await status(env, c, o.user.id)); }
    if (b.op === 'stop') {
      const p = {}, W = []; if (typeof b.signup === 'boolean') { p.stop_signup = b.signup; W.push('새 가입 ' + (b.signup ? '멈춤' : '다시 열기')); } if (typeof b.ai === 'boolean') { p.stop_ai = b.ai; W.push('AI 기능 ' + (b.ai ? '멈춤' : '다시 열기')); }
      if (!W.length) return J({ error: '무엇을 멈출지 골라 주세요' }, 400);
      if (typeof b.ai === 'boolean') { if (!(await putJ(env, STOP, { ai: b.ai, at: Date.now() }))) return J({ error: '멈춤을 저장하지 못했어요. 다시 눌러 주세요.' }, 500); SEEN = { at: 0, ai: false }; }
      p.stop_at = now; await db(c, 'PATCH', 'cf_guard_conf?id=eq.1', p);
      await db(c, 'POST', 'cf_guard_log', { k: 'stop:' + Date.now(), kind: 'stop', title: '긴급 멈춤을 바꿨어요', body: W.join(' · ') + '\n본인이 한 일이 아니면 구글 비밀번호를 바로 바꾸세요.' }).catch(() => {});
      return J(await status(env, c, o.user.id));
    }
    return J({ error: '모르는 요청이에요' }, 400);
  } catch { return J({ error: '처리하지 못했어요. 잠시 뒤 다시 해 주세요.' }, 500); }
}
