/* orbit-voice.js · Voice engine: pre-warm, deep male voice, word-synced greeting, bass hum
   Part of the ORBIT system for THE SPACE. No camera frames, audio or personal data are stored or sent anywhere. */
window.OrbitVoice=(function(){
  var C=OrbitCore, TEXT="Hello supreme, what are you looking for?";
  var PITCH=0.62, RATE=1.14;
  var synth=("speechSynthesis" in window)?window.speechSynthesis:null, voices=[], token=0, timers=[], speaking=false, audioCtx=null, hasAudio=false, curAudio=null, raf=0;
  function loadVoices(){ if(synth){try{voices=synth.getVoices()||[];}catch(e){voices=[];}} }
  loadVoices();
  if(synth){ if(synth.addEventListener){synth.addEventListener("voiceschanged",loadVoices);} else {synth.onvoiceschanged=loadVoices;} }
  /* optional pre-recorded greeting.mp3 */
  /* To use a recorded greeting: upload greeting.mp3 next to index.html and set GREETING_FILE = "greeting.mp3" */
  var GREETING_FILE=""; hasAudio=!!GREETING_FILE;
  /* pre-warm: first touch anywhere unlocks speech + audio on mobile browsers */
  function unlock(){ loadVoices(); ctx(); window.removeEventListener("pointerdown",unlock,true); window.removeEventListener("keydown",unlock,true); }
  window.addEventListener("pointerdown",unlock,true); window.addEventListener("keydown",unlock,true);
  function ctx(){ try{ if(!audioCtx){var AC=window.AudioContext||window.webkitAudioContext; if(AC)audioCtx=new AC();} if(audioCtx&&audioCtx.state==="suspended")audioCtx.resume(); }catch(e){} return audioCtx; }
  var PREFER=[/google uk english male/i,/microsoft george/i,/^daniel/i,/microsoft (mark|guy|ryan|david)/i,/en-gb-x-(rjs|gbb|gbd)/i,/en-us-x-(iol|iom|tpd)/i,/david|alex|aaron|fred|thomas|oliver|arthur|james|male/i];
  var FEMALE=/female|zira|samantha|susan|hazel|karen|victoria|fiona|moira|tessa|siri|jenny|aria|emma|sonia|libby|catherine|linda|google us english$/i;
  function voice(){
    if(!voices.length)loadVoices();
    var en=voices.filter(function(v){return /^en([_-]|$)/i.test(v.lang)&&!FEMALE.test(v.name);});
    for(var i=0;i<PREFER.length;i++){ var hit=en.filter(function(v){return PREFER[i].test(v.name);})[0]; if(hit)return hit; }
    return en[0]||voices.filter(function(v){return /^en/i.test(v.lang);})[0]||null;
  }
  /* cinematic 60-90Hz activation hum (Web Audio); silent if unsupported */
  function hum(){
    var a=ctx(); if(!a)return;
    try{
      var t=a.currentTime, g=a.createGain(), lp=a.createBiquadFilter(); lp.type="lowpass"; lp.frequency.value=240;
      g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(0.22,t+0.18); g.gain.exponentialRampToValueAtTime(0.0001,t+1.1);
      var o1=a.createOscillator(); o1.type="sine"; o1.frequency.setValueAtTime(58,t); o1.frequency.exponentialRampToValueAtTime(88,t+0.9);
      var o2=a.createOscillator(); o2.type="sawtooth"; o2.frequency.setValueAtTime(116,t); o2.frequency.exponentialRampToValueAtTime(176,t+0.9);
      var g2=a.createGain(); g2.gain.value=0.05;
      o1.connect(g); o2.connect(g2); g2.connect(g); g.connect(lp); lp.connect(a.destination);
      o1.start(t); o2.start(t); o1.stop(t+1.2); o2.stop(t+1.2);
    }catch(e){}
  }
  function clearT(){timers.forEach(clearTimeout);timers=[];if(raf){cancelAnimationFrame(raf);raf=0;}}
  function wrap(el,text){
    el.textContent=""; var spans=[];
    String(text).split(/(\s+)/).forEach(function(w){
      if(w==="")return;
      if(/^\s+$/.test(w)){el.appendChild(document.createTextNode(w));return;}
      var s=document.createElement("span"); s.className="ow"; s.textContent=w; el.appendChild(s); spans.push(s);
    });
    return spans;
  }
  function reveal(spans,i){ spans.forEach(function(s,k){ if(k<=i)s.classList.add("rev"); var on=(k===i); s.classList.toggle("active",on); s.classList.toggle("speech-word-active",on); }); }
  function finishSpans(spans){ spans.forEach(function(s){s.classList.add("rev","spoken");s.classList.remove("active","speech-word-active");}); }
  function schedule(spans,totalMs,my,fromIdx,emitFn){
    var total=0; spans.forEach(function(s){total+=s.textContent.length+2;}); var at=0;
    spans.forEach(function(s,i){
      if(i>=fromIdx)timers.push(setTimeout(function(){if(my===token)emitFn(i);},at));
      at+=totalMs*((s.textContent.length+2)/total);
    });
  }
  function setSpeaking(on,data){
    if(on===speaking)return; speaking=on;
    if(on){C.setState("speaking");C.emit("orbit:speak_start",data||{});} else {C.setState("idle");C.emit("orbit:speak_end",data||{});}
  }
  function stop(){
    var was=speaking; token++; clearT();
    if(synth){try{synth.cancel();}catch(e){}}
    if(curAudio){try{curAudio.pause();}catch(e){}curAudio=null;}
    if(was)setSpeaking(false,{cancelled:true});
  }
  /* greet(el, done): spoken welcome with frame-accurate word reveal */
  function greet(el,done){
    stop(); var my=token, spans=wrap(el,TEXT), finished=false, gotB=false;
    function wordEvt(i){ reveal(spans,i); C.emit("orbit:word_boundary",{index:i,word:spans[i].textContent,total:spans.length}); }
    function fin(){ if(finished||my!==token)return; finished=true; clearT(); finishSpans(spans); setSpeaking(false,{cancelled:false}); if(done)done(); }
    function viaTimer(){ var ms=TEXT.length*68/RATE; setSpeaking(true,{text:TEXT}); schedule(spans,ms,my,0,wordEvt); timers.push(setTimeout(fin,ms+450)); }
    function viaSynth(){
      if(!synth||typeof SpeechSynthesisUtterance==="undefined"){viaTimer();return;}
      var started=false, tries=0;
      function attempt(){
        if(my!==token||started||finished)return; var id=++tries;
        var u=new SpeechSynthesisUtterance(TEXT), v=voice();
        if(v)u.voice=v; u.lang=(v&&v.lang)||"en-US"; u.pitch=PITCH; u.rate=RATE; u.volume=1;
        u.onstart=function(){ if(my!==token||id!==tries)return; started=true; setSpeaking(true,{text:TEXT});
          timers.push(setTimeout(function(){ if(!gotB&&my===token)schedule(spans,TEXT.length*68/RATE,my,0,wordEvt); },180)); };
        u.onboundary=function(e){
          if(my!==token||id!==tries||(e.name&&e.name!=="word"))return; gotB=true;
          var acc=0,hit=spans.length-1; for(var i=0;i<spans.length;i++){acc+=spans[i].textContent.length+1; if(e.charIndex<acc){hit=i;break;}}
          wordEvt(hit);
        };
        u.onend=function(){ if(id===tries&&started)fin(); };
        u.onerror=function(){ if(my!==token||id!==tries)return; if(started)fin(); };
        try{ if(synth.speaking||synth.pending)synth.cancel(); if(synth.paused)synth.resume(); synth.speak(u); }catch(e){}
      }
      /* speak inside the tap itself (mobile browsers only allow it there); if voices are not loaded yet, wait a moment so the deep voice is picked */
      loadVoices();
      if(voices.length)attempt(); else timers.push(setTimeout(attempt,350));
      timers.push(setTimeout(function(){ if(!started&&my===token&&!finished){ try{synth.cancel();}catch(e){} attempt(); } },2600));
      timers.push(setTimeout(function(){ if(!started&&my===token&&!finished){ try{synth.cancel();}catch(e){} viaTimer(); } },5200));
      timers.push(setTimeout(fin,9000));
    }
    hum();
    if(hasAudio){
      try{
        var a=new Audio(GREETING_FILE); curAudio=a; a.preload="auto";
        a.onended=fin; a.onerror=function(){curAudio=null;if(my===token&&!finished)viaSynth();};
        var tick=function(){ if(my!==token||finished)return; var d=a.duration; if(d&&isFinite(d)){ var f=a.currentTime/d, tot=0, acc=0, hit=0; spans.forEach(function(s){tot+=s.textContent.length+1;}); for(var i=0;i<spans.length;i++){acc+=spans[i].textContent.length+1; hit=i; if(f*tot<acc)break;} wordEvt(hit);} raf=requestAnimationFrame(tick); };
        var pr=a.play();
        if(pr&&pr.then){ pr.then(function(){setSpeaking(true,{text:TEXT});raf=requestAnimationFrame(tick);}).catch(function(){curAudio=null;viaSynth();}); } else {setSpeaking(true,{text:TEXT});raf=requestAnimationFrame(tick);}
        timers.push(setTimeout(fin,9000)); return;
      }catch(e){}
    }
    viaSynth();
  }
  /* say(text, {onend}): speaks longer answers in chunks; emits the same events */
  function say(text,opts){
    opts=opts||{};
    if(!synth||typeof SpeechSynthesisUtterance==="undefined"){ if(opts.onend)opts.onend(false); return; }
    stop(); var my=token;
    var clean=String(text).replace(/```[\s\S]*?```/g," code example. ").replace(/\|[-\s:|]+\|/g," ").replace(/\|/g,", ").replace(/\[([^\]]+)\]\([^)]*\)/g,"$1").replace(/[#*`_>]/g,"").replace(/\s+/g," ").trim();
    var chunks=clean.match(/[^.!?;:]+[.!?;:]*\s*/g)||[clean], merged=[], cur="";
    chunks.forEach(function(c){ if((cur+c).length>170&&cur){merged.push(cur);cur=c;} else {cur+=c;} }); if(cur)merged.push(cur);
    var idx=0, v=voice(), wi=0;
    setSpeaking(true,{text:clean});
    function end(ok){ if(my!==token)return; setSpeaking(false,{cancelled:!ok}); if(opts.onend)opts.onend(ok); }
    function next(){
      if(my!==token)return; if(idx>=merged.length){end(true);return;}
      var part=merged[idx++], u=new SpeechSynthesisUtterance(part);
      if(v)u.voice=v; u.lang=(v&&v.lang)||"en-US"; u.pitch=opts.pitch||PITCH; u.rate=opts.rate||RATE; u.volume=1;
      u.onboundary=function(e){ if(my!==token||(e.name&&e.name!=="word"))return; wi++; C.emit("orbit:word_boundary",{index:wi,total:0}); };
      u.onend=next;
      u.onerror=function(e){ if(my!==token)return; if(e&&(e.error==="canceled"||e.error==="interrupted"))return; next(); };
      try{synth.speak(u);}catch(err){end(false);}
    }
    try{synth.resume();}catch(e){}
    timers.push(setTimeout(next,40));
  }
  return {TEXT:TEXT,greet:greet,say:say,stop:stop,voice:voice,hum:hum,supported:!!synth,isSpeaking:function(){return speaking;}};
})();

