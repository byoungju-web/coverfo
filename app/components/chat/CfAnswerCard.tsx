/*
 * coverfo 💬 답 카드 — v858 (2026-12-26) · v868 고르기 단추 → 이어서 물어볼 문장 줄
 *  · 🌤 날씨: 서버(app/lib/engine/cf-answer.ts)가 붙인 기상청·에어코리아 자료를 한 화면에 (지금 · 시간별 · 날짜별 · 미세먼지)
 *  · ✍️ 이어 묻기: 답 끝의 ```cfask 블록을 글에서 빼고 누르는 줄로. 누르면 그 말을 그대로 보낸다 (맨 앞 그림은 빼고)
 *      {"q","next":[문장 4개]} = 이어서 물어보세요 (v868) · {"q","opts"} = 짧은 단추 (날씨, v867 까지의 대화)
 *  · 🔍 출처: 접어 두고, 누르면 펼친다 (번호는 글의 [1] [2] 와 같음)
 */
import type { CSSProperties } from 'react';
import type { ChatRequestOptions, Message } from 'ai';

export type Ask = { q: string; opts: string[]; next?: { i: string; t: string }[] };

/* 문장 맨 앞의 그림(이모지) 하나 — 가족·깃발처럼 여러 개가 붙은 것도 한 덩어리로 */
const EMOJI = /^((?:\p{Regional_Indicator}{2}|\p{Extended_Pictographic}[\u{1F3FB}-\u{1F3FF}\uFE0F]*(?:\u200D\p{Extended_Pictographic}[\u{1F3FB}-\u{1F3FF}\uFE0F]*)*))\s*/u;

/** 답 글에서 ```cfask 블록을 떼어 냄 (받는 중이면 덜 온 블록도 보이지 않게) */
export function splitCfAsk(content: string): { body: string; ask: Ask | null } {
  const s = String(content || '');
  const i = s.indexOf('```cfask');

  if (i < 0) {
    return { body: s.replace(/\n`{1,3}(c(f(a(sk?)?)?)?)?$/, ''), ask: null };
  }

  const rest = s.slice(i + 8);
  const end = rest.indexOf('```');
  const body = (s.slice(0, i) + (end < 0 ? '' : rest.slice(end + 3))).trimEnd();

  if (end < 0) {
    return { body, ask: null };
  }

  try {
    const t = rest.slice(0, end);
    const j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
    const opts = (Array.isArray(j.opts) ? j.opts : []).map((x: any) => String(x || '').trim().slice(0, 40)).filter(Boolean).slice(0, 4);
    const q = String(j.q || '').trim().slice(0, 160);
    const next = (Array.isArray(j.next) ? j.next : [])
      .map((x: any) => {
        const s1 = String(x || '').trim();
        const m = EMOJI.exec(s1);

        return { i: m ? m[1] : '', t: (m ? s1.slice(m[0].length) : s1).trim().slice(0, 80) };
      })
      .filter((x: { t: string }) => x.t)
      .slice(0, 4);

    if (next.length) {
      return { body, ask: { q, opts: [], next } };
    }

    return { body, ask: q || opts.length ? { q, opts } : null };
  } catch {
    return { body, ask: null };
  }
}

const ICON = (s: number, p: number) => (p === 1 ? '🌧' : p === 2 ? '🌨' : p === 3 ? '❄️' : p === 4 ? '🌦' : s >= 4 ? '☁️' : s === 3 ? '⛅' : '☀️');
const WORD = (s: number, p: number) => (p === 1 ? '비' : p === 2 ? '비/눈' : p === 3 ? '눈' : p === 4 ? '소나기' : s >= 4 ? '흐림' : s === 3 ? '구름많음' : '맑음');
const GRADE = ['', '좋음', '보통', '나쁨', '매우나쁨'];
const GCOLOR = ['', '#2563EB', '#15803D', '#C2410C', '#B91C1C'];
const WK = '일월화수목금토';

function dayName(d: string, i: number, first: string) {
  const at = (x: string) => new Date(+x.slice(0, 4), +x.slice(4, 6) - 1, +x.slice(6, 8));

  if (!/^\d{8}$/.test(d)) {
    return '';
  }

  const w = WK[at(d).getDay()];

  if (first && /^\d{8}$/.test(first)) {
    const n = Math.round((+at(d) - +at(first)) / 86400e3);

    if (n >= 0 && n < 3) {
      return ['오늘', '내일', '모레'][n] + ' ' + w;
    }
  }

  return `${+d.slice(4, 6)}/${+d.slice(6, 8)} ${w}`;
}

function hostOf(u: string) {
  try {
    return new URL(u).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

const S = {
  box: {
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
  cell: {
    flex: 'none',
    minWidth: 66,
    textAlign: 'center',
    border: '1px solid var(--bolt-elements-borderColor)',
    borderRadius: 12,
    padding: '8px 6px',
    background: 'var(--bolt-elements-background-depth-1)',
    fontSize: 14,
  } as CSSProperties,
  chip: {
    border: '1px solid #C9BCFF',
    background: 'var(--bolt-elements-background-depth-1)',
    color: 'var(--bolt-elements-textPrimary)',
    borderRadius: 999,
    padding: '10px 16px',
    minHeight: 44,
    fontSize: 15,
    fontWeight: 600,
    cursor: 'pointer',
  } as CSSProperties,
  row: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    width: '100%',
    minHeight: 50,
    padding: '10px 4px',
    border: 0,
    borderBottom: '1px solid var(--bolt-elements-borderColor)',
    background: 'transparent',
    color: 'var(--bolt-elements-textPrimary)',
    fontSize: 15.5,
    lineHeight: 1.4,
    fontWeight: 600,
    textAlign: 'left',
    wordBreak: 'keep-all',
    cursor: 'pointer',
  } as CSSProperties,
};

export function CfAnswerCard(props: {
  data?: any;
  ask?: Ask | null;
  append?: (message: Message, options?: ChatRequestOptions) => void;
  model?: string;
  provider?: any;
}) {
  const { data, ask } = props;
  const wx = data && data.wx;
  const web: any[] = (data && data.web) || [];

  const send = (text: string) => {
    if (!props.append) {
      return;
    }

    props.append(
      {
        id: `cfask-${Date.now()}`,
        role: 'user',
        content: [{ type: 'text', text: `[Model: ${props.model}]\n\n[Provider: ${props.provider?.name}]\n\n${text}` }] as any,
      },
      { body: { chatMode: 'discuss' } },
    );
  };

  const first = wx && wx.days && wx.days[0] ? String(wx.days[0].d) : '';
  const cur = wx && !wx.when && wx.hours && wx.hours[0];
  const dust = wx && wx.dust;

  return (
    <>
      {wx && (
        <div style={S.box} data-cf-wx="1">
          {cur && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <span style={{ fontSize: 46, lineHeight: 1 }} aria-hidden="true">
                {ICON(cur.sky, cur.pty)}
              </span>
              <div>
                <div style={S.muted}>
                  {wx.label} · {+cur.h}시 예보
                </div>
                <div>
                  <b style={{ fontSize: 30 }}>{Math.round(cur.tmp)}°</b> <b>{WORD(cur.sky, cur.pty)}</b>
                </div>
              </div>
            </div>
          )}
          {wx.hours && wx.hours.length > 1 && !wx.when && (
            <div style={{ display: 'flex', gap: 8, overflowX: 'auto', margin: '12px 0 0', paddingBottom: 4 }} tabIndex={0} aria-label="시간별 날씨">
              {wx.hours.map((h: any) => (
                <div key={h.d + h.h} style={S.cell}>
                  <b>{+h.h}시</b>
                  <div style={{ fontSize: 20 }}>{ICON(h.sky, h.pty)}</div>
                  {Math.round(h.tmp)}°
                </div>
              ))}
            </div>
          )}
          <div style={{ display: 'flex', gap: 8, overflowX: 'auto', margin: '10px 0 0', paddingBottom: 4 }} tabIndex={0} aria-label="날짜별 날씨">
            {(wx.days || []).map((d: any, i: number) => (
              <div key={d.d} style={{ ...S.cell, minWidth: 88 }}>
                <b>{dayName(String(d.d), i, first)}</b>
                <div style={{ fontSize: 20 }}>{ICON(d.sky, d.pty)}</div>
                {d.lo}° / {d.hi}°{d.pop && /기상청/.test(String(wx.src)) ? <div style={S.muted}>💧{d.pop}%</div> : null}
              </div>
            ))}
          </div>
          {dust && dust.p10 != null && (
            <div style={{ marginTop: 10 }}>
              미세먼지 <b style={{ color: GCOLOR[dust.g10] }}>{GRADE[dust.g10]}</b> {dust.p10}
              {dust.p25 != null && (
                <>
                  {' '}
                  · 초미세먼지 <b style={{ color: GCOLOR[dust.g25] }}>{GRADE[dust.g25]}</b> {dust.p25}
                </>
              )}{' '}
              <span style={S.muted}>
                ㎍/㎥ · {dust.st}
                {dust.avg ? ' 평균' : ''}
              </span>
            </div>
          )}
          <div style={{ ...S.muted, marginTop: 10 }}>
            출처: {wx.src}
            {/^\d{12}$/.test(wx.base) ? ` · ${+String(wx.base).slice(8, 10)}시 발표` : ''} · 예보는 바뀔 수 있어요 · 크레딧 0
          </div>
        </div>
      )}

      {ask && ask.next && (
        <div style={{ marginTop: 18 }} data-cf-next="1">
          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 2 }}>{ask.q || '이어서 물어보세요'}</div>
          {ask.next.map((n) => (
            <button key={n.t} type="button" style={S.row} onClick={() => send(n.t)} disabled={!props.append}>
              <span aria-hidden="true" style={{ flex: 'none', width: 24, textAlign: 'center', fontSize: 18 }}>
                {n.i || '💬'}
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>{n.t}</span>
              <span aria-hidden="true" style={{ flex: 'none', color: '#6C4DFF', fontSize: 20, lineHeight: 1 }}>
                ›
              </span>
            </button>
          ))}
        </div>
      )}

      {ask && !ask.next && (
        <div style={{ marginTop: 14 }}>
          {ask.q && <div style={{ fontSize: 15.5, fontWeight: 700, marginBottom: 8 }}>{ask.q}</div>}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {ask.opts.map((o) => (
              <button key={o} type="button" style={S.chip} onClick={() => send(o)} disabled={!props.append}>
                {o}
              </button>
            ))}
          </div>
        </div>
      )}

      {web.length > 0 && (
        <details style={{ marginTop: 12 }}>
          <summary style={{ ...S.muted, cursor: 'pointer', padding: '8px 0' }}>🔍 출처 {web.length}개 보기 · Brave 검색</summary>
          {web.map((w, i) => (
            <div key={w.u + i} style={{ fontSize: 14.5, margin: '4px 0' }}>
              [{i + 1}]{' '}
              <a href={w.u} target="_blank" rel="noopener noreferrer" style={{ color: '#6C4DFF' }}>
                {w.t}
              </a>{' '}
              <span style={S.muted}>
                {hostOf(w.u)}
                {w.age ? ' · ' + w.age : ''}
              </span>
            </div>
          ))}
        </details>
      )}
    </>
  );
}
