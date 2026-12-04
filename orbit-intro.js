/* Cinematic THE SPACE opening. Uses the two supplied photographs with a continuous, slow cross-dissolve. */
(function(){
  'use strict';
  var root=document.getElementById('introFX');
  if(!root)return;
  var body=document.body, reduced=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finished=false, started=performance.now(), raf=0, audio=null, master=null;
  function finish(){
    if(finished)return; finished=true; cancelAnimationFrame(raf);
    root.classList.add('out'); body.classList.remove('intro-lock');
    if(master&&audio){try{master.gain.setTargetAtTime(0.0001,audio.currentTime,.22);}catch(e){}}
    setTimeout(function(){if(root.parentNode)root.parentNode.removeChild(root);if(audio){try{audio.close();}catch(e){}}},1000);
  }
  function breeze(){
    var AC=window.AudioContext||window.webkitAudioContext;
    if(!AC||finished||audio)return;
    try{
      audio=new AC(); master=audio.createGain(); master.gain.value=.0001;
      var filter=audio.createBiquadFilter(); filter.type='lowpass'; filter.frequency.value=780; filter.Q.value=.45;
      var high=audio.createBiquadFilter(); high.type='highpass'; high.frequency.value=90;
      var comp=audio.createDynamicsCompressor(); comp.threshold.value=-30; comp.ratio.value=3;
      var buffer=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate), data=buffer.getChannelData(0);
      for(var i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*.55;
      var noise=audio.createBufferSource(); noise.buffer=buffer; noise.loop=true;
      var swell=audio.createGain(); swell.gain.setValueAtTime(.0001,audio.currentTime);
      swell.gain.linearRampToValueAtTime(.16,audio.currentTime+1.1);
      swell.gain.setTargetAtTime(.075,audio.currentTime+2.2,1.2);
      swell.gain.setTargetAtTime(.0001,audio.currentTime+6.0,.5);
      var lfo=audio.createOscillator(), lfoGain=audio.createGain(); lfo.frequency.value=.13; lfoGain.gain.value=210;
      lfo.connect(lfoGain); lfoGain.connect(filter.frequency);
      noise.connect(high); high.connect(filter); filter.connect(swell); swell.connect(comp); comp.connect(master); master.connect(audio.destination);
      master.gain.setTargetAtTime(.22,audio.currentTime,.35); noise.start(); lfo.start();
      audio.resume().catch(function(){});
    }catch(e){audio=null;}
  }
  /* Attempt automatic playback. Browsers may block sound until a user gesture; the visual intro remains complete and silent in that case. */
  breeze();
  function tick(now){
    if(finished)return;
    var elapsed=(now-started)/1000;
    if(elapsed>6.8){root.classList.add('title');}
    if(elapsed>8.2){finish();return;}
    raf=requestAnimationFrame(tick);
  }
  if(reduced){root.classList.add('title');setTimeout(finish,1300);}
  else raf=requestAnimationFrame(tick);
  window.addEventListener('pagehide',function(){if(audio){try{audio.close();}catch(e){}}},{once:true});
})();
