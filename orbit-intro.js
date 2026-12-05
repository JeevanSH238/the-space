/* orbit-intro.js · Cinematic opening for THE SPACE (about 9 s).
   One continuous camera move: Earth at night -> push into the blue atmosphere -> break through the cloud layer at sunrise.
   Both photos are GPU-composited layers (transform + opacity only), so it stays smooth on phones.
   Soundtrack: a synthesised cool breeze (Web Audio, no audio files, no network, no storage).
   Starts by itself. Browsers only release sound after the visitor's first tap/key, so the breeze joins in silently at that moment. */
(function(){
  var root=document.getElementById('introFX'); if(!root)return;
  var body=document.body, E=document.getElementById('ixEarth'), C=document.getElementById('ixClouds');
  var RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  var nav=performance.getEntriesByType&&performance.getEntriesByType('navigation')[0];
  var END=9.2, TITLE=6.1, started=0, done=false, played=false, ac=null, master=null, evs=['pointerdown','pointerup','touchend','click','keydown'];
  function T(){return started?(performance.now()-started)/1000:0;}
  function finish(){
    if(done)return; done=true;
    evs.forEach(function(ev){window.removeEventListener(ev,unlock,true);});
    if(master&&ac){try{master.gain.cancelScheduledValues(ac.currentTime);master.gain.setTargetAtTime(.0001,ac.currentTime,.3);}catch(e){}}
    root.classList.add('out'); body.classList.remove('intro-lock');
    setTimeout(function(){if(root.parentNode)root.parentNode.removeChild(root);if(ac){try{ac.close();}catch(e){}}},1200);
  }
  setTimeout(finish,14000); /* failsafe */
  if(nav&&nav.type==='back_forward'){done=true;root.parentNode.removeChild(root);body.classList.remove('intro-lock');return;}
  if(RM){root.classList.add('rm','title');setTimeout(finish,2200);return;}
  function start(){
    if(started||done)return; started=performance.now(); root.classList.add('go');
    setTimeout(function(){root.classList.add('title');},TITLE*1000); setTimeout(finish,END*1000); sound();
  }
  function dec(i){return i&&i.decode?i.decode():new Promise(function(r){if(!i||i.complete)r();else i.onload=i.onerror=r;});}
  Promise.all([dec(E),dec(C)]).then(start,start); setTimeout(start,2500);

  /* ---------- cool-breeze soundtrack ---------- */
  var AC=window.AudioContext||window.webkitAudioContext;
  function pink(d){var a=0,b=0,c=0,e=0,f=0,g=0,h=0,w,i;for(i=0;i<d.length;i++){w=Math.random()*2-1;a=.99886*a+w*.0555179;b=.99332*b+w*.0750759;c=.969*c+w*.153852;e=.8665*e+w*.3104856;f=.55*f+w*.5329522;g=-.7616*g-w*.016898;d[i]=(a+b+c+e+f+g+h+w*.5362)*.11;h=w*.115926;}}
  function build(){
    var off=T(), now=ac.currentTime+.03, sr=ac.sampleRate, buf=ac.createBuffer(2,sr*6,sr);
    function at(s){return now+Math.max(.6,s-off);}
    pink(buf.getChannelData(0)); pink(buf.getChannelData(1));
    var n=ac.createBufferSource(); n.buffer=buf; n.loop=true;
    var comp=ac.createDynamicsCompressor(); master=ac.createGain(); master.gain.setValueAtTime(.0001,now);
    master.gain.linearRampToValueAtTime(.7,at(1.7)); master.gain.linearRampToValueAtTime(1,at(4.6)); master.gain.linearRampToValueAtTime(.55,at(7.6)); master.gain.linearRampToValueAtTime(.0001,at(END-.2));
    master.connect(comp); comp.connect(ac.destination);
    function lfo(f,depth,param){var o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.value=depth;o.connect(g);g.connect(param);o.start(now);o.stop(now+END+2);}
    function layer(type,freq,q,gain){var f=ac.createBiquadFilter(),g=ac.createGain();f.type=type;f.frequency.value=freq;f.Q.value=q;g.gain.value=gain;n.connect(f);f.connect(g);return {f:f,g:g};}
    var body_=layer('lowpass',650,.5,.5); lfo(.11,.22,body_.g.gain); lfo(.07,240,body_.f.frequency); body_.g.connect(master);
    var air=layer('bandpass',2300,.7,.15); lfo(.17,.09,air.g.gain); lfo(.05,500,air.f.frequency); air.g.connect(master);
    var wh=layer('bandpass',1250,18,.035); lfo(.13,.03,wh.g.gain); lfo(.09,230,wh.f.frequency);
    if(ac.createStereoPanner){var p=ac.createStereoPanner();lfo(.05,.4,p.pan);wh.g.connect(p);p.connect(master);}else wh.g.connect(master);
    n.start(now); n.stop(now+END+2);
  }
  function sound(){ if(played||done||!started||!ac||ac.state!=='running')return; played=true; try{build();}catch(e){} }
  function unlock(){ if(done||!ac)return; try{ac.resume().then(sound,function(){});}catch(e){} }
  if(AC){ try{ ac=new AC(); ac.onstatechange=sound; ac.resume().then(sound,function(){}); evs.forEach(function(ev){window.addEventListener(ev,unlock,{capture:true,passive:true});}); }catch(e){ac=null;} }
})();
