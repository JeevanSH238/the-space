/* orbit-vision.js · Neural Vision: on-device hand gestures (MediaPipe)
   Part of the ORBIT system for THE SPACE. No camera frames, audio or personal data are stored or sent anywhere. */
window.OrbitVision=(function(){
  var C=OrbitCore, VER="0.10.14", BASE="https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@"+VER,
      MODEL="https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
  var CONN=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
  var S={on:false,loading:false,video:null,stream:null,lm:null,raf:0,lastTs:0,hud:null,hc:null,hx:null,label:null,reticle:null,
         cls:"none",since:0,locked:{},px:null,py:null,hist:[],coolSwipe:0,hover:null,hoverSince:0,clickCool:0,lostSince:0};
  function d2(a,b){var dx=a.x-b.x,dy=a.y-b.y;return Math.sqrt(dx*dx+dy*dy);}
  function classify(lm){
    if(!lm||lm.length<21)return "none";
    var w=lm[0], size=d2(w,lm[9])||1e-4;
    function ext(t,p){return d2(lm[t],w)>d2(lm[p],w)*1.1;}
    var i=ext(8,6),m=ext(12,10),r=ext(16,14),p=ext(20,18);
    if(d2(lm[4],lm[8])<.3*size&&d2(lm[8],w)>.95*size)return "pinch";
    var n=(i?1:0)+(m?1:0)+(r?1:0)+(p?1:0);
    if(n===0)return "fist"; if(n===4)return "palm";
    if(i&&m&&!r&&!p)return "peace"; if(i&&!m&&!r&&!p)return "point";
    return "none";
  }
  function injectCss(){
    if(document.getElementById("orbit-vision-css"))return;
    var st=document.createElement("style"); st.id="orbit-vision-css";
    st.textContent=".ov-hud{position:fixed;left:max(10px,env(safe-area-inset-left));bottom:max(86px,calc(env(safe-area-inset-bottom) + 78px));z-index:9500;width:150px;border:1px solid rgba(255,255,255,.12);border-radius:14px;background:rgba(7,7,9,.9);box-shadow:0 14px 40px rgba(0,0,0,.6),0 0 24px rgba(208,197,179,.18);overflow:hidden;pointer-events:auto}"+
      ".ov-hud canvas{display:block;width:150px;height:112px}"+
      ".ov-top{display:flex;justify-content:space-between;align-items:center;padding:6px 8px;font:700 9px/1 system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#e0d9cc}"+
      ".ov-top button{border:0;background:rgba(255,255,255,.08);color:#fff;border-radius:999px;width:22px;height:22px;font-size:11px;cursor:pointer}"+
      ".ov-label{padding:0 8px 8px;font:600 10px/1.3 system-ui,sans-serif;color:#cfd3dc;min-height:22px}"+
      ".ov-reticle{position:fixed;left:0;top:0;z-index:99998;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;pointer-events:none;border:2px solid #d0c5b3;box-shadow:0 0 18px rgba(208,197,179,.7),inset 0 0 12px rgba(208,197,179,.35);opacity:0;transition:opacity .15s;will-change:transform}"+
      ".ov-reticle:before,.ov-reticle:after{content:'';position:absolute;background:#e0d9cc}.ov-reticle:before{left:50%;top:-8px;bottom:-8px;width:1px}.ov-reticle:after{top:50%;left:-8px;right:-8px;height:1px}"+
      ".ov-reticle i{position:absolute;inset:-2px;border-radius:50%;border:3px solid transparent;border-top-color:#fff;transform:rotate(var(--p,0deg))}"+
      ".orbit-hover{outline:2px solid #d0c5b3!important;outline-offset:3px;box-shadow:0 0 26px rgba(208,197,179,.45)!important}";
    document.head.appendChild(st);
  }
  function buildHud(){
    injectCss();
    var hud=document.createElement("div"); hud.className="ov-hud"; hud.setAttribute("role","status"); hud.setAttribute("aria-label","Neural vision hand tracker");
    var top=document.createElement("div"); top.className="ov-top"; var t=document.createElement("span"); t.textContent="Neural Vision"; var b=document.createElement("button"); b.type="button"; b.textContent="✕"; b.setAttribute("aria-label","Turn off Neural Vision"); b.addEventListener("click",stop);
    top.appendChild(t); top.appendChild(b);
    var cv=document.createElement("canvas"); cv.width=300; cv.height=224;
    var lb=document.createElement("div"); lb.className="ov-label"; lb.textContent="Loading hand tracking…";
    hud.appendChild(top); hud.appendChild(cv); hud.appendChild(lb); document.body.appendChild(hud);
    S.hud=hud; S.hc=cv; S.hx=cv.getContext("2d"); S.label=lb;
    var rt=document.createElement("div"); rt.className="ov-reticle"; rt.setAttribute("aria-hidden","true"); var ri=document.createElement("i"); rt.appendChild(ri); document.body.appendChild(rt); S.reticle=rt;
  }
  function setLabel(s){ if(S.label&&S.label.textContent!==s)S.label.textContent=s; }
  function drawHand(lm){
    var x=S.hx,w=S.hc.width,h=S.hc.height; x.clearRect(0,0,w,h);
    x.fillStyle="rgba(208,197,179,.05)"; x.fillRect(0,0,w,h);
    if(!lm)return;
    x.strokeStyle="rgba(224,217,204,.9)"; x.lineWidth=2.2; x.beginPath();
    CONN.forEach(function(c){ var a=lm[c[0]],b=lm[c[1]]; x.moveTo((1-a.x)*w,a.y*h); x.lineTo((1-b.x)*w,b.y*h); }); x.stroke();
    x.fillStyle="#fff"; lm.forEach(function(p){x.beginPath();x.arc((1-p.x)*w,p.y*h,2.6,0,6.2832);x.fill();});
  }
  function targetOf(el){ if(!el||!el.closest)return null; if(el.closest(".ov-hud,.ov-reticle,input,textarea,select"))return null; return el.closest("a[href],button,[role='button'],summary,.card,.prompt"); }
  function setHover(el){ if(S.hover===el)return; if(S.hover)S.hover.classList.remove("orbit-hover"); S.hover=el; S.hoverSince=performance.now(); if(el)el.classList.add("orbit-hover"); }
  function clearCursor(){ if(S.reticle)S.reticle.style.opacity="0"; setHover(null); S.px=S.py=null; }
  function fireOnce(key,cond,ts,hold,emitObj){
    if(cond){ if(!S.locked[key]&&ts-S.since>hold){ S.locked[key]=true; C.emit("orbit:gesture",emitObj); } } else { S.locked[key]=false; }
  }
  function loop(ts){
    if(!S.on)return; S.raf=requestAnimationFrame(loop);
    if(ts-S.lastTs<33||S.video.readyState<2)return; S.lastTs=ts;
    var res; try{res=S.lm.detectForVideo(S.video,ts);}catch(e){return;}
    var lm=res&&res.landmarks&&res.landmarks[0];
    drawHand(lm||null);
    if(!lm){ S.cls="none"; S.since=ts; S.hist.length=0; if(!S.lostSince)S.lostSince=ts; if(ts-S.lostSince>400)clearCursor(); setLabel("Show your hand"); return; }
    S.lostSince=0;
    var g=classify(lm); if(g!==S.cls){S.cls=g;S.since=ts;}
    var held=ts-S.since;
    /* gestures */
    fireOnce("palm",g==="palm",ts,400,{type:"palm_hold"});
    fireOnce("fist",g==="fist",ts,250,{type:"fist"});
    fireOnce("pinch",g==="pinch",ts,350,{type:"pinch"});
    /* two-finger swipe */
    if(g==="peace"){
      var mx=1-(lm[8].x+lm[12].x)/2, my=(lm[8].y+lm[12].y)/2; S.hist.push({t:ts,x:mx,y:my}); while(S.hist.length&&ts-S.hist[0].t>380)S.hist.shift();
      if(S.hist.length>3&&ts>S.coolSwipe){ var a=S.hist[0],dx=mx-a.x,dy=my-a.y;
        if(Math.max(Math.abs(dx),Math.abs(dy))>.2){ var dir=Math.abs(dx)>Math.abs(dy)?(dx>0?"right":"left"):(dy>0?"down":"up"); S.coolSwipe=ts+850; S.hist.length=0; C.emit("orbit:gesture",{type:"swipe",dir:dir}); } }
    } else S.hist.length=0;
    /* virtual cursor (index finger pointing) */
    if(g==="point"){
      var nx=Math.max(0,Math.min(1,((1-lm[8].x)-.1)/.8)), ny=Math.max(0,Math.min(1,(lm[8].y-.1)/.8));
      S.px=(S.px===null)?nx:S.px+(nx-S.px)*.35; S.py=(S.py===null)?ny:S.py+(ny-S.py)*.35;
      var X=S.px*window.innerWidth, Y=S.py*window.innerHeight;
      S.reticle.style.opacity="1"; S.reticle.style.transform="translate3d("+X+"px,"+Y+"px,0)";
      var el=targetOf(document.elementFromPoint(X,Y)); setHover(el);
      var prog=el?Math.min(1,(ts-S.hoverSince)/1000):0; S.reticle.style.setProperty("--p",(prog*360)+"deg");
      if(el&&prog>=1&&ts>S.clickCool){ S.clickCool=ts+1500; S.hoverSince=ts; C.emit("orbit:gesture",{type:"click",el:el}); try{el.click();}catch(e){} }
      setLabel(el?"Hold still to click":"Pointing");
    } else { if(S.reticle&&S.reticle.style.opacity!=="0")clearCursor(); setLabel({palm:"Open palm · hold to wake",fist:"Fist · stop",peace:"Two fingers · swipe",pinch:"Pinch",none:"Hand detected"}[g]||""); }
  }
  function loadLm(){
    return import(BASE+"/vision_bundle.mjs").then(function(mod){
      return mod.FilesetResolver.forVisionTasks(BASE+"/wasm").then(function(fs){
        function make(d){return mod.HandLandmarker.createFromOptions(fs,{baseOptions:{modelAssetPath:MODEL,delegate:d},runningMode:"VIDEO",numHands:1,minHandDetectionConfidence:.6,minHandPresenceConfidence:.6,minTrackingConfidence:.5});}
        return make("GPU").catch(function(){return make("CPU");});
      });
    });
  }
  function start(){
    if(S.on||S.loading)return;
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){C.emit("orbit:toast","Camera is not available in this browser.");return;}
    S.loading=true; C.emit("orbit:vision_state",{on:false,loading:true}); buildHud();
    var v=document.createElement("video"); v.setAttribute("playsinline",""); v.muted=true; v.autoplay=true; v.style.cssText="position:fixed;width:2px;height:2px;opacity:0;pointer-events:none;left:0;top:0"; document.body.appendChild(v); S.video=v;
    navigator.mediaDevices.getUserMedia({video:{facingMode:"user",width:{ideal:480},height:{ideal:360}},audio:false}).then(function(stream){
      S.stream=stream; v.srcObject=stream; return v.play().catch(function(){}).then(loadLm);
    }).then(function(lm){
      S.lm=lm; S.on=true; S.loading=false; S.cls="none"; S.locked={}; S.since=performance.now();
      C.emit("orbit:vision_state",{on:true}); C.emit("orbit:toast","Neural Vision on. Your camera stays on this device."); setLabel("Show your hand"); S.raf=requestAnimationFrame(loop);
    }).catch(function(err){
      var n=err&&err.name; stop(true);
      C.emit("orbit:toast", (n==="NotAllowedError"||n==="PermissionDeniedError")?"Camera permission is blocked. Allow it in your browser settings.":(n==="NotFoundError"?"No camera was found.":"Gesture engine could not load. Check your internet and try again."));
    });
  }
  function stop(quiet){
    S.on=false; S.loading=false; if(S.raf){cancelAnimationFrame(S.raf);S.raf=0;}
    if(S.stream){S.stream.getTracks().forEach(function(t){t.stop();});S.stream=null;}
    if(S.lm){try{S.lm.close();}catch(e){}S.lm=null;}
    if(S.video){S.video.srcObject=null;if(S.video.parentNode)S.video.parentNode.removeChild(S.video);S.video=null;}
    if(S.hover){S.hover.classList.remove("orbit-hover");S.hover=null;}
    [S.hud,S.reticle].forEach(function(n){if(n&&n.parentNode)n.parentNode.removeChild(n);}); S.hud=S.reticle=S.hc=S.hx=S.label=null; S.px=S.py=null; S.hist.length=0;
    C.emit("orbit:vision_state",{on:false});
  }
  function toggle(){ if(S.on||S.loading)stop(); else start(); }
  window.addEventListener("pagehide",function(){stop(true);});
  document.addEventListener("visibilitychange",function(){ if(document.hidden&&(S.on||S.loading))stop(true); });
  return {start:start,stop:stop,toggle:toggle,classify:classify,isOn:function(){return S.on||S.loading;}};
})();
