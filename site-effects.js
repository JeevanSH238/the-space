
(function(){
 var root=document.documentElement,hd=document.querySelector('header');
 addEventListener('scroll',function(){hd.classList.toggle('scrolled',scrollY>12)},{passive:true});
 if(matchMedia('(prefers-reduced-motion:reduce)').matches||!matchMedia('(hover:hover) and (pointer:fine)').matches)return;
 var raf=0,ev;
 addEventListener('pointermove',function(e){ev=e;if(raf)return;raf=requestAnimationFrame(function(){raf=0;
  root.style.setProperty('--px',(ev.clientX/innerWidth-.5).toFixed(3));
  root.style.setProperty('--py',(ev.clientY/innerHeight-.5).toFixed(3));
  var t=ev.target.closest&&ev.target.closest('.card,.quick-link,.callout,.stat,.global-result-card');
  if(!t)return;
  var r=t.getBoundingClientRect(),x=(ev.clientX-r.left)/r.width,y=(ev.clientY-r.top)/r.height,k=t.matches('.hero .callout')?10:5;
  t.style.setProperty('--mx',(x*100)+'%');t.style.setProperty('--my',(y*100)+'%');
  t.style.setProperty('--tx',((x-.5)*k).toFixed(2));t.style.setProperty('--ty',((.5-y)*k).toFixed(2));
 })},{passive:true});
 document.addEventListener('pointerout',function(e){var t=e.target.closest&&e.target.closest('.card,.quick-link,.callout');
  if(t&&!t.contains(e.relatedTarget)){t.style.removeProperty('--tx');t.style.removeProperty('--ty');}});
})();

