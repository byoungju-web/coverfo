/* coverfo 💬 메신저로 보내기 (v803) — WhatsApp 공유 · 📨 내 텔레그램으로
   · WhatsApp: wa.me 공유 링크만 씀 (API·봇 아님) → WhatsApp 이 열리고, 받을 사람은 이용자가 직접 골라 보냄
   · 텔레그램: /api/tg 로 "내 텔레그램(연결한 봇 대화방)"에만 보냄 · 연결 전이면 연결 화면(/tg/)을 엶
   · 구글·카카오 장소 정보를 담은 화면에는 📨 텔레그램 단추를 달지 않음 (서버가 다른 회사로 넘기지 않게) */
(function(){
  if(window.cfMsg) return;
  function open(u){
    try{ if(window.CoverfoApp&&typeof window.CoverfoApp.openTab==="function"){ window.CoverfoApp.openTab(u); return; } }catch(e){}
    /* 누른 순간 새 탭으로 (window.open 의 noopener 는 성공해도 null 을 돌려주므로 <a> 로 엶) */
    try{ var a=document.createElement("a"); a.href=u; a.target="_blank"; a.rel="noopener"; a.style.display="none"; document.body.appendChild(a); a.click(); a.remove(); }catch(e){ location.href=u; }
  }
  function cut(t,n){ t=String(t||"").replace(/\r/g,"").replace(/\n{3,}/g,"\n\n").trim(); return t.length>n?t.slice(0,n)+"…":t; }
  function token(){
    try{ var c=window.__cfSbClient||(window.parent&&window.parent!==window?window.parent.__cfSbClient:null); if(c&&c.auth&&c.auth.getSession) return c.auth.getSession().then(function(r){ var s=r&&r.data&&r.data.session; return s?s.access_token:tokLs(); })["catch"](tokLs); }catch(e){}
    return Promise.resolve(tokLs());
  }
  function tokLs(){
    try{ for(var i=0;i<localStorage.length;i++){ var k=localStorage.key(i); if(k&&k.indexOf("sb-")===0&&k.indexOf("-auth-token")>0){ var v=JSON.parse(localStorage.getItem(k)||"null"); var t=v&&(v.access_token||(v.currentSession&&v.currentSession.access_token)); if(t) return t; } } }catch(e){}
    return "";
  }
  function api(body){
    return token().then(function(t){
      if(!t) return {login:true,error:"로그인이 필요해요"};
      return fetch("/api/tg",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+t},body:JSON.stringify(body)})
        .then(function(r){ return r.json()["catch"](function(){ return {error:"오류 "+r.status}; }); });
    })["catch"](function(){ return {error:"보내지 못했어요 · 인터넷을 확인해 주세요"}; });
  }
  function page(){ try{ if(window.parent!==window&&window.parent.cfPageOpen&&window.parent.cfPageOpen("/tg/")) return; }catch(e){} try{ if(window.cfPageOpen&&window.cfPageOpen("/tg/")) return; }catch(e){} location.href="/tg/"; }
  window.cfMsg={
    /* 💬 WhatsApp — 글만 (WhatsApp 링크는 길이 제한이 있어 1500자까지) */
    wa:function(text){ open("https://wa.me/?text="+encodeURIComponent(cut(text,1500))); },
    /* 📨 내 텔레그램 — body: {op:'send',text} 또는 {op:'file',name,b64} · done(메시지) 로 결과 안내 */
    tg:function(body,done){
      done=done||function(){};
      return api(body).then(function(j){
        if(j&&j.sent){ done("📨 내 텔레그램으로 보냈어요"); return true; }
        if(j&&j.login){ done("로그인한 뒤에 보낼 수 있어요"); return false; }
        if(j&&j.ready===false){ done("텔레그램 보내기는 아직 준비 중이에요"); return false; }
        if(j&&j.linked===false){ done("텔레그램을 먼저 연결해 주세요"); page(); return false; }
        done((j&&j.error)||"보내지 못했어요"); return false;
      });
    },
    cut:cut
  };
})();
