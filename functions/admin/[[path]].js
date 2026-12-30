// functions/admin/[[path]].js — coverfo 🔐 관리자 화면 주소 (v903)
// © 2026 coverfo All Rights Reserved
//   /admin/<이름> → 결제·회원 화면(admin.js) · /admin/<이름>/apps → 실용앱 관리 화면(apps-admin.js) · 이름이 틀리면 없는 페이지
//   설정 화면 어디에도 이 주소를 적거나 이어 두지 않음. 주소를 알아도 운영자 로그인 + 6자리 인증번호를 서버가 확인해야 내용이 나옴 (api/admin-gate.js)
import { HTML as ADMIN } from '../admin.js';
import { HTML as APPS } from '../apps-admin.js';
import { pathOk, gone } from '../api/admin-gate.js';

export async function onRequestGet({ params, env }) {
  const p = [].concat((params && params.path) || []).filter(Boolean);
  const h = p.length === 1 ? ADMIN : p.length === 2 && p[1] === 'apps' ? APPS : ''; if (!h || !(await pathOk(env, p[0]))) return gone();
  return new Response(h, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY' } });
}
