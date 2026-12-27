/* v741 🟦 coverfo 소리 — Gemini Live 연결 (웹 · 시험)
   · 서버(/api/talk-live)가 준 한 번 쓰는 임시 키로 Gemini Live 에 WebSocket 으로 연결한다.
   · 소리 화면(landing)은 예전 OpenAI 이벤트 모양을 그대로 받도록 만들어져 있어서,
     여기서 Gemini 메시지 ↔ OpenAI 이벤트 모양을 서로 바꿔 준다 (도구 처리·화면 기록은 예전 코드 그대로).
   · 마이크: 16kHz 16bit PCM 으로 보내기 · 소리 AI 목소리: 24kHz 16bit PCM 받아서 재생 */
(function(){
  "use strict";
  var WS = [
    "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContentConstrained?access_token=",
    "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token="
  ];
  function b64(u8){ var s="", C=0x8000; for(var i=0;i<u8.length;i+=C) s+=String.fromCharCode.apply(null,u8.subarray(i,i+C)); return btoa(s); }
  function unb64(s){ var b=atob(s), u=new Uint8Array(b.length); for(var i=0;i<b.length;i++) u[i]=b.charCodeAt(i); return u; }
  function clone(o){ return JSON.parse(JSON.stringify(o)); }
  /* 설정 모양을 거절당하면 차례로 다른 모양으로 (문서마다 적힌 모양이 달라서) */
  function variants(setup){
    var A=clone(setup);
    var B=clone(setup); var gc=B.generationConfig||{}; delete B.generationConfig; B.responseModalities=gc.responseModalities||["AUDIO"]; if(gc.speechConfig) B.speechConfig=gc.speechConfig;
    var C=clone(setup); if(C.generationConfig) delete C.generationConfig.speechConfig; delete C.contextWindowCompression;
    return [A,B,C];
  }
  function toResp(out){ var v=out; try{ v=JSON.parse(out); }catch(e){ return {result:String(out==null?"":out)}; } return (v&&typeof v==="object"&&!Array.isArray(v))?v:{result:v}; }

  function connect(o){
    var emit=function(ev){ try{ o.onEvent(ev); }catch(e){} };
    var note=function(t){ try{ if(o.log) o.log(t); }catch(e){} };
    var dc={ readyState:"connecting", _ls:[] };
    var ws=null, ready=false, closed=false, handle="", names={}, tries=[[0,0],[0,1],[1,0],[2,0]], ti=0, vs=variants(o.setup||{}), cur=null, lastWhy="", swapping=false, setT=null;
    var uIn=null, inResp=false, aT="", muted=false;
    /* ── 재생 ── */
    var AC=window.AudioContext||window.webkitAudioContext;
    var pctx=o.pctx||null; try{ if(!pctx) pctx=new AC(); if(pctx.state==="suspended") pctx.resume(); }catch(e){}
    var srcs=[], endT=0, speaking=false, idleT=null;
    function play(u8){
      if(!pctx||muted) return;
      var n=u8.length>>1, dv=new DataView(u8.buffer,u8.byteOffset,n*2), f=new Float32Array(n);
      for(var i=0;i<n;i++) f[i]=dv.getInt16(i*2,true)/32768;
      var buf; try{ buf=pctx.createBuffer(1,n,24000); }catch(e){ return; }
      buf.getChannelData(0).set(f);
      var s=pctx.createBufferSource(); s.buffer=buf; s.connect(pctx.destination);
      var t=Math.max(pctx.currentTime+0.04,endT); s.start(t); endT=t+buf.duration; srcs.push(s);
      clearTimeout(idleT);
      if(!speaking){ speaking=true; emit({type:"output_audio_buffer.started"}); }
      s.onended=function(){ var k=srcs.indexOf(s); if(k>=0) srcs.splice(k,1); if(!srcs.length) idleCheck(); };
    }
    function idleCheck(){ clearTimeout(idleT); idleT=setTimeout(function(){ if(!srcs.length&&speaking){ speaking=false; emit({type:"output_audio_buffer.stopped"}); } },250); }
    function flushPlay(){ srcs.forEach(function(s){ try{ s.onended=null; s.stop(); }catch(e){} }); srcs=[]; endT=0; clearTimeout(idleT); var was=speaking; speaking=false; return was; }
    /* ── 마이크 ── */
    var cctx=null, cnode=null, csrc=null, cgain=null, rem=new Float32Array(0), outQ=[], outN=0;
    function sendPcm(i16){
      outQ.push(i16); outN+=i16.length;
      if(outN<1600) return;   /* 0.1초마다 */
      var all=new Int16Array(outN), p=0; outQ.forEach(function(a){ all.set(a,p); p+=a.length; }); outQ=[]; outN=0;
      wsSend({realtimeInput:{audio:{data:b64(new Uint8Array(all.buffer)),mimeType:"audio/pcm;rate=16000"}}});
    }
    function feed(f32){
      if(!ready) return;
      var rate=cctx.sampleRate, r=rate/16000, buf=new Float32Array(rem.length+f32.length); buf.set(rem,0); buf.set(f32,rem.length);
      var n=Math.floor(buf.length/r); if(n<1){ rem=buf; return; }
      var out=new Int16Array(n), ri=Math.round(r);
      for(var k=0;k<n;k++){
        var v;
        if(Math.abs(r-ri)<1e-6&&ri>1){ var a=k*ri, sum=0; for(var j=0;j<ri;j++) sum+=buf[a+j]; v=sum/ri; }   /* 48k→16k 등: 평균 내서 줄이기 */
        else { var x=k*r, i=x|0, fr=x-i, b=buf[i], c=(i+1<buf.length)?buf[i+1]:b; v=b+(c-b)*fr; }
        v=Math.max(-1,Math.min(1,v)); out[k]=v<0?v*32768:v*32767;
      }
      rem=buf.subarray(Math.min(buf.length,Math.round(n*r)));
      sendPcm(out);
    }
    function micStop(){ try{ if(cnode){ cnode.port&&(cnode.port.onmessage=null); cnode.onaudioprocess=null; cnode.disconnect(); } }catch(e){} try{ if(csrc) csrc.disconnect(); }catch(e){} try{ if(cgain) cgain.disconnect(); }catch(e){} try{ if(cctx) cctx.close(); }catch(e){} cctx=cnode=csrc=cgain=null; rem=new Float32Array(0); outQ=[]; outN=0; }
    function micStart(ms){
      micStop(); if(!ms||closed) return;
      /* v874 ⚡ 누른 순간부터 cf-sori-fast.js 가 모아 둔 마이크 소리가 있으면: 그 녹음 줄을 그대로 이어받아 모은 것부터 보낸다 (끊김 없음) */
      var pre=window.cfSoriPre; window.cfSoriPre=null;
      if(pre&&pre.ms===ms&&pre.node){ cctx=pre.ctx; csrc=pre.src; cgain=pre.gain; cnode=pre.node; var pq=pre.q; pre.q=[]; cnode.port.onmessage=function(e){ feed(e.data); }; pq.forEach(feed); return; }
      if(pre&&pre.close) pre.close();
      try{ cctx=new AC(); if(cctx.state==="suspended") cctx.resume(); csrc=cctx.createMediaStreamSource(ms); cgain=cctx.createGain(); cgain.gain.value=0; }catch(e){ note("⚠️ 마이크 연결 실패"); return; }
      var useSP=function(){ try{ cnode=cctx.createScriptProcessor(4096,1,1); cnode.onaudioprocess=function(e){ feed(new Float32Array(e.inputBuffer.getChannelData(0))); }; csrc.connect(cnode); cnode.connect(cgain); cgain.connect(cctx.destination); }catch(e){ note("⚠️ 마이크 연결 실패"); } };
      if(cctx.audioWorklet&&window.AudioWorkletNode){
        var code="class P extends AudioWorkletProcessor{process(i){var c=i[0]&&i[0][0];if(c)this.port.postMessage(c.slice(0));return true;}}registerProcessor('cf-gem-cap',P);";
        var url=URL.createObjectURL(new Blob([code],{type:"application/javascript"}));
        var c0=cctx;
        cctx.audioWorklet.addModule(url).then(function(){ if(cctx!==c0) return; cnode=new AudioWorkletNode(cctx,"cf-gem-cap"); cnode.port.onmessage=function(e){ feed(e.data); }; csrc.connect(cnode); cnode.connect(cgain); cgain.connect(cctx.destination); },function(){ if(cctx===c0) useSP(); });
      } else useSP();
    }
    /* ── 이벤트 바꾸기 ── */
    function startResp(){ if(!inResp){ inResp=true; aT=""; emit({type:"response.created"}); } }
    function endResp(){ if(inResp){ if(aT) emit({type:"response.output_audio_transcript.done",transcript:aT}); emit({type:"response.done"}); inResp=false; aT=""; } }
    function flushUser(){ if(uIn!==null){ var t=uIn.trim(); uIn=null; emit({type:"input_audio_buffer.speech_stopped"}); if(t) emit({type:"conversation.item.input_audio_transcription.completed",transcript:t}); } }
    function onMsg(m){
      if(m.setupComplete!==undefined&&!ready){
        clearTimeout(setT); ready=true;   /* 성공한 모양·주소는 다시 연결할 때도 그대로 */
        if(!swapping){ dc.readyState="open"; dc._ls.forEach(function(f){ try{ f(); }catch(e){} }); dc._ls=[]; if(!o.wg) micStart(o.mic); try{ o.onReady(); }catch(e){} }
        swapping=false; return;
      }
      if(m.sessionResumptionUpdate){ var su=m.sessionResumptionUpdate; if(su.resumable&&su.newHandle) handle=su.newHandle; }
      if(m.goAway){ reconnect(); return; }
      var sc=m.serverContent;
      if(sc){
        if(sc.inputTranscription&&sc.inputTranscription.text){ if(uIn===null){ uIn=""; emit({type:"input_audio_buffer.speech_started"}); } uIn+=sc.inputTranscription.text; }
        if(sc.modelTurn&&sc.modelTurn.parts){ sc.modelTurn.parts.forEach(function(p){ if(p.thought) return; if(p.inlineData&&p.inlineData.data){ flushUser(); startResp(); play(unb64(p.inlineData.data)); } }); }
        if(sc.outputTranscription&&sc.outputTranscription.text){ flushUser(); startResp(); if(!muted){ aT+=sc.outputTranscription.text; emit({type:"response.output_audio_transcript.delta",delta:sc.outputTranscription.text}); } }
        if(sc.interrupted){ if(flushPlay()) emit({type:"output_audio_buffer.cleared"}); endResp(); muted=false; }
        if(sc.turnComplete){ flushUser(); endResp(); muted=false; if(!srcs.length) idleCheck(); }
      }
      if(m.toolCall&&m.toolCall.functionCalls){
        flushUser(); startResp();
        m.toolCall.functionCalls.forEach(function(fc){ names[fc.id]=fc.name; emit({type:"response.function_call_arguments.done",name:fc.name,call_id:fc.id,arguments:JSON.stringify(fc.args||{})}); });
      }
    }
    function wsSend(obj){ try{ if(ws&&ws.readyState===1) ws.send(JSON.stringify(obj)); }catch(e){} }
    function open(tok){
      if(closed) return;
      var pair=tries[Math.min(ti,tries.length-1)]; cur=clone(vs[pair[0]]);
      if(handle) cur.sessionResumption={handle:handle};
      var w; try{ w=new WebSocket(WS[pair[1]]+encodeURIComponent(tok)); }catch(e){ fail("WebSocket 오류"); return; }
      w.binaryType="arraybuffer";
      var mine=false;
      w.onopen=function(){ if(closed){ try{ w.close(); }catch(e){} return; } var old=ws; ws=w; mine=true; ready=false; try{ w.send(JSON.stringify({setup:cur})); }catch(e){} if(old&&old!==w){ try{ old.onclose=null; old.close(); }catch(e){} } };
      w.onmessage=function(e){ var t=e.data, m=null; try{ if(typeof t!=="string") t=new TextDecoder().decode(new Uint8Array(t)); m=JSON.parse(t); }catch(x){} if(m) onMsg(m); };
      w.onclose=function(e){
        if(closed||w!==ws&&mine) return;
        lastWhy=(e&&e.reason?String(e.reason):"")+(e&&e.code?" ("+e.code+")":"");
        if(!ready&&!handle&&!swapping){ ti++; if(ti<tries.length){ note("🟦 Gemini 다시 시도 "+ti+" · "+(lastWhy||"연결 거절")); getTok(open); return; } fail("Gemini 연결 실패: "+(lastWhy||"알 수 없음")); return; }
        if(swapping&&!ready){ swapping=false; reconnect(); return; }   /* 다시 연결하다 실패 → 한 번 더 (최대 12번) */
        if(handle){ reconnect(); return; }
        closed=true; cleanup(); try{ o.onClose("연결이 끊겼어요"+(lastWhy?" · "+lastWhy:"")); }catch(x){}
      };
      clearTimeout(setT); setT=setTimeout(function(){ if(!ready&&!closed&&w===ws){ try{ w.close(4000,"setup timeout"); }catch(e){} } },12000);
    }
    function getTok(cb){ Promise.resolve().then(o.getToken).then(cb,function(e){ fail("Gemini 임시 키 실패: "+(e&&e.message||e)); }); }
    var recon=0;
    function reconnect(){ if(closed||swapping) return; if(++recon>12){ closed=true; cleanup(); try{ o.onClose("연결이 끊겼어요"); }catch(e){} return; } swapping=true; ready=false; getTok(function(tok){ open(tok); }); }
    function fail(msg){ if(closed) return; closed=true; cleanup(); try{ o.onFail(msg); }catch(e){} }
    function cleanup(){ clearTimeout(setT); micStop(); flushPlay(); try{ if(ws){ ws.onclose=null; ws.close(); } }catch(e){} ws=null; dc.readyState="closed"; try{ if(pctx) pctx.close(); }catch(e){} }
    /* ── 화면(landing) → 소리: 예전 OpenAI 보내기 모양을 Gemini 로 ── */
    dc.send=function(str){
      var ev=null; try{ ev=JSON.parse(str); }catch(e){ return; } if(!ev) return;
      var t=ev.type||"";
      if(t==="conversation.item.create"&&ev.item){
        var it=ev.item;
        if(it.type==="function_call_output"){ wsSend({toolResponse:{functionResponses:[{id:it.call_id,name:names[it.call_id]||"",response:toResp(it.output)}]}}); return; }
        if(it.type==="message"){ var tx=""; (it.content||[]).forEach(function(c){ if(c&&c.text) tx+=c.text; }); if(!tx) return; muted=false; if(it.role==="system") tx="[App note — not said by the user. Tell the user about it briefly.] "+tx; wsSend({realtimeInput:{text:tx}}); return; }
        return;
      }
      if(t==="response.cancel"){ muted=true; if(flushPlay()) emit({type:"output_audio_buffer.cleared"}); return; }
      if(t==="output_audio_buffer.clear"){ muted=true; if(flushPlay()) emit({type:"output_audio_buffer.cleared"}); return; }
      /* response.create · session.update 등: Gemini 는 도구 답·글을 받으면 스스로 이어서 말함 → 보낼 것 없음 */
    };
    dc.close=function(){ if(closed) return; closed=true; cleanup(); };
    dc.addEventListener=function(type,fn){ if(type!=="open"||typeof fn!=="function") return; if(dc.readyState==="open") fn(); else dc._ls.push(fn); };
    dc.setMic=function(ms,real){ o.mic=ms; if(real) o.wg=false; if(ready&&!o.wg) micStart(ms); };
    dc.engine="gemini";
    open(o.token);
    return dc;
  }
  window.cfSoriGem={ connect:connect, v:874 };
})();
