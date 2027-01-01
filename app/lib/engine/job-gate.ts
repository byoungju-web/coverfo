/*
 * coverfo 7단계 엔진 문지기 (서버 전용) — v924, 2027-01-01
 *
 * 왜?
 *   각 단계(/api/stage1-fable … stage7-opus)는 로그인만 확인하고, 크레딧을 냈는지는 확인하지 않았습니다.
 *   그래서 화면을 거치지 않고 단계를 직접 부르면 크레딧 없이 이미지·영상·3D·코드를 만들 수 있었습니다.
 *
 * 규칙
 *   · 단계를 시작하려면 X-Cf-Job 머리글에 "크레딧을 낸 작업 번호"(cf_jobs.id)가 있어야 합니다 — 본인 것, 엔진 작업, 3시간 안, 환불·끝남 아님
 *   · 작업 종류마다 쓸 수 있는 단계가 정해져 있고(STAGES_OF), 단계마다 1번입니다. 그 단계가 실패했을 때만 1번 더
 *   · 결과를 받은 뒤에는 환불되지 않습니다. 아무것도 못 받았으면 환불, 만들다 멈춘 것은 하루 ENGINE_REFUND_DAY(기본 3)번까지 환불
 *   · 사용 상태는 cf_jobs.meta 에 적습니다 (새 표·SQL 없음). 동시에 두 번 눌러도 meta.ev 번호가 맞는 한쪽만 통과합니다
 *       meta = { …원래 값, ev: 번호, eng: { '3': { n: 시도, s: 상태, op: 영상·3D 작업 번호, t: 시각 } }, fin: 끝남, rf: 환불함, rs: 환불 종류 }
 *   · Supabase 설정이 없는 개발 환경은 그대로 통과. 급할 때는 Cloudflare 변수 ENGINE_GATE=off 로 단계 확인을 끌 수 있습니다
 */
import { fail, getUserId, googleFetch, requireLogin, type Env } from '~/lib/engine/server';

type SB = { url: string; service: string };
type Use = { n: number; s: 'run' | 'ok' | 'fail'; op?: string; t: number };
type Job = { id: string; kind: string; prompt: string | null; cost: number | string; status: string | null; created_at: string; meta: any };

export type StageGate = {
  /** 결과를 내보내기 직전에 부릅니다. false 면 그사이 환불된 작업이라 결과를 주지 않습니다 */
  done: (op?: string) => Promise<boolean>;
  fail: () => Promise<void>;

  /** v932 어떤 작업인지 (engine_app · engine_toapp …) — 7단계 모델을 고를 때 씀 */
  kind?: string;
};

/** 작업 종류마다 쓸 수 있는 단계 (엔진 화면이 실제로 부르는 단계와 같음). 5x = 영상 연장 */
const STAGES_OF: Record<string, string[]> = {
  engine_app: ['1', '2', '3', '4', '7'],
  engine_3d: ['1', '3', '4', '5', '6'],
  engine_edit: ['7'],
  engine_edit_img: ['3', '4', '7'],
  engine_edit_video: ['3', '4', '5', '7'],
  engine_edit_3d: ['3', '4', '6', '7'],
  engine_edit_both: ['3', '4', '5', '6', '7'], // v927 영상과 3D 모델을 한 번에
  engine_toapp: ['2', '7'],
  engine_extend: ['5x'],
};
/* 종류와 값. v927: 비용보다 적게 받던 3D 에셋 25→45 · 3D 수정 15→30 · 영상 수정 15→35 · 둘 다 수정 45 · v928: 코드 수정 5→7 · 그림 수정 8→10 · 에셋으로 앱 만들기 8→10 */
export const KINDS = ['engine_app', 'engine_3d', 'engine_edit', 'engine_edit_img', 'engine_edit_3d', 'engine_edit_video', 'engine_edit_both', 'engine_toapp', 'engine_extend', 'chat_build'] as const;
export type Kind = (typeof KINDS)[number];

export function enginePrices(env: any): Record<Kind, number> {
  const n = (k: string, d: number) => {
    const v = parseInt(env[k] || '', 10);
    return isNaN(v) ? d : v;
  };

  return {
    engine_app: n('COST_ENGINE_APP', 30),
    engine_3d: n('COST_ENGINE_3D', 45),
    engine_edit: n('COST_ENGINE_EDIT', 7),
    engine_edit_img: n('COST_ENGINE_EDIT_IMG', 10),
    engine_edit_3d: n('COST_ENGINE_EDIT_3D', 30),
    engine_edit_video: n('COST_ENGINE_EDIT_VIDEO', 35),
    engine_edit_both: n('COST_ENGINE_EDIT_BOTH', 45),
    engine_toapp: n('COST_ENGINE_TOAPP', 10),
    engine_extend: n('COST_ENGINE_EXTEND', 25), // 영상 7초 연장 (스튜디오 영상 1건과 같은 값)
    chat_build: n('COST_CHAT_BUILD', 8), // 채팅에서 앱 생성(build) — 하루 무료 1회 소진 후 1회당 차감
  };
}

const LIVE_MS = 3 * 60 * 60 * 1000;
const GONE = new Set(['failed', 'refunded', 'deleted', 'canceled', 'cancelled']);
const CODE_SHOWN = 1500; // 코드가 이만큼 나가면 "결과를 받은 것"으로 적습니다

export const MSG_REFUNDED = '환불된 작업이라 결과를 드릴 수 없어요';

export function jobDb(env: Env): SB | null {
  const url = String(env.SUPABASE_URL || '').replace(/\/+$/, '');
  const service = String(env.SUPABASE_SERVICE_ROLE_KEY || '');

  return url && service ? { url, service } : null;
}

const hd = (c: SB, more?: Record<string, string>) => ({ apikey: c.service, Authorization: `Bearer ${c.service}`, ...(more || {}) });
const cleanId = (v: unknown) => (/^[A-Za-z0-9-]{1,64}$/.test(String(v || '')) ? String(v) : '');

async function readJob(c: SB, id: string, uid: string): Promise<Job | null> {
  const r = await fetch(
    `${c.url}/rest/v1/cf_jobs?select=id,kind,prompt,cost,status,created_at,meta&id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(uid)}&limit=1`,
    { headers: hd(c) },
  );

  // 번호 모양이 틀리면 400 이 옵니다 → 없는 작업과 같음
  if (!r.ok && r.status !== 400) {
    throw new Error('cf_jobs ' + r.status);
  }

  const rows: any[] = r.ok ? await r.json() : [];

  return (rows && rows[0]) || null;
}

/** 엔진 작업이면 종류를, 아니면 '' 를 돌려줍니다 */
export function engineKind(job: Job, prices: Record<string, number>): string {
  if (STAGES_OF[job.kind]) {
    return job.kind;
  }

  // cf_jobs.kind 허용 목록 때문에 'chat' 으로 적힌 엔진 작업 — 앞머리와 낸 크레딧을 함께 봅니다
  const m = job.kind === 'chat' ? /^\[엔진·([a-z0-9_]+)\] /.exec(job.prompt || '') : null;
  const k = m ? 'engine_' + m[1] : '';

  return STAGES_OF[k] && Number(job.cost) >= (prices[k] ?? Infinity) ? k : '';
}

/** 작업 기록을 읽고 고칩니다. 그사이 다른 요청이 먼저 고쳤으면 다시 읽어서 합니다. edit 가 글자를 돌려주면 그 이유로 그만둡니다 */
async function change(c: SB, id: string, uid: string, edit: (job: Job, meta: any) => string | void): Promise<string> {
  for (let i = 0; i < 8; i++) {
    const job = await readJob(c, id, uid);

    if (!job) {
      return 'no_job';
    }

    const meta = job.meta && typeof job.meta === 'object' && !Array.isArray(job.meta) ? JSON.parse(JSON.stringify(job.meta)) : {};
    const ev = meta.ev;
    meta.eng = meta.eng || {};

    const stop = edit(job, meta);

    if (stop) {
      return stop;
    }

    meta.ev = Number(ev || 0) + 1;

    const r = await fetch(
      `${c.url}/rest/v1/cf_jobs?id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(uid)}&meta->>ev=${ev === undefined || ev === null ? 'is.null' : 'eq.' + Number(ev)}`,
      {
        method: 'PATCH',
        headers: hd(c, { 'Content-Type': 'application/json', Prefer: 'return=representation' }),
        body: JSON.stringify({ meta }),
      },
    );

    if (!r.ok) {
      throw new Error('cf_jobs ' + r.status);
    }

    const rows: any[] = await r.json();

    if (rows && rows.length) {
      return '';
    }

    await new Promise((res) => setTimeout(res, 30 + Math.random() * 90));
  }

  throw new Error('cf_jobs busy');
}

const WHY: Record<string, [number, string]> = {
  no_job: [402, '크레딧을 낸 작업 번호가 없어요. 엔진 화면을 새로 열고 다시 시작해 주세요.'],
  not_engine: [403, '이 작업으로는 엔진 단계를 쓸 수 없어요.'],
  stage: [403, '이 작업에는 들어 있지 않은 단계예요.'],
  old: [403, '시작한 지 오래된 작업이에요. 새로 시작해 주세요.'],
  closed: [403, '이미 끝났거나 환불된 작업이에요. 새로 시작해 주세요.'],
  used: [429, '이 작업에서 이 단계는 이미 썼어요.'],
};

/** 단계 시작 확인. deny 가 있으면 그대로 돌려주고, gate 가 null 이면 확인 없이 통과(개발 환경·ENGINE_GATE=off) */
export async function openStage(
  request: Request,
  env: Env,
  stage: string,
): Promise<{ deny: Response | null; gate: StageGate | null }> {
  const c = jobDb(env);

  if (!c || String(env.ENGINE_GATE || '').toLowerCase() === 'off') {
    return { deny: await requireLogin(request, env), gate: null };
  }

  const user = await getUserId(request, env);

  if (!user) {
    return { deny: fail('로그인이 필요합니다', 401), gate: null };
  }

  const no = (why: string) => ({ deny: fail(WHY[why][1], WHY[why][0], { code: why }), gate: null });
  const id = cleanId(request.headers.get('x-cf-job'));

  if (!id) {
    return no('no_job');
  }

  let why: string;
  let what = '';

  try {
    why = await change(c, id, user.id, (job, meta) => {
      const kind = engineKind(job, enginePrices(env));

      if (!kind) {
        return 'not_engine';
      }

      what = kind;

      if (!STAGES_OF[kind].includes(stage)) {
        return 'stage';
      }

      if (meta.rf || meta.fin || GONE.has(String(job.status || ''))) {
        return 'closed';
      }

      if (!(Date.now() - Date.parse(job.created_at) < LIVE_MS)) {
        return 'old';
      }

      const u: Use | undefined = meta.eng[stage];

      if (u && !(u.s === 'fail' && u.n < 2)) {
        return 'used';
      }

      meta.eng[stage] = { n: (u ? u.n : 0) + 1, s: 'run', t: Date.now() };

      return undefined;
    });
  } catch {
    return { deny: fail('작업 확인을 하지 못했어요. 잠시 뒤 다시 해 주세요.', 503, { code: 'check' }), gate: null };
  }

  if (why) {
    return no(why);
  }

  const mark = (s: Use['s'], op?: string) =>
    change(c, id, user.id, (_job, meta) => {
      if (meta.rf) {
        return 'refunded';
      }

      meta.eng[stage] = { ...(meta.eng[stage] || { n: 1 }), s, t: Date.now(), ...(op ? { op } : {}) };

      return undefined;
    });

  return {
    deny: null,
    gate: {
      kind: what,

      // 기록을 못 남겼다고 이미 만든 결과를 버리지는 않습니다 — 환불된 작업일 때만 막습니다
      done: async (op) => (await mark('ok', op).catch(() => '')) !== 'refunded',
      fail: async () => {
        await mark('fail').catch(() => '');
      },
    },
  };
}

/** 7단계(흘려보내는 코드): 코드가 나가기 시작하면 "받음", 중간에 AI 오류가 나면 "실패"로 적습니다 */
export async function gateStream(gate: StageGate | null, res: Response): Promise<Response> {
  if (!gate) {
    return res;
  }

  if (!res.ok || !res.body || (res.headers.get('content-type') || '').includes('application/json')) {
    await gate.fail();
    return res;
  }

  const reader = res.body.getReader();
  const dec = new TextDecoder();
  const enc = new TextEncoder();
  let size = 0;
  let shown = false;
  let bad = false;
  let html = false;
  let tail = '';
  let gone = false; // 받는 쪽이 중지함

  const stream = new ReadableStream<Uint8Array>({
    async pull(ctl) {
      let part: { done: boolean; value?: Uint8Array };

      try {
        part = await reader.read();
      } catch (e) {
        if (gone) {
          return;
        }

        await gate.fail();
        ctl.error(e);

        return;
      }

      // v925: 중지하면 읽기가 '끝남'으로 돌아옵니다 — 끝까지 받은 것으로 적지 않습니다
      if (gone) {
        return;
      }

      if (part.done) {
        if (bad) {
          await gate.fail();
        } else if (!shown && html && !(await gate.done())) {
          ctl.enqueue(enc.encode(`\n<!--CF_ERROR:${MSG_REFUNDED}-->`));
        }

        ctl.close();

        return;
      }

      const text = dec.decode(part.value, { stream: true });
      const look = tail + text;
      size += text.length;
      html = html || /<html[\s>]/i.test(look);
      bad = bad || look.includes('<!--CF_ERROR:');
      tail = look.slice(-40);

      if (!shown && !bad && size >= CODE_SHOWN) {
        shown = true;

        if (!(await gate.done())) {
          ctl.enqueue(enc.encode(`\n<!--CF_ERROR:${MSG_REFUNDED}-->`));
          ctl.close();
          reader.cancel().catch(() => undefined);

          return;
        }
      }

      ctl.enqueue(part.value as Uint8Array);
    },
    cancel(why) {
      gone = true;

      return reader.cancel(why);
    },
  });

  return new Response(stream, { status: res.status, headers: res.headers });
}

/* ───────── 환불 ───────── */

/** 시작해 둔 영상·3D 작업이 지금 어떤지 — done / running / failed */
async function opState(env: Env, stage: string, op: string): Promise<'done' | 'running' | 'failed'> {
  try {
    if (stage === '6') {
      const r = await fetch(`https://api.meshy.ai/openapi/v1/image-to-3d/${encodeURIComponent(op)}`, {
        headers: { Authorization: `Bearer ${env.MESHY_API_KEY || ''}` },
      });
      const d: any = await r.json().catch(() => ({}));

      if (!r.ok) {
        return r.status === 404 ? 'failed' : 'running';
      }

      return d.status === 'SUCCEEDED' ? 'done' : d.status === 'FAILED' || d.status === 'CANCELED' ? 'failed' : 'running';
    }

    const r = await googleFetch(env, `/v1beta/interactions/${encodeURIComponent(op.replace(/^interactions\//, ''))}`, { method: 'GET' });
    const d: any = await r.json().catch(() => ({}));

    if (!r.ok) {
      return r.status === 429 || r.status >= 500 ? 'running' : 'failed';
    }

    const st = String(d.status || '');

    if (st === 'failed' || st === 'cancelled') {
      return 'failed';
    }

    if (st === 'in_progress' || st === 'requires_action' || st === 'queued') {
      return 'running';
    }

    // 끝났는데 영상이 없으면(안전 필터) 못 받은 것
    return /"type":"video"|"mime_?[tT]ype":"video\//.test(JSON.stringify(d)) ? 'done' : 'failed';
  } catch {
    return 'running';
  }
}

/** 화면이 기다리는 시간(영상 4분 · 3D 7분)을 다 채웠는데도 안 끝났으면 못 받은 것으로 봅니다 */
const WAIT_MS: Record<string, number> = { '5': 225000, '5x': 225000, '6': 400000 };

/** 환불해도 되는지: '' = 안 됨(이미 받음), 'all' = 받은 것 없음, 'mid' = 만들다 멈춤(하루 횟수 안에서) */
export function refundKind(kind: string, eng: Record<string, Use>, ops: Record<string, string>, now = Date.now()): '' | 'all' | 'mid' {
  const got = (n: string) => eng[n]?.s === 'ok';
  const big = ['5', '5x', '6'].some((n) => {
    const st = eng[n]?.op ? ops[n] : '';
    return st === 'done' || (st === 'running' && now - eng[n].t < WAIT_MS[n]);
  });
  const mid = Object.keys(eng).some((n) => eng[n].s !== 'fail' && !(eng[n].op && ops[n] === 'failed')) ? 'mid' : 'all';

  if (kind === 'engine_extend') {
    return big ? '' : mid;
  }

  if (kind === 'engine_3d') {
    return got('3') || got('4') || big ? '' : mid;
  }

  // 코드가 결과물인 작업: 코드를 받았으면 안 됨 · AI 오류로 코드를 못 만들었으면 횟수와 상관없이 환불
  if (got('7')) {
    return '';
  }

  if (eng['7']?.s === 'fail') {
    return 'all';
  }

  return big ? '' : mid;
}

export async function refundJob(env: Env, c: SB, uid: string, rawId: string): Promise<Response> {
  const id = cleanId(rawId);
  const no = (code: string, message: string, status = 409) => fail(message, status, { ok: false, code });
  const job = id ? await readJob(c, id, uid) : null;
  const kind = job ? engineKind(job, enginePrices(env)) : '';

  if (!job || !kind) {
    return no('no_job', '환불할 엔진 작업을 찾지 못했어요', 404);
  }

  const eng0: Record<string, Use> = job.meta?.eng || {};
  const ops: Record<string, string> = {};

  await Promise.all(
    Object.keys(eng0).map(async (n) => {
      if (eng0[n].op) {
        ops[n] = await opState(env, n, String(eng0[n].op));
      }
    }),
  );

  let how: '' | 'all' | 'mid' = '';

  // 먼저 "환불함"으로 적고(두 번 환불·환불 뒤 결과 받기를 막음) 그다음 크레딧을 돌려줍니다
  const why = await change(c, id, uid, (j, meta) => {
    if (meta.rf || GONE.has(String(j.status || ''))) {
      return 'already';
    }

    if (meta.fin) {
      return 'got';
    }

    if (!(Date.now() - Date.parse(j.created_at) < LIVE_MS)) {
      return 'old';
    }

    // 확인하는 사이 새 영상·3D 작업이 시작됐으면 진행 중으로 봅니다
    for (const n of Object.keys(meta.eng)) {
      if (meta.eng[n].op && !ops[n]) {
        ops[n] = 'running';
      }
    }

    how = refundKind(kind, meta.eng, ops);

    if (!how) {
      const e = meta.eng;
      const has = e['7']?.s === 'ok' || (kind === 'engine_3d' && (e['3']?.s === 'ok' || e['4']?.s === 'ok'));

      // 아직 받지는 못했지만 영상·3D 만들기가 돌고 있음 (비용이 이미 나감)
      return !has && !Object.values(ops).includes('done') && Object.values(ops).includes('running') ? 'making' : 'got';
    }

    meta.rf = 1;
    meta.rs = how;

    return undefined;
  });

  if (why === 'already') {
    return no('already', '이미 환불된 작업이에요');
  }

  if (why === 'got') {
    return no('got', '이미 결과를 받은 작업이라 크레딧은 환불되지 않아요');
  }

  if (why === 'making') {
    return no('making', '영상·3D 만들기가 이미 시작된 작업이라 크레딧은 환불되지 않아요');
  }

  if (why) {
    return no(why, '환불할 수 있는 시간이 지났어요');
  }

  const undo = () =>
    change(c, id, uid, (_j, meta) => {
      delete meta.rf;
      delete meta.rs;
      return undefined;
    }).catch(() => '');

  if ((how as string) === 'mid') {
    const n = parseInt(String(env.ENGINE_REFUND_DAY ?? ''), 10);
    const max = Number.isFinite(n) && n >= 0 ? n : 3;
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const r = await fetch(
      `${c.url}/rest/v1/cf_jobs?select=id&user_id=eq.${encodeURIComponent(uid)}&created_at=gte.${encodeURIComponent(since)}&meta->>rs=eq.mid&limit=${max + 1}`,
      { headers: hd(c) },
    ).catch(() => null);
    const rows: any[] | null = r && r.ok ? await r.json() : null;

    if (!rows || rows.length > max) {
      await undo();
      return rows
        ? no('day', `만들다 멈춘 작업의 환불은 하루 ${max}번까지예요`, 429)
        : fail('환불 확인을 하지 못했어요. 잠시 뒤 다시 해 주세요.', 503);
    }
  }

  const r = await fetch(`${c.url}/rest/v1/rpc/cf_refund`, {
    method: 'POST',
    headers: hd(c, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({ p_job: id }),
  }).catch(() => null);

  if (!r || !r.ok) {
    await undo();
    return fail('환불 실패: ' + (r ? r.status + ' ' + (await r.text()).slice(0, 160) : '연결 안 됨'), 500);
  }

  return new Response(JSON.stringify({ ok: true }), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}

/** 화면이 "끝났다"고 알림 — 이 작업으로는 더 만들거나 환불할 수 없습니다 */
export async function finishJob(env: Env, c: SB, uid: string, rawId: string): Promise<void> {
  const id = cleanId(rawId);

  if (id) {
    await change(c, id, uid, (j, meta) => {
      if (!engineKind(j, enginePrices(env))) {
        return 'not_engine';
      }

      meta.fin = 1;
      return undefined;
    }).catch(() => '');
  }
}
