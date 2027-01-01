/*
 * coverfo 💸 0.1크레딧 단위로 빼기 (서버 전용 · v923)
 *   · 통역톡·해외 장소(functions/api/cost.js)와 같은 묶음(cf_tr_pack)에서 꺼낸다 → 새 SQL 없음
 *   · 결제·충전 코드는 건드리지 않음 (지금 쓰는 cf_spend 만 부름). 크레딧 기록에는 기능 이름만 남기고 쓴 말은 적지 않는다
 */
type Env = Record<string, any>;

function sb(env: Env) {
  const url = String(env.SUPABASE_URL || '').replace(/\/+$/, '');
  const key = String(env.SUPABASE_SERVICE_ROLE_KEY || '');

  return url && key ? { url, headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' } } : null;
}

async function rpc(env: Env, name: string, args: any): Promise<any> {
  const c = sb(env);

  if (!c) {
    throw new Error('no db');
  }

  const r = await fetch(`${c.url}/rest/v1/rpc/${name}`, { method: 'POST', headers: c.headers, body: JSON.stringify(args), signal: AbortSignal.timeout(8000) });

  if (!r.ok) {
    throw new Error(`rpc ${name} ${r.status}`);
  }

  return r.json();
}

/** Cloudflare 변수로 값을 바꿀 수 있음 (0.1 단위 · 0 이면 무료) */
export function priceOf(env: Env, key: string, base: number) {
  const v = String(env[key] ?? '').trim();
  const n = Number(v);

  return v !== '' && Number.isFinite(n) && n >= 0 ? Math.round(n * 10) / 10 : base;
}

export type Paid = { ok: true; cost: number; undo: () => Promise<void> } | { ok: false; status: number; error: string; need: number };

/** 바깥 회사를 부르기 전에 뺀다. 실패하면 undo() 로 돌려준다 (여러 번 불러도 한 번만) */
export async function payTenths(env: Env, user: string, cost: number, label: string): Promise<Paid> {
  const need = Math.round(cost * 10);

  if (!need) {
    return { ok: true, cost: 0, undo: async () => undefined };
  }

  const broken: Paid = { ok: false, status: 500, error: '크레딧을 확인하지 못했어요. 잠시 뒤 다시 해 주세요.', need: cost };

  try {
    let t = await rpc(env, 'cf_tr_take', { p_user: user, p_need: need });

    if (!t?.ok) {
      const whole = Math.max(1, Math.ceil((need - Number(t?.left || 0)) / 10));
      const args = { p_user: user, p_cost: whole, p_prompt: `[${label}]` };
      const s = await rpc(env, 'cf_spend', { ...args, p_kind: 'relay' }).catch(() => rpc(env, 'cf_spend', { ...args, p_kind: 'chat' }));

      if (!s?.ok) {
        return { ok: false, status: 402, error: `크레딧이 부족해요 (${label} ${cost}크레딧)`, need: cost };
      }

      const c = sb(env);

      if (c && s.job_id != null) {
        await fetch(`${c.url}/rest/v1/cf_jobs?id=eq.${encodeURIComponent(s.job_id)}`, {
          method: 'PATCH',
          headers: { ...c.headers, Prefer: 'return=minimal' },
          body: JSON.stringify({ status: 'done', updated_at: new Date().toISOString() }),
        }).catch(() => undefined);
      }

      await rpc(env, 'cf_tr_add', { p_user: user, p_add: whole * 10 });
      t = await rpc(env, 'cf_tr_take', { p_user: user, p_need: need });

      if (!t?.ok) {
        return broken;
      }
    }

    let back = false;

    return {
      ok: true,
      cost,
      undo: async () => {
        if (!back) {
          back = true;
          await rpc(env, 'cf_tr_add', { p_user: user, p_add: need }).catch(() => undefined);
        }
      },
    };
  } catch {
    return broken;
  }
}

/** 남은 크레딧(무료 + 충전). 못 읽으면 null */
export async function creditsOf(env: Env, user: string): Promise<number | null> {
  const c = sb(env);

  if (!c) {
    return null;
  }

  try {
    const r = await fetch(`${c.url}/rest/v1/cf_credits?select=free_balance,balance&user_id=eq.${encodeURIComponent(user)}&limit=1`, { headers: c.headers });
    const rows: any[] = r.ok ? await r.json() : null;

    return rows ? Number(rows[0]?.free_balance || 0) + Number(rows[0]?.balance || 0) : null;
  } catch {
    return null;
  }
}

/** 크레딧을 받지 않는 짧은 AI 도움에 쓰는 값싼 모델 */
export function smallModel(env: Env) {
  return String(env.SMALL_MODEL || '').trim() || 'claude-haiku-5-5';
}
