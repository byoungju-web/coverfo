// functions/apps/[id].js — coverfo.com/apps/<앱> : 📱 실용앱 ▶ 바로 쓰기 (v540)
// 로그인 확인 → /api/apps {op:'open'} 으로 산 사람만 앱 파일을 받아 이 주소 그대로 엶 (주소가 coverfo.com 이라 라이선스 확인도 통과)
// 앱 안에서 쓰는 도우미: window.CF_APP.ai(prompt, {system}) · CF_APP.pexels(q) · CF_APP.token()  — AI 는 1번에 앱의 ai_cost 크레딧
// © 2026 coverfo All Rights Reserved
export async function onRequestGet(context) {
  const id = String((context.params && context.params.id) || '').toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{1,30}$/.test(id)) return new Response('not found', { status: 404 });
  return new Response(page(id), {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' },
  });
}

function page(id) {
  return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>실용앱 · coverfo</title>
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0b10;color:#f4f4f5;font-family:Pretendard,"Malgun Gothic","Apple SD Gothic Neo",-apple-system,system-ui,sans-serif}
.box{max-width:340px;padding:28px 22px;text-align:center}
.ic{font-size:44px}.t{font-size:17px;font-weight:800;margin:12px 0 6px}.s{font-size:13.5px;color:#a1a1aa;line-height:1.6}
a.b{display:inline-block;margin-top:16px;padding:12px 20px;border-radius:999px;background:#7c3aed;color:#fff;text-decoration:none;font-weight:800;font-size:14px}
a.l{display:block;margin-top:12px;color:#a1a1aa;font-size:12.5px}
</style>
</head>
<body>
<div class="box" id="box"><div class="ic">📱</div><div class="t">앱 여는 중…</div><div class="s">잠시만 기다려 주세요</div></div>
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js" integrity="sha256-hZaWX+kY5lZgChtWjToWj1wNPSKmAIhrtvRKZVXbAec=" crossorigin="anonymous"></script>
<script>
(function(){
  var ID = ${JSON.stringify(id)};
  var box = document.getElementById('box');
  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function show(ic, t, s, btn){
    box.innerHTML = '<div class="ic">'+ic+'</div><div class="t">'+esc(t)+'</div><div class="s">'+esc(s)+'</div>'
      + (btn ? '<a class="b" href="'+btn[1]+'">'+esc(btn[0])+'</a>' : '')
      + '<a class="l" href="/relay?tab=apps">📱 실용앱 목록으로</a>';
  }
  /* 앱 안에서 쓰는 도우미 — 앱 파일 <head> 맨 앞에 넣음 */
  function boot(cfg, info){
    var o = { id: ID, ver: info.ver, name: info.name, ai_cost: info.ai_cost, hosted: true, sb: { url: cfg.url, anon: cfg.anonKey } };
    return '<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js" integrity="sha256-hZaWX+kY5lZgChtWjToWj1wNPSKmAIhrtvRKZVXbAec=" crossorigin="anonymous"><\\/script>\\n<script>(function(){'
      + 'var A=window.CF_APP=' + JSON.stringify(o).replace(/</g,'\\\\u003c') + ';var cl=null;'
      + 'A.token=function(){try{if(!cl&&window.supabase)cl=window.supabase.createClient(A.sb.url,A.sb.anon);}catch(e){}'
      + 'return cl?cl.auth.getSession().then(function(r){return r&&r.data&&r.data.session?r.data.session.access_token:"";}):Promise.resolve("");};'
      + 'function call(b){return A.token().then(function(t){return fetch("/api/apps",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+t},body:JSON.stringify(b)});})'
      + '.then(function(r){return r.json().then(function(j){if(!r.ok){var e=new Error(j.error||("오류 "+r.status));e.status=r.status;e.short=!!j.short;throw e;}return j;});});}'
      + 'A.ai=function(prompt,opt){opt=opt||{};return call({op:"ai",id:A.id,prompt:prompt,system:opt.system||"",max:opt.max||4000}).then(function(j){return j.text;});};'
      + 'A.pexels=function(q){return call({op:"pexels",id:A.id,q:q}).then(function(j){return j.videos||[];});};'
      + '})();<\\/script>\\n';
  }
  fetch('/api/gen?config=1').then(function(r){ return r.json(); }).then(function(cfg){
    if (!cfg || !cfg.url || !cfg.anonKey || !window.supabase) { show('⚠️', '설정을 불러오지 못했어요', '잠시 뒤 다시 열어 주세요'); return; }
    var cl = window.supabase.createClient(cfg.url, cfg.anonKey);
    return cl.auth.getSession().then(function(r){
      var s = r && r.data && r.data.session;
      if (!s) { show('🔒', '로그인이 필요해요', '홈에서 로그인한 뒤 다시 열어 주세요', ['홈에서 로그인', '/']); return; }
      return fetch('/api/apps', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer '+s.access_token }, body: JSON.stringify({ op:'open', id: ID }) })
        .then(function(r){ return r.json().then(function(j){ j.__s = r.status; return j; }); })
        .then(function(j){
          if (j.__s === 403) { show('🛒', '아직 받지 않은 앱이에요', j.error || '', ['📱 실용앱에서 받기', '/relay?tab=apps']); return; }
          if (j.__s !== 200 || !j.html) { show('⚠️', '앱을 열지 못했어요', j.error || ('오류 ' + j.__s)); return; }
          var html = String(j.html), add = boot(cfg, j);
          var m = /<head[^>]*>/i.exec(html);
          html = m ? html.slice(0, m.index + m[0].length) + '\\n' + add + html.slice(m.index + m[0].length) : add + html;
          document.open(); document.write(html); document.close();
        });
    });
  }).catch(function(e){ show('⚠️', '앱을 열지 못했어요', String(e)); });
})();
</script>
</body>
</html>`;
}
