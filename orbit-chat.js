/* orbit-chat.js · ORBIT workspace (chat page). Connects UI + voice + vision + brain through OrbitCore.
   Privacy: nothing typed, spoken or seen is stored (no localStorage / sessionStorage / cookies) or sent anywhere
   except to your own ORBIT_API Worker if you choose to configure one. */
(function(){
"use strict";
var C=OrbitCore, V=OrbitVoice;
/* ===== CONFIG: paste your Cloudflare Worker URL (https://...) to enable live AI. Leave empty for built-in knowledge. ===== */
var ORBIT_API="";
var MAX_LEN=1000;
var $=function(id){return document.getElementById(id);};
var els={welcome:$("welcome"),messages:$("messages"),form:$("chatForm"),q:$("question"),send:$("sendBtn"),mic:$("orbitMic"),talk:$("orbitTalk"),
  gest:$("orbitGesture"),speak:$("orbitSpeak"),toast:$("toast"),status:$("statusText"),intro:$("intro"),introLine:$("introLine"),
  introBtn:$("introBtn"),introSkip:$("introSkip"),topVision:$("topVision")};
var history=[], busy=false, speakOn=false, talkMode=false, talkRec=null, listening=false, dictRec=null, toastT;
var API=/^https:\/\//i.test(ORBIT_API)?ORBIT_API:"";
var SR=window.SpeechRecognition||window.webkitSpeechRecognition;

/* ---------- safe DOM helpers (no innerHTML with dynamic strings anywhere) ---------- */
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
function clear(n){while(n.firstChild)n.removeChild(n.firstChild);}
function safeUrl(u){return /^(https:\/\/|index\.html|ORBIT\.html|#)/i.test(u)?u:"#";}
function inlineInto(parent,s){
  var re=/(`[^`]+`)|(\*\*[^*]+\*\*)|(\[[^\]]+\]\([^)\s]+\))/g,last=0,m;
  while((m=re.exec(s))){
    if(m.index>last)parent.appendChild(document.createTextNode(s.slice(last,m.index)));
    var t=m[0];
    if(t.charAt(0)==="`")parent.appendChild(el("code",null,t.slice(1,-1)));
    else if(t.charAt(0)==="*")parent.appendChild(el("strong",null,t.slice(2,-2)));
    else{var mm=t.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/),a=el("a",null,mm[1]),u=safeUrl(mm[2]);a.setAttribute("href",u);
      if(/^https:/i.test(u)){a.setAttribute("target","_blank");a.setAttribute("rel","noopener noreferrer");}parent.appendChild(a);}
    last=re.lastIndex;
  }
  if(last<s.length)parent.appendChild(document.createTextNode(s.slice(last)));
}
function renderMarkdown(text,root){
  var lines=String(text).replace(/\r/g,"").split("\n"),i=0,list=null;
  function close(){list=null;}
  while(i<lines.length){
    var ln=lines[i];
    if(/^```/.test(ln)){close();var code=[];i++;while(i<lines.length&&!/^```/.test(lines[i])){code.push(lines[i]);i++;}i++;
      var pre=el("pre","code"),cd=el("code",null,code.join("\n"));pre.appendChild(cd);root.appendChild(pre);continue;}
    if(/^\|.*\|\s*$/.test(ln)&&i+1<lines.length&&/^\|[\s:|-]+\|\s*$/.test(lines[i+1])){
      close();var head=ln.split("|").slice(1,-1),rows=[];i+=2;
      while(i<lines.length&&/^\|.*\|\s*$/.test(lines[i])){rows.push(lines[i].split("|").slice(1,-1));i++;}
      var wrap=el("div","tbl"),tb=el("table"),th=el("thead"),tr=el("tr");
      head.forEach(function(c){var x=el("th");inlineInto(x,c.trim());tr.appendChild(x);});th.appendChild(tr);tb.appendChild(th);
      var tbd=el("tbody");rows.forEach(function(r){var row=el("tr");r.forEach(function(c){var x=el("td");inlineInto(x,c.trim());row.appendChild(x);});tbd.appendChild(row);});
      tb.appendChild(tbd);wrap.appendChild(tb);root.appendChild(wrap);continue;}
    var h=ln.match(/^(#{1,4})\s+(.*)$/);
    if(h){close();var h3=el("h3");inlineInto(h3,h[2]);root.appendChild(h3);i++;continue;}
    var ul=ln.match(/^\s*[-*•]\s+(.*)$/),ol=ln.match(/^\s*\d+[.)]\s+(.*)$/);
    if(ul||ol){var type=ul?"ul":"ol";
      if(!list||list.tag!==type){list={tag:type,node:el(type)};root.appendChild(list.node);}
      var li=el("li");inlineInto(li,(ul||ol)[1]);list.node.appendChild(li);i++;continue;}
    close();
    if(ln.trim()===""){i++;continue;}
    var p=el("p"),first=true;
    while(i<lines.length&&lines[i].trim()!==""&&(first||!/^(```|#{1,4}\s|\s*[-*•]\s|\s*\d+[.)]\s|\|)/.test(lines[i]))){
      if(!first)p.appendChild(document.createElement("br"));inlineInto(p,lines[i]);first=false;i++;}
    root.appendChild(p);
  }
}
function plainText(t){return String(t).replace(/```[\s\S]*?```/g," code example. ").replace(/\[([^\]]+)\]\([^)]*\)/g,"$1").replace(/[#*`_>|]/g,"").replace(/\s+/g," ").trim();}

/* ---------- toast + status ---------- */
function toast(m){if(!els.toast)return;els.toast.textContent=m;els.toast.classList.add("show");clearTimeout(toastT);toastT=setTimeout(function(){els.toast.classList.remove("show");},3200);}
C.on("orbit:toast",toast);
function baseStatus(){return API?"ORBIT AI connected":"ORBIT knowledge mode";}
function setStatus(){
  if(!els.status)return; var s=C.state;
  els.status.textContent=talkMode&&s==="listening"?"Listening · say stop to end":(s==="speaking"?"Speaking":(s==="thinking"?"Thinking":baseStatus()));
}
C.on("orbit:state",function(){setStatus();});

/* ---------- neural cores ---------- */
var cores=[];["chatCore","introCore"].forEach(function(id){var c=$(id);if(c)cores.push(new NeuralCore(c));});

/* ---------- intro (when ORBIT.html?welcome=1 is opened directly) ---------- */
function hideIntro(){if(els.intro)els.intro.classList.remove("active");document.body.classList.remove("intro-open");}
function initIntro(){
  var want=false;try{want=new URLSearchParams(location.search).get("welcome")==="1";}catch(e){}
  if(!els.intro||!want)return;
  els.intro.classList.add("active");document.body.classList.add("intro-open");
  var started=false;
  C.on("orbit:wake",function(){
    if(started)return;started=true;
    if(els.introBtn)els.introBtn.hidden=true;if(els.introSkip)els.introSkip.hidden=true;
    V.greet(els.introLine,function(){setTimeout(hideIntro,350);});
  });
  els.introLine.textContent=V.TEXT;
  if(els.introBtn)els.introBtn.addEventListener("click",function(){C.emit("orbit:wake",{source:"click"});});
  if(els.introSkip)els.introSkip.addEventListener("click",function(){V.stop();hideIntro();});
}

/* ---------- chat rendering ---------- */
function scrollDown(){var m=els.messages;if(!m||!m.lastElementChild)return;setTimeout(function(){try{m.lastElementChild.scrollIntoView({block:"end",behavior:"smooth"});}catch(e){window.scrollTo(0,document.body.scrollHeight);}},30);}
function addMsg(role,text,opts){
  opts=opts||{};if(els.welcome)els.welcome.hidden=true;
  var wrap=el("article","message "+role),av=el("div","avatar",role==="user"?"You":"O"),body=el("div","message-body");
  av.setAttribute("aria-hidden","true");wrap.appendChild(av);wrap.appendChild(body);els.messages.appendChild(wrap);
  if(role==="user")body.textContent=text;
  else if(opts.thinking){var d=el("div","thinking");d.setAttribute("aria-label","ORBIT is thinking");for(var k=0;k<3;k++)d.appendChild(document.createElement("span"));body.appendChild(d);}
  else renderBot(body,text,opts);
  scrollDown();return {wrap:wrap,body:body};
}
function actionBtn(label,aria,fn){var b=el("button","speech-replay",label);b.type="button";b.setAttribute("aria-label",aria);b.addEventListener("click",fn);return b;}
function renderBot(body,text,opts){
  clear(body);var box=el("div","msg-in");renderMarkdown(text,box);body.appendChild(box);
  Array.prototype.forEach.call(box.children,function(c,i){c.style.animationDelay=Math.min(i,12)*55+"ms";});
  var bar=el("div","msg-actions");
  var listen=actionBtn("🔊 Listen","Listen to this answer",function(){
    if(V.isSpeaking()){V.stop();listen.textContent="🔊 Listen";return;}
    listen.textContent="⏹ Stop";V.say(plainText(text),{onend:function(){listen.textContent="🔊 Listen";}});
  });
  var copy=actionBtn("⧉ Copy","Copy this answer",function(){
    (navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(text).then(function(){return true;},function(){return false;}):Promise.resolve(false))
      .then(function(ok){toast(ok?"Answer copied":"Copy is not available here");});
  });
  bar.appendChild(listen);bar.appendChild(copy);
  if(opts&&opts.search){
    var a=el("a","speech-replay","🔎 Find resources");a.setAttribute("href","index.html?search="+encodeURIComponent(opts.search));a.setAttribute("aria-label","Find matching resources on THE SPACE");bar.appendChild(a);
  }
  body.appendChild(bar);
}
function setBusy(b){busy=b;els.send.disabled=b||!els.q.value.trim();}
function autosize(){els.q.style.height="auto";els.q.style.height=Math.min(els.q.scrollHeight,180)+"px";els.send.disabled=busy||!els.q.value.trim();}
function sanitize(s){return String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,"").trim().slice(0,MAX_LEN);}

/* ---------- ask pipeline ---------- */
function apiAnswer(){
  var ctrl=("AbortController" in window)?new AbortController():null,t=setTimeout(function(){if(ctrl)ctrl.abort();},30000);
  return fetch(API,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:history.slice(-12)}),signal:ctrl?ctrl.signal:undefined,credentials:"omit",referrerPolicy:"no-referrer"})
    .then(function(r){clearTimeout(t);if(!r.ok)throw new Error("HTTP "+r.status);return r.json();})
    .then(function(d){if(!d||typeof d.answer!=="string"||!d.answer)throw new Error("Empty");return {text:d.answer.slice(0,6000),search:null};});
}
function ask(raw){
  var text=sanitize(raw);if(!text||busy)return;
  if(listening)stopDictation();
  V.stop();history.push({role:"user",content:text});
  addMsg("user",text);els.q.value="";autosize();setBusy(true);C.setState("thinking");
  C.emit("orbit:query",{text:text});
  var pending=addMsg("assistant","",{thinking:true});
  var p=API?apiAnswer().catch(function(){toast("Live AI unavailable, using built-in knowledge.");return OrbitBrain.answer(text);})
           :new Promise(function(res){setTimeout(function(){res(OrbitBrain.answer(text));},380+Math.random()*320);});
  p.then(function(ans){
    history.push({role:"assistant",content:ans.text});
    renderBot(pending.body,ans.text,{search:ans.search});
    setBusy(false);C.setState("idle");scrollDown();
    C.emit("orbit:answer",{text:ans.text,search:ans.search});
    if(speakOn||talkMode)V.say(plainText(ans.text),{onend:function(ok){if(!ok&&talkMode)setTimeout(listenTalk,300);}});
  }).catch(function(){
    clear(pending.body);pending.body.appendChild(el("p",null,"Something went wrong while preparing that answer. Please try again."));
    setBusy(false);C.setState("idle");if(talkMode)listenTalk();
  });
}
els.q.addEventListener("input",autosize);
els.q.addEventListener("keydown",function(e){if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing&&window.matchMedia&&window.matchMedia("(pointer:fine)").matches){e.preventDefault();ask(els.q.value);}});
els.form.addEventListener("submit",function(e){e.preventDefault();ask(els.q.value);});
document.querySelectorAll("[data-prompt]").forEach(function(b){
  b.addEventListener("click",function(){var p=b.getAttribute("data-prompt");if(!p)return;
    document.querySelectorAll(".rail-btn").forEach(function(x){x.classList.remove("active");});if(b.classList.contains("rail-btn"))b.classList.add("active");ask(p);});
});
function newChat(){
  V.stop();stopDictation();clear(els.messages);history=[];OrbitBrain.reset();if(els.welcome)els.welcome.hidden=false;setBusy(false);
  els.q.value="";autosize();window.scrollTo(0,0);C.setState(talkMode?"listening":"idle");
  document.querySelectorAll(".rail-btn").forEach(function(x){x.classList.toggle("active",x.id==="newChat");});toast("New conversation started");
}
$("newChat").addEventListener("click",newChat);$("topNew").addEventListener("click",newChat);
$("topTheme").addEventListener("click",function(){
  var next=document.documentElement.getAttribute("data-theme")==="black"?"":"black";
  if(next)document.documentElement.setAttribute("data-theme",next);else document.documentElement.removeAttribute("data-theme");
  toast(next?"Pure black theme":"Obsidian theme");
});

/* ---------- spoken answers ---------- */
function setSpeakOn(on){speakOn=on;els.speak.setAttribute("aria-pressed",on?"true":"false");els.speak.setAttribute("aria-label",on?"Turn off spoken answers":"Turn on spoken answers");els.speak.classList.toggle("on",on);}
els.speak.addEventListener("click",function(){
  if(!V.supported){toast("Voice output is not supported in this browser.");return;}
  setSpeakOn(!speakOn);if(speakOn)toast("Spoken answers on");else{V.stop();toast("Spoken answers off");}
});

/* ---------- single dictation (mic button) ---------- */
function stopDictation(){if(dictRec){try{dictRec.stop();}catch(e){}}listening=false;els.mic.classList.remove("on");els.mic.setAttribute("aria-pressed","false");if(!talkMode&&C.state==="listening")C.setState("idle");}
els.mic.addEventListener("click",function(){
  if(!SR){toast("Voice input is not supported in this browser. Try Chrome or Safari.");return;}
  if(listening){stopDictation();return;}
  if(talkMode)stopTalk(true);
  V.stop();
  try{
    var r=new SR();dictRec=r;r.lang=navigator.language||"en-US";r.interimResults=true;r.continuous=false;
    var base=els.q.value?els.q.value.replace(/\s+$/,"")+" ":"";
    r.onstart=function(){listening=true;els.mic.classList.add("on");els.mic.setAttribute("aria-pressed","true");C.setState("listening");toast("Listening… speak now");};
    r.onresult=function(e){var t="";for(var i=e.resultIndex;i<e.results.length;i++)t+=e.results[i][0].transcript;els.q.value=sanitize(base+t);autosize();if(e.results[e.results.length-1].isFinal)base=els.q.value+" ";};
    r.onerror=function(e){var c=e&&e.error;
      if(c==="not-allowed"||c==="service-not-allowed")toast("Microphone permission is blocked. Allow it in your browser settings.");
      else if(c==="no-speech")toast("I did not hear anything. Tap the mic and try again.");
      else if(c==="audio-capture")toast("No microphone was found.");
      else if(c==="network")toast("Voice input needs an internet connection.");
      else if(c!=="aborted")toast("Voice input stopped. Please try again.");};
    r.onend=function(){dictRec=null;stopDictation();if(els.q.value.trim())els.q.focus();};
    r.start();
  }catch(err){stopDictation();toast("Could not start the microphone.");}
});

/* ---------- continuous talk mode: pauses while ORBIT speaks, resumes on orbit:speak_end ---------- */
function setTalkUI(on){els.talk.classList.toggle("on",on);els.talk.setAttribute("aria-pressed",on?"true":"false");els.talk.setAttribute("aria-label",on?"Stop talk mode":"Start hands-free talk mode");}
function stopTalk(silent){
  var was=talkMode;talkMode=false;setTalkUI(false);
  if(talkRec){try{talkRec.onend=null;talkRec.abort();}catch(e){}talkRec=null;}
  if(!V.isSpeaking()&&C.state==="listening")C.setState("idle");setStatus();
  if(was&&!silent)toast("Talk mode off");
}
function listenTalk(){
  if(!talkMode||busy||V.isSpeaking()||!SR||talkRec)return;
  var r=new SR();talkRec=r;r.lang=navigator.language||"en-US";r.interimResults=true;r.continuous=false;
  var finalText="";C.setState("listening");
  r.onresult=function(e){var t="",fin=false;for(var i=e.resultIndex;i<e.results.length;i++){t+=e.results[i][0].transcript;if(e.results[i].isFinal)fin=true;}els.q.value=sanitize(t);autosize();if(fin)finalText=sanitize(t);};
  r.onerror=function(e){var c=e&&e.error;
    if(c==="not-allowed"||c==="service-not-allowed"){stopTalk(true);toast("Microphone permission is blocked. Allow it in your browser settings.");}
    else if(c==="audio-capture"){stopTalk(true);toast("No microphone was found.");}
    else if(c==="network"){stopTalk(true);toast("Voice input needs an internet connection.");}};
  r.onend=function(){
    if(talkRec!==r)return;talkRec=null;if(!talkMode)return;
    var low=finalText.toLowerCase().replace(/[.!?]/g,"").trim();
    if(finalText){
      if(/^(stop|stop listening|stop talking|exit|goodbye|bye|end talk mode)$/.test(low)){els.q.value="";autosize();stopTalk();return;}
      if(/^(new chat|new conversation|start over|clear chat)$/.test(low)){els.q.value="";newChat();setTimeout(listenTalk,400);return;}
      ask(finalText);return;
    }
    setTimeout(listenTalk,250);
  };
  try{r.start();}catch(err){talkRec=null;setTimeout(listenTalk,600);}
}
function startTalk(){
  if(!SR){toast("Voice input is not supported in this browser. Try Chrome or Safari.");return;}
  if(listening)stopDictation();
  talkMode=true;setSpeakOn(true);setTalkUI(true);V.stop();toast("Talk mode on. Speak any time. Say stop to end.");listenTalk();
}
function toggleTalk(){if(talkMode)stopTalk();else startTalk();}
els.talk.addEventListener("click",toggleTalk);
C.on("orbit:speak_start",function(){if(talkRec){try{talkRec.onend=null;talkRec.abort();}catch(e){}talkRec=null;}});
C.on("orbit:speak_end",function(d){if(talkMode&&!busy)setTimeout(listenTalk,300);});

/* ---------- Neural Vision (gestures) ---------- */
function visionUI(s){
  var on=!!(s.on||s.loading);
  els.gest.classList.toggle("on",on);els.gest.setAttribute("aria-pressed",on?"true":"false");
  if(els.topVision){els.topVision.setAttribute("aria-pressed",on?"true":"false");els.topVision.querySelector("span").textContent="Neural Vision: "+(s.loading?"LOADING":(s.on?"ON":"OFF"));}
}
C.on("orbit:vision_state",visionUI);
function toggleVision(){OrbitVision.toggle();}
els.gest.addEventListener("click",toggleVision);if(els.topVision)els.topVision.addEventListener("click",toggleVision);
C.on("orbit:gesture",function(g){
  if(g.type==="palm_hold"){if(!talkMode)startTalk();}
  else if(g.type==="fist"){V.stop();toast("Orbit muted");}
  else if(g.type==="pinch"){if(els.q.value.trim()){ask(els.q.value);}}
  else if(g.type==="swipe"){
    if(g.dir==="up")window.scrollBy({top:window.innerHeight*.7,behavior:"smooth"});
    else if(g.dir==="down")window.scrollBy({top:-window.innerHeight*.7,behavior:"smooth"});
  }
});

/* ---------- boot ---------- */
autosize();initIntro();setStatus();
window.addEventListener("pagehide",function(){V.stop();stopTalk(true);OrbitVision.stop(true);});
document.addEventListener("visibilitychange",function(){if(document.hidden){V.stop();stopTalk(true);}});
})();
