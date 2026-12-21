/* coverfo 🤖 포도야 비서 공용 키트 — public/cf-pa-kit.js (v662)
   © 2026 coverfo All Rights Reserved

   비서 화면 끝(마지막 단계)에 오면 아래에서 "✅ 다 됐어요 — 포도야가 더 챙겨 둘까요?" 시트가 올라온다.
     🔔 다시 챙기기 : 며칠 뒤 "됐어요?" 물어보기 · 매일/매주/매년 알림 (기존 /api/hub remind_add · 무료 · 켜 둔 알림 30개까지)
                     알림을 누르면 그 비서 화면이 열린다 (?chk=1 이면 "됐어요?" 확인 시트)
     🧠 기억해 둘 것 : 다음엔 다시 묻지 않게 한 줄 (기존 /api/memory add · 기억하기가 켜져 있을 때만 · 누를 때만 저장)
                     건강·고민 비서(병원/약 · 운동 · 잠 · 익명 응원)는 서버에 저장하지 않고 이 폰에만 (2026-12-10 결정)
                     서버가 건강 이야기라 막으면 그것도 이 폰에만
     ➡️ 이어서 할 비서 : 다른 비서로 바로 가기
   · 각 비서 화면은 이 파일을 <script src="/cf-pa-kit.js" defer></script> 한 줄로 부른다. 비서별 설정은 아래 CFG (주소로 찾음)
   · 마지막 단계 알아채기: 각 화면의 단계 함수(go / setStep) 맨 앞의 window.cfPaStep(n) 한 줄 (대화형 화면은 오른쪽 아래 🤖 단추만)
   · v664: 📋 맡긴 일 기록(cf_pa_tasks) · 🤖 한 마디로 맡긴 다음 일(cf_pa_plan) · 🧠 기억 쓰기 제안 · 📞 AI 전화(선물·교통·자취·운동)
   · v793: 맡긴 일을 다 하면 🧾 한 번에 끝내기 결과 보기 (/pa/?res=1)
   · 결제·충전·크레딧 코드는 건드리지 않음. 지어낸 숫자·결과는 보여 주지 않음 (기록은 이용자가 누른 것만) */
(function(){
  if(window.__cfPaKit) return; window.__cfPaKit=1;
  var PATH=(location.pathname.split("/")[1]||"").toLowerCase(); if(PATH==="world-battle") PATH="world";
  function pdir(k){ return k==="world"?"world-battle":k; }   /* v687 🌍 세계 배틀은 /world-battle/ 로 옮김 (/world/ 는 🌐 포도야 world 비서) — 키는 그대로 world */
  var D=10;   /* 며칠 뒤 알림의 기본 시각: 오전 10시 */
  /* t: 단추 글자 · x: 알림 문구(60자 안) · d: 며칠 뒤 · h: 시각 · chk: 누르면 "됐어요?" · k: 반복(daily|weekly|yearly) · ask: time|date|dt · pre: 그 날 며칠 전 · preM: 몇 분 전 */
  var CFG={
    money:{mq:"통신사 카드 구독 보험",n:"💰 돈 찾아주기",q:"💰 신청한 돈, 들어왔어요?",r:[{t:"🔔 2주 뒤 \"들어왔어요?\" 물어보기",x:"💰 신청한 돈 들어왔어요? 포도야가 확인해요",d:14,chk:1},{t:"🔔 6개월 뒤 다시 한 번 점검",x:"💰 놓친 돈 다시 점검할 때예요",d:182}],
      m:"예: 통신사는 SKT, 카드는 2장 써요",nx:[["pay","💳 해외 결제"]],
      lk:[["https://www.gov.kr","정부24 · 미환급금 찾기 · 보조금24"],["https://www.fine.fss.or.kr","파인 · 잠자는 내 돈 찾기"]],
      note:"조회·신청은 모두 무료예요. 수수료를 달라거나 인증번호를 묻는 연락은 사칭일 수 있어요."},
    waiting:{mq:"단골 가게 식당 예약",n:"⏳ 기다림 + 예약",q:"⏳ 웨이팅·예약 잘 됐어요?",r:[{t:"🔔 내일 \"잘 됐어요?\" 물어보기",x:"⏳ 어제 웨이팅·예약 잘 됐어요?",d:1,chk:1},{t:"📅 예약 전날 알려줘",x:"📅 내일 예약이 있어요",ask:"dt",pre:1}],
      m:"예: 자주 가는 가게는 ○○ 홍대점",nx:[["go","🚌 교통 + 약속"]],
      pal:{mode:"plan",t:"🤝 같이 갈 친구 포도야와 시간 맞추기",a:"같이 밥 먹을 시간 맞춰 줘"}},
    gift:{n:"🎁 기념일 + 선물",q:"🎁 선물 잘 전했어요?",r:[{t:"🔔 3일 뒤 \"잘 전했어요?\" 물어보기",x:"🎁 선물 잘 전했어요?",d:3,chk:1},{t:"📅 매년 이 기념일 7일 전에 알려줘",x:"🎁 기념일 7일 전 · 선물 챙길까요?",k:"yearly",ask:"date",pre:7}],
      m:"예: 엄마 생일 5월 3일, 꽃 좋아하심",nx:[["meme","😂 축하 밈 만들기"]],mq:"생일 기념일 선물 좋아 엄마 아빠 친구",
      call:[{t:"🌷 꽃집·케이크 가게에 픽업 되는지",a:"○○ 꽃집에 오늘 저녁 꽃다발 픽업 되는지 물어봐 줘"}],
      pal:{mode:"chat",t:"🤝 친구 포도야에게 받고 싶은 선물 물어보기",a:"요즘 받고 싶은 선물 종류 알려 줄 수 있어?"}},
    clinic:{n:"🩺 병원 / 약",ph:1,q:"🩺 좀 나아졌어요?",r:[{t:"🔔 3일 뒤 \"좀 나았어요?\" 물어보기",x:"🩺 좀 나아졌어요? 포도야가 확인해요",d:3,chk:1},{t:"⏰ 매일 약 먹을 시간 알려줘",x:"⏰ 챙겨 먹을 시간이에요",k:"daily",ask:"time"}],
      m:"예: 자주 가는 곳은 ○○동 근처",nx:[],note:"숨쉬기 힘들거나 가슴이 아프면 바로 119에 전화하세요."},
    haggle:{mq:"중고 당근 거래",n:"💬 흥정 / 문의",q:"💬 답장 왔어요?",r:[{t:"🔔 내일 \"답장 왔어요?\" 물어보기",x:"💬 문의한 곳, 답장 왔어요?",d:1,chk:1}],
      m:"예: 중고거래는 당근에서 해요",nx:[["call","📞 AI 전화로 묻기"]]},
    work:{mq:"회의 팀 매주 업무 보고",n:"📚 업무",q:"📚 회의 잘 끝났어요?",r:[{t:"📅 회의 전날 자료 준비 알림",x:"📚 내일 회의 · 자료 준비할까요?",ask:"dt",pre:1},{t:"🔔 회의 뒤 할 일 정리 알림",x:"📚 회의 끝났어요? 할 일 정리해요",ask:"dt",chk:1}],
      m:"예: 매주 월요일 10시 팀 회의",nx:[["due","⏰ 마감 비서로 할 일 넘기기"]]},
    fix:{mq:"세탁기 보일러 에어컨 차 보증 수리",n:"🔧 차 / 집수리",q:"🔧 잘 고쳐졌어요?",r:[{t:"🔔 3일 뒤 \"잘 고쳐졌어요?\" 물어보기",x:"🔧 고친 곳 괜찮아요?",d:3,chk:1},{t:"📅 기사 방문 날 알려줘",x:"🔧 오늘 수리 기사 방문 날이에요",ask:"dt",preM:60},{t:"🔔 3개월 뒤 다시 점검",x:"🔧 고친 지 3개월 · 점검해 볼까요?",d:91}],
      m:"예: 세탁기 LG 2021년식, 보증 2026년 5월까지",nx:[]},
    lang:{mq:"여행 출장 일본 영어",n:"🗣 외국어",q:"🗣 외국어 카드 잘 썼어요?",r:[{t:"📅 출발 전에 카드 복습 알림",x:"🗣 저장한 외국어 카드 복습해요",ask:"dt"}],
      m:"예: 다음 달 일본 여행",nx:[["abroad","🧳 해외여행"],["tz","🌐 시차 비서"]]},
    fridge:{mq:"못 먹 안 먹 좋아 싫어 매운 채식",n:"🍳 냉장고 + 요리",q:"🍳 요리 잘 됐어요?",r:[{t:"🔔 3일 뒤 \"남은 재료 먼저 쓰기\" 알림",x:"🥬 냉장고 재료, 오래된 것부터 써요",d:3},{t:"🛒 매주 장보기 알림",x:"🛒 장볼 날이에요 · 냉장고 먼저 확인해요",k:"weekly",ask:"dt"}],
      m:"예: 우리 집은 매운 거 못 먹어요",nx:[]},
    wear:{mq:"추위 더위 옷",n:"👕 날씨 + 옷",q:"👕 오늘 옷 괜찮았어요?",r:[{t:"⏰ 매일 아침 \"오늘 뭐 입지\" 알림",x:"👕 오늘 날씨 보고 옷 골라요",k:"daily",ask:"time"}],
      m:"예: 추위를 많이 타요",nx:[["ootd","👗 코디 배틀"]]},
    go:{n:"🚌 교통 + 약속",q:"🚌 약속 늦지 않았어요?",r:[{t:"📅 매주 같은 약속 알림",x:"🚌 오늘 약속 있어요 · 출발 시간 확인",k:"weekly",ask:"dt"}],
      m:"예: 집은 ○○역, 회사는 ○○역",nx:[["wear","👕 날씨 + 옷"]],mq:"집 회사 역 출근 약속",
      call:[{t:"🍽 약속한 식당에 \"조금 늦어요\" 전하기",a:"○○ 식당에 오늘 예약한 사람인데 10분쯤 늦는다고 전해 줘"}],
      pal:{mode:"plan",t:"🤝 친구 포도야와 약속 시간 맞추기",a:"이번 주 저녁에 만날 시간 맞춰 줘"}},
    move:{n:"🏃 운동 + 건강",ph:1,q:"🏃 오늘 운동 했어요?",r:[{t:"⏰ 매일 운동 시간 알림",x:"🏃 운동할 시간이에요",k:"daily",ask:"time"},{t:"📅 매주 이 요일·시간 운동 알림",x:"🏃 오늘 운동하는 날이에요",k:"weekly",ask:"dt"}],
      m:"예: 아침보다 저녁 운동이 편해요",nx:[["clinic","🩺 병원 / 약"]],
      call:[{t:"🏋 헬스장·필라테스에 물어보기",a:"○○ 헬스장에 체험 수업 되는지, 운영 시간 물어봐 줘"}]},
    pet:{mq:"강아지 고양이 반려 사료 산책 이름",n:"🐾 반려동물",q:"🐾 잘 챙겼어요?",r:[{t:"📅 다음 접종·구충 날 알려줘",x:"🐾 오늘 접종·구충 챙길 날이에요",ask:"dt"},{t:"📅 사료 다시 살 날 알려줘",x:"🐾 사료 떨어질 때가 됐어요",ask:"date"}],
      m:"예: 강아지 이름 콩이, 5살",nx:[]},
    tz:{mq:"거래처 런던 뉴욕 도쿄 시차 회의",n:"🌐 시차 비서",q:"🌐 회의 잘 했어요?",r:[{t:"📅 회의 1시간 전에 알려줘",x:"🌐 1시간 뒤 해외 회의예요",ask:"dt",preM:60}],
      m:"예: 런던 거래처 ○○님",nx:[["work","📚 업무"]]},
    pay:{mq:"카드 해외 결제 여행",n:"💳 해외 결제",q:"💳 해외 결제 잘 했어요?",r:[{t:"📅 귀국 다음 날 결제 정리 알림",x:"💳 여행 결제 내역 정리해요",ask:"date"}],
      m:"예: 해외 결제는 ○○카드로 해요",nx:[["abroad","🧳 해외여행"],["lang","🗣 외국어"]]},
    sleep:{n:"🌙 잠 비서",ph:1,q:"🌙 잘 잤어요?",r:[{t:"⏰ 매일 잘 준비 시간 알림",x:"🌙 잘 준비할 시간이에요",k:"daily",ask:"time"},{t:"🔔 내일 아침 \"잘 잤어요?\" 물어보기",x:"🌙 잘 잤어요?",d:1,h:8,chk:1}],
      m:"예: 평일엔 7시에 일어나요",nx:[["tz","🌐 시차 비서"],["abroad","🧳 해외여행"]]},
    manner:{mq:"여행 출장 해외",n:"🤝 글로벌 매너",q:"🤝 매너 잘 챙겼어요?",r:[{t:"📅 출발 전날 다시 보기 알림",x:"🤝 내일 출발 · 그 나라 매너 다시 봐요",ask:"date",pre:1}],
      m:"예: 다음 달 베트남 출장",nx:[["lang","🗣 외국어"],["abroad","🧳 해외여행"]],lk:[["https://www.0404.go.kr","해외안전여행 · 여행경보 확인"]]},
    lost:{n:"🔎 잃어버린 물건",q:"🔎 찾았어요?",r:[{t:"🔔 3일 뒤 \"찾았어요?\" 물어보기",x:"🔎 잃어버린 물건 찾았어요?",d:3,chk:1}],
      m:"",nx:[],note:"카드·휴대폰이면 정지·잠금을 먼저 하세요."},
    ticket:{mq:"가수 공연 최애",n:"🎟️ 티켓팅",q:"🎟️ 공연 잘 다녀왔어요?",r:[{t:"⏰ 예매 오픈 10분 전 알림",x:"🎟️ 10분 뒤 예매 오픈 · 로그인·결제수단 확인",ask:"dt",preM:10},{t:"📅 공연 당일 아침 알림",x:"🎟️ 오늘 공연 날 · 입장 시간·준비물 확인",ask:"date"}],
      m:"예: 좋아하는 가수 ○○",nx:[["fan","💜 덕질 / 취미"]],note:"예매는 직접 해요. 포도야는 자동 예매·대리 예매를 하지 않아요."},
    fan:{mq:"최애 가수 아이돌 좋아",n:"💜 덕질 / 취미",q:"💜 새 소식 봤어요?",r:[{t:"📅 매주 새 소식 확인 알림",x:"💜 이번 주 새 소식 확인해요",k:"weekly",ask:"dt"}],
      m:"예: 최애는 ○○",nx:[["ticket","🎟️ 티켓팅"]]},
    home1:{n:"🏠 첫 자취",q:"🏠 이사 잘 했어요?",r:[{t:"📅 이사 7일 전 할 일 알림",x:"🏠 이사 7일 전 · 계약·잔금·짐 확인",ask:"date",pre:7},{t:"📅 이사 다음 날 전입신고 알림",x:"🏠 전입신고·확정일자 챙겨요",ask:"date"}],
      m:"예: 다음 달 15일 이사",nx:[["room","🛋️ 방 자랑 배틀"]],mq:"이사 자취 집",
      call:[{t:"🏢 부동산·관리사무소에 물어보기",a:"○○ 부동산에 이번 주말에 방 보러 가도 되는지 물어봐 줘"}]},
    due:{mq:"마감 과제 제출",n:"⏰ 마감 비서",q:"⏰ 제출했어요?",r:[{t:"📅 마감 하루 전 알림",x:"⏰ 내일이 마감이에요",ask:"dt",pre:1},{t:"🔔 마감 날 \"제출했어요?\" 물어보기",x:"⏰ 제출했어요?",ask:"dt",chk:1}],
      m:"",nx:[["work","📚 업무"]]},
    brag:{n:"🏆 자랑 배틀",bd:1,r:[],m:"",nx:[["world","🌍 세계 배틀"]]},
    roulette:{n:"🎡 챌린지 룰렛",bd:1,r:[{t:"🔔 내일 이 시간 다음 챌린지 알림",x:"🎡 오늘의 챌린지 돌릴 시간!",d:1,h:-1}],m:"",nx:[]},
    "short":{n:"🎬 숏폼 자동",r:[{t:"📅 올릴 시간 알림",x:"🎬 만든 숏폼 올릴 시간이에요",ask:"dt"}],m:"",nx:[]},
    ootd:{n:"👗 코디 배틀",bd:1,r:[],m:"",nx:[["wear","👕 날씨 + 옷"]]},
    meme:{n:"😂 밈 비서",bd:1,r:[],m:"",nx:[["gift","🎁 기념일 + 선물"]]},
    taste:{n:"🍇 취향 친구",bd:1,r:[],m:"",nx:[],note:"처음 만날 때는 사람 많은 곳에서, 전화번호·주소는 바로 알려 주지 마세요."},
    cheer:{n:"💌 익명 응원",ph:1,bd:1,q:"💌 좀 어때요?",r:[{t:"🔔 3일 뒤 \"좀 어때요?\" 물어보기",x:"💌 요즘 좀 어때요?",d:3,chk:1}],m:"",nx:[]},
    duet:{n:"🎤 듀엣",bd:1,r:[],m:"",nx:[]},
    room:{n:"🛋️ 방 자랑 배틀",bd:1,r:[],m:"",nx:[["home1","🏠 첫 자취"]]},
    playlist:{n:"🎧 플레이리스트 배틀",bd:1,r:[],m:"",nx:[]},
    abroad:{mq:"여행 출장 여권 항공",n:"🧳 해외여행",chat:1,fb:112,r:[{t:"📅 출국 7일 전 할 일 알림",x:"🧳 출국 7일 전 · 여권·짐·환전 확인",ask:"date",pre:7},{t:"✈️ 공항 갈 시간 알림",x:"✈️ 공항 갈 시간이에요",ask:"dt"}],
      m:"예: 여권 만료 2028년 3월",nx:[["tz","🌐 시차"],["sleep","🌙 잠"],["lang","🗣 외국어"],["pay","💳 해외 결제"]]},
    world:{n:"🌍 세계 배틀",chat:1,bd:1,r:[],m:"",nx:[["brag","🏆 자랑 배틀"]]}
  };
  var C=CFG[PATH]; if(!C) return;
  /* v665 🔁 루틴: 단계가 있는 비서마다 "매주 이 비서 다시 열기" (기존 알림 · 무료 · 누르면 이 비서가 열림) */
  if(!C.chat&&!C.bd) C.r=C.r.concat([{t:"🔁 루틴: 매주 이 시각에 이 비서 다시 열기",x:("🔁 루틴: "+C.n.replace(/^\S+\s/,"")+" 할 시간이에요").slice(0,60),k:"weekly",ask:"dt"}]);
  var LAST=C.last||5;

  function $(i){ return document.getElementById(i); }
  function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g,function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]; }); }
  function rd(k,d){ try{ var v=JSON.parse(localStorage.getItem(k)||"null"); return v==null?d:v; }catch(e){ return d; } }
  function wr(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
  function toast(m){ var t=$("cfk-toast"); if(!t){ t=document.createElement("div"); t.id="cfk-toast"; document.body.appendChild(t); } t.textContent=m; t.className="on"; clearTimeout(t.__t); t.__t=setTimeout(function(){ t.className=""; },3200); }
  function inApp(){ return !!window.CoverfoApp||/CoverfoSori/i.test(navigator.userAgent||""); }

  /* ── v664 📋 맡긴 일 (이 폰에만 · localStorage cf_pa_tasks) — /tasks/ 화면이 읽는다 ──
     비서 단계가 2 이상이 되면 한 줄이 생기고, 단계·알림·기억·결과 확인·AI 전화를 '포도야가 한 일'로 적는다 */
  function tasks(){ var a=rd("cf_pa_tasks",[]); return Array.isArray(a)?a:[]; }
  function curTask(make){
    var a=tasks(), t=null;
    for(var i=0;i<a.length;i++){ if(a[i]&&a[i].p===PATH&&!a[i].done){ t=a[i]; break; } }
    if(!t&&make){ t={id:Date.now().toString(36),p:PATH,n:C.n,st:1,last:LAST,at:Date.now(),up:Date.now(),done:0,log:[]}; a.unshift(t); wr("cf_pa_tasks",a.slice(0,40)); }
    return t;
  }
  function lastTask(){ var a=tasks(); for(var i=0;i<a.length;i++){ if(a[i]&&a[i].p===PATH&&Date.now()-(a[i].up||a[i].at)<12*3600e3) return a[i]; } return null; }
  function tlog(x,make){   /* 방금 한(끝난 것 포함) 일에 적고, 없을 때만 새로 */
    var t=lastTask()||curTask(make!==false); if(!t) return; var a=tasks();
    for(var i=0;i<a.length;i++) if(a[i].id===t.id){ a[i].log=(a[i].log||[]).concat([[Date.now(),String(x).slice(0,120)]]).slice(-30); a[i].up=Date.now(); }
    wr("cf_pa_tasks",a);
  }
  function tstep(n){
    var t=curTask(n>=2); if(!t) return;
    var a=tasks();
    for(var i=0;i<a.length;i++) if(a[i].id===t.id){
      if(n>a[i].st){ a[i].st=n; a[i].up=Date.now(); a[i].log=(a[i].log||[]).concat([[Date.now(),n+"/"+LAST+" 단계"]]).slice(-30); }
      if(n>=LAST){ a[i].done=1; a[i].end=Date.now(); }
    }
    wr("cf_pa_tasks",a);
  }
  /* ── v664 🤖 한 마디로 맡긴 순서 (/pa/ 가 cf_pa_plan 에 저장) ── */
  var QOK={waiting:1,gift:1,clinic:1,haggle:1,work:1,fix:1,lang:1,fridge:1,wear:1,go:1,move:1,pet:1,tz:1,pay:1,sleep:1,manner:1,lost:1,ticket:1,fan:1,kortrip:1,abroad:1};
  function plan(){ var p=rd("cf_pa_plan",null); return p&&p.items&&Date.now()-p.at<2*86400e3?p:null; }
  function planDone(){ var p=plan(); if(!p) return; var ch=0; p.items.forEach(function(x){ if(x.p===PATH&&!x.done){ x.done=1; ch=1; } }); if(ch) wr("cf_pa_plan",p); }
  function planNext(){ var p=plan(); if(!p) return null; var mine=p.items.some(function(x){ return x.p===PATH; }); if(!mine) return null; for(var i=0;i<p.items.length;i++) if(!p.items[i].done&&p.items[i].p!==PATH) return p.items[i]; return null; }
  function planMine(){ var p=plan(); return !!(p&&p.items.some(function(x){ return x.p===PATH; })); }   /* v793 */
  function urlOf(x){ if(x.p==="call") return "/call/?ask="+encodeURIComponent(x.say||""); return "/"+pdir(x.p)+"/"+(QOK[x.p]&&x.say?"?q="+encodeURIComponent(x.say):""); }
  function nav(u){ try{ if(window.parent!==window&&window.parent.pageGo){ window.parent.pageGo(u); return; } }catch(e){} location.href=u; }

  /* ── 로그인 열쇠 (비서 화면들과 같은 방식) ── */
  function token(){
    try{ var P=window.parent, c=P&&P!==window&&P.__cfSbClient; if(c&&c.auth&&c.auth.getSession) return c.auth.getSession().then(function(r){ var s=r&&r.data&&r.data.session; return s?s.access_token:null; }); }catch(e){}
    try{ for(var i=0;i<localStorage.length;i++){ var k=localStorage.key(i); if(k&&k.indexOf("sb-")===0&&k.indexOf("-auth-token")>0){ var v=JSON.parse(localStorage.getItem(k)||"null"); var t=v&&(v.access_token||(v.currentSession&&v.currentSession.access_token)); if(t) return Promise.resolve(t); } } }catch(e){}
    return Promise.resolve(null);
  }
  function api(path,body){
    return token().then(function(t){ if(!t) throw {login:1};
      return fetch(path,{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+t},body:JSON.stringify(body)})
        .then(function(r){ return r.json().catch(function(){ return {}; }).then(function(j){ if(r.status===401) throw {login:1}; if(!r.ok||j.error) throw {msg:j.error||("오류 "+r.status)}; return j; }); });
    });
  }

  /* ── 🔔 알림 켜기 (홈의 '화면을 닫아도 알림 받기'와 같은 방식 · /brief-sw.js) ── */
  function b64(s){ s=s.replace(/-/g,"+").replace(/_/g,"/"); while(s.length%4) s+="="; var r=atob(s), o=new Uint8Array(r.length); for(var i=0;i<r.length;i++) o[i]=r.charCodeAt(i); return o; }
  function pushOn(){
    if(!("serviceWorker" in navigator)||!("PushManager" in window)||!("Notification" in window)) return Promise.reject({msg:"이 브라우저는 알림을 받을 수 없어요"});
    return Notification.requestPermission().then(function(p){
      if(p!=="granted") throw {msg:"알림이 막혀 있어요 · 주소창 왼쪽 자물쇠(ⓘ) → 알림 → 허용으로 바꿔 주세요"};
      return navigator.serviceWorker.register("/brief-sw.js",{scope:"/brief"});
    }).then(function(reg){ return new Promise(function(res){ if(reg.active) return res(reg); var w=reg.installing||reg.waiting; if(!w) return res(reg); w.addEventListener("statechange",function(){ if(w.state==="activated") res(reg); }); setTimeout(function(){ res(reg); },8000); }); })
    .then(function(reg){ return api("/api/hub",{op:"push_key"}).then(function(k){ if(!k.key) throw {msg:"웹 알림 설정이 아직 없어요"}; return reg.pushManager.getSubscription().then(function(o){ return o||reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64(k.key)}); }); }); })
    .then(function(sub){ return api("/api/hub",{op:"push_sub",sub:sub.toJSON()}); });
  }

  /* ── 알림 넣기 ── */
  function hm(d){ return (d.getMonth()+1)+"/"+d.getDate()+" "+String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0"); }
  function when(p,val){   /* 알림 시각(Date) — 지나간 시각이면 null */
    var now=new Date(), at;
    if(p.ask==="time"){ var m=/^(\d{1,2}):(\d{2})$/.exec(val||""); if(!m) return null; at=new Date(); at.setHours(+m[1],+m[2],0,0); if(at<=now) at.setDate(at.getDate()+1); return at; }
    if(p.ask==="date"){ var d=/^(\d{4})-(\d{2})-(\d{2})$/.exec(val||""); if(!d) return null; at=new Date(+d[1],+d[2]-1,+d[3],D,0,0,0);
      if(p.pre) at.setDate(at.getDate()-p.pre);
      if(p.k==="yearly"){ while(at<=now) at.setFullYear(at.getFullYear()+1); }
      return at>now?at:null; }
    if(p.ask==="dt"){ at=new Date(val||""); if(isNaN(at)) return null;
      if(p.pre) at.setDate(at.getDate()-p.pre); if(p.preM) at=new Date(at.getTime()-p.preM*60e3);
      if(p.k==="weekly"){ while(at<=now) at.setDate(at.getDate()+7); }
      return at>now?at:null; }
    at=new Date(); at.setDate(at.getDate()+(p.d||1)); if(p.h!==-1) at.setHours(p.h||D,0,0,0); return at;
  }
  var DONE={}, NEEDPUSH=false;   /* 이번에 넣은 알림 · 알림 받기 켜기 안내 — 시트를 다시 그려도 유지 */
  function addRemind(p,val,btn,idx){
    var at=when(p,val); if(!at){ toast("⏰ 앞으로 올 날짜·시각을 골라 주세요"); return; }
    var kind=p.k||"once";
    if(btn) btn.disabled=true;
    api("/api/hub",{op:"remind_add",text:p.x,kind:kind,at:at.toISOString(),off:-new Date().getTimezoneOffset(),hh:at.getHours(),mm:at.getMinutes(),dow:at.getDay(),dom:at.getDate(),url:"/"+pdir(PATH)+"/"+(p.chk?"?chk=1":"")})
      .then(function(j){
        var mine=rd("cf_pa_rem",[]); mine.unshift({p:PATH,x:p.x,at:at.getTime(),k:kind,id:j&&j.item&&j.item.id}); wr("cf_pa_rem",mine.slice(0,40));
        var rep=kind==="daily"?"매일 ":kind==="weekly"?"매주 ":kind==="yearly"?"매년 ":"";
        if(j&&j.subs===0&&!inApp()){ toast("🔔 "+rep+hm(at)+" 알림을 넣었어요 · 아래에서 알림 받기를 켜 주세요"); showPush(); }
        else toast("🔔 "+rep+hm(at)+"에 알려 줄게요");
        if(idx!=null) DONE[idx]=1;
        tlog("🔔 알림: "+p.x+" ("+(kind==="daily"?"매일 ":kind==="weekly"?"매주 ":kind==="yearly"?"매년 ":"")+hm(at)+")");
        /* v663 소리 앱 안이면 앱이 바로 알림을 맞추게 (홈의 ⏰ 알림과 같은 방식) */
        try{ var A=window.CoverfoApp||(window.parent!==window&&window.parent.CoverfoApp); if(A&&typeof A.remindSync==="function") token().then(function(t){ try{ A.remindSync(t||"",true); }catch(x){} }); }catch(x){}
        if(btn){ btn.textContent="✓ "+btn.textContent.replace(/^✓ /,""); btn.classList.add("ok"); }
      },function(e){ if(btn) btn.disabled=false; toast(e&&e.login?"🔑 로그인하면 알림을 넣을 수 있어요":((e&&e.msg)||"알림을 넣지 못했어요")); });
  }
  function showPush(){
    NEEDPUSH=true; var b=$("cfk-push"); if(!b) return; b.hidden=false;
  }

  /* ── 🧠 기억 (폰 / 서버) ── */
  function notes(){ var a=rd("cf_pa_note",{}); return Array.isArray(a[PATH])?a[PATH]:[]; }
  function addNote(t){ var a=rd("cf_pa_note",{}); var l=Array.isArray(a[PATH])?a[PATH]:[]; l.unshift({t:t,at:Date.now()}); a[PATH]=l.slice(0,20); wr("cf_pa_note",a); }
  function delNote(i){ var a=rd("cf_pa_note",{}); var l=Array.isArray(a[PATH])?a[PATH]:[]; l.splice(i,1); a[PATH]=l; wr("cf_pa_note",a); }
  function remember(t,btn){
    t=String(t||"").replace(/\s+/g," ").trim().slice(0,120); if(t.length<2){ toast("기억할 내용을 한 줄 적어 주세요"); return; }
    if(/(?:\d[\s.\-]?){9,}/.test(t)){ toast("전화·카드·계좌번호처럼 긴 숫자는 기억하지 않아요"); return; }
    if(C.ph){ addNote(t); tlog("🔒 이 폰에 메모"); toast("🔒 이 폰에만 저장했어요"); draw(); return; }
    if(btn) btn.disabled=true;
    api("/api/memory",{op:"add",text:t,src:"pa"}).then(function(j){
      if(j&&j.blocked){ addNote(t); toast("🔒 "+(j.note||"이 내용은 서버에 기억하지 않아요")+" — 이 폰에만 저장했어요"); }
      else if(j&&j.off){ toast(j.note||"🧠 기억하기가 꺼져 있어요"); }
      else { tlog("🧠 기억: "+t); toast("🧠 기억했어요 — 다음엔 다시 묻지 않을게요"); var i=$("cfk-mem"); if(i) i.value=""; }
      if(btn) btn.disabled=false; draw();
    },function(e){ if(btn) btn.disabled=false; toast(e&&e.login?"🔑 로그인하면 기억할 수 있어요 (이 폰에만 두려면 로그인 없이도 돼요)":((e&&e.msg)||"기억하지 못했어요")); });
  }

  /* ── 결과 기록 (이용자가 누른 것만 · 이 폰에만) ── */
  function logs(){ return rd("cf_pa_log",[]).filter(function(x){ return x&&x.p===PATH; }); }
  function addLog(res){ var a=rd("cf_pa_log",[]); a.unshift({p:PATH,r:res,at:Date.now()}); wr("cf_pa_log",a.slice(0,80)); }
  var RES={ok:"✓ 됐어요",wait:"⏳ 아직이요",help:"🙋 다시 도와 달라고 함"};

  /* ── 화면 ── */
  var css="#cfk-fab{position:fixed;right:14px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:2147483000;border:0;border-radius:999px;background:#241A45;color:#fff;font:800 13.5px/1 -apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Noto Sans KR',sans-serif;padding:12px 15px;box-shadow:0 8px 22px rgba(36,26,69,.28);cursor:pointer}"+
    "#cfk-fab[hidden]{display:none}"+
    "#cfk-bg{position:fixed;inset:0;background:rgba(20,14,40,.38);z-index:2147483001;opacity:0;pointer-events:none;transition:opacity .2s}#cfk-bg.on{opacity:1;pointer-events:auto}"+
    "#cfk{position:fixed;left:0;right:0;bottom:0;z-index:2147483002;max-width:480px;margin:0 auto;max-height:86vh;overflow:auto;background:#fff;color:#241A45;border-radius:22px 22px 0 0;padding:10px 16px calc(18px + env(safe-area-inset-bottom));box-shadow:0 -10px 30px rgba(20,14,40,.18);transform:translateY(105%);transition:transform .26s ease;text-align:left;font-family:-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Pretendard','Noto Sans KR',sans-serif;-webkit-text-size-adjust:100%}"+
    "#cfk.on{transform:none}#cfk .hd{display:flex;align-items:flex-start;gap:8px;margin:6px 0 4px}#cfk .hd b{flex:1;font-size:17px;line-height:1.35}"+
    "#cfk .x{border:0;background:#F3EEFF;border-radius:50%;width:34px;height:34px;font-size:15px;cursor:pointer;flex:none}"+
    "#cfk h4{margin:14px 0 7px;font-size:13px;color:#61587F}#cfk .sub{margin:0 0 4px;font-size:12.5px;color:#8C82AD;line-height:1.5}"+
    "#cfk .b{display:block;width:100%;text-align:left;border:1.5px solid #EDE6F8;background:#FAF8FF;border-radius:14px;padding:12px 13px;margin:0 0 7px;font-weight:700;font-size:14px;line-height:1.4;font-family:inherit;color:#241A45;cursor:pointer}"+
    "#cfk .b.ok{border-color:#B9E8D6;background:#EFFBF6;color:#0B6B4C}#cfk .b:disabled{opacity:.6}"+
    "#cfk .ask{display:flex;gap:6px;margin:-2px 0 9px}#cfk .ask[hidden]{display:none}#cfk .ask input{flex:1;min-width:0;border:1.5px solid #EDE6F8;border-radius:12px;padding:10px;font-weight:600;font-size:14px;font-family:inherit;color:#241A45;background:#fff}"+
    "#cfk .go{border:0;border-radius:12px;background:#241A45;color:#fff;font-weight:800;font-size:13.5px;font-family:inherit;padding:0 14px;cursor:pointer;flex:none}"+
    "#cfk .row{display:flex;flex-wrap:wrap;gap:7px}#cfk .chip{border:1.5px solid #EDE6F8;background:#fff;border-radius:999px;padding:9px 13px;font-weight:700;font-size:13.5px;font-family:inherit;color:#241A45;text-decoration:none;cursor:pointer}"+
    "#cfk .mem{display:flex;gap:6px}#cfk .mem input{flex:1;min-width:0;border:1.5px solid #EDE6F8;border-radius:12px;padding:11px;font-weight:500;font-size:14px;font-family:inherit;color:#241A45}"+
    "#cfk .nt{margin:6px 0 0;padding:0;list-style:none}#cfk .nt li{display:flex;gap:8px;align-items:center;font-size:13px;padding:6px 0;border-top:1px dashed #EDE6F8}#cfk .nt li span{flex:1}#cfk .nt li button{border:0;background:none;color:#8C82AD;cursor:pointer;font-size:14px}"+
    "#cfk .note{margin:12px 0 0;padding:10px 12px;border-radius:12px;background:#FFF4E5;color:#7A4A00;font-size:12.5px;line-height:1.5}"+
    "#cfk .nxt{margin:6px 0 4px;padding:12px;border-radius:14px;background:#F3EEFF;display:grid;gap:6px}#cfk .nxt span{font-size:12px;font-weight:800;color:#6C4DFF}#cfk .nxt b{font-size:14px;line-height:1.45}#cfk .nxt .go{padding:10px;justify-self:start}"+
    "#cfk-mb{text-align:left;position:fixed;left:10px;right:10px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483003;max-width:460px;margin:0 auto;background:#fff;color:#241A45;border-radius:18px;padding:12px 12px 10px;box-shadow:0 10px 30px rgba(20,14,40,.22);font-family:-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Noto Sans KR',sans-serif}#cfk-mb[hidden]{display:none}#cfk-mb .h{display:flex;gap:8px;align-items:center;font-weight:800;font-size:13.5px}#cfk-mb .h span{flex:1}#cfk-mb .h button{border:0;background:none;font-size:15px;cursor:pointer;color:#8C82AD}#cfk-mb .it{display:flex;gap:8px;align-items:center;margin-top:8px;font-size:13.5px}#cfk-mb .it span{flex:1;line-height:1.4}#cfk-mb .it button{border:0;border-radius:10px;background:#241A45;color:#fff;font-weight:800;font-size:12.5px;padding:8px 11px;cursor:pointer;flex:none}"+
    "#cfk p,#cfk h4,#cfk div,#cfk-mb div{text-align:left}"+   /* 글을 가운데 맞춘 화면(선물 등)에서도 시트는 왼쪽 */
    "#cfk .res{display:grid;gap:7px}#cfk .lg{margin:8px 0 0;font-size:12px;color:#8C82AD;line-height:1.6}"+
    "#cfk-push{margin:4px 0 8px;padding:10px 12px;border-radius:12px;background:#EEF4FF;font-size:12.5px;line-height:1.5;display:flex;gap:8px;align-items:center}#cfk-push[hidden]{display:none}#cfk-push span{flex:1}"+
    "#cfk-toast{position:fixed;left:50%;bottom:calc(90px + env(safe-area-inset-bottom));transform:translateX(-50%) translateY(20px);opacity:0;z-index:2147483600;max-width:calc(100% - 28px);width:max-content;background:#1b1631;color:#fff;border-radius:14px;padding:11px 14px;font:600 13.5px/1.45 -apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Noto Sans KR',sans-serif;transition:.2s;pointer-events:none}#cfk-toast.on{opacity:1;transform:translateX(-50%)}"+
    "@media (prefers-reduced-motion:reduce){#cfk,#cfk-bg,#cfk-toast{transition:none}}";
  var MODE="done";   /* done | chk */
  function build(){
    if($("cfk")) return;
    var st=document.createElement("style"); st.textContent=css; document.head.appendChild(st);
    var bg=document.createElement("div"); bg.id="cfk-bg"; bg.addEventListener("click",close); document.body.appendChild(bg);
    var s=document.createElement("div"); s.id="cfk"; s.setAttribute("role","dialog"); s.setAttribute("aria-modal","true"); s.setAttribute("aria-label","포도야 비서 더 챙기기"); document.body.appendChild(s);
    var f=document.createElement("button"); f.id="cfk-fab"; f.type="button"; f.textContent="🤖 더 챙기기"; f.hidden=true; if(C.fb) f.style.bottom="calc("+C.fb+"px + env(safe-area-inset-bottom))";   /* 입력칸이 아래에 있는 화면은 그 위로 */
    f.addEventListener("click",function(){ open("done"); }); document.body.appendChild(f);
    s.addEventListener("click",onClick);
  }
  function draw(){
    var s=$("cfk"); if(!s) return;
    var h="";
    if(MODE==="chk"){
      h+='<div class="hd"><b>'+esc(C.q||C.n)+'</b><button type="button" class="x" data-k="x" aria-label="닫기">✕</button></div>';
      h+='<p class="sub">알림을 누르고 들어오셨네요. 어떻게 됐는지 알려 주세요.</p><div class="res">'+
        '<button type="button" class="b" data-k="res" data-v="ok">✓ 됐어요</button>'+
        '<button type="button" class="b" data-k="res" data-v="wait">⏳ 아직이요 — 2일 뒤 다시 물어봐 줘</button>'+
        '<button type="button" class="b" data-k="res" data-v="help">🙋 다시 도와줘</button></div>';
      var L=logs().slice(0,5);
      if(L.length) h+='<p class="lg">지난 기록 · '+L.map(function(x){ var d=new Date(x.at); return (d.getMonth()+1)+"/"+d.getDate()+" "+esc(RES[x.r]||x.r); }).join(" · ")+'</p>';
      h+='<div id="cfk-push" hidden><span>🔔 화면을 닫아도 알림을 받으려면 켜 주세요</span><button type="button" class="go" data-k="push">켜기</button></div>';
    } else {
      h+='<div class="hd"><b>✅ 다 됐어요 — 포도야가 더 챙겨 둘까요?</b><button type="button" class="x" data-k="x" aria-label="닫기">✕</button></div>';
      var nx=planNext();
      if(!nx&&planMine()) h+='<div class="nxt"><span>🧾 한 마디로 맡긴 일을 다 했어요</span><b>한 번에 끝내기 결과를 한 화면에서 볼 수 있어요</b><button type="button" class="go" data-k="res">결과 보기 ›</button></div>';   /* v793 */
      if(nx) h+='<div class="nxt"><span>🤖 한 마디로 맡긴 다음 일</span><b>'+esc(nx.n||nx.p)+(nx.say?' — '+esc(nx.say):'')+'</b><button type="button" class="go" data-k="next">이어서 하기 ›</button></div>';
      if(C.bd) h+='<p class="sub">🔔 내 글에 댓글·답글·응원이 오면 알려 드려요 (알림 받기를 켠 경우)</p>';
      if(C.r.length){
        h+='<h4>🔔 다시 챙기기</h4>';
        C.r.forEach(function(p,i){
          h+='<button type="button" class="b'+(DONE[i]?' ok':'')+'" data-k="rem" data-i="'+i+'">'+(DONE[i]?'✓ ':'')+esc(p.t)+'</button>';
          if(p.ask) h+='<div class="ask" id="cfk-a'+i+'" hidden><input id="cfk-v'+i+'" type="'+(p.ask==="time"?"time":p.ask==="date"?"date":"datetime-local")+'" aria-label="'+esc(p.t)+' 날짜·시각"><button type="button" class="go" data-k="set" data-i="'+i+'">넣기</button></div>';
        });
      }
      if(C.r.length||C.bd) h+='<p class="sub" style="margin:2px 0 8px"><a href="/alarms/" style="color:#6C4DFF;font-weight:800;text-decoration:none">🔔 내 알림 모두 보기 · 켜고 끄기 ›</a></p>';   /* v663 */
      h+='<div id="cfk-push" hidden><span>🔔 화면을 닫아도 알림을 받으려면 켜 주세요</span><button type="button" class="go" data-k="push">켜기</button></div>';
      if(C.m){
        h+='<h4>🧠 기억해 둘 것</h4><p class="sub">'+(C.ph?"🔒 이 비서의 기억은 서버에 두지 않고 <b>이 폰에만</b> 저장해요.":"다음엔 다시 묻지 않게 한 줄만 적어 두세요. (내 비서 기억 · 누를 때만 저장)")+'</p>'+
          '<div class="mem"><input id="cfk-mem" maxlength="120" placeholder="'+esc(C.m||"한 줄로 적어 두기")+'"><button type="button" class="go" data-k="mem">기억하기</button></div>';
        var N=notes(); if(N.length) h+='<ul class="nt">'+N.map(function(x,i){ return '<li><span>🔒 '+esc(x.t)+'</span><button type="button" data-k="nd" data-i="'+i+'" aria-label="지우기">✕</button></li>'; }).join("")+'</ul>';
      }
      if(C.call&&C.call.length){
        h+='<h4>📞 포도야가 대신 물어보기</h4><p class="sub">가게 이름을 고쳐 적고 누르면 AI 전화 화면이 열려요. 거는 건 그 화면에서 확인한 뒤에요.</p>';
        C.call.forEach(function(c,i){ h+='<p class="sub" style="margin:6px 0 4px;font-weight:800;color:#241A45">'+esc(c.t)+'</p><div class="mem"><input id="cfk-c'+i+'" maxlength="100" value="'+esc(c.a)+'" aria-label="'+esc(c.t)+'"><button type="button" class="go" data-k="call" data-i="'+i+'">📞 걸러 가기</button></div>'; });
      }
      if(C.pal){   /* v665 🤝 친구 포도야 (/pal/) — 친구가 "알려 줘도 된다"고 한 것만 답함 · 0.5크레딧은 부른 사람 */
        h+='<h4>🤝 친구 포도야에게</h4><p class="sub">친구가 "알려 줘도 된다"고 한 일반적인 것(빈 시간·좋아하는 것)만 답해요. 전화·주소·돈·건강 같은 건 묻지도 답하지도 않아요. 한 건 0.5크레딧.</p>'
          +'<p class="sub" style="margin:6px 0 4px;font-weight:800;color:#241A45">'+esc(C.pal.t)+'</p><div class="mem"><input id="cfk-pal" maxlength="150" value="'+esc(C.pal.a)+'" aria-label="'+esc(C.pal.t)+'"><button type="button" class="go" data-k="pal">🤝 물어보기</button></div>';
      }
      if(C.nx&&C.nx.length) h+='<h4>➡️ 이어서 할 비서</h4><div class="row">'+C.nx.map(function(x){ return '<a class="chip" href="/'+pdir(x[0])+'/">'+esc(x[1])+'</a>'; }).join("")+'</div>';
      if(C.lk&&C.lk.length) h+='<h4>🔗 공식 사이트</h4><div class="row">'+C.lk.map(function(x){ return '<a class="chip" href="'+esc(x[0])+'" target="_blank" rel="noopener">'+esc(x[1])+'</a>'; }).join("")+'</div>';
      h+='<p class="sub" style="margin-top:12px"><a href="/tasks/" style="color:#6C4DFF;font-weight:800;text-decoration:none">📋 맡긴 일 모두 보기 ›</a></p>';   /* v664 */
      var L2=logs().slice(0,3);
      if(L2.length) h+='<p class="lg">지난 기록 · '+L2.map(function(x){ var d=new Date(x.at); return (d.getMonth()+1)+"/"+d.getDate()+" "+esc(RES[x.r]||x.r); }).join(" · ")+'</p>';
    }
    if(C.note) h+='<p class="note">'+esc(C.note)+'</p>';
    s.innerHTML=h;
    if(NEEDPUSH){ var pb=$("cfk-push"); if(pb) pb.hidden=false; }
    try{ if(C.bd&&MODE==="done"&&!inApp()&&("Notification" in window)&&Notification.permission!=="granted") showPush(); }catch(e){}
  }
  function onClick(e){
    var b=e.target.closest&&e.target.closest("[data-k]"); if(!b) return;
    var k=b.getAttribute("data-k"), i=+b.getAttribute("data-i");
    if(k==="x") return close();
    if(k==="rem"){ var p=C.r[i]; if(p.ask){ var a=$("cfk-a"+i); if(a){ a.hidden=!a.hidden; if(!a.hidden){ var v=$("cfk-v"+i); try{ v.focus(); }catch(x){} } } return; } return addRemind(p,"",b,i); }
    if(k==="set"){ var v2=$("cfk-v"+i); return addRemind(C.r[i],v2&&v2.value,b,i); }
    if(k==="mem"){ var m=$("cfk-mem"); return remember(m&&m.value,b); }
    if(k==="nd"){ delNote(i); draw(); return; }
    if(k==="pal"){ var pi=$("cfk-pal"), pa=String(pi&&pi.value||"").trim(); if(pa.length<2){ toast("무엇을 물어볼지 적어 주세요"); return; } tlog("🤝 친구 포도야에게: "+pa); close(); nav("/pal/?mode="+C.pal.mode+"&ask="+encodeURIComponent(pa)); return; }
    if(k==="next"){ var nx=planNext(); if(nx){ close(); nav(urlOf(nx)); } return; }
    if(k==="res"){ close(); nav("/pa/?res=1"); return; }   /* v793 🧾 한 번에 끝내기 결과 카드 */
    if(k==="call"){ var ci=$("cfk-c"+i), q=String(ci&&ci.value||"").trim(); if(q.length<4){ toast("무엇을 물어볼지 적어 주세요"); return; } tlog("📞 AI 전화로 묻기: "+q); close(); nav("/call/?ask="+encodeURIComponent(q)); return; }
    if(k==="push"){ b.disabled=true; pushOn().then(function(){ NEEDPUSH=false; toast("🔔 이제 화면을 닫아도 알림이 와요"); var x=$("cfk-push"); if(x) x.hidden=true; },function(er){ b.disabled=false; toast(er&&er.login?"🔑 로그인하면 알림을 켤 수 있어요":((er&&er.msg)||"알림을 켜지 못했어요")); }); return; }
    if(k==="res"){
      var r=b.getAttribute("data-v"); addLog(r); tlog("결과 확인: "+(RES[r]||r));
      if(r==="ok"){ toast("🎉 잘 됐어요! 기록해 둘게요"); MODE="done"; draw(); return; }
      if(r==="wait"){ addRemind({x:(C.q||C.n).slice(0,58),d:2,chk:1},"",b); return; }
      if(r==="help"){ close(); try{ if(typeof window.cfPaGo==="function") window.cfPaGo(1); }catch(x){} return; }
    }
  }
  function open(m){ build(); MODE=m||"done"; draw(); var mb=$("cfk-mb"); if(mb) mb.hidden=true; $("cfk-bg").classList.add("on"); $("cfk").classList.add("on"); var f=$("cfk-fab"); if(f) f.hidden=true; }
  function close(){ var s=$("cfk"); if(s) s.classList.remove("on"); var bg=$("cfk-bg"); if(bg) bg.classList.remove("on"); var f=$("cfk-fab"); if(f) f.hidden=false; }   /* 한 번 열린 뒤엔 🤖 단추로 다시 열 수 있게 */

  /* ── 마지막 단계 알아채기 ──
     각 비서 화면의 단계 이동 함수(go / setStep) 맨 앞에 한 줄: window.cfPaStep(n) → 마지막 단계(5)로 가면 시트를 연다 (한 번만 · 그 뒤엔 🤖 단추)
     화면은 window.cfPaGo 에 단계 함수를 알려 둔다 → "🙋 다시 도와줘"는 1단계로 */
  var shown=0;
  window.cfPaStep=function(n){
    n=+n||0;
    try{ tstep(n); if(n>=LAST) planDone(); }catch(e){}
    if(n>=LAST){ build(); if(!shown){ shown=1; setTimeout(function(){ open("done"); },700); } else { var f=$("cfk-fab"); if(f&&!$("cfk").classList.contains("on")) f.hidden=false; } }
    else { var f2=$("cfk-fab"); if(f2&&!C.chat) f2.hidden=true; }
  };
  /* ── v664 🧠 기억을 쓰는 비서: 화면을 열면 이 비서에 맞는 기억을 찾아 "이번에 쓸까요?" (누를 때만 입력칸에 넣음)
     · 건강·고민 비서(ph)는 이 폰에 둔 메모만 · 그 밖은 이 폰 메모 + 내 비서 기억(/api/memory find · 무료 · 로그인한 경우) */
  function fill(text){
    var el=document.activeElement;
    if(!el||!/^(INPUT|TEXTAREA)$/.test(el.tagName)||(el.closest&&el.closest("#cfk,#cfk-mb"))) el=null;
    if(!el){ var L=document.querySelectorAll('textarea,input[type="text"],input[type="search"],input:not([type])');
      for(var i=0;i<L.length;i++){ var x=L[i]; if(x.offsetParent!==null&&!x.disabled&&!x.readOnly&&!(x.closest&&x.closest("#cfk,#cfk-mb"))){ el=x; break; } } }
    if(el){ el.value=el.value?(el.value+" "+text):text; try{ el.dispatchEvent(new Event("input",{bubbles:true})); }catch(e){} try{ el.focus(); }catch(e){} toast("🧠 입력칸에 넣었어요"); return; }
    try{ navigator.clipboard.writeText(text).then(function(){ toast("🧠 복사했어요 · 입력칸에 붙여 넣어 주세요"); },function(){ toast("🧠 "+text); }); }catch(e){ toast("🧠 "+text); }
  }
  function showMB(list){
    if($("cfk")&&$("cfk").classList.contains("on")) return;
    var d=$("cfk-mb"); if(!d){ d=document.createElement("div"); d.id="cfk-mb"; d.setAttribute("role","dialog"); d.setAttribute("aria-label","기억해 둔 것"); document.body.appendChild(d);
      d.addEventListener("click",function(e){ var b=e.target.closest&&e.target.closest("button"); if(!b) return; if(b.hasAttribute("data-mx")){ d.hidden=true; return; } var t=b.getAttribute("data-mt"); if(t!=null){ fill(list[+t]); b.textContent="✓ 넣음"; b.disabled=true; } }); }
    d.innerHTML='<div class="h"><span>🧠 기억해 둔 것 — 이번에 쓸까요?</span><button type="button" data-mx="1" aria-label="이번엔 안 쓰기">✕</button></div>'
      +list.map(function(t,i){ return '<div class="it"><span>'+(C.ph?"🔒 ":"")+esc(t)+'</span><button type="button" data-mt="'+i+'">쓰기</button></div>'; }).join("");
    d.hidden=false;
  }
  function memSuggest(){
    var local=notes().map(function(x){ return x.t; });
    var done=function(list){ var seen={}, out=[]; list.forEach(function(t){ t=String(t||"").trim(); if(t&&!seen[t]){ seen[t]=1; out.push(t); } }); if(out.length) showMB(out.slice(0,3)); };
    if(C.ph||!C.mq) return done(local);
    api("/api/memory",{op:"find",q:C.mq}).then(function(j){
      var L=(j&&j.items||[]).filter(function(x){ return x.from==="memory"||x.from==="profile"; }).map(function(x){ return x.text; });
      done(local.concat(L));
    },function(){ done(local); });
  }
  function boot(){
    build();
    var q=/[?&]chk=1\b/.test(location.search);
    if(q){ setTimeout(function(){ open("chk"); },500); try{ history.replaceState(null,"",location.pathname); }catch(e){} }
    if(C.chat&&!q){ var f=$("cfk-fab"); if(f) f.hidden=false; }
    if(!q) setTimeout(memSuggest,900);
  }
  window.cfPaKit={open:open,close:close,cfg:C};
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",boot); else boot();
})();
