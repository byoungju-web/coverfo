/* coverfo 📖 장소 자세히 보기 (사진 크게 · 설명 · 이용 시간) — public/cf-place.js · v676
   © 2026 coverfo All Rights Reserved
   · 쓰는 곳: 🪜 단계 비서 기록(/step/) · 🧳 여행 일정 짜기(/course/)
   · cfPlace.open({ c:관광공사 콘텐츠번호, ct:종류번호, n, a, img, tel, x, y }, { onMap:function(){} })
   · 자료: 한국관광공사 TourAPI 상세(/api/tour op tdetail — 공통·소개·사진) · 내용·사진은 바꾸지 않고 그대로 보여 준다
   · 사진을 누르면 화면 가득 크게 · 옆 사진들은 아래 작은 사진을 눌러 바꿔 보기
   · 관광공사 번호가 없는 곳(카카오 관광명소)은 가진 정보(이름·주소·전화)만 보여 준다 */
(function(){
  if(window.cfPlace) return;
  function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g,function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]; }); }
  function token(){
    try{ var P=window.parent!==window?window.parent:null, c=P&&P.__cfSbClient; if(c&&c.auth&&c.auth.getSession) return c.auth.getSession().then(function(r){ var s=r&&r.data&&r.data.session; return s?s.access_token:null; }); }catch(e){}
    try{ for(var i=0;i<localStorage.length;i++){ var k=localStorage.key(i); if(k&&k.indexOf("sb-")===0&&k.indexOf("-auth-token")>0){ var v=JSON.parse(localStorage.getItem(k)||"null"); var t=v&&(v.access_token||(v.currentSession&&v.currentSession.access_token)); if(t) return Promise.resolve(t); } } }catch(e){}
    return Promise.resolve(null);
  }
  var css=document.createElement("style");
  css.textContent=".cfp-bg{position:fixed;inset:0;z-index:2147483000;background:rgba(10,10,20,.55);display:flex;align-items:flex-end;justify-content:center}"
    +".cfp{background:#fff;color:#111;width:100%;max-width:640px;max-height:92vh;overflow:auto;border-radius:20px 20px 0 0;padding:0 0 20px;font:15.5px/1.6 -apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;-webkit-overflow-scrolling:touch}"
    +".cfp-top{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:8px;padding:10px 14px;background:#fff;border-bottom:1px solid #eee}"
    +".cfp-top b{flex:1;min-width:0;font-size:17px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}"
    +".cfp-x{border:0;background:#f1f0f7;border-radius:50%;width:38px;height:38px;font-size:18px;cursor:pointer}"
    +".cfp-hero{width:100%;aspect-ratio:4/3;background:#f3f2f8 center/cover no-repeat;display:grid;place-items:center;font-size:44px;cursor:zoom-in;position:relative}"
    +".cfp-hero img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}"
    +".cfp-th{display:flex;gap:6px;overflow-x:auto;padding:8px 14px 0}"
    +".cfp-th img{width:64px;height:64px;object-fit:cover;border-radius:10px;flex:none;cursor:pointer;border:2px solid transparent}"
    +".cfp-th img.on{border-color:#6C4DFF}"
    +".cfp-b{padding:10px 16px 0}"
    +".cfp-m{color:#666;font-size:13.5px}"
    +".cfp-r{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}"
    +".cfp-btn{border:1px solid #ddd;background:#fff;color:#111;border-radius:12px;padding:8px 12px;font-size:14.5px;font-weight:700;text-decoration:none;cursor:pointer}"
    +".cfp-btn.p{background:#6C4DFF;border-color:#6C4DFF;color:#fff}"
    +".cfp-i{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;margin-top:10px;font-size:14.5px}"
    +".cfp-i dt{color:#666;white-space:nowrap}.cfp-i dd{margin:0}"
    +".cfp-ov{white-space:pre-wrap;margin-top:10px;font-size:15px}"
    +".cfp-full{position:fixed;inset:0;z-index:2147483001;background:#000;display:flex;align-items:center;justify-content:center}"
    +".cfp-full img{max-width:100%;max-height:100%;object-fit:contain}"
    +".cfp-full button{position:absolute;top:12px;right:12px;border:0;background:rgba(255,255,255,.2);color:#fff;border-radius:50%;width:44px;height:44px;font-size:20px;cursor:pointer}"
    +".cfp-full .nv{top:50%;transform:translateY(-50%)}.cfp-full .l{left:10px;right:auto}"
    +"@media (prefers-color-scheme:dark){.cfp,.cfp-top{background:#16161e;color:#eee}.cfp-top{border-color:#2a2a36}.cfp-btn{background:#20202a;color:#eee;border-color:#333}.cfp-m,.cfp-i dt{color:#aaa}.cfp-hero{background-color:#22222c}.cfp-x{background:#2a2a36;color:#eee}}";
  document.head.appendChild(css);

  var KIND={"12":"관광지","14":"문화시설","15":"축제·행사","25":"여행 코스","28":"레포츠","32":"숙소","38":"쇼핑","39":"음식점"};
  var bg=null;
  function close(){ if(bg){ bg.remove(); bg=null; } document.removeEventListener("keydown",onKey); }
  function onKey(e){ if(e.key==="Escape"){ var f=document.querySelector(".cfp-full"); if(f) f.remove(); else close(); } }
  function full(list,i){
    var f=document.createElement("div"); f.className="cfp-full";
    function show(){ f.innerHTML='<img src="'+esc(list[i])+'" alt=""><button type="button" aria-label="닫기">✕</button>'+(list.length>1?'<button type="button" class="nv l" data-m="-1" aria-label="앞 사진">‹</button><button type="button" class="nv" data-m="1" aria-label="다음 사진">›</button>':''); }
    show();
    f.addEventListener("click",function(e){ var m=e.target.getAttribute&&e.target.getAttribute("data-m"); if(m){ i=(i+(+m)+list.length)%list.length; show(); return; } f.remove(); });
    document.body.appendChild(f);
  }
  function open(p,opt){
    opt=opt||{}; close();
    var pics=p.img?[String(p.img).replace(/^http:\/\//,"https://")]:[];
    bg=document.createElement("div"); bg.className="cfp-bg";
    bg.innerHTML='<div class="cfp" role="dialog" aria-label="'+esc(p.n)+'"><div class="cfp-top"><b>'+esc(p.n)+'</b><button type="button" class="cfp-x" aria-label="닫기">✕</button></div><div id="cfpBody"></div></div>';
    bg.addEventListener("click",function(e){ if(e.target===bg||(e.target.className&&String(e.target.className).indexOf("cfp-x")>=0)) close(); });
    document.body.appendChild(bg); document.addEventListener("keydown",onKey);
    var D={info:[],overview:"",home:"",resv:"",tel:p.tel||"",addr:p.a||"",type:KIND[p.ct]||"",loading:!!p.c};
    var cur=0;
    function draw(){
      var B=bg&&bg.querySelector("#cfpBody"); if(!B) return;
      var ic=p.ct==="39"?"🍽":p.ct==="32"?"🏨":p.ct==="15"?"🎪":"📍";
      var h='<div class="cfp-hero" data-z="1">'+ic+(pics[cur]?'<img src="'+esc(pics[cur])+'" alt="" onerror="this.remove()">':'')+'</div>';
      if(pics.length>1) h+='<div class="cfp-th">'+pics.map(function(u,i){ return '<img src="'+esc(u)+'" alt="" loading="lazy" data-i="'+i+'" class="'+(i===cur?"on":"")+'" onerror="this.remove()">'; }).join("")+'</div>';
      h+='<div class="cfp-b">'+(D.type?'<div class="cfp-m">'+esc(D.type)+(pics.length?' · 사진 '+pics.length+'장 (누르면 크게)':'')+'</div>':'')
        +(D.addr?'<div class="cfp-m">'+esc(D.addr)+'</div>':'')
        +'<div class="cfp-r">'
        +(opt.onMap&&p.x&&p.y?'<button type="button" class="cfp-btn p" data-map="1">🗺 지도에서 보기</button>':'')
        +(D.tel?'<a class="cfp-btn" href="tel:'+esc(String(D.tel).split(/[,\/]/)[0].replace(/[^0-9+]/g,""))+'">📞 전화</a>':'')
        +(D.home?'<a class="cfp-btn" href="'+esc(D.home)+'" target="_blank" rel="noopener">홈페이지</a>':'')
        +(D.resv?'<a class="cfp-btn" href="'+esc(D.resv)+'" target="_blank" rel="noopener">예약 안내</a>':'')
        +'</div>';
      if(D.loading) h+='<p class="cfp-m" style="margin-top:12px">설명·이용 시간·사진을 불러오는 중…</p>';
      if(D.info.length) h+='<dl class="cfp-i">'+D.info.map(function(r){ return '<dt>'+esc(r.k)+'</dt><dd>'+esc(r.v)+'</dd>'; }).join("")+'</dl>';
      if(D.overview) h+='<div class="cfp-ov">'+esc(D.overview)+'</div>';
      if(D.err) h+='<p class="cfp-m" style="margin-top:12px">'+esc(D.err)+'</p>';
      h+='<p class="cfp-m" style="margin-top:14px">'+(p.c?'사진·설명: 한국관광공사 · ':'')+'운영시간·가격은 바뀔 수 있어요. 가기 전에 확인해 주세요.</p></div>';
      B.innerHTML=h;
    }
    bg.addEventListener("click",function(e){
      var t=e.target; if(!t||!t.getAttribute) return;
      if(t.getAttribute("data-i")!=null){ cur=+t.getAttribute("data-i"); draw(); return; }
      if(t.closest&&t.closest("[data-z]")&&pics.length){ full(pics,cur); return; }
      if(t.getAttribute("data-map")){ close(); try{ opt.onMap(); }catch(x){} }
    });
    draw();
    if(!p.c){ return; }
    token().then(function(tk){
      if(!tk){ D.loading=false; D.err="로그인하면 설명·사진을 더 볼 수 있어요"; draw(); return; }
      return fetch("/api/tour",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+tk},body:JSON.stringify({op:"tdetail",id:String(p.c),ct:String(p.ct||"12")})})
        .then(function(r){ return r.json().catch(function(){ return {}; }); })
        .then(function(j){
          D.loading=false;
          if(!j||!j.ok){ D.err=(j&&j.error)||"자세한 정보를 불러오지 못했어요"; draw(); return; }
          (j.imgs||[]).forEach(function(x){ var u=String(x.u||""); if(u&&pics.indexOf(u)<0) pics.push(u); });
          D.info=j.info||[]; D.overview=j.overview||""; D.home=j.home||""; D.resv=j.resv||""; D.tel=j.tel||D.tel; D.addr=j.addr||D.addr; D.type=j.type||D.type;
          draw();
        });
    }).catch(function(){ D.loading=false; D.err="연결이 안 됐어요"; draw(); });
  }
  window.cfPlace={open:open,close:close};
})();
