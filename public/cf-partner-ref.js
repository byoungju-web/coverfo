/* coverfo 🤝 파트너 링크 귀속 — public/cf-partner-ref.js (v646)
   · /p/?c=US-001 로 들어온 사람은 이 기기에 코드가 30일 동안 남음 (localStorage cf_pref)
   · 로그인되면 /api/partner {op:'attach'} 를 1번 보냄 → 서버가 "가입 7일 안 · 아직 귀속 없음 · 활동 중인 코드 · 본인 아님"일 때만 귀속 (약정서 제3조)
   · 결과와 상관없이 한 번 보낸 코드는 다시 보내지 않음. 개인정보는 보내지 않음 (로그인 키 + 코드만) */
(function(){
  "use strict";
  var KEY="cf_pref", pr=null;
  try{ pr=JSON.parse(localStorage.getItem(KEY)||"null"); }catch(e){}
  if(!pr||!pr.c||pr.done||!(Date.now()-(pr.at||0)<30*864e5)) return;
  var tries=0;
  function tok(){
    try{ var c=window.__cfSbClient; if(c&&c.auth&&c.auth.getSession) return c.auth.getSession().then(function(r){ var s=r&&r.data&&r.data.session; return s?s.access_token:null; }); }catch(e){}
    try{ for(var i=0;i<localStorage.length;i++){ var k=localStorage.key(i); if(k&&k.indexOf("sb-")===0&&k.indexOf("-auth-token")>0){ var v=JSON.parse(localStorage.getItem(k)||"null"); var t=v&&(v.access_token||(v.currentSession&&v.currentSession.access_token)); if(t) return Promise.resolve(t); } } }catch(e){}
    return Promise.resolve(null);
  }
  function go(){
    tok().then(function(t){
      if(!t){ if(++tries<40) setTimeout(go,15000); return; }   /* 로그인할 때까지 15초마다 (최대 10분) */
      return fetch("/api/partner",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+t},body:JSON.stringify({op:"attach",code:pr.c})})
        .then(function(r){ if(r.ok){ pr.done=1; try{ localStorage.setItem(KEY,JSON.stringify(pr)); }catch(e){} } });
    }).catch(function(){});
  }
  setTimeout(go,3000);
})();
