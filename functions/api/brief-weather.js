// functions/api/brief-weather.js — coverfo 🌤 아침 브리핑·일정 먼저 알림의 날씨 (v934) · hub.js 가 씀 (주소로는 열리지 않음)
//   전에는 Open-Meteo 무료 API 를 썼는데 비상업 이용만 허용이라 바꿈 → 한국: 기상청 단기예보 · 해외: MET Norway (CC BY 4.0) — 포도야 알림 친구(pdy.js)와 같은 출처
//   장소 찾기도 카카오 대신 한국관광공사(tour.js) — 일정 먼저 알림은 크레딧을 받는 기능이라 카카오 API 를 쓰지 않음
//   보내는 것: 날씨를 볼 곳의 좌표나 지역 이름뿐. 이용자 정보는 보내지 않고, 여기서 저장하지 않음
import { weather as kma, metWx, where, center } from './tour.js';
/* 자주 쓰는 도시 좌표 (지명 검색을 거치지 않음) */
const CITY = { 서울: [37.57, 126.98], 부산: [35.18, 129.08], 인천: [37.46, 126.71], 대구: [35.87, 128.6], 대전: [36.35, 127.38], 광주: [35.16, 126.85], 울산: [35.54, 129.31], 세종: [36.48, 127.29], 수원: [37.26, 127.03], 성남: [37.42, 127.13],
  고양: [37.66, 126.83], 용인: [37.24, 127.18], 창원: [35.23, 128.68], 청주: [36.64, 127.49], 전주: [35.82, 127.15], 천안: [36.82, 127.11], 포항: [36.02, 129.34], 제주: [33.5, 126.53], 강릉: [37.75, 128.88], 춘천: [37.88, 127.73],
  도쿄: [35.68, 139.69, 'Asia/Tokyo'], 오사카: [34.69, 135.5, 'Asia/Tokyo'], 교토: [35.01, 135.77, 'Asia/Tokyo'], 후쿠오카: [33.59, 130.4, 'Asia/Tokyo'], 삿포로: [43.06, 141.35, 'Asia/Tokyo'], 타이베이: [25.03, 121.57, 'Asia/Taipei'], 홍콩: [22.32, 114.17, 'Asia/Hong_Kong'],
  베이징: [39.9, 116.41, 'Asia/Shanghai'], 상하이: [31.23, 121.47, 'Asia/Shanghai'], 방콕: [13.76, 100.5, 'Asia/Bangkok'], 치앙마이: [18.79, 98.98, 'Asia/Bangkok'], 하노이: [21.03, 105.85, 'Asia/Ho_Chi_Minh'], 호치민: [10.82, 106.63, 'Asia/Ho_Chi_Minh'], 다낭: [16.05, 108.2, 'Asia/Ho_Chi_Minh'],
  마닐라: [14.6, 120.98, 'Asia/Manila'], 세부: [10.32, 123.89, 'Asia/Manila'], 싱가포르: [1.35, 103.82, 'Asia/Singapore'], 쿠알라룸푸르: [3.14, 101.69, 'Asia/Kuala_Lumpur'], 괌: [13.44, 144.79, 'Pacific/Guam'], 시드니: [-33.87, 151.21, 'Australia/Sydney'],
  뉴욕: [40.71, -74.01, 'America/New_York'], 로스앤젤레스: [34.05, -118.24, 'America/Los_Angeles'], 런던: [51.51, -0.13, 'Europe/London'], 파리: [48.86, 2.35, 'Europe/Paris'] };
const stem = (t) => { const s = String(t || '').trim(), r = s.replace(/(특별자치시|특별자치도|광역시|특별시|시|군|구)$/, ''); return r.length > 1 ? r : s; };   // '대구'·'중구' 는 그대로
const sayKo = (sky, pty) => pty === 3 ? '눈' : pty === 2 ? '비나 눈' : pty === 4 ? '소나기' : pty === 1 ? '비' : sky >= 4 ? '흐림' : sky >= 3 ? '구름 많음' : sky >= 2 ? '대체로 맑음' : '맑음';
const inKR = (la, lo) => lo > 124 && lo < 132 && la > 33 && la < 39.5;
const hourKey = (t) => new Date(t + 9 * 3600e3).toISOString().slice(0, 13).replace(/[-T]/g, '');
const good = (w) => w && !w.err && Array.isArray(w.days) && w.days.length;

/* { w, src, kma } · 기상청이 안 되면 MET Norway 로 */
async function get(env, la, lo, tz) {
  if (inKR(la, lo)) { const w = await kma(env, { x: lo, y: la }).catch(() => null); if (good(w)) return { w, src: '기상청', kma: true }; }
  const w = await metWx(la, lo, tz || 'Asia/Seoul').catch(() => null);
  return good(w) ? { w, src: 'MET Norway', kma: false } : null;
}
/* hub.js 의 예전 briefWeather 와 같은 모양의 한 줄. 못 찾으면 '' (지어내지 않음) */
export async function briefWeather(env, s) {
  const city = String((s && s.city) || '서울').trim(), c = CITY[stem(city)] || CITY[city];
  let la = c ? c[0] : s.lat, lo = c ? c[1] : s.lng;
  if (la == null || lo == null) { const g = await where(env, city).catch(() => null), p = g ? await center(env, g) : null; if (!p) return ''; la = +p.y; lo = +p.x; }
  la = Number(la); lo = Number(lo); if (!isFinite(la) || !isFinite(lo)) return '';
  const r = await get(env, la, lo, c && c[2]); if (!r) return '';
  const hs = (r.w.hours || []).filter((h) => h && h.tmp != null), now = hourKey(Date.now());
  const h = (r.kma && hs.find((x) => x.d + x.h >= now)) || hs[0], d = (h && r.w.days.find((x) => x.d === h.d)) || r.w.days[0];
  const t = h ? Math.round(h.tmp) : null, rain = Number(d.pty) > 0;
  return city + ' 날씨: ' + sayKo(h && h.sky ? +h.sky : +d.sky, h && h.pty != null ? +h.pty : +d.pty) + (t != null ? ' 지금 ' + t + '도,' : '') + ' 최고 ' + Math.max(d.hi, t == null ? d.hi : t) + '도 / 최저 ' + Math.min(d.lo, t == null ? d.lo : t) + '도' +
    (r.kma ? ', 비 올 확률 ' + d.pop + '%' : rain ? ', 오늘 ' + sayKo(4, +d.pty) + ' 소식 있음' : '') + ' (' + r.src + ')';   /* MET 은 확률을 주지 않아 숫자를 적지 않음 */
}
/* 일정 장소의 그 시각 비 소식 (50% 이상일 때만). 장소가 어느 지역인지 분명할 때만 — 아니면 '' */
export async function calRain(env, location, start) {
  const loc = String(location || '').replace(/[,()]/g, ' ').replace(/\s+/g, ' ').trim(); if (loc.length < 2 || !(start > 0)) return '';
  const tk = loc.split(' ').map(stem).filter((t) => t.length >= 2);
  let la = null, lo = null;
  const c = tk.map((t) => CITY[t]).find(Boolean);
  const g = await where(env, tk.slice(0, 4).join(' ')).catch(() => null);
  if (g && g.city && tk.includes(stem(g.city))) { const p = await center(env, g); if (p) { la = +p.y; lo = +p.x; } }
  if (la == null && c) { la = c[0]; lo = c[1]; }
  if (la == null || !inKR(la, lo)) return '';
  const r = await get(env, la, lo); if (!r) return '';
  const k = hourKey(start), h = (r.w.hours || []).find((x) => x.d + x.h === k); if (!h) return '';
  if (r.kma) return Number(h.pop) >= 50 ? '비 올 확률 ' + Math.round(h.pop) + '% — 우산 챙기세요' : '';
  return Number(h.pty) > 0 ? sayKo(4, +h.pty) + ' 소식 — 우산 챙기세요' : '';
}
