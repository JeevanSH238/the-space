/* orbit-neural.js · Canvas neural core that reacts to every spoken word
   Part of the ORBIT system for THE SPACE. No camera frames, audio or personal data are stored or sent anywhere. */
window.NeuralCore=function(canvas,opts){
  opts=opts||{}; var C=OrbitCore;
  var ctx=canvas.getContext("2d"), dpr=Math.min(window.devicePixelRatio||1,2), W=0,H=0,R=0, t=0, last=0, energy=0, mode=0, ripples=[], running=false, vis=true, rafId=0;
  var N=opts.count||((window.innerWidth<600)?96:150), P=[];
  for(var i=0;i<N;i++){P.push({a:(i/N)*6.2832,o:(Math.random()-.5)*.14,s:.12+Math.random()*.22,z:.8+Math.random()*1.8,ph:Math.random()*6.28});}
  function size(){ var r=canvas.getBoundingClientRect(); W=Math.max(1,r.width);H=Math.max(1,r.height); canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr); ctx.setTransform(dpr,0,0,dpr,0,0); R=Math.min(W,H)/2; }
  size();
  var ro=("ResizeObserver" in window)?new ResizeObserver(size):null; if(ro)ro.observe(canvas);
  function pulse(a){ energy=Math.min(1.4,energy+(a||.6)); if(ripples.length<4)ripples.push({r:0,a:.55}); }
  function frame(ts){
    if(!running)return; rafId=requestAnimationFrame(frame);
    var dt=Math.min(.05,(ts-last)/1000||.016); last=ts; t+=dt;
    var listening=(mode===1), speakingM=(mode===2);
    energy*=Math.pow(.04,dt); /* decay */
    var base=speakingM?.3+.15*Math.sin(t*9):0, e=Math.min(1.4,energy+base);
    var cx=W/2, cy=H/2, breathe=.025*Math.sin(t*1.4), radius=R*(.58+breathe+(listening?.13:0)+e*.09);
    ctx.clearRect(0,0,W,H);
    var g=ctx.createRadialGradient(cx,cy,0,cx,cy,R);
    g.addColorStop(0,"rgba(224,217,204,"+(.2+e*.25)+")"); g.addColorStop(.45,"rgba(208,197,179,"+(.07+e*.1)+")"); g.addColorStop(1,"rgba(208,197,179,0)");
    ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
    ctx.globalCompositeOperation="lighter";
    ctx.lineWidth=1; ctx.strokeStyle="rgba(224,217,204,"+(.16+e*.2)+")"; ctx.beginPath(); ctx.arc(cx,cy,radius,0,6.2832); ctx.stroke();
    ctx.strokeStyle="rgba(255,255,255,.07)"; ctx.beginPath(); ctx.arc(cx,cy,radius*.82,0,6.2832); ctx.stroke();
    var spin=t*(listening?.5:.22);
    for(var i=0;i<P.length;i++){
      var p=P[i], ang=p.a+spin*(p.s*4+.3), wob=Math.sin(ang*5+t*(speakingM?7:2)+p.ph)*(R*.03+e*R*.06);
      var rr=radius*(1+p.o)+wob, x=cx+Math.cos(ang)*rr, y=cy+Math.sin(ang)*rr;
      ctx.fillStyle="rgba("+(i%7===0?"255,255,255":(200+(i%5)*10)+","+(190+(i%5)*8)+","+(170+(i%4)*10))+","+(.45+.4*Math.sin(t*2+p.ph)*.5+e*.15)+")";
      ctx.beginPath(); ctx.arc(x,y,p.z*(1+e*.35),0,6.2832); ctx.fill();
    }
    for(var k=ripples.length-1;k>=0;k--){ var rp=ripples[k]; rp.r+=dt*R*1.1; rp.a-=dt*.9; if(rp.a<=0){ripples.splice(k,1);continue;}
      ctx.strokeStyle="rgba(224,217,204,"+rp.a+")"; ctx.lineWidth=1.5; ctx.beginPath(); ctx.arc(cx,cy,radius+rp.r,0,6.2832); ctx.stroke(); }
    var cr=R*(.16+e*.05), cg=ctx.createRadialGradient(cx,cy,0,cx,cy,cr*2.2);
    cg.addColorStop(0,"rgba(247,246,243,.95)"); cg.addColorStop(.25,"rgba(224,217,204,.85)"); cg.addColorStop(1,"rgba(208,197,179,0)");
    ctx.fillStyle=cg; ctx.beginPath(); ctx.arc(cx,cy,cr*2.2,0,6.2832); ctx.fill();
    ctx.globalCompositeOperation="source-over";
  }
  function start(){ if(running||!vis||document.hidden)return; running=true; last=performance.now(); rafId=requestAnimationFrame(frame); }
  function stopLoop(){ running=false; if(rafId)cancelAnimationFrame(rafId); rafId=0; }
  var io=("IntersectionObserver" in window)?new IntersectionObserver(function(en){ vis=en[0].isIntersecting; if(vis)start(); else stopLoop(); },{threshold:0}):null; if(io)io.observe(canvas);
  function vc(){ if(document.hidden)stopLoop(); else start(); } document.addEventListener("visibilitychange",vc);
  var offs=[ C.on("orbit:word_boundary",function(){pulse(.7);}), C.on("orbit:state",function(d){ mode=d.state==="listening"?1:(d.state==="speaking"?2:0); }), C.on("orbit:speak_start",function(){pulse(.9);}) ];
  start();
  return {pulse:pulse,start:start,stop:stopLoop,destroy:function(){stopLoop();offs.forEach(function(f){f();});if(io)io.disconnect();if(ro)ro.disconnect();document.removeEventListener("visibilitychange",vc);}};
};

