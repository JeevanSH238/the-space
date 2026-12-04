
(function(){

  const menuBtn = document.getElementById('menuBtn');
  const nav = document.getElementById('navlinks');
  menuBtn.addEventListener('click', function(){
    const open = nav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(open));
  });
  nav.querySelectorAll('a').forEach(function(link){
    link.addEventListener('click', function(){
      nav.classList.remove('open');
      menuBtn.setAttribute('aria-expanded','false');
    });
  });

  const projectSearch = document.getElementById('projectSearch');
  const projectCards = Array.from(document.querySelectorAll('.project-card'));
  const projectCount = document.getElementById('projectCount');
  const projectNoResults = document.getElementById('projectNoResults');
  const levelButtons = Array.from(document.querySelectorAll('.level-btn'));
  let selectedProjectLevel = 'all';
  function filterProjects(){
    const query = (projectSearch.value || '').toLowerCase().trim();
    let shown = 0;
    projectCards.forEach(function(card){
      const matchesQuery = card.textContent.toLowerCase().includes(query);
      const matchesLevel = selectedProjectLevel === 'all' || card.dataset.level === selectedProjectLevel;
      const visible = matchesQuery && matchesLevel;
      card.classList.toggle('hidden', !visible);
      if(visible) shown++;
    });
    const label = selectedProjectLevel === 'all' ? 'all levels' : selectedProjectLevel.charAt(0).toUpperCase() + selectedProjectLevel.slice(1) + ' level';
    projectCount.textContent = 'Showing ' + shown + ' project' + (shown === 1 ? '' : 's') + ' for ' + label + '.';
    if (projectNoResults) projectNoResults.hidden = shown !== 0;
  }
  levelButtons.forEach(function(button){
    button.addEventListener('click', function(){
      selectedProjectLevel = button.dataset.level || 'all';
      levelButtons.forEach(function(item){
        const active = item === button;
        item.classList.toggle('active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      filterProjects();
    });
  });
  projectSearch.addEventListener('input', filterProjects);
  filterProjects();
})();

// Global search: full project cards are shown for project queries; resource cards retain readable summaries.
(function(){
 const input=document.getElementById('globalResourceSearch');
 const clear=document.getElementById('globalSearchClear');
 const output=document.getElementById('globalSearchResults');
 if(!input||!output)return;
 const candidates=[...document.querySelectorAll('main article.card, main a.quick-link')].filter(el=>!el.closest('#globalSearchResults'));
 const entries=candidates.map(el=>({el,title:(el.querySelector('h3,h2,strong')?.textContent||el.textContent).trim().split('\n')[0].slice(0,150),text:el.innerText||el.textContent,links:[...el.querySelectorAll('a[href]')].map(a=>({label:a.textContent.trim()||a.href,href:a.href})),isProject:el.classList.contains('project-card'),level:el.dataset.level||'beginner'}));
 function safeURL(raw){try{const u=new URL(raw,location.href);return u.protocol==='https:'?u.href:null;}catch{return null;}}
 function appendFullProject(project,container){
  const clone=project.el.cloneNode(true);clone.classList.remove('hidden');clone.classList.add('global-result-project');clone.removeAttribute('id');
  clone.querySelectorAll('script,button,input,select,textarea').forEach(n=>n.remove());
  clone.querySelectorAll('a[href]').forEach(a=>{const valid=safeURL(a.href);if(!valid){a.replaceWith(document.createTextNode(a.textContent));return;}a.href=valid;a.target='_blank';a.rel='noopener noreferrer';});
  container.append(clone);
 }
 function render(){
  const raw=input.value.trim(),q=raw.toLowerCase();output.replaceChildren();if(!q)return;
  const terms=q.split(/\s+/).filter(Boolean);
  const isProjectQuery=/^projects?$/.test(q)||q==='all projects'||q==='project ideas';
  const matched=entries.filter(e=>{
   if(isProjectQuery)return e.isProject;
   const hay=(e.title+' '+e.text+' '+e.links.map(l=>l.label+' '+l.href).join(' ')).toLowerCase();
   return terms.every(t=>hay.includes(t));
  });
  const panel=document.createElement('section');panel.className='global-results-panel';
  const top=document.createElement('div');top.className='global-results-top';
  const heading=document.createElement('h2');heading.textContent=matched.length?(isProjectQuery?'All THE SPACE projects':`Resources matching “${raw}”`):'No exact matches found';heading.style.margin='0';
  const count=document.createElement('span');count.textContent=`${matched.length} result${matched.length===1?'':'s'}`;top.append(heading,count);panel.append(top);
  if(!matched.length){const p=document.createElement('p');p.textContent='Try a broader keyword such as ECE, electronics, programming, projects, courses, careers, or internship. Search covers information already included on THE SPACE.';panel.append(p);}
  else if(isProjectQuery){
   const names={beginner:'Beginner projects',intermediate:'Intermediate projects',advanced:'Advanced projects'};
   ['beginner','intermediate','advanced'].forEach(level=>{const group=matched.filter(e=>e.isProject&&e.level===level);if(!group.length)return;const h=document.createElement('h3');h.className='global-results-level';h.textContent=`${names[level]} · ${group.length}`;panel.append(h);const grid=document.createElement('div');grid.className='global-project-group';group.forEach(e=>appendFullProject(e,grid));panel.append(grid);});
  } else {
   const projectMatches=matched.filter(e=>e.isProject),otherMatches=matched.filter(e=>!e.isProject);
   if(projectMatches.length){const h=document.createElement('h3');h.className='global-results-level';h.textContent=`Matching projects · ${projectMatches.length}`;panel.append(h);const grid=document.createElement('div');grid.className='global-project-group';projectMatches.forEach(e=>appendFullProject(e,grid));panel.append(grid);}
   if(otherMatches.length){const h=document.createElement('h3');h.className='global-results-level';h.textContent=`Other resources · ${otherMatches.length}`;panel.append(h);const grid=document.createElement('div');grid.className='global-result-grid';otherMatches.slice(0,60).forEach(e=>{const card=document.createElement('article');card.className='global-result-card';const h=document.createElement('h3');h.textContent=e.title||'Resource';card.append(h);const desc=document.createElement('p');desc.textContent=(e.text||'').replace(/\s+/g,' ').trim().slice(0,520)+((e.text||'').length>520?'…':'');card.append(desc);const valid=e.links.map(l=>({...l,href:safeURL(l.href)})).filter(l=>l.href);valid.slice(0,5).forEach(l=>{const a=document.createElement('a');a.href=l.href;a.textContent=l.label+' ↗';a.target='_blank';a.rel='noopener noreferrer';a.style.display='inline-block';a.style.margin='8px 10px 0 0';card.append(a);});if(!valid.length){const p=document.createElement('p');p.className='global-search-hint';p.textContent='Information card; no direct external link is attached.';card.append(p);}grid.append(card);});panel.append(grid);}
  }
  output.append(panel);
 }
 input.addEventListener('input',render);clear.addEventListener('click',()=>{input.value='';output.replaceChildren();input.focus();});input.addEventListener('keydown',e=>{if(e.key==='Escape'){input.value='';output.replaceChildren();}});
})();




