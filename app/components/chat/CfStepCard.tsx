/*
 * coverfo 🪜 chat 단계 모드 카드 — v674 (2026-12-11) · v675 글씨 키움(본문 15.5 · 장소 이름 16.5 · 사진 92)
 *
 * 서버(app/lib/.server/cfstep.ts)가 모은 자료(답에 붙은 'cfstep' 주석)와 AI 가 쓴 ```cfstep 코스(장소 id·시각·한 줄)를 합쳐 그린다.
 *  · 장소 이름·주소·사진·좌표·축제 기간은 모두 서버가 모은 자료에서 온다. AI 가 목록에 없는 id 를 쓰면 그 칸은 그리지 않는다.
 *  · 사진: 한국관광공사 사진을 /api/cfimg 로 거쳐 보여 준다 (chat 화면의 COEP require-corp 설정 때문).
 *  · 지도: chat 화면에서는 같은 이유로 카카오 지도 스크립트를 불러올 수 없어서, 🪜 기록 화면(/step/?id=…)에서 크게 보여 준다.
 *  · 끝난 답은 이 폰(localStorage cf-step-history)에 저장 → 🎨 스튜디오 '비서' 칸 · /step/ 기록에서 다시 보기.
 *  · 예약·결제·전화는 하지 않는다. 단추는 기존 화면(📞 AI 전화 · 비서 화면 · 카카오맵)으로 넘긴다. 결제·충전 코드와 무관.
 *  · v676: 사진을 누르면 📖 자세히(사진 크게·여러 장·설명·이용 시간 — 관광공사 상세) · '🗺 지도에서 보기'는 카카오맵 앱 대신
 *          🪜 기록 화면(/step/?id=…&pin=…)의 지도에서 그곳을 크게 보여 줌 · 코스가 오는 대로 한 줄씩 보여 줌(다 올 때까지 기다리지 않게)
 *          · 자료를 받자마자 찾은 곳 사진 줄을 먼저 보여 줌 · 🧳 내가 직접 골라 코스 만들기(/course/)로 이어 가기
 */
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import type { ChatRequestOptions, Message } from 'ai';
import { supabase } from '~/lib/supabaseClient';

type Place = { id: string; k: string; n: string; a: string; img: string; x: number; y: number; tel: string; s: string; e: string; u: string; c?: string; ct?: string };
type Plan = {
  days?: Array<{ d?: string; title?: string; items?: Array<{ t?: string; id?: string; note?: string }> }>;
  stay?: Array<{ area?: string; why?: string }>;
  tips?: string[];
  ask?: Array<{ q?: string; opts?: string[] }>;
};

/** 답 글에서 ```cfstep 블록을 떼어 냄 (open = 아직 받는 중) */
export function splitCfStep(content: string): { body: string; block: string; open: boolean; has: boolean } {
  const s = String(content || '');
  const i = s.indexOf('```cfstep');

  if (i < 0) {
    return { body: s, block: '', open: false, has: false };
  }

  const rest = s.slice(i + 9);
  const end = rest.indexOf('```');

  if (end < 0) {
    return { body: s.slice(0, i).trimEnd(), block: rest, open: true, has: true };
  }

  return { body: (s.slice(0, i) + rest.slice(end + 3)).trim(), block: rest.slice(0, end), open: false, has: true };
}

function parsePlan(block: string): Plan | null {
  try {
    const t = String(block || '').trim();
    const j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));

    return j && typeof j === 'object' ? (j as Plan) : null;
  } catch {
    return null;
  }
}

/* v676 받는 중인 코스 블록에서 끝난 줄(장소 하나)만 먼저 꺼냄 — 다 올 때까지 기다리지 않게 */
function partialPlan(block: string): Plan | null {
  const t = String(block || '');
  const stop = t.search(/"(stay|tips|ask)"\s*:/);
  const src = stop > 0 ? t.slice(0, stop) : t;
  const re = /"d"\s*:\s*"((?:[^"\\]|\\.)*)"|"title"\s*:\s*"((?:[^"\\]|\\.)*)"|\{[^{}\[\]]*"id"\s*:\s*"[^"]*"[^{}\[\]]*\}/g;
  const days: NonNullable<Plan['days']> = [];
  let m: RegExpExecArray | null;

  while ((m = re.exec(src))) {
    if (m[1] != null) {
      days.push({ d: m[1], items: [] });
    } else if (m[2] != null) {
      if (days.length) {
        days[days.length - 1].title = m[2];
      }
    } else {
      try {
        const it = JSON.parse(m[0]);

        if (!days.length) {
          days.push({ items: [] });
        }

        days[days.length - 1].items!.push(it);
      } catch {
        /* 덜 온 줄은 다음에 */
      }
    }
  }

  return days.length ? { days } : null;
}

const KIND: Record<string, string> = { spot: '관광지', food: '음식점', stay: '숙소', fest: '축제·행사' };
const SKY: Record<number, string> = { 1: '☀️ 맑음', 3: '⛅ 구름많음', 4: '☁️ 흐림' };
const PTY: Record<number, string> = { 1: '🌧 비', 2: '🌨 비/눈', 3: '❄️ 눈', 4: '🌦 소나기' };

function ymd(s: string) {
  const t = String(s || '');

  return /^\d{8}$/.test(t) ? `${+t.slice(4, 6)}/${+t.slice(6, 8)}` : t;
}
function img(u: string) {
  return u ? '/api/cfimg?u=' + encodeURIComponent(u) : '';
}
/* v676 📖 장소 자세히 — chat 화면 안에서 (사진은 /api/cfimg 로 · 관광공사 상세 op tdetail) */
export function PlaceSheet(props: { p: Place; onClose: () => void; onMap?: () => void }) {
  const { p } = props;
  const [pics, setPics] = useState<string[]>(p.img ? [p.img] : []);
  const [cur, setCur] = useState(0);
  const [full, setFull] = useState(false);
  const [d, setD] = useState<any>({ loading: !!p.c });

  useEffect(() => {
    if (!p.c) {
      return undefined;
    }

    let live = true;

    (async () => {
      try {
        const { data: s } = await supabase.auth.getSession();
        const token = s.session?.access_token || '';

        if (!token) {
          live && setD({ err: '로그인하면 설명·사진을 더 볼 수 있어요' });
          return;
        }

        const r = await fetch('/api/tour', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
          body: JSON.stringify({ op: 'tdetail', id: p.c, ct: p.ct || '12' }),
        });
        const j: any = await r.json().catch(() => ({}));

        if (!live) {
          return;
        }

        if (!j || !j.ok) {
          setD({ err: (j && j.error) || '자세한 정보를 불러오지 못했어요' });
          return;
        }

        const more = (j.imgs || []).map((x: any) => String(x.u || '')).filter(Boolean);
        setPics((a) => a.concat(more.filter((u: string) => !a.includes(u))));
        setD(j);
      } catch {
        live && setD({ err: '연결이 안 됐어요' });
      }
    })();

    return () => {
      live = false;
    };
  }, [p.c]);

  const box: CSSProperties = {
    position: 'fixed',
    inset: 0,
    zIndex: 2147483000,
    background: 'rgba(10,10,20,.55)',
    display: 'flex',
    alignItems: 'flex-end',
    justifyContent: 'center',
  };

  /* 채팅 글 칸의 움직임(transform) 안에 갇히지 않게 body 에 띄움 */
  return createPortal(
    <div style={box} onClick={(e) => e.target === e.currentTarget && props.onClose()} role="dialog" aria-label={p.n}>
      <div
        style={{
          background: 'var(--bolt-elements-background-depth-2, #fff)',
          color: 'var(--bolt-elements-textPrimary, #111)',
          width: '100%',
          maxWidth: 640,
          maxHeight: '92vh',
          overflow: 'auto',
          borderRadius: '20px 20px 0 0',
          paddingBottom: 20,
          fontSize: 15.5,
          lineHeight: 1.6,
        }}
      >
        <div style={{ position: 'sticky', top: 0, zIndex: 2, display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', background: 'var(--bolt-elements-background-depth-2, #fff)', borderBottom: '1px solid var(--bolt-elements-borderColor)' }}>
          <b style={{ flex: 1, minWidth: 0, fontSize: 17, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.n}</b>
          <button type="button" onClick={props.onClose} aria-label="닫기" style={{ ...S.btn, borderRadius: 999, width: 38, height: 38, padding: 0 }}>
            ✕
          </button>
        </div>
        <div
          onClick={() => pics.length && setFull(true)}
          style={{ width: '100%', aspectRatio: '4 / 3', position: 'relative', display: 'grid', placeItems: 'center', fontSize: 44, background: 'var(--bolt-elements-background-depth-1)', cursor: pics.length ? 'zoom-in' : 'default' }}
        >
          {p.k === 'food' ? '🍽' : p.k === 'stay' ? '🏨' : p.k === 'fest' ? '🎪' : '📍'}
          {pics[cur] && (
            <img
              key={pics[cur]}
              src={img(pics[cur])}
              alt=""
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
              onError={(e) => ((e.target as HTMLImageElement).style.display = 'none')}
            />
          )}
        </div>
        {pics.length > 1 && (
          <div style={{ display: 'flex', gap: 6, overflowX: 'auto', padding: '8px 14px 0' }}>
            {pics.map((u, i) => (
              <img
                key={u}
                src={img(u)}
                alt=""
                loading="lazy"
                onClick={() => setCur(i)}
                style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 10, flex: 'none', cursor: 'pointer', border: '2px solid ' + (i === cur ? '#6C4DFF' : 'transparent') }}
              />
            ))}
          </div>
        )}
        <div style={{ padding: '10px 16px 0' }}>
          <div style={S.muted}>
            {d.type || KIND[p.k] || ''}
            {pics.length ? ` · 사진 ${pics.length}장 (누르면 크게)` : ''}
          </div>
          {(d.addr || p.a) && <div style={S.muted}>{d.addr || p.a}</div>}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
            {props.onMap && p.x > 0 && (
              <button type="button" style={{ ...S.btn, ...S.main }} onClick={props.onMap}>
                🗺 지도에서 보기
              </button>
            )}
            {(d.tel || p.tel) && (
              <a style={S.btn} href={'tel:' + String(d.tel || p.tel).split(/[,/]/)[0].replace(/[^0-9+]/g, '')}>
                📞 전화
              </a>
            )}
            {d.home && (
              <a style={S.btn} href={d.home} target="_blank" rel="noopener noreferrer">
                홈페이지
              </a>
            )}
            {d.resv && (
              <a style={S.btn} href={d.resv} target="_blank" rel="noopener noreferrer">
                예약 안내
              </a>
            )}
          </div>
          {d.loading && <div style={{ ...S.muted, marginTop: 12 }}>설명·이용 시간·사진을 불러오는 중…</div>}
          {Array.isArray(d.info) && d.info.length > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '4px 10px', marginTop: 10, fontSize: 14.5 }}>
              {d.info.map((r: any, i: number) => (
                <div key={i} style={{ display: 'contents' }}>
                  <span style={{ ...S.muted, fontSize: 14.5, whiteSpace: 'nowrap' }}>{r.k}</span>
                  <span>{r.v}</span>
                </div>
              ))}
            </div>
          )}
          {d.overview && <div style={{ whiteSpace: 'pre-wrap', marginTop: 10 }}>{d.overview}</div>}
          {d.err && <div style={{ ...S.muted, marginTop: 12 }}>{d.err}</div>}
          <div style={{ ...S.muted, marginTop: 14 }}>{p.c ? '사진·설명: 한국관광공사 · ' : ''}운영시간·가격은 바뀔 수 있어요. 가기 전에 확인해 주세요.</div>
        </div>
      </div>
      {full && pics[cur] && (
        <div
          onClick={() => setFull(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 2147483001, background: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          <img src={img(pics[cur])} alt="" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
          {pics.length > 1 && (
            <>
              <button
                type="button"
                aria-label="앞 사진"
                onClick={(e) => {
                  e.stopPropagation();
                  setCur((cur - 1 + pics.length) % pics.length);
                }}
                style={{ position: 'absolute', left: 10, top: '50%', border: 0, background: 'rgba(255,255,255,.2)', color: '#fff', borderRadius: 999, width: 44, height: 44, fontSize: 22 }}
              >
                ‹
              </button>
              <button
                type="button"
                aria-label="다음 사진"
                onClick={(e) => {
                  e.stopPropagation();
                  setCur((cur + 1) % pics.length);
                }}
                style={{ position: 'absolute', right: 10, top: '50%', border: 0, background: 'rgba(255,255,255,.2)', color: '#fff', borderRadius: 999, width: 44, height: 44, fontSize: 22 }}
              >
                ›
              </button>
            </>
          )}
        </div>
      )}
    </div>,
    document.body,
  );
}
function hostOf(u: string) {
  try {
    return new URL(u).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

const S = {
  card: {
    marginTop: 12,
    border: '1px solid var(--bolt-elements-borderColor)',
    borderRadius: 16,
    padding: 14,
    background: 'var(--bolt-elements-background-depth-2)',
    color: 'var(--bolt-elements-textPrimary)',
    fontSize: 15.5,
    lineHeight: 1.6,
  } as CSSProperties,
  muted: { color: 'var(--bolt-elements-textSecondary)', fontSize: 13.5 } as CSSProperties,
  h: { fontWeight: 800, fontSize: 17, margin: '18px 0 8px' } as CSSProperties,
  btn: {
    border: '1px solid var(--bolt-elements-borderColor)',
    background: 'var(--bolt-elements-background-depth-1)',
    color: 'var(--bolt-elements-textPrimary)',
    borderRadius: 10,
    padding: '6px 10px',
    fontSize: 14,
    fontWeight: 600,
    cursor: 'pointer',
    textDecoration: 'none',
    display: 'inline-block',
  } as CSSProperties,
  main: { background: '#6C4DFF', color: '#fff', border: 0 } as CSSProperties,
  tab: (on: boolean) =>
    ({
      border: 0,
      borderRadius: 999,
      padding: '6px 12px',
      fontSize: 14.5,
      fontWeight: 700,
      cursor: 'pointer',
      background: on ? '#6C4DFF' : 'var(--bolt-elements-background-depth-1)',
      color: on ? '#fff' : 'var(--bolt-elements-textPrimary)',
    }) as CSSProperties,
};

/* 이 폰에 기록 (🎨 스튜디오 '비서' 칸 · /step/ 기록) — 같은 답은 한 번만 */
function saveHistory(id: string, data: any, plan: Plan | null, body: string) {
  try {
    const key = 'cf-step-history';
    const a = JSON.parse(localStorage.getItem(key) || '[]');
    const list = Array.isArray(a) ? a.filter((x: any) => x && x.id !== id) : [];
    const used = new Set<string>();
    (plan?.days || []).forEach((d) => (d.items || []).forEach((it) => it.id && used.add(String(it.id))));

    const places = (data.places || []).filter((p: Place) => used.has(p.id) || p.k === 'fest' || p.k === 'stay').slice(0, 60);
    list.unshift({
      id,
      at: Date.now(),
      text: String(data.ask || '').slice(0, 200),
      ok: true,
      kind: 'chat',
      chat: location.pathname,
      spent: data.cost || 0,
      rows: [],
      card: { ...data, places },
      plan,
      body: String(body || '').slice(0, 2500),
      acts: [],
    });
    localStorage.setItem(key, JSON.stringify(list.slice(0, 30)));
  } catch {
    /* 저장 공간이 없으면 기록만 건너뜀 */
  }
}

export function CfStepCard(props: {
  data: any;
  content: string;
  messageId?: string;
  append?: (message: Message, options?: ChatRequestOptions) => void;
  model?: string;
  provider?: any;
}) {
  const { data } = props;
  const sp = useMemo(() => splitCfStep(props.content), [props.content]);
  const plan = useMemo(() => (sp.has && !sp.open ? parsePlan(sp.block) : null), [sp.block, sp.open, sp.has]);
  const live = useMemo(() => (sp.has && sp.open ? partialPlan(sp.block) : null), [sp.block, sp.open, sp.has]);
  const [sheet, setSheet] = useState<Place | null>(null);
  const byId = useMemo(() => {
    const m: Record<string, Place> = {};
    (data.places || []).forEach((p: Place) => (m[p.id] = p));

    return m;
  }, [data.places]);
  const [day, setDay] = useState(0);
  const [pick, setPick] = useState<Record<number, string>>({});
  const [remAt, setRemAt] = useState(() => {
    const w = String(data.when || '');
    const m = w.match(/(\d{1,2})\s*월\s*(\d{1,2})\s*일/);

    if (!m) {
      return '';
    }

    const now = new Date();
    const y = +m[1] - 1 < now.getMonth() ? now.getFullYear() + 1 : now.getFullYear();

    return `${y}-${String(+m[1]).padStart(2, '0')}-${String(+m[2]).padStart(2, '0')}T09:00`;
  });
  const [remMsg, setRemMsg] = useState('');
  const histId = 'c' + String(props.messageId || data.ask || '').replace(/[^a-z0-9]/gi, '').slice(-16);
  const done = data.kind !== 'trip' ? !sp.open : !!plan;

  /* 답 글이 멈춘 뒤(1.5초) 기록 — 받는 중에는 저장하지 않음 */
  useEffect(() => {
    if (!done || (data.kind === 'trip' && !plan)) {
      return undefined;
    }

    const t = setTimeout(() => saveHistory(histId, data, plan, sp.body), 1500);

    return () => clearTimeout(t);
  }, [done, plan, sp.body]);

  const send = (text: string) => {
    if (!props.append) {
      return;
    }

    props.append(
      {
        id: `cfstep-${Date.now()}`,
        role: 'user',
        content: [{ type: 'text', text: `[Model: ${props.model}]\n\n[Provider: ${props.provider?.name}]\n\n${text}` }] as any,
      },
      { body: { chatMode: 'discuss' } },
    );
  };

  const remind = async () => {
    const at = new Date(remAt);

    if (!remAt || isNaN(+at) || +at < Date.now()) {
      setRemMsg('앞으로의 날짜·시각을 골라 주세요');
      return;
    }

    try {
      const { data: s } = await supabase.auth.getSession();
      const token = s.session?.access_token || '';

      if (!token) {
        setRemMsg('로그인이 필요해요');
        return;
      }

      const r = await fetch('/api/hub', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({
          op: 'remind_add',
          text: '🪜 ' + String(data.ask || '').slice(0, 60),
          kind: 'once',
          at: at.toISOString(),
          off: -new Date().getTimezoneOffset(),
          hh: at.getHours(),
          mm: at.getMinutes(),
          dow: at.getDay(),
          dom: at.getDate(),
          url: '/step/',
        }),
      });
      const j: any = await r.json().catch(() => ({}));
      setRemMsg(r.ok && !j.error ? '⏰ 알림을 맞췄어요 · 🔔 알림 관리에서 끌 수 있어요' : '⏰ ' + (j.error || '알림을 맞추지 못했어요'));
    } catch {
      setRemMsg('⏰ 알림을 맞추지 못했어요');
    }
  };

  const open = (pin?: string, info?: boolean) => {
    saveHistory(histId, data, plan, sp.body);
    window.location.href = '/step/?id=' + encodeURIComponent(histId) + (pin ? (info ? '&info=' : '&pin=') + encodeURIComponent(pin) : '');
  };

  const streaming = !plan && !!live;
  const days = ((plan || live)?.days || []).filter((d) => d && Array.isArray(d.items));
  const dayIdx = streaming ? days.length - 1 : Math.min(day, Math.max(0, days.length - 1));
  const cur = days[dayIdx];
  const preview = (data.places || []).filter((p: Place) => p.img && p.k !== 'fest').slice(0, 12);
  const course = '/course/?r=' + encodeURIComponent(data.region || '') + (data.when ? '&w=' + encodeURIComponent(data.when) : '');
  let skipped = 0;
  const rows = (cur?.items || [])
    .map((it) => {
      const p = it && it.id ? byId[String(it.id)] : undefined;

      if (!p) {
        skipped++;
        return null;
      }

      return { it, p };
    })
    .filter(Boolean) as Array<{ it: { t?: string; note?: string }; p: Place }>;
  const fests = (data.places || []).filter((p: Place) => p.k === 'fest');
  const stays = (data.places || []).filter((p: Place) => p.k === 'stay').slice(0, 4);

  return (
    <div style={S.card} data-cf-step="1">
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <b>🪜 포도야 단계 모드</b>
        {data.pa && <span style={S.muted}>{data.pa.n}</span>}
        {data.region && (
          <span style={S.muted}>
            📍 {data.region}
            {data.when ? ' · ' + data.when : ''}
          </span>
        )}
        <span style={{ ...S.muted, marginLeft: 'auto' }}>{data.cost}크레딧</span>
      </div>
      {data.src && data.src.length > 0 && <div style={S.muted}>모은 자료: {data.src.join(' · ')}</div>}

      {data.kind === 'trip' && !plan && preview.length > 0 && (
        <>
          <div style={S.h}>📍 찾은 곳 {(data.places || []).filter((p: Place) => p.k !== 'fest').length}곳 · 사진을 누르면 자세히</div>
          <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
            {preview.map((p: Place) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSheet(p)}
                style={{ flex: 'none', width: 112, border: 0, padding: 0, background: 'none', color: 'inherit', textAlign: 'left', cursor: 'pointer' }}
              >
                <img src={img(p.img)} alt="" loading="lazy" style={{ width: 112, height: 84, objectFit: 'cover', borderRadius: 12, display: 'block' }} onError={(e) => ((e.target as HTMLImageElement).style.visibility = 'hidden')} />
                <div style={{ fontSize: 13.5, fontWeight: 700, marginTop: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.n}</div>
              </button>
            ))}
          </div>
        </>
      )}
      {data.kind === 'trip' && sp.open && <div style={{ ...S.muted, marginTop: 10 }}>🗺 코스를 받는 대로 한 곳씩 보여 드려요…</div>}
      {data.kind === 'trip' && !sp.open && sp.has && !plan && (
        <div style={{ ...S.muted, marginTop: 10 }}>코스 카드를 만들지 못했어요. 위 글을 참고해 주세요.</div>
      )}
      {data.kind === 'trip' && !sp.has && !sp.open && (
        <div style={{ ...S.muted, marginTop: 10 }}>{(data.places || []).length ? '' : '지역을 찾지 못해 장소 자료가 없어요. 지역 이름을 함께 말해 주세요.'}</div>
      )}

      {days.length > 0 && (
        <>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 12 }}>
            {days.map((d, i) => (
              <button key={i} type="button" style={S.tab(i === dayIdx)} onClick={() => setDay(i)} disabled={streaming}>
                {d.d || i + 1 + '일 차'}
              </button>
            ))}
            {!streaming && (
              <button type="button" style={{ ...S.btn, ...S.main, marginLeft: 'auto' }} onClick={() => open()}>
                🗺 지도·사진 크게 보기
              </button>
            )}
          </div>
          {cur?.title && <div style={S.h}>{cur.title}</div>}
          <div style={{ display: 'grid', gap: 10, marginTop: 6 }}>
            {rows.map(({ it, p }, i) => (
              <div key={p.id + i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <button
                  type="button"
                  onClick={() => setSheet(p)}
                  aria-label={p.n + ' 자세히'}
                  style={{ width: 92, height: 92, borderRadius: 14, flex: 'none', position: 'relative', overflow: 'hidden', display: 'grid', placeItems: 'center', background: 'var(--bolt-elements-background-depth-1)', fontSize: 26, border: 0, padding: 0, cursor: 'zoom-in', color: 'inherit' }}
                >
                  {p.k === 'food' ? '🍽' : p.k === 'stay' ? '🏨' : p.k === 'fest' ? '🎪' : '📍'}
                  {p.img && (
                    <img
                      src={img(p.img)}
                      alt=""
                      loading="lazy"
                      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
                      onError={(e) => ((e.target as HTMLImageElement).style.display = 'none')}
                    />
                  )}
                </button>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={S.muted}>
                    {i + 1}. {it.t || ''} · {KIND[p.k] || ''}
                    {p.k === 'fest' && p.s ? ` · ${ymd(p.s)}~${ymd(p.e)}` : ''}
                  </div>
                  <div style={{ fontWeight: 800, fontSize: 16.5, cursor: 'pointer' }} onClick={() => setSheet(p)}>
                    {p.n}
                  </div>
                  {it.note && <div>{it.note}</div>}
                  {p.a && <div style={S.muted}>{p.a}</div>}
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                    {p.x > 0 && !streaming && (
                      <button type="button" style={S.btn} onClick={() => open(p.id)}>
                        🗺 지도에서 보기
                      </button>
                    )}
                    {p.tel && (
                      <a style={S.btn} href={'tel:' + p.tel.replace(/[^0-9+]/g, '')}>
                        전화
                      </a>
                    )}
                    {(p.k === 'food' || p.k === 'stay') && (
                      <a style={S.btn} href={'/call/?ask=' + encodeURIComponent(p.n + ' 문의')}>
                        📞 AI 전화로 묻기
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
          {streaming && <div style={{ ...S.muted, marginTop: 6 }}>… 다음 곳을 받는 중</div>}
          {!streaming && data.region && (
            <div style={{ marginTop: 12 }}>
              <a style={{ ...S.btn, ...S.main, padding: '9px 14px' }} href={course}>
                🧳 내가 직접 골라 코스 만들기 ›
              </a>
              <div style={{ ...S.muted, marginTop: 4 }}>차편 시간표 → 가볼 곳 → 맛집 → 숙소를 순서대로 골라요. 고르는 동안은 크레딧이 들지 않아요.</div>
            </div>
          )}
          {skipped > 0 && !streaming && <div style={{ ...S.muted, marginTop: 6 }}>모은 자료에 없는 장소 {skipped}곳은 카드에서 뺐어요.</div>}
        </>
      )}

      {data.kind === 'trip' && fests.length > 0 && (
        <>
          <div style={S.h}>🎪 이 지역 축제·행사 (한국관광공사)</div>
          {fests.slice(0, 6).map((p: Place) => (
            <div key={p.id} style={{ fontSize: 15 }}>
              · <b>{p.n}</b> {p.s ? `${ymd(p.s)}~${ymd(p.e)}` : ''} <span style={S.muted}>{p.a}</span>
            </div>
          ))}
        </>
      )}

      {plan?.stay && plan.stay.length > 0 && (
        <>
          <div style={S.h}>🏨 숙소 지역</div>
          {plan.stay.slice(0, 4).map((s, i) => (
            <div key={i} style={{ fontSize: 15 }}>
              · <b>{s.area}</b> — {s.why}
            </div>
          ))}
          {stays.length > 0 && <div style={S.muted}>관광공사 숙박 정보: {stays.map((p: Place) => p.n).join(' · ')}</div>}
        </>
      )}

      {data.wx && data.wx.days && data.wx.days.length > 0 && (
        <>
          <div style={S.h}>🌤 날씨 ({data.wx.label} · 기상청 예보)</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', fontSize: 14.5 }}>
            {data.wx.days.map((d: any, i: number) => (
              <span key={i} style={S.btn as any}>
                {ymd(String(d.d))} {d.pty ? PTY[d.pty] || '' : SKY[d.sky] || ''} {d.lo != null && d.hi != null ? `${d.lo}~${d.hi}°` : ''}
                {d.pop ? ` · 강수 ${d.pop}%` : ''}
              </span>
            ))}
          </div>
        </>
      )}
      {data.kind === 'trip' && !data.wx && data.region && <div style={{ ...S.muted, marginTop: 8 }}>🌤 기상청 예보는 3일 안쪽만 있어서 이번 날짜 날씨는 아직 없어요.</div>}

      {plan?.tips && plan.tips.length > 0 && (
        <>
          <div style={S.h}>🎒 준비·주의</div>
          {plan.tips.slice(0, 6).map((t, i) => (
            <div key={i} style={{ fontSize: 15 }}>
              · {t}
            </div>
          ))}
        </>
      )}

      {data.kind !== 'trip' && data.web && data.web.length > 0 && (
        <details style={{ marginTop: 12 }}>
          <summary style={{ ...S.muted, cursor: 'pointer', padding: '6px 0' }}>🔍 출처 {Math.min(6, data.web.length)}개 보기</summary>
          {data.web.slice(0, 6).map((w: any, i: number) => (
            <div key={i} style={{ fontSize: 14.5 }}>
              [{i + 1}]{' '}
              <a href={w.u} target="_blank" rel="noopener noreferrer" style={{ color: '#6C4DFF' }}>
                {w.t}
              </a>{' '}
              <span style={S.muted}>{hostOf(w.u)}</span>
            </div>
          ))}
        </details>
      )}

      {data.page && (
        <div style={{ marginTop: 12 }}>
          <a
            style={{ ...S.btn, ...S.main, padding: '9px 14px', fontSize: 13.5 }}
            href={'/' + data.page.k + '/' + (data.page.q && data.ask ? '?q=' + encodeURIComponent(data.ask) : '')}
          >
            {data.pa ? data.pa.n : '비서'} 화면에서 이어서 하기 ›
          </a>
          <div style={{ ...S.muted, marginTop: 4 }}>전화·알림 같은 실제 실행은 그 화면에서 해요. ✕를 누르면 여기로 돌아와요.</div>
        </div>
      )}

      {plan?.ask && plan.ask.length > 0 && (
        <>
          <div style={S.h}>✍️ 더 맞춰 볼까요?</div>
          {plan.ask.slice(0, 4).map((a, i) => (
            <div key={i} style={{ marginBottom: 6 }}>
              <div style={{ fontSize: 15, fontWeight: 700 }}>{a.q}</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                {(a.opts || []).slice(0, 5).map((o, j) => (
                  <button key={j} type="button" style={pick[i] === o ? { ...S.btn, ...S.main } : S.btn} onClick={() => setPick({ ...pick, [i]: o })}>
                    {o}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <button
            type="button"
            style={{ ...S.btn, ...S.main, marginTop: 4 }}
            disabled={!Object.keys(pick).length || !props.append}
            onClick={() =>
              send(
                '이 조건으로 코스를 다시 맞춰 줘: ' +
                  Object.keys(pick)
                    .map((k) => `${plan.ask?.[+k]?.q}: ${pick[+k]}`)
                    .join(' · '),
              )
            }
          >
            이 조건으로 다시 짜기 ({data.cost}크레딧)
          </button>
          <div style={{ ...S.muted, marginTop: 4 }}>앞 코스와 다른 곳으로 바꿔 다시 짜요. 직접 고르고 싶으면 위 '🧳 내가 직접 골라 코스 만들기'를 눌러요.</div>
        </>
      )}

      {(data.kind === 'trip' || data.kind === 'assist') && done && (
        <>
          <div style={S.h}>⏰ 챙기기</div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              type="datetime-local"
              value={remAt}
              onChange={(e) => setRemAt(e.target.value)}
              style={{ ...S.btn, fontWeight: 400 }}
              aria-label="알림 시각"
            />
            <button type="button" style={S.btn} onClick={remind}>
              이때 알려줘
            </button>
          </div>
          {remMsg && <div style={{ ...S.muted, marginTop: 4 }}>{remMsg}</div>}
        </>
      )}

      <div style={{ ...S.muted, marginTop: 12 }}>
        {data.kind === 'trip' ? '사진·주소·축제 기간: 한국관광공사 · 위치: 카카오맵 · ' : ''}운영시간·가격은 방문 전에 꼭 확인해 주세요. 이 답은 🎨 스튜디오 '비서' 칸에도 남아요.
      </div>
      {sheet && (
        <PlaceSheet
          p={sheet}
          onClose={() => setSheet(null)}
          onMap={
            plan && days.some((d) => (d.items || []).some((it) => it && it.id === sheet.id))
              ? () => {
                  const id = sheet.id;
                  setSheet(null);
                  open(id);
                }
              : undefined
          }
        />
      )}
    </div>
  );
}
