/* orbit-space.js · Scroll-driven spatial background for THE SPACE.
   Image 2 -> geodesic wireframe sphere with a star-dot globe inside. Image 1 -> tilted HUD rings with segmented arcs.
   Like the reference video, the sphere breaks into particles and re-forms as you scroll. Canvas only: no network, no storage, no personal data. */
(function(){
  var cv=document.getElementById('spaceFX'); if(!cv||!cv.getContext)return;
  var ctx=cv.getContext('2d'), dpr=Math.min(window.devicePixelRatio||1,2), W=1,H=1, t=0, last=0, run=false, raf=0, sy=0, vel=0, energy=0, px=0, py=0, tx=0, ty=0;
  var RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  function nrm(v){var l=Math.sqrt(v[0]*v[0]+v[1]*v[1]+v[2]*v[2])||1;return [v[0]/l,v[1]/l,v[2]/l];}
  /* icosphere (42 vertices, 120 edges) with slightly irregular radii like the reference */
  var T=(1+Math.sqrt(5))/2, V=[[-1,T,0],[1,T,0],[-1,-T,0],[1,-T,0],[0,-1,T],[0,1,T],[0,-1,-T],[0,1,-T],[T,0,-1],[T,0,1],[-T,0,-1],[-T,0,1]].map(nrm);
  var F=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]], mid={}, E=[], seen={}, F2=[];
  function mp(a,b){var k=a<b?a+'_'+b:b+'_'+a; if(mid[k]===undefined){V.push(nrm([(V[a][0]+V[b][0])/2,(V[a][1]+V[b][1])/2,(V[a][2]+V[b][2])/2]));mid[k]=V.length-1;} return mid[k];}
  F.forEach(function(f){var a=mp(f[0],f[1]),b=mp(f[1],f[2]),c=mp(f[2],f[0]);F2.push([f[0],a,c],[f[1],b,a],[f[2],c,b],[a,b,c]);});
  F2.forEach(function(f){for(var i=0;i<3;i++){var a=f[i],b=f[(i+1)%3],k=a<b?a+'_'+b:b+'_'+a;if(!seen[k]){seen[k]=1;E.push([a,b]);}}});
  var VR=V.map(function(){return .9+Math.random()*.22;}), VN=V.map(function(){return Math.random();});
  var P=[],i; for(i=0;i<230;i++){var u=nrm([Math.random()-.5,Math.random()-.5,Math.random()-.5]);P.push({v:u,r:.46+Math.random()*.2,n:Math.random(),b:Math.random()<.08});}
  var RINGS=[]; for(i=0;i<7;i++){var segs=[],n=6+i*3,a0=Math.random()*6.28;for(var j=0;j<n;j++){segs.push([a0+j*(6.28/n),(6.28/n)*(.25+Math.random()*.5)]);}RINGS.push({r:1.2+i*.2,segs:segs,sp:(i%2?-1:1)*(.05+i*.025),w:i===0?5:1+(i%3)*.4,a:i===0?.55:.1+.04*(i%3)});}
  var LINES=[]; for(i=0;i<26;i++){LINES.push([Math.random()*1.9-.2,1.3+Math.random()*.4,.35+Math.random()*1.1]);}
  function size(){W=Math.max(1,window.innerWidth);H=Math.max(1,window.innerHeight);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);if(!run)draw(0);}
  var cvReady=false;
  function draw(dt){
    var y=window.scrollY||0, d=Math.abs(y-sy); sy=y; vel+=(Math.min(d,90)/90-vel)*.12; energy*=Math.pow(.05,dt);
    var max=Math.max(1,document.documentElement.scrollHeight-H), p=Math.min(1,y/max), morph=.5-.5*Math.cos(p*Math.PI*8);
    px+=(tx-px)*.05; py+=(ty-py)*.05;
    var narrow=W<700, cx=W*(.5+(narrow?.1:.24)*Math.sin(p*Math.PI*4+.6)), cy=H*(narrow?.36:.46)+Math.sin(t*.5)*6, R=Math.min(W,H)*(narrow?.3:.27)*(1+energy*.1);
    ctx.clearRect(0,0,W,H);
    /* HUD rings (image 1) */
    ctx.save(); ctx.translate(cx,cy); ctx.rotate(-.42); ctx.scale(1,.36+.05*py);
    RINGS.forEach(function(g,k){
      var rr=R*g.r, rot=t*g.sp*(1+vel*5)+p*(k%2?-1:1)*3;
      ctx.lineWidth=g.w/.4; ctx.strokeStyle='rgba(225,230,240,'+(g.a*(1-morph*.35)+energy*.1)+')';
      if(k===0){ctx.strokeStyle='rgba(255,255,255,'+(.5+energy*.3)+')';}
      g.segs.forEach(function(s){ctx.beginPath();ctx.arc(0,0,rr,s[0]+rot,s[0]+rot+s[1]);ctx.stroke();});
      if(k===0){ctx.lineWidth=1.2;ctx.strokeStyle='rgba(220,211,197,.55)';ctx.beginPath();ctx.arc(0,0,rr*1.06,rot*-1.4,rot*-1.4+1.6);ctx.stroke();}
    });
    ctx.lineWidth=1; LINES.forEach(function(l){var a=l[0]+t*.01,r1=R*l[1],r2=R*(l[1]+l[2]);ctx.strokeStyle='rgba(200,208,225,.09)';ctx.beginPath();ctx.moveTo(Math.cos(a)*r1,Math.sin(a)*r1);ctx.lineTo(Math.cos(a)*r2,Math.sin(a)*r2);ctx.stroke();});
    ctx.restore();
    /* glass sphere (image 2) */
    var g=ctx.createRadialGradient(cx-R*.2,cy-R*.25,R*.05,cx,cy,R*.78); g.addColorStop(0,'rgba(255,255,255,'+(.1-morph*.05)+')'); g.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=g; ctx.beginPath(); ctx.arc(cx,cy,R*.78,0,6.2832); ctx.fill();
    var ry=t*.16+p*Math.PI*5+px*.5, rx=.5+py*.3+Math.sin(t*.25)*.1, cyA=Math.cos(ry), syA=Math.sin(ry), cxA=Math.cos(rx), sxA=Math.sin(rx);
    function proj(v,s,out){var x=v[0]*cyA+v[2]*syA, z=-v[0]*syA+v[2]*cyA, yy=v[1]*cxA-z*sxA; z=v[1]*sxA+z*cxA; var f=900/(900-z*R*s); out[0]=cx+x*R*s*f; out[1]=cy+yy*R*s*f; out[2]=z;}
    var pts=V.map(function(v,k){var o=[0,0,0]; proj(v,VR[k]*(1+morph*.6*VN[k]+energy*.12),o); return o;});
    ctx.lineWidth=.8;
    E.forEach(function(e){var a=pts[e[0]],b=pts[e[1]],al=(.1+.3*((a[2]+b[2])/2+1)/2)*(1-morph*.75);if(al<.02)return;ctx.strokeStyle='rgba(235,238,245,'+al+')';ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();});
    pts.forEach(function(o,k){var al=.35+.5*(o[2]+1)/2;ctx.fillStyle='rgba(255,255,255,'+al+')';ctx.beginPath();ctx.arc(o[0],o[1],(k%9===0?2.4:1.3),0,6.2832);ctx.fill();});
    /* star-dot globe inside the sphere; scatters outward as the page scrolls */
    var q=[0,0,0]; P.forEach(function(s){
      proj(s.v,s.r*(1+morph*2.2*s.n+energy*.2),q); var al=(.25+.55*(q[2]+1)/2)*(.7+.3*Math.sin(t*2+s.n*20));
      ctx.fillStyle=s.b?'rgba(255,70,80,'+al+')':'rgba(255,255,255,'+al+')'; ctx.fillRect(q[0],q[1],s.b?2.4:1.4,s.b?2.4:1.4);
    });
  }
  function frame(ts){ if(!run)return; raf=requestAnimationFrame(frame); var dt=Math.min(.05,(ts-last)/1000||.016); last=ts; t+=dt; draw(dt); }
  function start(){ if(run||RM||document.hidden)return; run=true; last=performance.now(); raf=requestAnimationFrame(frame); }
  function stop(){ run=false; if(raf)cancelAnimationFrame(raf); raf=0; }
  window.addEventListener('resize',size,{passive:true});
  document.addEventListener('visibilitychange',function(){document.hidden?stop():start();});
  window.addEventListener('pointermove',function(e){tx=e.clientX/W-.5;ty=e.clientY/H-.5;},{passive:true});
  if(RM)window.addEventListener('scroll',function(){draw(0);},{passive:true});
  if(window.OrbitCore){OrbitCore.on('orbit:word_boundary',function(){energy=Math.min(1.2,energy+.5);});OrbitCore.on('orbit:speak_start',function(){energy=Math.min(1.2,energy+.7);});}
  size(); start();
  /* scroll-in reveal for cards, headings and panels (video: glass cards rise into place) */
  if('IntersectionObserver' in window&&!RM){
    var els=document.querySelectorAll('.card,.callout,.quick-link,.heading,.stat,.global-search-inner'), n=0;
    var io=new IntersectionObserver(function(en){en.forEach(function(x){if(!x.isIntersecting)return;var el=x.target;io.unobserve(el);
      el.style.transitionDelay=((n++%3)*90)+'ms'; el.classList.add('sx-in'); setTimeout(function(){el.classList.remove('sx-pre','sx-in');el.style.transitionDelay='';},1300);});},{threshold:.08,rootMargin:'0px 0px -6% 0px'});
    els.forEach(function(el){el.classList.add('sx-pre');io.observe(el);});
  }
})();
