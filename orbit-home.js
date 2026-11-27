/* orbit-home.js · homepage wiring: wake pipeline, voice commands, gestures, resource search. Uses OrbitCore events only. */
(function(){
  var C=OrbitCore, V=OrbitVoice, $=function(i){return document.getElementById(i);};
  var overlay=$('orbit-voice-transition'), line=$('orbit-transition-text'), going=false, toastT;
  /* ---- cores ---- */
  var cores=[];
  ['heroCore','stageCore','overlayCore'].forEach(function(id){var c=$(id); if(c)cores.push(new NeuralCore(c));});
  /* ---- toast ---- */
  C.on('orbit:toast',function(m){var t=$('orbitToast');if(!t)return;t.textContent=m;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(function(){t.classList.remove('show');},3200);});
  function toast(m){C.emit('orbit:toast',m);}
  /* ---- WAKE (single pipeline for click, voice, gesture) ---- */
  var DEST='ORBIT.html';
  function resetWake(){going=false;if(overlay)overlay.classList.remove('active','speaking','leaving');C.setState('idle');}
  C.on('orbit:wake',function(d){
    if(going)return; going=true; var dest=DEST;
    C.setState('waking'); overlay.classList.add('active','speaking');
    V.greet(line,function(){
      overlay.classList.add('leaving'); setTimeout(function(){window.location.href=dest;},380);
    });
  });
  document.querySelectorAll('a[href*="ORBIT.html"]').forEach(function(link){
    link.addEventListener('click',function(e){
      if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button>0)return;
      e.preventDefault(); C.emit('orbit:wake',{source:'click',dest:link.href});
    });
  });
  ['heroCoreBtn','stageCoreBtn'].forEach(function(id){var b=$(id);if(b)b.addEventListener('click',function(){C.emit('orbit:wake',{source:'core'});});});
  window.addEventListener('pageshow',function(){resetWake();V.stop();if(line)line.textContent=V.TEXT;});
  /* ---- NAVIGATE: sections + resource search ---- */
  var SECTIONS={academics:'academics',academic:'academics','video learning':'learn-beyond',videos:'learn-beyond',learning:'learn-beyond',learn:'learn-beyond',projects:'projects',project:'projects',industry:'industry',opportunities:'opportunities',opportunity:'opportunities',careers:'careers',career:'careers',events:'events',event:'events',about:'about',home:'home',top:'home',orbit:'orbit-intro'};
  C.on('orbit:navigate',function(d){
    if(!d)return;
    if(d.section){var el=$(SECTIONS[d.section]||d.section); if(el)el.scrollIntoView({behavior:'smooth',block:'start'});}
    else if(d.query){
      var inp=$('globalResourceSearch'); if(!inp)return;
      inp.value=String(d.query).slice(0,80); inp.dispatchEvent(new Event('input',{bubbles:true}));
      var res=$('globalSearchResults')||inp; setTimeout(function(){res.scrollIntoView({behavior:'smooth',block:'center'});},120);
      toast('Showing resources for "'+inp.value+'"');
    }
  });
  function sectionIds(){return Array.prototype.map.call(document.querySelectorAll('section[id]'),function(s){return s.id;});}
  function stepSection(dir){
    var ids=sectionIds(), cur=0, vh=window.innerHeight;
    ids.forEach(function(id,i){var r=$(id).getBoundingClientRect(); if(r.top<=vh*.4)cur=i;});
    var n=Math.max(0,Math.min(ids.length-1,cur+dir)); $(ids[n]).scrollIntoView({behavior:'smooth',block:'start'});
  }
  /* ---- GESTURES ---- */
  C.on('orbit:gesture',function(g){
    if(g.type==='palm_hold'){C.emit('orbit:wake',{source:'gesture'});}
    else if(g.type==='fist'){V.stop(); if(going)resetWake(); toast('Orbit muted');}
    else if(g.type==='swipe'){
      if(g.dir==='up')window.scrollBy({top:window.innerHeight*.8,behavior:'smooth'});
      else if(g.dir==='down')window.scrollBy({top:-window.innerHeight*.8,behavior:'smooth'});
      else stepSection(g.dir==='left'?1:-1);
    }
  });
  /* ---- HUD toggles ---- */
  function hudSet(id,on,label){var b=$(id);if(!b)return;b.setAttribute('aria-pressed',on?'true':'false');b.querySelector('span').textContent=label;}
  var hv=$('hudVision'); if(hv)hv.addEventListener('click',function(){OrbitVision.toggle();});
  C.on('orbit:vision_state',function(s){hudSet('hudVision',s.on||s.loading,'Neural Vision: '+(s.loading?'LOADING':(s.on?'ON':'OFF')));});
  /* ---- CONTINUOUS VOICE (wake word + commands). Pauses while ORBIT speaks ---- */
  var SR=window.SpeechRecognition||window.webkitSpeechRecognition, rec=null, voiceOn=false;
  function stopRec(){if(rec){try{rec.onend=null;rec.abort();}catch(e){}rec=null;}}
  function listen(){
    if(!voiceOn||going||V.isSpeaking()||rec)return;
    var r=new SR(); rec=r; r.lang=navigator.language||'en-US'; r.continuous=true; r.interimResults=false;
    r.onresult=function(e){for(var i=e.resultIndex;i<e.results.length;i++){if(e.results[i].isFinal)handleSpeech(e.results[i][0].transcript);}};
    r.onerror=function(e){var c=e&&e.error; if(c==='not-allowed'||c==='service-not-allowed'){stopVoice();toast('Microphone permission is blocked. Allow it in your browser settings.');}else if(c==='audio-capture'){stopVoice();toast('No microphone was found.');}};
    r.onend=function(){rec=null; if(voiceOn)setTimeout(listen,300);};
    try{r.start();}catch(err){rec=null;setTimeout(listen,700);}
  }
  function startVoice(){
    if(!SR){toast('Voice input is not supported in this browser. Try Chrome or Safari.');return;}
    voiceOn=true; hudSet('hudVoice',true,'Neural Voice: ON'); C.setState('listening'); toast('Say "ORBIT" to wake, "open projects" or "search java".'); listen();
  }
  function stopVoice(){voiceOn=false;stopRec();hudSet('hudVoice',false,'Neural Voice: OFF'); if(!V.isSpeaking())C.setState('idle');}
  var hvo=$('hudVoice'); if(hvo)hvo.addEventListener('click',function(){if(voiceOn)stopVoice();else startVoice();});
  C.on('orbit:speak_start',stopRec); C.on('orbit:speak_end',function(){if(voiceOn){C.setState('listening');setTimeout(listen,300);}});
  function handleSpeech(raw){
    var t=String(raw).toLowerCase().replace(/[.,!?]/g,' ').replace(/\s+/g,' ').trim(); if(!t)return;
    if(/\borbit\b/.test(t)){C.emit('orbit:wake',{source:'voice'});return;}
    var m=t.match(/^(?:go to|open|take me to|show me|scroll to)\s+(?:the\s+)?(.+?)(?:\s+(?:section|page))?$/);
    if(m&&SECTIONS[m[1]]){C.emit('orbit:navigate',{section:m[1]});return;}
    m=t.match(/^(?:search for|search|find|look for|show me|show)\s+(.+)$/);
    if(m){C.emit('orbit:navigate',{query:m[1]});return;}
    toast('Try: "open projects", "search java" or say "ORBIT".');
  }
  window.addEventListener('pagehide',function(){stopVoice();});
  document.addEventListener('visibilitychange',function(){if(document.hidden)stopVoice();});
  /* ---- ?search= from ORBIT answers ---- */
  try{var sp=new URLSearchParams(location.search).get('search'); if(sp){setTimeout(function(){C.emit('orbit:navigate',{query:sp});},700);}}catch(e){}
  /* ---- scroll reveal ---- */
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(en){en.forEach(function(x){if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target);}});},{threshold:.15});
    document.querySelectorAll('.ox-reveal').forEach(function(el){io.observe(el);});
  } else document.querySelectorAll('.ox-reveal').forEach(function(el){el.classList.add('in');});
})();
