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
  /* ---- QUIET CONTINUOUS VOICE ----
     One long listening session instead of rapid restarts. The phone's own recogniser plays its start tone each time a session
     opens, so restarts back off and Neural Voice pauses itself after a few silent sessions. */
  var SR=window.SpeechRecognition||window.webkitSpeechRecognition, rec=null, voiceOn=false, idleRuns=0, startedAt=0, heardAt=0, retryT=0;
  var HELP='Say: "open projects", "show beginner projects", "open NVIDIA", "search java", "scroll down", "go home", "stop".';
  function stopRec(){clearTimeout(retryT);if(rec){try{rec.onend=null;rec.onerror=null;rec.onresult=null;rec.abort();}catch(e){}rec=null;}}
  function listen(){
    if(!voiceOn||going||V.isSpeaking()||rec)return;
    var r=new SR(); rec=r; r.lang=navigator.language||'en-US'; r.continuous=true; r.interimResults=false; r.maxAlternatives=1; startedAt=Date.now();
    r.onresult=function(e){for(var i=e.resultIndex;i<e.results.length;i++){if(e.results[i].isFinal){heardAt=Date.now();idleRuns=0;handleSpeech(e.results[i][0].transcript);}}};
    r.onerror=function(e){var c=e&&e.error; if(c==='not-allowed'||c==='service-not-allowed'){stopVoice();toast('Microphone permission is blocked. Allow it in your browser settings.');}else if(c==='audio-capture'){stopVoice();toast('No microphone was found.');}};
    r.onend=function(){
      rec=null; if(!voiceOn)return;
      var heard=heardAt>=startedAt; if(!heard)idleRuns++;
      if(idleRuns>=4){stopVoice();toast('Neural Voice paused to stay quiet. Tap it to resume.');return;}
      retryT=setTimeout(listen,heard?500:Math.min(8000,1500*Math.pow(2,idleRuns)));
    };
    try{r.start();}catch(err){rec=null;retryT=setTimeout(listen,2000);}
  }
  function startVoice(){
    if(!SR){toast('Voice input is not supported in this browser. Try Chrome or Safari.');return;}
    voiceOn=true; idleRuns=0; hudSet('hudVoice',true,'Neural Voice: ON'); C.setState('listening'); toast(HELP); listen();
  }
  function stopVoice(){voiceOn=false;stopRec();hudSet('hudVoice',false,'Neural Voice: OFF'); if(!V.isSpeaking())C.setState('idle');}
  var hvo=$('hudVoice'); if(hvo)hvo.addEventListener('click',function(){if(voiceOn)stopVoice();else startVoice();});
  C.on('orbit:speak_start',stopRec); C.on('orbit:speak_end',function(){if(voiceOn){C.setState('listening');retryT=setTimeout(listen,400);}});

  /* ---- COMMAND ENGINE: understands every section, card, filter and branch on the page ---- */
  var ALIAS={'learn-beyond':['video learning','videos','video','learn beyond','lectures','video lectures'],academics:['academics','academic','academic resources','syllabus','question papers'],projects:['projects','project','project ideas','project library'],industry:['industry','industry learning','companies','top mnc companies','mnc companies','mnc'],opportunities:['opportunities','job opportunities','jobs','internships','internship'],careers:['careers','career','career development','skills'],events:['events','event','announcements','campus events'],about:['about','about us','founder','transparency'],'resource-safety':['safety','resource safety','safe resources'],home:['home','top','start','beginning','main page'],'orbit-intro':['orbit section','guide']};
  var FILLER=/\b(please|hey|could you|can you|would you|the|a|an|me|my|to|for|about|section|page|tab|resources?|links?|on|of)\b/g, ents=null;
  function norm(s){return String(s).toLowerCase().replace(/[^a-z0-9+&# ]/g,' ').replace(/\s+/g,' ').trim();}
  function entries(){
    if(ents&&ents.length)return ents; ents=[];
    document.querySelectorAll('main article.card, main a.quick-link').forEach(function(el){
      if(el.closest('#globalSearchResults'))return;
      var h=el.querySelector('h3,h2,strong'), tag=el.querySelector('.tag'), a=el.querySelector('a[href^="https://"]'), btn=el.querySelector('.branch-choice');
      var title=norm(h?h.textContent:el.textContent).slice(0,120);
      ents.push({el:el,title:title,all:norm(title+' '+(tag?tag.textContent:'')+' '+(btn?(btn.dataset.name||'')+' '+(btn.dataset.code||''):'')),href:a?a.href:'',btn:btn,quick:el.matches('a.quick-link')});
    });
    return ents;
  }
  function hit(el){try{el.scrollIntoView({behavior:'smooth',block:'center'});}catch(e){} el.classList.add('voice-hit'); setTimeout(function(){el.classList.remove('voice-hit');},2800);}
  function sectionFor(p){
    var best=null,len=0;
    Object.keys(ALIAS).forEach(function(id){ALIAS[id].forEach(function(al){if((p===al||(' '+p+' ').indexOf(' '+al+' ')>-1)&&al.length>len){best=id;len=al.length;}});});
    return best;
  }
  function cardFor(p){
    var qt=p.split(' ').filter(function(w){return w.length>1;}); if(!qt.length)return null;
    var best=null,bs=0;
    entries().forEach(function(e){
      var n=0; qt.forEach(function(w){if((' '+e.all+' ').indexOf(w)>-1)n++;}); var s=n/qt.length;
      if(e.title===p)s+=1; if(s>bs||(s===bs&&best&&e.title.length<best.title.length)){bs=s;best=e;}
    });
    return bs>=0.6?best:null;
  }
  function pressLevel(l){var b=document.querySelector('.level-btn[data-level="'+l+'"]'); if(!b)return false; C.emit('orbit:navigate',{section:'projects'}); b.click(); toast('Showing '+(l==='all'?'all':l)+' projects.'); return true;}
  function handleSpeech(raw){
    var t=norm(raw); if(!t||going)return;
    if(/\borbit\b/.test(t)){C.emit('orbit:wake',{source:'voice'});return;}
    if(/^(stop|stop listening|mute|be quiet|quiet|turn off voice|voice off)$/.test(t)){stopVoice();toast('Neural Voice off.');return;}
    if(/^(help|commands|what can i say)$/.test(t)){toast(HELP);return;}
    if(/\b(scroll )?(down|next section)\b/.test(t)&&t.split(' ').length<4){window.scrollBy({top:window.innerHeight*.8,behavior:'smooth'});return;}
    if(/\b(scroll )?(up|previous section|back)\b/.test(t)&&t.split(' ').length<4){window.scrollBy({top:-window.innerHeight*.8,behavior:'smooth'});return;}
    if(/^(clear|reset) (the )?search$/.test(t)){var cl=$('globalSearchClear');if(cl)cl.click();return;}
    var lv=t.match(/\b(beginner|intermediate|advanced)\b/); if(lv&&/\bprojects?\b/.test(t)&&pressLevel(lv[1]))return;
    if(/\ball projects\b/.test(t)&&pressLevel('all'))return;
    var s=t.match(/^(?:search for|search|find|look for|look up)\s+(.+)$/); if(s){C.emit('orbit:navigate',{query:s[1]});return;}
    var verb=(t.match(/^(open|go to|take me to|show me|show|scroll to|visit|launch|go|read|view)\b/)||[])[1]||'';
    var p=norm(t.replace(/^(open|go to|take me to|show me|show|scroll to|visit|launch|go|read|view)\s+/,'').replace(FILLER,' '));
    if(!p){toast(HELP);return;}
    var id=sectionFor(p); if(id&&p.split(' ').length<=4){C.emit('orbit:navigate',{section:id});return;}
    var c=cardFor(p);
    if(c){
      if(c.btn){c.btn.click();toast('Opened '+(c.btn.dataset.name||'branch')+'.');return;}
      if(c.quick){var m=(c.el.getAttribute('href')||'').slice(1); if(m)C.emit('orbit:navigate',{section:m}); return;}
      hit(c.el);
      if(/^(open|launch|visit|go to|take me to)$/.test(verb)&&/^https:\/\//.test(c.href)){
        var w=null; try{w=window.open(c.href,'_blank','noopener,noreferrer');}catch(e){}
        toast(w?'Opening '+c.title+'…':'Highlighted. Tap its link to open it (your browser blocks automatic pop-ups).');
      } else toast('Found: '+c.title);
      return;
    }
    C.emit('orbit:navigate',{query:p}); /* anything else becomes a search of every resource on the site */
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
