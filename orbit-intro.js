/* orbit-intro.js · Cinematic opening for THE SPACE (about 8.5 s). Procedural canvas scenes inspired by the three reference images
   (luminous arc + astronaut, ringed gas giant, black-hole vortex) and a synthesised soundtrack (Web Audio). No media files, no network, no storage. */
(function(){
  var root=document.getElementById('introFX'); if(!root)return;
  var body=document.body, cv=document.getElementById('introCanvas'), ctx=cv&&cv.getContext&&cv.getContext('2d');
  var RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  var nav=performance.getEntriesByType&&performance.getEntriesByType('navigation')[0];
  var END=8.9, t0=0, raf=0, done=false, W=1, H=1, dpr=Math.min(window.devicePixelRatio||1,1.5), ac=null, master=null, played=false, i;
  function finish(){
    if(done)return; done=true; cancelAnimationFrame(raf);
    if(master&&ac){try{master.gain.cancelScheduledValues(ac.currentTime);master.gain.setTargetAtTime(.0001,ac.currentTime,.25);}catch(e){}}
    root.classList.add('out'); body.classList.remove('intro-lock'); setTimeout(function(){if(root.parentNode)root.parentNode.removeChild(root);if(ac){try{ac.close();}catch(e){}}},1100);
  }
  if(!ctx||(nav&&nav.type==='back_forward')){root.parentNode.removeChild(root);body.classList.remove('intro-lock');return;}
  if(RM){root.classList.add('title');setTimeout(finish,1500);return;}
  var R=Math.random, TAU=6.2832, PI=Math.PI;
  function sm(x){return x<=0?0:x>=1?1:x*x*(3-2*x);}
  var S=[],A1=[],LN=[],RK=[],SP=[]; 
  for(i=0;i<300;i++)S.push([R(),R(),R(),R()]);
  for(i=0;i<110;i++)A1.push({k:.9+R()*.2,a:.12+R()*.5,w:.4+R()*1.8,e:.4+R()*.6});
  for(i=0;i<130;i++)LN.push({u:R()*2.6-1.3,s:R()});
  for(i=0;i<40;i++)RK.push({u:R()*2.2-1.1,z:R(),r:2+R()*7});
  for(i=0;i<380;i++)SP.push({a:R()*TAU,r:R(),w:R(),s:.3+R()*.7});
  function size(){W=window.innerWidth;H=window.innerHeight;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);}
  size(); window.addEventListener('resize',size,{passive:true});
  function stars(t,a,hmax){for(var k=0;k<S.length;k++){var s=S[k];ctx.fillStyle='rgba(255,250,240,'+(a*(.25+.6*s[2])*(.7+.3*Math.sin(t*2+s[3]*30)))+')';ctx.fillRect(s[0]*W,s[1]*hmax,s[2]>.8?1.8:1,s[2]>.8?1.8:1);}}
  function ball(x,y,r,c){var g=ctx.createRadialGradient(x-r*.4,y-r*.4,r*.1,x,y,r);g.addColorStop(0,c);g.addColorStop(1,'#060606');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();}
  function rr(x,y,w,h,r){ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h);ctx.fill();}
  function astro(x,y,h){var u=h/10;ctx.fillStyle='#bdbdc2';rr(x-2.9*u,y-7.4*u,1.6*u,4.6*u,.7*u);ctx.fillStyle='#d6d6d9';rr(x-1.7*u,y-3.8*u,1.5*u,3.8*u,.6*u);rr(x+.2*u,y-3.8*u,1.5*u,3.8*u,.6*u);rr(x-2.2*u,y-7.4*u,4.4*u,4.2*u,1.2*u);rr(x-3.2*u,y-7.1*u,1.1*u,3.4*u,.55*u);rr(x+2.1*u,y-7.1*u,1.1*u,3.4*u,.55*u);ctx.fillStyle='#ececee';ctx.beginPath();ctx.arc(x,y-8.5*u,1.7*u,0,TAU);ctx.fill();ctx.fillStyle='rgba(40,40,46,.55)';ctx.beginPath();ctx.ellipse(x,y-8.5*u,1.05*u,.8*u,0,0,TAU);ctx.fill();}
  /* Scene 1 (image 1): glowing arc portal, planets, astronaut on a mirror plain */
  function act1(t,a){
    var p=sm(t/1.9), z=1+.05*t, cx=W*.84, cy=H*.52, rx=W*.52, ry=H*.43, g, k;
    ctx.save(); ctx.globalAlpha=a; ctx.translate(W/2,H/2); ctx.scale(z,z); ctx.translate(-W/2,-H/2);
    g=ctx.createLinearGradient(0,0,0,H); g.addColorStop(0,'#050507'); g.addColorStop(.62,'#15130f'); g.addColorStop(1,'#060608'); ctx.fillStyle=g; ctx.fillRect(-W,-H,W*3,H*3);
    stars(t,1,H*.8); ball(W*.17,H*.61,W*.04,'#8d8a85'); ball(-W*.02,H*.33,W*.09,'#6d6a66'); ball(W*.62,H*.36,W*.012,'#aaa'); ball(W*.2,H*.12,W*.01,'#777');
    ctx.globalCompositeOperation='lighter'; ctx.lineCap='round';
    A1.forEach(function(s){var h=PI*.38*p*s.e; if(h<.01)return; ctx.strokeStyle='rgba(255,238,208,'+s.a+')'; ctx.lineWidth=s.w; ctx.beginPath(); ctx.ellipse(cx,cy,rx*s.k,ry*s.k,0,PI-h,PI+h); ctx.stroke();});
    g=ctx.createRadialGradient(cx-rx,cy,0,cx-rx,cy,W*.2); g.addColorStop(0,'rgba(255,240,215,'+(.7*p)+')'); g.addColorStop(1,'rgba(255,240,215,0)'); ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
    ctx.globalCompositeOperation='source-over';
    g=ctx.createLinearGradient(0,H*.86,0,H); g.addColorStop(0,'rgba(90,86,80,.45)'); g.addColorStop(1,'#030303'); ctx.fillStyle=g; ctx.fillRect(-W,H*.86,W*3,H);
    ctx.save(); ctx.globalAlpha=a*.25; ctx.translate(0,2*H*.895); ctx.scale(1,-1); astro(W*.49,H*.895,H*.1); ctx.restore();
    astro(W*.49,H*.895,H*.1); ctx.restore();
  }
  /* Scene 2 (image 2): flight over streaming rings toward a banded gas giant */
  function act2(t,a){
    var q=t-2, vx=W*.58, vy=H*.4, pr=W*.62, px=W*(1-.03*q/2.4)+pr*.0, py=H*.3, g, i2, cols=['#e6d3ad','#c9a574','#a47e52','#efe3c6','#8f6e47','#d8bd8e'];
    ctx.save(); ctx.globalAlpha=a; ctx.fillStyle='#030304'; ctx.fillRect(0,0,W,H);
    g=ctx.createLinearGradient(W*.1,0,W*.7,H*.45); g.addColorStop(0,'rgba(200,180,150,0)'); g.addColorStop(.5,'rgba(200,180,150,.2)'); g.addColorStop(1,'rgba(200,180,150,0)'); ctx.fillStyle=g; ctx.fillRect(0,0,W,vy);
    stars(t,1,vy);
    ctx.save(); ctx.beginPath(); ctx.arc(px+pr*.3,py,pr,0,TAU); ctx.clip();
    for(i2=0;i2<18;i2++){ctx.fillStyle=cols[i2%cols.length];ctx.fillRect(px-pr,py-pr+i2*(2*pr/18),pr*2.4,2*pr/18+1);}
    g=ctx.createRadialGradient(px-pr*.55,py+pr*.1,pr*.15,px+pr*.3,py,pr*1.1); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(.55,'rgba(0,0,0,.6)'); g.addColorStop(1,'rgba(0,0,0,.97)'); ctx.fillStyle=g; ctx.fillRect(0,0,W,H); ctx.restore();
    ball(W*.88,H*.4,W*.05,'#2a2723');
    g=ctx.createRadialGradient(W*.08,H*.32,0,W*.08,H*.32,W*.26); g.addColorStop(0,'rgba(255,238,205,.95)'); g.addColorStop(.1,'rgba(255,222,175,.4)'); g.addColorStop(1,'rgba(255,222,175,0)'); ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
    ctx.lineCap='round';
    LN.forEach(function(s){var z0=(q*.4*(.5+s.s)+s.s*5)%1,z1=Math.min(1,z0+.1+.3*z0); ctx.strokeStyle='rgba(214,192,154,'+(.1+.55*z0)+')'; ctx.lineWidth=.5+2.6*z0; ctx.beginPath(); ctx.moveTo(vx+s.u*W*1.5*z0*z0,vy+(H*1.08-vy)*z0*z0); ctx.lineTo(vx+s.u*W*1.5*z1*z1,vy+(H*1.08-vy)*z1*z1); ctx.stroke();});
    RK.forEach(function(s){var z=(s.z+q*.22)%1; ctx.fillStyle='rgba(128,114,96,'+(.3+.6*z)+')'; ctx.beginPath(); ctx.ellipse(vx+s.u*W*1.5*z*z,vy+(H*1.08-vy)*z*z,s.r*z*1.6,s.r*z,0,0,TAU); ctx.fill();});
    ctx.restore();
  }
  /* Scene 3 (image 3): plunge into the black-hole vortex */
  function act3(t,a){
    var q=Math.max(0,t-4.2), cx=W*.44, cy=H*.46, m=Math.min(W,H), zz=1+sm(q/2.2)*3.4, g;
    ctx.save(); ctx.globalAlpha=a; ctx.fillStyle='#030307'; ctx.fillRect(0,0,W,H);
    ctx.translate(cx,cy); ctx.scale(zz,zz); ctx.translate(-cx,-cy);
    g=ctx.createRadialGradient(cx+m*.3,cy-m*.4,0,cx+m*.3,cy-m*.4,m*.8); g.addColorStop(0,'rgba(215,195,170,.28)'); g.addColorStop(1,'rgba(215,195,170,0)'); ctx.fillStyle=g; ctx.fillRect(-W,-H,W*3,H*3);
    ctx.lineCap='round'; ctx.lineWidth=1.3;
    SP.forEach(function(s){var rr=((s.r-q*.16*s.s)%1+1)%1, rad=m*(.14+rr*.95), an=s.a+rr*5.2+q*.8*(1.2-rr), al=(.15+.6*(1-rr))*s.w;
      ctx.strokeStyle=s.w>.8?'rgba(255,248,235,'+al+')':(s.w>.4?'rgba(205,190,170,'+al+')':'rgba(140,150,175,'+al+')');
      ctx.beginPath(); ctx.ellipse(cx,cy,rad*1.05,rad*.9,0,an,an+.05+.22*(1-rr)); ctx.stroke();});
    g=ctx.createRadialGradient(cx,cy,m*.05,cx,cy,m*.2); g.addColorStop(0,'#000'); g.addColorStop(.8,'#000'); g.addColorStop(1,'rgba(0,0,0,0)'); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(cx,cy,m*.2,0,TAU); ctx.fill();
    ctx.strokeStyle='rgba(255,245,230,.25)'; ctx.lineWidth=9; ctx.beginPath(); ctx.ellipse(cx,cy,m*.17,m*.155,-.3,PI*.1,PI*1.5); ctx.stroke();
    ctx.strokeStyle='rgba(255,255,255,.9)'; ctx.lineWidth=2; ctx.stroke(); ctx.restore();
  }
  function frame(ts){
    if(done)return; raf=requestAnimationFrame(frame); if(!t0)t0=ts; var t=(ts-t0)/1000;
    ctx.setTransform(dpr,0,0,dpr,0,0); ctx.fillStyle='#000'; ctx.fillRect(0,0,W,H);
    var a1=1-sm((t-2)/.7), a2=sm((t-2)/.7)*(1-sm((t-4.2)/.7)), a3=sm((t-4.2)/.7)*(1-sm((t-6.4)/.5));
    if(a1>.01)act1(t,a1); if(a2>.01)act2(t,a2); if(a3>.01)act3(t,a3);
    var f=sm((t-6)/.45)*(1-sm((t-6.45)/.7)); if(f>.01){ctx.fillStyle='rgba(255,252,244,'+f+')';ctx.fillRect(0,0,W,H);}
    var fi=1-sm(t/.9); if(fi>.01){ctx.fillStyle='rgba(0,0,0,'+fi+')';ctx.fillRect(0,0,W,H);}
    if(t>6.6)root.classList.add('title'); if(t>END)finish();
  }
  /* ---- soundtrack: jet take-off swell, eerie voices, arrival boom. Synthesised; starts once the browser allows audio ---- */
  var AC=window.AudioContext||window.webkitAudioContext, hint=root.querySelector('.intro-sound');
  function build(){
    var t=ac.currentTime+.05, k, buf, d, dl, fb, wet, comp;
    master=ac.createGain(); master.gain.setValueAtTime(.0001,t); master.gain.exponentialRampToValueAtTime(.55,t+.7);
    comp=ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination);
    dl=ac.createDelay(1); dl.delayTime.value=.34; fb=ac.createGain(); fb.gain.value=.36; wet=ac.createGain(); wet.gain.value=.3; dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(master);
    function out(n){n.connect(master);n.connect(dl);}
    buf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate); d=buf.getChannelData(0); for(k=0;k<d.length;k++)d[k]=Math.random()*2-1;
    var n=ac.createBufferSource(); n.buffer=buf; n.loop=true;
    var bp=ac.createBiquadFilter(); bp.type='bandpass'; bp.Q.value=.9; bp.frequency.setValueAtTime(180,t); bp.frequency.exponentialRampToValueAtTime(2400,t+5.6); bp.frequency.exponentialRampToValueAtTime(500,t+8);
    var ng=ac.createGain(); ng.gain.setValueAtTime(.0001,t); ng.gain.exponentialRampToValueAtTime(.5,t+5.4); ng.gain.exponentialRampToValueAtTime(.0001,t+7.6);
    n.connect(bp); bp.connect(ng); out(ng); n.start(t); n.stop(t+8);
    var w=ac.createOscillator(); w.type='sawtooth'; w.frequency.setValueAtTime(70,t); w.frequency.exponentialRampToValueAtTime(620,t+5.6); w.frequency.exponentialRampToValueAtTime(90,t+7.8);
    var wl=ac.createBiquadFilter(); wl.type='lowpass'; wl.frequency.setValueAtTime(300,t); wl.frequency.exponentialRampToValueAtTime(2200,t+5.6);
    var wg=ac.createGain(); wg.gain.setValueAtTime(.0001,t); wg.gain.exponentialRampToValueAtTime(.14,t+5.2); wg.gain.exponentialRampToValueAtTime(.0001,t+7.6);
    w.connect(wl); wl.connect(wg); out(wg); w.start(t); w.stop(t+8);
    function voice(at,dur,f0,f1,a1,b1,a2,b2,vol){
      var o=ac.createOscillator(), lf=ac.createOscillator(), lg=ac.createGain(), g=ac.createGain(); o.type='sawtooth';
      o.frequency.setValueAtTime(f0,t+at); o.frequency.linearRampToValueAtTime(f1,t+at+dur); lf.frequency.value=5.2; lg.gain.value=f0*.03; lf.connect(lg); lg.connect(o.frequency);
      g.gain.setValueAtTime(.0001,t+at); g.gain.exponentialRampToValueAtTime(vol,t+at+dur*.45); g.gain.exponentialRampToValueAtTime(.0001,t+at+dur);
      [[a1,b1,1],[a2,b2,.6]].forEach(function(f){var bq=ac.createBiquadFilter(), gg=ac.createGain(); bq.type='bandpass'; bq.Q.value=9; bq.frequency.setValueAtTime(f[0],t+at); bq.frequency.linearRampToValueAtTime(f[1],t+at+dur); gg.gain.value=f[2]; o.connect(bq); bq.connect(gg); gg.connect(g);});
      out(g); o.start(t+at); lf.start(t+at); o.stop(t+at+dur+.1); lf.stop(t+at+dur+.1);
    }
    voice(1,2.4,92,84,650,330,1080,2200,.5); voice(1.6,2.8,196,180,400,800,2300,1300,.2); voice(4.4,2.2,110,98,300,900,2200,1100,.45);
    var b=ac.createOscillator(), bg=ac.createGain(); b.type='sine'; b.frequency.setValueAtTime(70,t+6.2); b.frequency.exponentialRampToValueAtTime(30,t+7.8);
    bg.gain.setValueAtTime(.0001,t+6.2); bg.gain.exponentialRampToValueAtTime(.6,t+6.3); bg.gain.exponentialRampToValueAtTime(.0001,t+8); b.connect(bg); out(bg); b.start(t+6.2); b.stop(t+8.1);
    [220,329.6,440].forEach(function(fq,j){var o=ac.createOscillator(), g=ac.createGain(); o.type='sine'; o.frequency.value=fq*(j?1.003:1); g.gain.setValueAtTime(.0001,t+6.3); g.gain.exponentialRampToValueAtTime(.07,t+6.9); g.gain.exponentialRampToValueAtTime(.0001,t+8.6); o.connect(g); out(g); o.start(t+6.3); o.stop(t+8.7);});
    if(hint)hint.classList.add('off');
  }
  function sound(){ if(played||done||!ac||ac.state!=='running')return; played=true; build(); }
  function unlock(){ if(!AC||done)return; try{ if(!ac)ac=new AC(); ac.resume().then(sound,function(){}); }catch(e){} }
  if(AC){ try{ ac=new AC(); ac.resume().then(sound,function(){}); }catch(e){ac=null;} ['pointerdown','touchend','keydown'].forEach(function(ev){window.addEventListener(ev,unlock,{passive:true});}); }
  else if(hint)hint.classList.add('off');
  var sk=root.querySelector('.intro-skip'); if(sk)sk.addEventListener('click',finish);
  raf=requestAnimationFrame(frame);
})();
