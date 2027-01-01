// functions/api/switch-stop.js — coverfo 🛑 안전 스위치: 예약 연결 끄기 · 나이 다시 확인 (v937) — 화면에 넘겨 줄 것 만들기 (주소로 열리는 API 아님)
// © 2026 coverfo All Rights Reserved
//   · 꺼 둔 것이 있을 때만 { l: 꺼 둔 예약 종류, u: 그 종류의 나라별 회사 주소, a: 나이 확인을 켠 때, m: 나이 } 를 만듦. 없으면 null → 화면에 아무것도 더하지 않음
//   · 나라별 회사 주소는 geo-config.js (LINK · APPS · RIDE) 가 원본. 어느 나라에나 있는 곳(우버·쿠팡·호텔스닷컴 …)은 public/cf-stop.js 에 적음
//   쓰는 곳: _middleware.js (화면 <head> 에 넣음) · geo-policy.js (이미 열려 있던 화면이 다시 물을 때)
import { APPS, RIDE, GROUPS, COMMON } from './geo-config.js';

export const KINDS = ['taxi', 'food', 'stay', 'train', 'shop'];
const STORE = /^https:\/\/(play\.google\.com|apps\.apple\.com)\//;
const short = (u) => { try { return STORE.test(u) ? u : new URL(u).hostname; } catch { return ''; } };   /* 앱 가게는 주소 전체로, 나머지는 회사 이름(호스트)으로 비교 */
const urls = (x) => (Array.isArray(x) ? x : [x]).slice(0, 1).flatMap((u) => (u && typeof u === 'object' ? [u.ios, u.and, u.web] : [u])).filter((u) => /^https?:/.test(String(u || '')));
let MEMO = null;
function hosts() {
  if (MEMO) return MEMO;
  const S = { taxi: [], food: [], train: [] };
  for (const k in APPS.taxi) S.taxi.push(APPS.taxi[k].ios, APPS.taxi[k].and, APPS.taxi[k].web);
  for (const k in APPS.food) S.food.push(APPS.food[k].web);
  for (const c in RIDE) for (const k of ['train', 'trainInfo', 'bus']) if (RIDE[c][k]) S.train.push(...urls(RIDE[c][k]));
  for (const k in S) S[k] = [...new Set(S[k].map(short).filter(Boolean))];
  return (MEMO = S);
}
const at = (o, c) => (o ? o[c] || o['*'] || '' : '');
export function stopOf(cc) {
  const s = globalThis.__cfSw, c = String(cc || '').slice(0, 2).toUpperCase(); if (!s || !s.link) return null;
  const l = KINDS.filter((k) => at(s.link[k], c)), a = at(s.age, c); if (!l.length && !a) return null;
  const H = hosts(), u = {}; l.forEach((k) => { if (H[k]) u[k] = H[k]; });
  let m = COMMON.minAge; for (const g in GROUPS) m = Math.max(m, Number(GROUPS[g].minAge) || 0);
  return { l, u, a: a ? 'a' + Date.parse(a) : '', m };
}
/* 화면 <head> 맨 앞에 넣을 글 */
export const stopTag = (s) => '<script>window.__cfStop=' + JSON.stringify(s).replace(/</g, '\\u003c') + '</script><script src="/cf-stop.js?v=937"></script>';
