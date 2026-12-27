/*
 * coverfo 📍 chat 에서 폰 위치 쓰기 (화면 전용) — v869 (2026-12-27)
 *  · 위치 동의·이용 기록은 홈과 같은 /cf-loc.js 가 맡는다 (처음 한 번 동의 창 · 철회는 개인정보 보호 센터)
 *  · 좌표는 약 100m 단위(소수 셋째 자리)로 줄이고, 이 화면의 메모리에만 둔다
 *  · 서버로 보내는 것은 지역 없이 "맛집 알려줘"라고 물었을 때뿐 (주변 찾기) · AI 로는 보내지 않는다
 */
export type Pos = { x: number; y: number };

let last: (Pos & { at: number }) | null = null;
let loading: Promise<boolean> | null = null;

function loadLoc(): Promise<boolean> {
  const w = window as any;

  if (w.__cfLoc) {
    return Promise.resolve(true);
  }

  if (!loading) {
    loading = new Promise((res) => {
      const s = document.createElement('script');
      s.src = '/cf-loc.js?v=869';
      s.onload = () => res(true);
      s.onerror = () => {
        loading = null;
        res(false);
      };
      document.head.appendChild(s);
    });
  }

  return loading;
}

/** 폰 위치. quiet = 동의했고 권한도 준 사람만 (창을 띄우지 않음) */
export async function phonePos(quiet = false): Promise<Pos | null> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return null;
  }

  if (quiet && last && Date.now() - last.at < 120000) {
    return { x: last.x, y: last.y };
  }

  /* 동의를 받는 파일을 못 불러오면 위치를 쓰지 않는다 */
  if (!(await loadLoc()) || !(window as any).__cfLoc) {
    return null;
  }

  const ok = !!((window as any).cfLocConsented && (window as any).cfLocConsented());

  if (quiet) {
    if (!ok) {
      return null;
    }

    try {
      const p = await navigator.permissions.query({ name: 'geolocation' as PermissionName });

      if (p.state !== 'granted') {
        return null;
      }
    } catch {
      return null;
    }
  }

  /* 서버로 보내 주변을 찾는 것(chat 주변 찾기)에 동의했는지 — 처음 한 번 물음 */
  if (!quiet && !(await (window as any).cfLocChat?.())) {
    return null;
  }

  if (last && Date.now() - last.at < 120000) {
    return { x: last.x, y: last.y };
  }

  return new Promise((res) => {
    let done = false;
    const end = (v: Pos | null) => {
      if (!done) {
        done = true;
        res(v);
      }
    };

    setTimeout(() => end(null), 9000);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        last = { x: +p.coords.longitude.toFixed(3), y: +p.coords.latitude.toFixed(3), at: Date.now() };
        end({ x: last.x, y: last.y });
      },
      () => end(null),
      { timeout: 8000, maximumAge: 60000, enableHighAccuracy: false },
    );
  });
}
