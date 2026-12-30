// functions/api/admin-gate.js — coverfo 🔐 운영자 2단계 확인 · 숨긴 주소 (v903)
// © 2026 coverfo All Rights Reserved
//   운영자 이메일이 맞는 것까지 확인한 '뒤에' 부른다. (주소로 열리는 API 아님 — 다른 서버 파일이 가져다 씀)
//   · otpNeed(request, user) → '' 통과 · 'enroll' 아직 인증 앱을 등록하지 않음 · 'otp' 6자리 번호가 필요함(처음 · 12시간 지남)
//       user 는 Supabase 가 그 로그인키를 확인하고 돌려준 것이어야 한다 → 그래서 로그인키 안의 aal·amr 도 믿을 수 있음
//   · pathOk(env, 이름) → 관리자 화면 주소 /admin/<이름> 이 맞는지. 이름은 코드에 그대로 적지 않고 알아볼 수 없는 값(SHA-256)으로만 둠
//     바꾸려면 Cloudflare 환경 변수 ADMIN_PATH 에 새 이름(영문 소문자·숫자·-·_ 6~40자)을 넣으면 그 이름만 열림
//   쓰는 곳: api/admin.js · api/geo-policy.js · api/india.js · admin/[[path]].js (실용앱·여행·신고·파트너는 /api/admin 을 거쳐 함께 막힘)

export const OTP_HOURS = 12;
export const OTP_MSG = { enroll: '인증 앱을 먼저 등록해 주세요 (설정 → 🌍 나라별 준비 현황)', otp: '인증번호를 넣어 주세요 (설정 → 🌍 나라별 준비 현황)' };

function claims(request) {
  try {
    const p = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim().split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(p + '='.repeat((4 - (p.length % 4)) % 4))) || {};
  } catch { return {}; }
}
export function otpCount(user) { return ((user && user.factors) || []).filter((f) => f && f.factor_type === 'totp' && f.status === 'verified').length; }
export function otpNeed(request, user) {
  if (!otpCount(user)) return 'enroll';
  const c = claims(request); if (c.aal !== 'aal2' || !user || c.sub !== user.id) return 'otp';
  const t = Math.max(0, ...(Array.isArray(c.amr) ? c.amr : []).filter((a) => a && a.method === 'totp').map((a) => Number(a.timestamp) || 0));
  return t > 0 && Date.now() / 1000 - t < OTP_HOURS * 3600 ? '' : 'otp';
}
const PATH_HASH = '427c051e805262904f08b701ad37eddcda9065e4853440b9e7024e5449e744c7';
export async function pathOk(env, name) {
  const n = String(name || '').toLowerCase(); if (!/^[a-z0-9_-]{6,40}$/.test(n)) return false;
  const set = String((env && env.ADMIN_PATH) || '').trim().toLowerCase(); if (set) return n === set;
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('coverfo-admin:' + n)));
  return [...d].map((v) => v.toString(16).padStart(2, '0')).join('') === PATH_HASH;
}
export function gone() {
  return new Response('<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>없는 페이지 · coverfo</title></head><body style="margin:0;padding:64px 20px;text-align:center;font:16px/1.6 system-ui,sans-serif;color:#241A45"><p>없는 페이지예요.</p><a href="/" style="color:#5b3df5">홈으로</a></body></html>', { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
}
