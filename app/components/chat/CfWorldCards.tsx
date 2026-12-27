/*
 * coverfo 🌍 chat 해외 가게·장소 카드 — v870 (2026-12-27)
 *  · 지역을 말한 답("방콕 맛집"): AI 설명(웹 자료) 아래에 카드. 📷 사진·영업시간은 누를 때만 구글에서 받아 온다 (한 번에 몇십 원이라 저절로 부르지 않음)
 *  · 지역 없이 물은 답: 폰 위치 둘레를 해외 내주변(/api/near-world)으로 — 화면이 바로 받는다
 *  · 구글 지도 약관: 받은 내용은 저장하지 않고(이 화면의 메모리에만) AI 에 넣지 않으며 'Google Maps' 와 사진 찍은 이를 밝힌다.
 *    그래서 대화 기록에는 가게 자료가 남지 않고, 나중에 열면 [다시 찾기] 를 누른다. 구글이 아닌 지도는 함께 두지 않는다
 *  · ⭐ 저장은 AI 답에 나온 이름과 말한 지역만 (구글에서 받은 이름·주소는 저장하지 않음)
 */
import { useEffect, useState, type CSSProperties } from 'react';
import { supabase } from '~/lib/supabaseClient';
import { phonePos, type Pos } from '~/lib/common/cf-phone';
import { S, km, meters, sameSaved, savedPut, useSaved, type Saved } from './CfPlaceCards';

type More = {
  name: string;
  cat: string;
  addr: string;
  lat: number;
  lng: number;
  rating: number | null;
  count: number | null;
  open: boolean | null;
  hours: string[];
  price: string;
  url: string;
  img: string;
  by: string;
  byUrl: string;
};
type Item = { name: string; cat: string; addr: string; lat: number; lng: number; dist: number | null; rating: number | null; count: number | null; open: boolean | null; url: string; pid: string };

const G = 'https://www.google.com/maps/';
const enc = encodeURIComponent;

async function api(body: any): Promise<any> {
  try {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token || '';
    const r = await fetch('/api/near-world', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ lang: 'ko', ...body }),
    });

    return await r.json().catch(() => null);
  } catch {
    return null;
  }
}

/* 받은 자료는 이 화면이 열려 있는 동안만 (같은 카드를 다시 그릴 때 또 부르지 않게) */
const moreMemo = new Map<string, More>();

/** Google Maps 표시 (정해진 글자 그대로 · 번역하지 않음) */
const Mark = () => (
  <span translate="no" style={{ fontFamily: 'Roboto, Arial, sans-serif', fontSize: 13, color: 'var(--bolt-elements-textSecondary)', whiteSpace: 'nowrap' }}>
    Google Maps
  </span>
);

function openText(o: boolean | null) {
  return o === true ? '🟢 지금 영업 중' : o === false ? '🔴 지금은 닫음' : '';
}

function MoreView({ d, pos, named }: { d: More; pos: Pos | null; named: boolean }) {
  const [all, setAll] = useState(false);
  const name = new Intl.DateTimeFormat('ko-KR', { weekday: 'long' }).format(new Date());
  const today = d.hours.find((h) => h.startsWith(name)) || '';
  const far = pos && d.lat && d.lng ? meters(pos, d.lng, d.lat) : 0;

  return (
    <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--bolt-elements-borderColor)' }}>
      {d.img && (
        <>
          <img src={d.img} alt="" style={{ width: '100%', maxHeight: 220, objectFit: 'cover', borderRadius: 14, display: 'block' }} />
          <div style={{ ...S.muted, fontSize: 12.5, marginTop: 3 }}>
            사진:{' '}
            {d.byUrl ? (
              <a href={d.byUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit' }}>
                {d.by || '구글 지도 이용자'}
              </a>
            ) : (
              d.by || '구글 지도 이용자'
            )}
          </div>
        </>
      )}
      {named && (
        <div style={{ marginTop: 8 }}>
          <b>{d.name}</b> {d.cat && <span style={S.muted}>{d.cat}</span>}
        </div>
      )}
      {d.addr && <div style={{ marginTop: 4 }}>📍 {d.addr}</div>}
      {far > 0 && <div style={{ ...S.muted, fontWeight: 700 }}>🚶 지금 위치에서 직선 {km(far)}</div>}
      {d.rating != null && (
        <div style={{ marginTop: 4 }}>
          ⭐ {d.rating.toFixed(1)}
          {d.count != null && <span style={S.muted}> ({d.count.toLocaleString()}명)</span>}
          {d.price && <span> · {d.price}</span>}
        </div>
      )}
      {(d.open != null || d.hours.length > 0) && (
        <div style={{ marginTop: 4 }}>
          {openText(d.open)}
          {today && !all && <div>🕒 {today}</div>}
          {d.hours.length > 0 && (all || !today) && d.hours.map((h) => <div key={h}>🕒 {h}</div>)}
          {today && (
            <button type="button" onClick={() => setAll(!all)} style={{ border: 0, background: 'none', padding: '6px 0', color: '#6C4DFF', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
              {all ? '오늘만 보기' : '요일별로 보기'}
            </button>
          )}
        </div>
      )}
      <div style={{ marginTop: 6 }}>
        <Mark />
      </div>
    </div>
  );
}

function MoreButton(props: { k: string; ask: any; onDone: (d: More) => void }) {
  const [st, setSt] = useState('');

  return (
    <button
      type="button"
      style={S.btn}
      disabled={st === '불러오는 중…'}
      onClick={async () => {
        setSt('불러오는 중…');

        const j = await api({ op: 'more', ...props.ask });

        if (j && j.ok && j.item) {
          moreMemo.set(props.k, j.item);
          props.onDone(j.item);
        } else {
          setSt((j && j.note) || '찾지 못했어요');
        }
      }}
    >
      {st || '📷 사진·영업시간'}
    </button>
  );
}

/* 함수로 둔다: CfPlaceCards 와 서로 불러오므로 파일이 열릴 때는 S 가 아직 없다 */
const go = (): CSSProperties => ({ ...S.btn, background: '#6C4DFF', borderColor: '#6C4DFF', color: '#fff' });

/** 지역을 말한 답: 설명 아래 카드 */
export function WorldCard(props: { name: string; region: string }) {
  const q = (props.name + ' ' + props.region).trim();
  const [d, setD] = useState<More | null>(moreMemo.get(q) || null);
  const [pos, setPos] = useState<Pos | null>(null);
  const saved = useSaved();
  const me: Saved = { n: props.name, a: props.region, x: 0, y: 0, w: 1 };
  const on = saved.some((s) => sameSaved(s, me));

  /* 거리는 이미 동의한 사람만 · 이 화면에서만 계산 */
  useEffect(() => {
    if (d) {
      phonePos(true).then(setPos);
    }
  }, [d]);

  return (
    <div style={S.card} data-cf-world={props.name}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        <a style={go()} href={worldDir(me)} target="_blank" rel="noopener noreferrer">
          🧭 길안내
        </a>
        <a style={S.btn} href={d?.url || worldMap(me)} target="_blank" rel="noopener noreferrer">
          🗺 지도
        </a>
        <button type="button" style={S.btn} aria-pressed={on} onClick={() => savedPut(on ? saved.filter((s) => !sameSaved(s, me)) : [me, ...saved])}>
          {on ? '✅ 저장됨' : '⭐ 저장'}
        </button>
        {!d && <MoreButton k={q} ask={{ q }} onDone={setD} />}
      </div>
      {d && <MoreView d={d} pos={pos} named />}
    </div>
  );
}

/* 출발지를 비우면 구글 지도가 현재 위치에서 출발한다 (공식 Maps URLs) */
export const worldDir = (p: Saved) => `${G}dir/?api=1&destination=${enc((p.n + ' ' + p.a).trim())}`;
export const worldMap = (p: Saved) => `${G}search/?api=1&query=${enc((p.n + ' ' + p.a).trim())}`;

/* 지역 없이 물은 답 */
type NearData = { items: Item[]; links: Array<{ k: string; t: string; u: string }>; label: string };
const nearMemo = new Map<string, NearData>();
const nearBusy = new Set<string>();

export function CfWorldNear(props: { data: { kind: string; k: string; at: number } }) {
  const { kind, k, at } = props.data;
  const [d, setD] = useState<NearData | null>(nearMemo.get(k) || null);
  const [msg, setMsg] = useState('');
  const [n, setN] = useState(5);

  const load = async (quiet: boolean) => {
    if (nearBusy.has(k)) {
      return;
    }

    nearBusy.add(k);
    setMsg('📍 주변을 찾고 있어요…');

    const p = await phonePos(quiet);
    const j = p ? await api({ kind: kind === 'eat' ? 'food' : kind, x: p.x, y: p.y }) : null;
    nearBusy.delete(k);

    if (!p) {
      setMsg('위치를 받지 못했어요. 폰의 위치가 켜져 있는지 확인해 주세요.');
    } else if (j && j.ok && (j.items || []).length) {
      const v = { items: j.items, links: j.links || [], label: String((j.area && j.area.label) || '') };
      nearMemo.set(k, v);
      setMsg('');
      setD(v);
    } else {
      setMsg((j && (j.note || j.error)) || '둘레에서 찾지 못했어요. 도시 이름을 함께 말해 주세요.');
    }
  };

  /* 방금 받은 답이면 바로, 예전 대화를 다시 연 것이면 누를 때만 */
  useEffect(() => {
    if (!d && Date.now() - at < 60000) {
      load(true);
    }
  }, []);

  if (!d) {
    return (
      <div style={{ marginTop: 12 }}>
        {msg && (
          <div role="status" style={{ ...S.muted, marginBottom: 8 }}>
            {msg}
          </div>
        )}
        {!nearBusy.has(k) && (
          <button type="button" style={go()} onClick={() => load(false)}>
            📍 지금 위치에서 다시 찾기
          </button>
        )}
      </div>
    );
  }

  return (
    <div style={{ marginTop: 12 }}>
      {d.label && <div style={{ ...S.muted, marginBottom: 8 }}>📍 {d.label} 둘레</div>}
      {d.items.slice(0, n).map((p, i) => (
        <NearCard key={p.pid || p.name} p={p} no={i + 1} />
      ))}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, alignItems: 'center' }}>
        {n < d.items.length && (
          <button type="button" style={S.btn} onClick={() => setN(n + 5)}>
            ⬇️ 5곳 더 보기
          </button>
        )}
        {d.links
          .filter((l) => /^https:\/\//.test(l.u))
          .slice(0, 3)
          .map((l) => (
            <a key={l.u} style={{ ...S.btn, whiteSpace: 'normal' }} href={l.u} target="_blank" rel="noopener noreferrer">
              {l.t}
            </a>
          ))}
      </div>
      <div style={{ marginTop: 8 }}>
        <Mark /> <span style={S.muted}>· 구글 약관에 따라 저장하지 않아요. 나중에 이 대화를 열면 다시 찾아야 해요.</span>
      </div>
    </div>
  );
}

function NearCard({ p, no }: { p: Item; no: number }) {
  const [d, setD] = useState<More | null>(moreMemo.get(p.pid) || null);
  const dir = `${G}dir/?api=1&destination=${enc(p.name)}${p.pid ? '&destination_place_id=' + enc(p.pid) : ''}`;

  return (
    <div style={S.card} data-cf-world={p.name}>
      <div style={{ fontSize: 17, fontWeight: 800 }}>
        {no}. {p.name}
      </div>
      <div style={S.muted}>{p.cat}</div>
      {p.addr && <div style={{ marginTop: 4 }}>📍 {p.addr}</div>}
      {p.dist != null && <div style={{ ...S.muted, fontWeight: 700 }}>🚶 지금 위치에서 직선 {km(p.dist)}</div>}
      <div style={{ marginTop: 4 }}>
        {p.rating != null && (
          <>
            ⭐ {p.rating.toFixed(1)}
            {p.count != null && <span style={S.muted}> ({p.count.toLocaleString()}명)</span>}{' '}
          </>
        )}
        {openText(p.open)}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
        <a style={go()} href={dir} target="_blank" rel="noopener noreferrer">
          🧭 길안내
        </a>
        <a style={S.btn} href={p.url} target="_blank" rel="noopener noreferrer">
          🗺 지도
        </a>
        {!d && p.pid && <MoreButton k={p.pid} ask={{ pid: p.pid }} onDone={setD} />}
      </div>
      {d && <MoreView d={d} pos={null} named={false} />}
    </div>
  );
}
