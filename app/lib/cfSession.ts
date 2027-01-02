/*
 * v942 💜 충전 화면의 로그인 확인 — app/lib/cfSession.ts
 * © 2026 coverfo All Rights Reserved
 * 전에는 로그인 도구(supabase)의 답만 한 번 기다려서, 소리 앱 안에서 답이 없거나 늦으면 로그인한 사람도 "로그인하면…" 으로 보였다.
 * → 도구가 3초 안에 답하지 않거나 비어 있으면, 다른 화면들처럼 이 기기에 저장된 로그인 정보를 직접 읽는다. 진짜인지는 서버가 다시 확인한다.
 */
export type Why = '' | 'none' | 'expired' | 'late';

export function stored(now = Date.now()): { token: string; why: Why } {
  let why: Why = 'none';

  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i) || '';

      if (!/^sb-.+-auth-token$/.test(k)) {
        continue;
      }

      const v = JSON.parse(localStorage.getItem(k) || 'null');
      const s = v?.access_token ? v : v?.currentSession;

      if (!s?.access_token) {
        continue;
      }

      if (!s.expires_at || Number(s.expires_at) * 1000 > now + 10000) {
        return { token: String(s.access_token), why: '' };
      }

      why = 'expired';
    }
  } catch {
    /* 저장소를 못 읽으면 로그인 안 한 것으로 */
  }

  return { token: '', why };
}

/* ask = 로그인 도구에 묻기(만료됐으면 새로 받아 줌). later = 3초 뒤에라도 답이 오면 부름 */
export async function sessionToken(ask: () => Promise<string>, later?: (t: string) => void, wait = 3000): Promise<{ token: string; why: Why }> {
  let done = false;
  const p = ask().catch(() => '');
  const t = await Promise.race([p, new Promise<null>((ok) => setTimeout(() => ok(null), wait))]);

  if (t) {
    return { token: t, why: '' };
  }

  const s = stored();

  if (t === null && !s.token) {
    p.then((x) => {
      if (x && !done) {
        done = true;
        later?.(x);
      }
    });

    return { token: '', why: s.why === 'none' ? 'none' : 'late' };
  }

  return s;
}
