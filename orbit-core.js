/* orbit-core.js · Event bus + state machine (window.OrbitCore)
   Part of the ORBIT system for THE SPACE. No camera frames, audio or personal data are stored or sent anywhere. */
window.OrbitCore=(function(){
  var L={}, state="idle";
  function on(e,f){(L[e]=L[e]||[]).push(f);return function(){off(e,f);};}
  function off(e,f){var a=L[e];if(!a)return;var i=a.indexOf(f);if(i>-1)a.splice(i,1);}
  function emit(e,d){
    (L[e]||[]).slice().forEach(function(f){try{f(d);}catch(err){if(window.console)console.error("[OrbitCore]",e,err);}});
    try{window.dispatchEvent(new CustomEvent(e,{detail:d}));}catch(err){}
  }
  function setState(s){if(s!==state){state=s;emit("orbit:state",{state:s});}}
  return {on:on,off:off,emit:emit,setState:setState,get state(){return state;}};
})();

