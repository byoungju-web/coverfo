/*
 * coverfo 🪜 chat 단계 모드 카드 — v674 (2026-12-11) · v675 글씨 키움(본문 15.5 · 장소 이름 16.5 · 사진 92)
 *
 * 서버(app/lib/.server/cfstep.ts)가 모은 자료(답에 붙은 'cfstep' 주석)와 AI 가 쓴 ```cfstep 코스(장소 id·시각·한 줄)를 합쳐 그린다.
 *  · 장소 이름·주소·사진·좌표·축제 기간은 모두 서버가 모은 자료에서 온다. AI 가 목록에 없는 id 를 쓰면 그 칸은 그리지 않는다.
 *  · 사진: 한국관광공사 사진을 /api/cfimg 로 거쳐 보여 준다 (chat 화면의 COEP require-corp 설정 때문).
 *  · 지도: chat 화면에서는 같은 이유로 카카오 지도 스크립트를 불러올 수 없어서, 🪜 기록 화면(/step/?id=…)에서 크게 보여 준다.
 *  · 끝난 답은 이 폰(localStorage cf-step-history)에 저장 → 🎨 스튜디오 '비서' 칸 · /step/ 기록에서 다시 보기.
 *  · 예약·결제·전화는 하지 않는다. 단추는 기존 화면(📞 AI 전화 · 비서 화면 · 카카오맵)으로 넘긴다. 결제·충전 코드와 무관.
 */
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import type { ChatRequestOptions, Message } from 'ai';
import { supabase } from '~/lib/supabaseClient';

type Place = { id: string; k: string; n: string; a: string; img: string; x: number; y: number; tel: string; s: string; e: string; u: string };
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
function kakaoLink(p: Place) {
  return p.x && p.y
    ? `https://map.kakao.com/link/map/${encodeURIComponent(p.n)},${p.y},${p.x}`
    : `https://map.kakao.com/?q=${encodeURIComponent(p.n + ' ' + p.a)}`;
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

  const open = () => {
    saveHistory(histId, data, plan, sp.body);
    window.location.href = '/step/?id=' + encodeURIComponent(histId);
  };

  const days = (plan?.days || []).filter((d) => d && Array.isArray(d.items));
  const cur = days[Math.min(day, Math.max(0, days.length - 1))];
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

      {data.kind === 'trip' && sp.open && <div style={{ ...S.muted, marginTop: 10 }}>🗺 코스 카드를 만드는 중…</div>}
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
              <button key={i} type="button" style={S.tab(i === day)} onClick={() => setDay(i)}>
                {d.d || i + 1 + '일 차'}
              </button>
            ))}
            <button type="button" style={{ ...S.btn, ...S.main, marginLeft: 'auto' }} onClick={open}>
              🗺 지도·사진 크게 보기
            </button>
          </div>
          {cur?.title && <div style={S.h}>{cur.title}</div>}
          <div style={{ display: 'grid', gap: 10, marginTop: 6 }}>
            {rows.map(({ it, p }, i) => (
              <div key={p.id + i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <div
                  style={{ width: 92, height: 92, borderRadius: 14, flex: 'none', position: 'relative', overflow: 'hidden', display: 'grid', placeItems: 'center', background: 'var(--bolt-elements-background-depth-1)', fontSize: 26 }}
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
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={S.muted}>
                    {i + 1}. {it.t || ''} · {KIND[p.k] || ''}
                    {p.k === 'fest' && p.s ? ` · ${ymd(p.s)}~${ymd(p.e)}` : ''}
                  </div>
                  <div style={{ fontWeight: 800, fontSize: 16.5 }}>{p.n}</div>
                  {it.note && <div>{it.note}</div>}
                  {p.a && <div style={S.muted}>{p.a}</div>}
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                    <a style={S.btn} href={kakaoLink(p)} target="_blank" rel="noopener noreferrer">
                      카카오맵
                    </a>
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
          {skipped > 0 && <div style={{ ...S.muted, marginTop: 6 }}>모은 자료에 없는 장소 {skipped}곳은 카드에서 뺐어요.</div>}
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
        <>
          <div style={S.h}>🔍 찾은 자료 (웹 검색)</div>
          {data.web.slice(0, 6).map((w: any, i: number) => (
            <div key={i} style={{ fontSize: 14.5 }}>
              [{i + 1}]{' '}
              <a href={w.u} target="_blank" rel="noopener noreferrer" style={{ color: '#6C4DFF' }}>
                {w.t}
              </a>{' '}
              <span style={S.muted}>{hostOf(w.u)}</span>
            </div>
          ))}
        </>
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
            이 조건으로 다시 짜기
          </button>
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
    </div>
  );
}
