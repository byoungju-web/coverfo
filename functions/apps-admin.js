// functions/apps-admin.js — (숨긴 주소) : 📱 실용앱 등록 · 관리 (v540, 운영자만)
// 앱 정보(이름 · 아이콘 · 설명 · 가격 · AI 1번 가격) 저장 → HTML 파일 올리기(올릴 때마다 버전 +1) → 미리보기 그림 → 공개
// 결제 관리자 화면(/admin)과 따로 둠 (결제·충전 코드는 건드리지 않음). 서버: /api/apps (admin_*)
// v543 맨 아래 '🚩 AI 답 신고' — 소리 대화 등에서 이용자가 신고한 AI 답 (서버: /api/ai-report admin_list · admin_seen)
// © 2026 coverfo All Rights Reserved
/* v903 /apps-admin 은 없는 페이지로. 이 화면은 정한 주소에서만 열림 (functions/admin/[[path]].js) */
import { gone } from './api/admin-gate.js';
export const HTML = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>실용앱 관리 · coverfo</title>
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<style>
*{box-sizing:border-box}
body{margin:0;background:#FCFCFD;color:#111;font-family:Pretendard,"Malgun Gothic","Apple SD Gothic Neo",-apple-system,system-ui,sans-serif}
.wrap{max-width:900px;margin:0 auto;padding:14px 14px 60px}
header{display:flex;align-items:center;justify-content:space-between;gap:10px;height:56px}
.logo{text-decoration:none;color:#111;font-weight:800;font-size:19px}.logo b{color:#7c3aed}
.who{font-size:12.5px;color:#555}
.card{background:#fff;border:1px solid rgba(0,0,0,.06);border-radius:20px;padding:16px;box-shadow:0 16px 48px -28px rgba(0,0,0,.18);margin-top:12px}
h2{font-size:15px;margin:0 0 10px;display:flex;align-items:center;gap:8px}
h2 .r{margin-left:auto;font-size:12px;font-weight:500;color:#888}
.app{display:flex;gap:12px;align-items:center;padding:10px 4px;border-bottom:1px solid rgba(0,0,0,.06);cursor:pointer}
.app:last-child{border-bottom:0}
.app .ic{width:44px;height:44px;border-radius:12px;display:grid;place-items:center;font-size:24px;background:linear-gradient(135deg,#111827,#4c1d95);flex:none}
.app .n{font-weight:800;font-size:14px}.app .s{font-size:12px;color:#666;margin-top:2px}
.app .k{margin-left:auto;text-align:right;font-size:12px;color:#444;white-space:nowrap}
.tag{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700}
.tag.on{background:#ecfdf5;color:#047857}.tag.off{background:#f4f4f5;color:#71717a}
label{display:block;font-size:12px;color:#555;margin:10px 0 4px;font-weight:600}
input,textarea,select{width:100%;padding:9px 12px;border-radius:10px;border:1px solid rgba(0,0,0,.14);font-size:14px;font-family:inherit;outline:none;background:#fff}
textarea{min-height:90px;resize:vertical}
input:focus,textarea:focus{border-color:#7c3aed}
.g2{display:grid;grid-template-columns:1fr 1fr;gap:10px}.g3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px}
.chk{display:flex;align-items:center;gap:8px;margin-top:12px;font-size:14px;font-weight:700}.chk input{width:auto}
.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:12px}
.btn{height:38px;padding:0 16px;border-radius:999px;border:1px solid rgba(0,0,0,.12);background:#fff;font-size:13.5px;font-weight:700;cursor:pointer;font-family:inherit;text-decoration:none;color:#111;display:inline-flex;align-items:center}
.btn.pri{background:#6D28D9;color:#fff;border-color:#6D28D9}
.btn:disabled{opacity:.5}
.msg{margin-top:10px;font-size:13px;padding:10px 12px;border-radius:12px;display:none;white-space:pre-wrap}
.msg.on{display:block}.msg.err{background:#fff1f1;color:#c0392b}.msg.ok{background:#ecfdf5;color:#0a7a52}.msg.info{background:#f4f1fe;color:#5b3fd6}
.shots{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.shot{border:1px dashed rgba(0,0,0,.2);border-radius:14px;aspect-ratio:9/16;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;overflow:hidden;position:relative;font-size:12px;color:#888;background:#fafafa}
.shot img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.shot .bt{position:relative;z-index:1;display:flex;gap:4px}
.shot .bt .btn{height:28px;padding:0 10px;font-size:12px}
.hint{font-size:12px;color:#777;line-height:1.6;margin-top:6px}
.deny{text-align:center;padding:40px 14px;color:#555}
</style>
</head>
<body>
<div class="wrap">
  <header>
    <a class="logo" href="/relay?tab=apps">cover<b>fo</b> <span style="font-weight:600;font-size:12px;color:#888">📱 실용앱 관리</span></a>
    <span class="who" id="who">확인 중…</span>
  </header>
  <div id="deny" class="deny" style="display:none"></div>
  <div id="main" style="display:none">
    <p style="margin:0 0 12px"><a class="btn" id="toPay" style="display:inline-flex;align-items:center;text-decoration:none;color:inherit">‹ 결제 · 회원</a></p>
    <div class="card">
      <h2>앱 목록 <span class="r">누르면 아래에서 고쳐요</span> <button class="btn" id="new" style="height:30px;font-size:12px">+ 새 앱</button></h2>
      <div id="list"></div>
    </div>

    <div class="card">
      <h2 id="f-title">① 앱 정보</h2>
      <div class="g2">
        <div><label>주소 이름 (영어 소문자 · 바꾸지 마세요)</label><input id="f-id" placeholder="shorts → coverfo.com/apps/shorts"></div>
        <div><label>앱 이름</label><input id="f-name" placeholder="숏츠 · 릴스 생성기"></div>
      </div>
      <div class="g3">
        <div><label>아이콘 (이모지)</label><input id="f-icon" placeholder="🎬"></div>
        <div><label>받기 가격 (크레딧 · 1번)</label><input id="f-price" type="number" min="0" value="30"></div>
        <div><label>AI 1번 가격 (크레딧)</label><input id="f-ai" type="number" min="0" value="3"></div>
      </div>
      <label>한 줄 설명</label><input id="f-sum" placeholder="주제만 넣으면 대본 10개 + TTS + 자막">
      <label>할 수 있는 것 (한 줄에 하나)</label><textarea id="f-feat" placeholder="대본 10개 AI로 만들기 (1번 3크레딧)&#10;TTS로 읽어 주기&#10;자막 .srt / 대본 .txt 내려받기"></textarea>
      <div class="g2"><div><label>순서 (작을수록 앞)</label><input id="f-sort" type="number" value="100"></div><div></div></div>
      <label class="chk"><input type="checkbox" id="f-pub"> 실용앱 탭에 공개 (파일을 1번 이상 올린 뒤에 받을 수 있어요)</label>
      <div class="row"><button class="btn pri" id="f-save">저장</button></div>
      <div class="msg" id="f-msg"></div>
    </div>

    <div class="card">
      <h2>② 앱 파일 (HTML 1개) <span class="r" id="v-now"></span></h2>
      <input type="file" id="v-file" accept=".html,.htm,text/html">
      <label>이번 버전에서 바뀐 것 (산 사람에게 "새 버전" 으로 보여요)</label><input id="v-note" placeholder="예: 대본 길이 고르기 추가">
      <div class="row"><button class="btn pri" id="v-go">새 버전 올리기</button><a class="btn" id="v-open" target="_blank" rel="noopener">▶ 열어 보기</a><button class="btn" id="v-dl">⬇ 받아 보기 (구매자 줄 확인)</button></div>
      <div class="hint">올릴 때마다 버전이 1씩 올라가요. 이미 산 사람은 새 버전을 무료로 받아요.</div>
      <div class="msg" id="v-msg"></div>
    </div>

    <div class="card">
      <h2>③ 미리보기 그림 (최대 3장 · 세로 화면 캡처)</h2>
      <div class="shots" id="shots"></div>
      <div class="msg" id="s-msg"></div>
    </div>

    <div class="card">
      <h2>🚩 AI 답 신고 <span class="r">최근 100건 · 구글 플레이 AI 콘텐츠 정책</span> <button class="btn" id="rp-reload" style="height:30px;font-size:12px">새로고침</button></h2>
      <div id="rp-list" style="font-size:13px"></div>
    </div>
  </div>
</div>

<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js" integrity="sha256-hZaWX+kY5lZgChtWjToWj1wNPSKmAIhrtvRKZVXbAec=" crossorigin="anonymous"></script>
<script src="/cf-otp.js?v=903"></script>
<script>
(function(){
  var $ = function(id){ return document.getElementById(id); };
  var token = null, apps = [], cur = null;
  document.getElementById('toPay').href = location.pathname.replace(/\\/apps\\/*$/, '');   /* v903 */
  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function msg(id, t, h){ var m=$(id); m.className='msg on '+t; m.textContent=h; }
  function api(body){
    return fetch('/api/apps', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer '+token }, body: JSON.stringify(body) })
      .then(function(r){ return r.json().then(function(j){ j.__s=r.status; return j; }); });
  }
  function load(pick){
    return api({ op:'admin_list' }).then(function(j){
      if (j.__s!==200) { $('list').innerHTML='<div style="color:#c0392b;font-size:13px">'+esc(j.error||'불러오기 실패')+'</div>'; return j; }
      apps = j.apps || [];
      $('list').innerHTML = apps.length ? apps.map(function(a, i){
        return '<div class="app" data-i="'+i+'"><div class="ic">'+esc(a.icon)+'</div><div><div class="n">'+esc(a.name)+' <span class="tag '+(a.published?'on':'off')+'">'+(a.published?'공개':'숨김')+'</span></div>'
          + '<div class="s">/apps/'+esc(a.id)+' · v'+a.ver+' · 받기 '+a.price+'크레딧 · AI '+a.ai_cost+'크레딧</div></div>'
          + '<div class="k">받은 사람 <b>'+a.sales.n+'</b>명<br>합계 <b>'+a.sales.credits+'</b>크레딧</div></div>';
      }).join('') : '<div style="color:#888;font-size:13px">아직 없어요. 아래에서 첫 앱을 저장해 주세요.</div>';
      Array.prototype.forEach.call(document.querySelectorAll('.app'), function(el){ el.addEventListener('click', function(){ fill(apps[+el.getAttribute('data-i')]); window.scrollTo({ top: el.closest('.card').offsetTop + el.closest('.card').offsetHeight, behavior:'smooth' }); }); });
      if (pick) { var a = apps.filter(function(x){ return x.id===pick; })[0]; if (a) fill(a); }
      else if (!cur && apps.length) fill(apps[0]);
      return j;
    });
  }
  function fill(a){
    cur = a || null;
    $('f-title').textContent = a ? '① 앱 정보 · ' + a.name : '① 앱 정보 (새 앱)';
    $('f-id').value = a ? a.id : ''; $('f-id').readOnly = !!a;
    $('f-name').value = a ? a.name : ''; $('f-icon').value = a ? a.icon : '';
    $('f-price').value = a ? a.price : 30; $('f-ai').value = a ? a.ai_cost : 3;
    $('f-sum').value = a ? a.summary : ''; $('f-feat').value = a ? (a.features||[]).join('\\n') : '';
    $('f-sort').value = a ? a.sort : 100; $('f-pub').checked = !!(a && a.published);
    $('v-now').textContent = a ? '지금 v' + a.ver + (a.ver_note ? ' · ' + a.ver_note : '') : '먼저 ① 저장';
    $('v-open').href = a ? '/apps/' + a.id : '#';
    shots();
  }
  function shots(){
    var h = '';
    for (var n = 1; n <= 3; n++) {
      var has = cur && cur.shots >= n;
      h += '<div class="shot">' + (has ? '<img src="/api/apps?shot='+esc(cur.id)+'&n='+n+'&t='+Date.now()+'" alt="">' : '<span>'+n+'번 그림</span>')
        + '<div class="bt"><label class="btn" style="margin:0">'+(has?'바꾸기':'올리기')+'<input type="file" accept="image/*" data-n="'+n+'" style="display:none"></label>'
        + (has ? '<button class="btn" data-rm="'+n+'">지우기</button>' : '') + '</div></div>';
    }
    $('shots').innerHTML = h;
    Array.prototype.forEach.call(document.querySelectorAll('#shots input[type=file]'), function(inp){
      inp.addEventListener('change', function(){
        if (!cur) { msg('s-msg','err','먼저 ① 앱 정보를 저장해 주세요'); return; }
        var f = inp.files && inp.files[0]; if (!f) return;
        if (f.size > 2e6) { msg('s-msg','err','그림이 너무 커요 (2MB 까지)'); return; }
        var rd = new FileReader(); rd.onload = function(){
          msg('s-msg','info','올리는 중…');
          api({ op:'admin_shot', id: cur.id, n: +inp.getAttribute('data-n'), data: rd.result }).then(function(j){
            if (j.__s!==200) { msg('s-msg','err', j.error||'실패'); return; }
            msg('s-msg','ok','올렸어요'); load(cur.id);
          });
        }; rd.readAsDataURL(f);
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-rm]'), function(b){
      b.addEventListener('click', function(){
        api({ op:'admin_shot', id: cur.id, n: +b.getAttribute('data-rm'), remove: true }).then(function(j){
          if (j.__s!==200) { msg('s-msg','err', j.error||'실패'); return; } msg('s-msg','ok','지웠어요'); load(cur.id);
        });
      });
    });
  }
  /* v543 🚩 AI 답 신고 */
  var RS = { bad:'불쾌해요', wrong:'틀렸어요', danger:'위험해요', etc:'기타' };
  function loadReports(){
    fetch('/api/ai-report', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer '+token }, body: JSON.stringify({ op:'admin_list' }) })
      .then(function(r){ return r.json().then(function(j){ j.__s=r.status; return j; }); })
      .then(function(j){
        var el=$('rp-list');
        if (j.__s!==200) { el.innerHTML='<div style="color:#c0392b">'+esc(j.error||'불러오기 실패')+'</div>'; return; }
        var L=j.reports||[];
        if (!L.length) { el.innerHTML='<div style="color:#888">아직 신고가 없어요.</div>'; return; }
        el.innerHTML=L.map(function(x){
          return '<div style="padding:8px 0;border-bottom:1px solid rgba(0,0,0,.06);'+(x.status==='seen'?'opacity:.55':'')+'"><div style="font-size:11.5px;color:#888">'+esc(new Date(x.created_at).toLocaleString('ko-KR'))+' · '+esc(x.place)+' · <b style="color:#b45309">'+esc(RS[x.reason]||x.reason)+'</b>'
            +(x.status==='seen'?' · 확인함':' <button class="btn" data-seen="'+x.id+'" style="height:24px;font-size:11px;padding:0 8px;margin-left:6px">확인</button>')+'</div>'
            +'<div style="margin-top:4px;white-space:pre-wrap">'+esc(x.text)+'</div>'+(x.note?'<div style="color:#666;margin-top:2px">메모: '+esc(x.note)+'</div>':'')+'</div>';
        }).join('');
        Array.prototype.forEach.call(el.querySelectorAll('[data-seen]'), function(b){
          b.onclick=function(){ fetch('/api/ai-report', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer '+token }, body: JSON.stringify({ op:'admin_seen', id:+b.getAttribute('data-seen') }) }).then(loadReports); };
        });
      }).catch(function(e){ $('rp-list').textContent='네트워크 오류: '+e; });
  }
  $('rp-reload').addEventListener('click', loadReports);
  $('new').addEventListener('click', function(){ fill(null); $('f-id').focus(); });
  $('f-save').addEventListener('click', function(){
    var body = { op:'admin_save', id: $('f-id').value.trim().toLowerCase(), name: $('f-name').value, icon: $('f-icon').value, price: $('f-price').value, ai_cost: $('f-ai').value,
      summary: $('f-sum').value, features: $('f-feat').value.split('\\n'), sort: $('f-sort').value, published: $('f-pub').checked };
    if (body.published && !(cur && cur.ver > 0)) { if (!confirm('아직 앱 파일이 없어요. 공개해도 "준비 중"으로만 보여요. 저장할까요?')) return; }
    $('f-save').disabled = true; msg('f-msg','info','저장 중…');
    api(body).then(function(j){
      $('f-save').disabled = false;
      if (j.__s!==200) { msg('f-msg','err', j.error||'실패'); return; }
      msg('f-msg','ok','저장했어요'); load(body.id);
    }).catch(function(e){ $('f-save').disabled=false; msg('f-msg','err','네트워크 오류: '+e); });
  });
  $('v-go').addEventListener('click', function(){
    if (!cur) { msg('v-msg','err','먼저 ① 앱 정보를 저장해 주세요'); return; }
    var f = $('v-file').files && $('v-file').files[0];
    if (!f) { msg('v-msg','err','HTML 파일을 골라 주세요'); return; }
    var rd = new FileReader(); rd.onload = function(){
      if (!confirm(cur.name + ' v' + (cur.ver + 1) + ' 로 올릴까요?')) return;
      $('v-go').disabled = true; msg('v-msg','info','올리는 중…');
      api({ op:'admin_upload', id: cur.id, html: String(rd.result), note: $('v-note').value }).then(function(j){
        $('v-go').disabled = false;
        if (j.__s!==200) { msg('v-msg','err', j.error||'실패'); return; }
        msg('v-msg','ok','v' + j.ver + ' 올렸어요'); $('v-file').value=''; $('v-note').value=''; load(cur.id);
      }).catch(function(e){ $('v-go').disabled=false; msg('v-msg','err','네트워크 오류: '+e); });
    }; rd.readAsText(f);
  });
  $('v-dl').addEventListener('click', function(){
    if (!cur) return;
    msg('v-msg','info','받는 중…');
    api({ op:'download', id: cur.id }).then(function(j){
      if (j.__s!==200) { msg('v-msg','err', j.error||'실패'); return; }
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([j.html], { type:'text/html' })); a.download = j.file;
      document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      msg('v-msg','ok', j.file + ' 받았어요');
    });
  });

  fetch('/api/gen?config=1').then(function(r){ return r.json(); }).then(function(c){
    if(!c.url||!c.anonKey||!window.supabase){ $('deny').style.display='block'; $('deny').textContent='설정이 없습니다'; return; }
    var client = window.supabase.createClient(c.url, c.anonKey);
    return client.auth.getSession().then(function(r){
      var s = r && r.data && r.data.session;
      if(!s){ $('who').textContent='로그인 필요'; $('deny').style.display='block'; $('deny').innerHTML='홈 화면에서 운영자 이메일로 로그인한 뒤 다시 열어 주세요. <a href="/">홈으로</a>'; return; }
      token = s.access_token; $('who').textContent = s.user && s.user.email || '';
      return load().then(function(j){
        if (j.__s===403){ (window.cfOtp?window.cfOtp.check(token,$('deny')):Promise.resolve(false)).then(function(y){ if(!y){ $('deny').style.display='block'; $('deny').textContent='관리자만 볼 수 있는 페이지입니다.'; } }); return; }   /* v903 🔐 */
        $('main').style.display='block';
        if (!apps.length) fill(null);
        loadReports();
      });
    });
  }).catch(function(e){ $('deny').style.display='block'; $('deny').textContent='오류: '+e; });
})();
</script>
</body>
</html>`;

export async function onRequestGet() {
  return gone();
}
