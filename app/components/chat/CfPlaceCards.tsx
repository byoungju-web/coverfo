/*
 * coverfo 📍 chat 가게·장소 카드 — v869 (2026-12-27)
 *  · 사진 · 주소 · 대표 메뉴 · 영업시간 · 쉬는 날 · 주차 : 한국관광공사 자료 그대로 (없는 칸은 보이지 않음). AI 가 쓴 글이 아니다
 *  · 🧭 길안내 = 카카오맵 '현재 위치 → 그곳' · 🗺 지도 = 카카오맵에서 그곳 · ⭐ 저장 = 이 폰에만(cf_saved_places)
 *  · 관광공사 목록에 없는 곳은 사진·시간 없이 단추만. 길안내를 누를 때 카카오에서 위치를 찾고 저장하지 않는다
 *  · 폰에서 잰 거리는 이 화면에서만 계산한다 (서버·AI 로 보내지 않음)
 */
import { useEffect, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '~/lib/supabaseClient';
import { phonePos, type Pos } from '~/lib/common/cf-phone';
import { PlaceSheet } from './CfStepCard';
import { CfWorldNear, WorldCard, worldDir, worldMap } from './CfWorldCards'; // v870 🌍

export type CfPlace = { id: string; ct: string; n: string; a: string; img: string; x: number; y: number; tel: string; d?: number };
type Detail = { id: string; about: string; info: Array<{ k: string; v: string }> };

const key = (s: string) =>
  String(s || '')
    .replace(/\(.*?\)|\[.*?\]/g, '')
    .replace(/[^\p{L}\p{N}]/gu, '')
    .toLowerCase();

export function matchPlace(name: string, list: CfPlace[]): CfPlace | null {
  const k = key(name);

  if (k.length < 2) {
    return null;
  }

  return (
    list.find((p) => key(p.n) === k) ||
    list.find((p) => key(p.n).replace(/(본점|본관|직영점)$/, '') === k.replace(/(본점|본관|직영점)$/, '')) ||
    (k.length >= 3 ? list.find((p) => key(p.n).length >= 3 && (key(p.n).startsWith(k) || k.startsWith(key(p.n)))) : null) ||
    null
  );
}

/** 답 글을 "### 1. 이름" 마다 나눔 → 그 설명 바로 아래에 카드를 놓으려고 */
export function splitByPlace(body: string): Array<{ text: string; name: string }> {
  const out: Array<{ text: string; name: string }> = [];
  let cur = { text: '', name: '' };

  for (const line of String(body || '').split('\n')) {
    const h = /^#{2,4}\s+(.*)$/.exec(line);

    if (h) {
      out.push(cur);

      const m = /^\**\s*\d{1,2}\s*[.)]\s*(.+)$/.exec(h[1]);
      cur = { text: '', name: m ? m[1].replace(/\*|\[\d+\]/g, '').split(/\s+[—–-]\s+|:\s/)[0].trim().slice(0, 60) : '' };
    }

    cur.text += line + '\n';
  }

  out.push(cur);

  return out.filter((x) => x.text.trim());
}

/* 자세한 자료: 같은 곳은 이 화면에서 한 번만 */
const memo = new Map<string, Detail>();

function useDetails(places: CfPlace[]): Record<string, Detail> {
  const [, tick] = useState(0);
  const ids = places.filter((p) => p.id).map((p) => p.id + ':' + p.ct);
  const sig = ids.join(',');

  useEffect(() => {
    const need = ids.filter((i) => !memo.has(i.split(':')[0]));

    if (!need.length) {
      return undefined;
    }

    let live = true;

    /* 답을 받는 동안 카드가 하나씩 늘어나므로 잠깐 모아서 한 번에 */
    const t = setTimeout(async () => {
      try {
        const { data } = await supabase.auth.getSession();
        const token = data.session?.access_token || '';

        for (let i = 0; token && i < need.length; i += 5) {
          const r = await fetch('/api/tour', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
            body: JSON.stringify({ op: 'tcard', ids: need.slice(i, i + 5).map((x) => ({ id: x.split(':')[0], ct: x.split(':')[1] })) }),
          });
          const j: any = await r.json().catch(() => null);

          ((j && j.items) || []).forEach((d: Detail) => memo.set(String(d.id), d));

          if (live) {
            tick((n) => n + 1);
          }
        }
      } catch {
        /* 자세한 자료 없이 이름·주소만 */
      }
    }, 900);

    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [sig]);

  const o: Record<string, Detail> = {};
  places.forEach((p) => {
    const d = memo.get(p.id);

    if (d) {
      o[p.id] = d;
    }
  });

  return o;
}

/* ── ⭐ 저장 (이 폰에만) ── */
export type Saved = { n: string; a: string; x: number; y: number; w?: 1 }; // w 해외 (구글 지도로 엶 · v870)
const SKEY = 'cf_saved_places';
const SEVT = 'cf-saved-places';

function savedAll(): Saved[] {
  try {
    const a = JSON.parse(localStorage.getItem(SKEY) || '[]');

    return Array.isArray(a) ? a.filter((x) => x && x.n) : [];
  } catch {
    return [];
  }
}
export function savedPut(a: Saved[]) {
  try {
    localStorage.setItem(SKEY, JSON.stringify(a.slice(0, 100)));
  } catch {
    /* 저장 공간이 막힌 폰 */
  }

  window.dispatchEvent(new Event(SEVT));
}
export function useSaved(): Saved[] {
  const [a, setA] = useState<Saved[]>([]);

  useEffect(() => {
    const f = () => setA(savedAll());
    f();
    window.addEventListener(SEVT, f);

    return () => window.removeEventListener(SEVT, f);
  }, []);

  return a;
}
export const sameSaved = (a: Saved, b: Saved) => key(a.n) === key(b.n) && (!a.a || !b.a || a.a === b.a);

/* ── 카카오맵 ── */
const nm = (s: string) => encodeURIComponent(s.replace(/[,/]/g, ' '));
const mapUrl = (p: Saved) => (p.w ? worldMap(p) : p.x && p.y ? `https://map.kakao.com/link/map/${nm(p.n)},${p.y},${p.x}` : `https://map.kakao.com/?q=${encodeURIComponent((p.a + ' ' + p.n).trim())}`);

async function goThere(p: Saved, fail: (m: string) => void) {
  if (p.w) {
    window.open(worldDir(p), '_blank', 'noopener');
    return;
  }

  let { x, y } = p;

  if (!x || !y) {
    try {
      const j: any = await (await fetch('/api/geo?q=' + encodeURIComponent((p.a + ' ' + p.n).trim()), { cache: 'no-store' })).json();

      if (j && j.ok) {
        x = j.lng;
        y = j.lat;
      }
    } catch {
      /* 아래에서 알림 */
    }
  }

  if (!x || !y) {
    fail('위치를 찾지 못했어요. 🗺 지도로 찾아 주세요');
    return;
  }

  /* 출발지를 비우면 카카오맵이 현재 위치에서 출발한다 (홈 길안내와 같은 공식 주소) */
  window.open(`https://map.kakao.com/link/to/${nm(p.n)},${y},${x}`, '_blank', 'noopener');
}

export const S = {
  card: {
    border: '1px solid var(--bolt-elements-borderColor)',
    borderRadius: 18,
    padding: 12,
    margin: '4px 0 14px',
    background: 'var(--bolt-elements-background-depth-2)',
    color: 'var(--bolt-elements-textPrimary)',
    fontSize: 15,
    lineHeight: 1.5,
    wordBreak: 'keep-all',
  } as CSSProperties,
  pic: { flex: 'none', width: 92, height: 92, borderRadius: 14, objectFit: 'cover', border: 0, padding: 0, cursor: 'pointer', background: 'var(--bolt-elements-background-depth-1)', overflow: 'hidden' } as CSSProperties,
  muted: { color: 'var(--bolt-elements-textSecondary)', fontSize: 13.5 } as CSSProperties,
  btn: {
    display: 'inline-flex',
    alignItems: 'center',
    minHeight: 42,
    padding: '6px 10px',
    whiteSpace: 'nowrap',
    border: '1px solid #C9BCFF',
    borderRadius: 999,
    background: 'var(--bolt-elements-background-depth-1)',
    color: 'var(--bolt-elements-textPrimary)',
    fontSize: 14,
    letterSpacing: '-0.03em',
    fontWeight: 700,
    textDecoration: 'none',
    cursor: 'pointer',
  } as CSSProperties,
};

const ROWS: Array<[string, RegExp]> = [
  ['🍽', /^(대표 메뉴|취급 메뉴)$/],
  ['🕒', /^(영업 시간|이용 시간|체크인)$/],
  ['📅', /^쉬는 날$/],
  ['🅿️', /^주차$/],
];
export const km = (m: number) => (m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)}m` : `${(m / 1000).toFixed(m < 10000 ? 1 : 0)}km`);

export function meters(a: Pos, x: number, y: number) {
  const r = Math.PI / 180;
  const h = Math.sin(((y - a.y) * r) / 2) ** 2 + Math.cos(a.y * r) * Math.cos(y * r) * Math.sin(((x - a.x) * r) / 2) ** 2;

  return 12742000 * Math.asin(Math.sqrt(h));
}

function Card(props: { p: CfPlace; region: string; kind: string; d?: Detail; pos: Pos | null; title?: string; about?: boolean }) {
  const { p, d } = props;
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState('');
  const [bad, setBad] = useState(false);
  const saved = useSaved();
  const me: Saved = { n: p.n, a: p.a || props.region, x: p.x, y: p.y };
  const on = saved.some((s) => sameSaved(s, me));
  const far = p.d ? p.d : props.pos && p.x && p.y ? meters(props.pos, p.x, p.y) : 0;
  const rows = ROWS.map(([i, re]) => ({ i, r: d && d.info.find((x) => re.test(x.k)) })).filter((x) => x.r) as Array<{ i: string; r: { k: string; v: string } }>;

  return (
    <div style={S.card} data-cf-place={p.n}>
      {props.title && <div style={{ fontSize: 17, fontWeight: 800, marginBottom: 8 }}>{props.title}</div>}
      <div style={{ display: 'flex', gap: 12 }}>
        {p.img && !bad && (
          <button type="button" style={S.pic} onClick={() => setOpen(true)} aria-label={`${p.n} 사진 크게 보기`}>
            <img src={'/api/cfimg?u=' + encodeURIComponent(p.img)} alt="" loading="lazy" onError={() => setBad(true)} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
          </button>
        )}
        <div style={{ flex: 1, minWidth: 0 }}>
          {p.a && <div>📍 {p.a}</div>}
          {far > 0 && <div style={{ ...S.muted, fontWeight: 700 }}>🚶 지금 위치에서 직선 {km(far)}</div>}
          {!p.id && <div style={S.muted}>관광공사 자료에 없는 곳이라 사진·영업시간은 지도에서 확인해 주세요.</div>}
        </div>
      </div>
      {rows.map(({ i, r }) => (
        <div key={r.k} style={{ marginTop: 5 }}>
          <span aria-hidden="true">{i}</span> <span style={S.muted}>{r.k}</span> {r.v}
        </div>
      ))}
      {props.about && d && d.about && <div style={{ marginTop: 8 }}>{d.about.length > 170 ? d.about.slice(0, 170).trimEnd() + '…' : d.about}</div>}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 11 }}>
        <button type="button" style={{ ...S.btn, background: '#6C4DFF', borderColor: '#6C4DFF', color: '#fff' }} onClick={() => goThere(me, setMsg)}>
          🧭 길안내
        </button>
        <a style={S.btn} href={mapUrl(me)} target="_blank" rel="noopener noreferrer">
          🗺 지도
        </a>
        <button type="button" style={S.btn} aria-pressed={on} onClick={() => savedPut(on ? saved.filter((s) => !sameSaved(s, me)) : [me, ...saved])}>
          {on ? '✅ 저장됨' : '⭐ 저장'}
        </button>
        {p.id && (
          <button type="button" style={S.btn} onClick={() => setOpen(true)}>
            자세히
          </button>
        )}
      </div>
      {msg && (
        <div role="status" style={{ ...S.muted, marginTop: 8 }}>
          {msg}
        </div>
      )}
      {open && (
        <PlaceSheet
          p={{ id: p.id, k: props.kind === 'stay' ? 'stay' : props.kind === 'spot' ? 'spot' : 'food', n: p.n, a: p.a, img: p.img, x: p.x, y: p.y, tel: p.tel, s: '', e: '', u: '', c: p.id, ct: p.ct }}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}

export function SavedList() {
  const saved = useSaved();
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState('');

  if (!saved.length) {
    return null;
  }

  return (
    <>
      <button type="button" style={{ ...S.btn, marginTop: 4 }} onClick={() => setOpen(true)}>
        ⭐ 저장한 곳 {saved.length}곳 보기
      </button>
      {open &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="저장한 곳"
            onClick={(e) => e.target === e.currentTarget && setOpen(false)}
            style={{ position: 'fixed', inset: 0, zIndex: 2147483000, background: 'rgba(10,10,20,.55)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}
          >
            <div style={{ width: '100%', maxWidth: 640, maxHeight: '88vh', overflow: 'auto', borderRadius: '20px 20px 0 0', padding: '14px 16px 24px', background: 'var(--bolt-elements-background-depth-2, #fff)', color: 'var(--bolt-elements-textPrimary, #111)', fontSize: 15.5, lineHeight: 1.5 }}>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <b style={{ flex: 1, fontSize: 18 }}>⭐ 저장한 곳</b>
                <button type="button" aria-label="닫기" style={{ ...S.btn, width: 42, padding: 0, justifyContent: 'center' }} onClick={() => setOpen(false)}>
                  ✕
                </button>
              </div>
              <div style={S.muted}>이 폰에만 저장돼요. 브라우저 기록을 지우면 함께 지워져요.</div>
              {saved.map((s) => (
                <div key={s.n + s.a} style={{ borderBottom: '1px solid var(--bolt-elements-borderColor)', padding: '12px 0' }}>
                  <b>{s.n}</b>
                  {s.a && <div style={S.muted}>{s.a}</div>}
                  <div style={{ display: 'flex', gap: 7, marginTop: 8 }}>
                    <button type="button" style={S.btn} onClick={() => goThere(s, setMsg)}>
                      🧭 길안내
                    </button>
                    <a style={S.btn} href={mapUrl(s)} target="_blank" rel="noopener noreferrer">
                      🗺 지도
                    </a>
                    <button type="button" style={S.btn} onClick={() => savedPut(saved.filter((x) => x !== s))}>
                      삭제
                    </button>
                  </div>
                </div>
              ))}
              {msg && <div role="status">{msg}</div>}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

const SRC = '사진·주소·시간: 한국관광공사 · 시간과 쉬는 날은 바뀔 수 있어요. 가기 전에 확인해 주세요.';

/** 지역을 말한 답: 설명 글 사이사이에 카드 */
export function CfPlaceText(props: { body: string; data: { kind: string; region: string; items: CfPlace[]; world?: 1 }; render: (text: string, k: number) => any }) {
  const { data } = props;
  const parts = splitByPlace(props.body).map((s) => ({
    ...s,
    p: s.name ? matchPlace(s.name, data.items) || { id: '', ct: '', n: s.name, a: '', img: '', x: 0, y: 0, tel: '' } : null,
  }));
  const shown = parts.map((x) => x.p).filter((p): p is CfPlace => !!p && !!p.id);
  const det = useDetails(shown);
  const [pos, setPos] = useState<Pos | null>(null);

  /* 이미 동의한 사람만 · 창을 띄우지 않음 · 거리는 이 화면에서만 계산 */
  useEffect(() => {
    let live = true;

    if (shown.length) {
      phonePos(true).then((p) => live && setPos(p));
    }

    return () => {
      live = false;
    };
  }, [shown.length > 0]);

  return (
    <>
      {parts.map((x, i) => (
        <div key={i} style={{ marginBottom: 12 }}>
          {props.render(x.text, i)}
          {x.p && (i < parts.length - 1 || x.text.split('\n').filter((l) => l.trim()).length > 1) &&
            (data.world ? <WorldCard name={x.name} region={data.region} /> : <Card p={x.p} region={data.region} kind={data.kind} d={det[x.p.id]} pos={pos} />)}
        </div>
      ))}
      <SavedList />
      {shown.length > 0 && <div style={{ ...S.muted, marginTop: 8 }}>{SRC}</div>}
    </>
  );
}

/** 지역을 말하지 않은 답: 폰 위치에서 가까운 순서 */
export function CfNearList(props: { data: { kind: string; items: CfPlace[]; ask?: string; world?: 1; k?: string; at?: number }; onRetry?: (t: string) => void }) {
  const { data } = props;
  const [n, setN] = useState(5);
  const [msg, setMsg] = useState('');
  const list = data.items.slice(0, n);
  const det = useDetails(list);

  if (data.ask) {
    return (
      <div style={{ marginTop: 12 }}>
        <button
          type="button"
          style={{ ...S.btn, background: '#6C4DFF', borderColor: '#6C4DFF', color: '#fff', minHeight: 48 }}
          onClick={async () => {
            if (await phonePos()) {
              props.onRetry && props.onRetry(String(data.ask));
            } else {
              setMsg('위치를 받지 못했어요. 폰의 위치가 켜져 있는지, 브라우저의 위치 권한을 허용했는지 확인해 주세요.');
            }
          }}
        >
          📍 내 위치로 찾기
        </button>
        {msg && (
          <div role="status" style={{ ...S.muted, marginTop: 8 }}>
            {msg}
          </div>
        )}
      </div>
    );
  }

  if (data.world) {
    return <CfWorldNear data={{ kind: data.kind, k: String(data.k), at: Number(data.at) || 0 }} />;
  }

  return (
    <div style={{ marginTop: 12 }}>
      {list.map((p, i) => (
        <Card key={p.id} p={p} region="" kind={data.kind} d={det[p.id]} pos={null} title={`${i + 1}. ${p.n}`} about />
      ))}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
        {n < data.items.length && (
          <button type="button" style={S.btn} onClick={() => setN(n + 5)}>
            ⬇️ 5곳 더 보기
          </button>
        )}
        <SavedList />
      </div>
      <div style={{ ...S.muted, marginTop: 8 }}>{SRC}</div>
    </div>
  );
}
