/* coverfo 홈 AI 묶음 4칸 (해 · 달 · 별 · 구름) — public/cf-four.js (v864)
   · 자리: 말로실행 줄과 이용약관 사이 (#cf-v17 맨 앞) — 네 묶음을 카드 4개로 줄이고, 누른 묶음만 바로 아래에 펼친다
   · 다시 누르거나 묶음 오른쪽 위 [접기] = 접힘 · 한 번에 하나만 열림 · 마지막에 연 묶음을 이 기기에 기억(cf_four)
   · 칸이 하는 일은 그대로 (홈의 원래 칸을 보이고 숨길 뿐, 새로 만들지 않음)
   · '만들기 + 업무비서'의 [부탁 비서] · [대기·환불 대행]은 뺐다 — 'AI에게 시키기'에 있는 것과 같은 화면이라 겹침 (2026-12-27 결정)
   · 이 파일이 안 열리거나 묶음 4개를 다 못 찾으면 예전 홈 그대로
   ⚠ 작은 글은 한 덩어리로 둔다: '배달' 글자만 따로 있으면 cf-quick.js 가 배달 칸으로 알아듣는다 */
(function () {
  'use strict';
  if (window.cfFour) return;
  var KEY = 'cf_four';
  var SUN = '<svg viewBox="0 0 48 48"><path d="M24 4v5M24 39v5M4 24h5M39 24h5M9.9 9.9l3.5 3.5M34.6 34.6l3.5 3.5M9.900 38.100l3.500-3.500M34.600 13.400l3.500-3.500" stroke="#ff9d1e" stroke-width="3.400" stroke-linecap="round" fill="none"/><circle cx="24" cy="24" r="10.500" fill="#ffc02e"/></svg>';
  var MOON = '<svg viewBox="0 0 48 48"><path d="M31 6a18.500 18.500 0 1 0 11 25A15.500 15.500 0 0 1 31 6z" fill="#6a78f0"/></svg>';
  var STAR = '<svg viewBox="0 0 48 48"><path d="M24 5l5.700 12 13.100 1.700-9.600 9.100 2.400 13L24 34.500l-11.600 6.300 2.400-13-9.600-9.100L18.300 17z" fill="#ff7eb3" stroke="#ff7eb3" stroke-width="3" stroke-linejoin="round"/></svg>';
  var CLOUD = '<svg viewBox="0 0 48 48"><path d="M14 38a10 10 0 0 1-1.300-19.900A12.500 12.500 0 0 1 36.700 20 9.200 9.200 0 0 1 35.500 38z" fill="#4db3f5"/></svg>';
  /* 더보기 칸 id · 이름 · 대표 기능 · 그림 · 그림 바탕 */
  var L = [
    ['v17-x1', 'AI에게 시키기', '전화·문자 · 유튜브 · 쇼핑', SUN, '#fff6e0'],
    ['v17-x4', 'AI 생활비서', '길안내 · 맛집 · 배달', MOON, '#eceeff'],
    ['v17-x2', 'AI 음성비서', '통화 번역 · 사진 번역', STAR, '#ffeaf3'],
    ['v17-x5', '만들기+업무', '앱 · 이미지 · 문서', CLOUD, '#e4f4ff']
  ];
  var DROP = ['day', 'wait'];

  var css = document.createElement('style'); css.id = 'cf-four-css';
  css.textContent =
    '#cf-v17.four>.v17-sec{display:none!important}#cf-v17.four>.v17-sec.f-on{display:block!important;margin-top:10px!important;margin-bottom:0!important}' +
    '#cf-v17 #cf-four{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin:14px 0 0;padding:0!important}' +
    '#cf-v17 #cf-four button{all:unset;box-sizing:border-box;display:block;min-width:0;padding:13px 12px;border-radius:20px;background:#fff;color:#1b1630;box-shadow:0 4px 12px rgba(80,70,160,.12);cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;font-family:inherit}' +
    '#cf-v17 #cf-four .f-t{display:flex;align-items:center;gap:8px;font-size:14.5px;font-weight:800;letter-spacing:-.04em;line-height:1.2;word-break:keep-all}' +
    '#cf-v17 #cf-four .f-i{flex:none;width:36px;height:36px;border-radius:12px;display:grid;place-items:center}#cf-v17 #cf-four .f-i svg{width:25px;height:25px;display:block}' +
    '#cf-v17 #cf-four .f-s{display:block;margin-top:9px;font-size:12.5px;line-height:1.4;font-weight:600;letter-spacing:-.03em;color:#5d5876;word-break:keep-all}' +
    '#cf-v17 #cf-four button:active{background:#f6f3ff}#cf-v17 #cf-four button[aria-expanded="true"]{box-shadow:inset 0 0 0 2.5px #6d3df0,0 4px 12px rgba(80,70,160,.12)}' +
    '#cf-v17 #cf-four button:focus-visible{outline:3px solid rgba(47,91,255,.45);outline-offset:2px}' +
    '@media(min-width:768px){#cf-v17 #cf-four{grid-template-columns:repeat(4,minmax(0,1fr))}}';
  (document.head || document.documentElement).appendChild(css);

  function $(i) { return document.getElementById(i); }
  function load() { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } }
  function save(v) { try { if (v) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY); } catch (e) {} }
  function sec(id) { var x = $(id); return x && x.closest('.v17-sec'); }

  function set(id) {
    L.forEach(function (d) {
      var s = sec(d[0]), x = $(d[0]), on = d[0] === id, b = $('cf-four').querySelector('[data-four="' + d[0] + '"]'); if (!s || !x || !b) return;
      s.classList.toggle('f-on', on); x.classList.toggle('on', on); b.setAttribute('aria-expanded', on ? 'true' : 'false');
      var m = s.querySelector('[data-v17more]'), t = on ? '접기' : '더보기';
      if (m && m.getAttribute('aria-expanded') !== String(on)) { m.setAttribute('aria-expanded', String(on)); if (m.firstChild) { m.firstChild.__ko = undefined; m.firstChild.nodeValue = t; } }
      var n = $('v17-news'); if (!on && d[0] === 'v17-x5' && n && !n.hidden) { var r = x.querySelector('[data-v17="rtnews"]'); if (r) r.click(); }   /* 접으면 실시간 뉴스 받기도 멈춤 */
    });
  }
  function now() { var b = document.querySelector('#cf-four [aria-expanded="true"]'); return b ? b.getAttribute('data-four') : ''; }
  /* 펼친 칸이 아래 탭에 가리면 그만큼만 올린다 (누른 카드가 머리줄 밑으로 숨지 않는 데까지) */
  function reveal(id, card) {
    var s = sec(id), tab = $('v4-tabbar'); if (!s) return;
    var tr = tab && tab.getBoundingClientRect(), lim = tr && tr.height && tr.top > innerHeight / 2 ? tr.top : innerHeight, hd = document.querySelector('header'), hb = hd ? Math.max(0, hd.getBoundingClientRect().bottom) : 0;
    var dy = Math.min(s.getBoundingClientRect().bottom + 12 - lim, card.getBoundingClientRect().top - hb - 10);
    if (dy > 4) { var calm = false; try { calm = matchMedia('(prefers-reduced-motion:reduce)').matches; } catch (e) {} window.scrollBy({ top: dy, behavior: calm ? 'auto' : 'smooth' }); }
  }

  function place() {
    var w = $('cf-v17'); if (!w || $('cf-four')) return !!w;
    for (var i = 0; i < L.length; i++) if (!sec(L[i][0])) return false;
    DROP.forEach(function (k) { var t = $('v17-x5').querySelector('[data-v17="' + k + '"]'); if (t) t.parentNode.removeChild(t); });
    /* v17-fit = 홈이 첫 화면 높이를 맞출 때 재는 첫 묶음 표시 */
    var g = document.createElement('div'); g.id = 'cf-four'; g.className = 'v17-fit';
    L.forEach(function (d) {
      var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-four', d[0]); b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', d[0]);
      b.innerHTML = '<span class="f-t"><span class="f-i" aria-hidden="true" style="background:' + d[4] + '">' + d[3] + '</span><span>' + d[1] + '</span></span><span class="f-s">' + d[2] + '</span>';
      g.appendChild(b);
    });
    w.insertBefore(g, sec(L[0][0]));
    w.classList.add('four');
    w.addEventListener('click', function (e) {
      var c = e.target.closest && e.target.closest('[data-four]'), m = !c && e.target.closest && e.target.closest('[data-v17more]');
      if (!c && !m) return;
      e.preventDefault(); e.stopPropagation();
      if (m) { set(''); save(''); return; }
      var id = c.getAttribute('data-four'), on = now() !== id;
      set(on ? id : ''); save(on ? id : ''); if (on) reveal(id, c);
    }, true);
    var last = load(); if (last && L.some(function (d) { return d[0] === last; })) set(last);
    try { if (window.cfFitHome) window.cfFitHome(); } catch (e) {}
    return true;
  }
  window.cfFour = { open: function (id) { if ($('cf-four')) { set(id || ''); } } };
  function start() { place(); setInterval(place, 300); }   /* 홈을 다시 그리면 다시 붙임 */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
