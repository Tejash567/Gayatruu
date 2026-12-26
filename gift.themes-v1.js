(() => {
 const $=id=>document.getElementById(id), D=GIFT_DEFAULTS;
 const params=new URLSearchParams(location.search),draftPreview=params.get('local-preview')==='1';
 const validTheme=v=>v==='red'?'burgundy':v==='black'||v==='burgundy'?v:null;
 let visitorTheme=validTheme(params.get('theme')),entrancePending=true;
 function syncTheme(){
  const theme=visitorTheme||validTheme(content.defaultTheme)||'black';
  const root=document.documentElement,button=$('themeBtn');
  root.dataset.velvetTheme=theme;
  document.querySelector('meta[name="theme-color"]').content=theme==='black'?'#090909':'#30070b';
  button.setAttribute('aria-pressed',String(theme==='burgundy'));
  button.title=theme==='black'?'Switch to burgundy velvet':'Switch to black velvet';
  button.setAttribute('aria-label',button.title);
 }
 $('themeBtn').addEventListener('click',()=>{visitorTheme=document.documentElement.dataset.velvetTheme==='black'?'burgundy':'black';syncTheme()});
 let content=mergeGift(),selected=null,opened=false,lastVersion=null,refreshing=false,mediaURL='';
 const DEFAULT_MUSIC='melody-original.mp3';
 let musicOptOut=false, failedMusic='';
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 let animations = !motion.matches, giftSelected=null, snowOpened=false, wishOpened=false;
 const animationAllowed=()=>animations&&!motion.matches&&!document.hidden;
 function safeMedia(v){try{const u=new URL(v,location.href);return u.protocol==='https:'||u.protocol==='http:'&&u.origin===location.origin?u.href:''}catch{return ''}}
 function applyContent(){
  syncTheme();
  document.querySelectorAll('[data-field]').forEach(el=>{
   const k=el.dataset.field;
   if(k==='tapHint'&&opened) el.textContent=content.letterOpenedHint;
   else if(k==='flowerPrompt'&&selected)el.textContent=content[selected];
   else if(k==='proposalLetter1'||k==='proposalLetter2'){
    const parts=String(content[k]||'').split(/\n\s*\n/);
    el.replaceChildren(...parts.map(part=>{const p=document.createElement('p');p.textContent=part;return p}));
   }
   else if(k in content)el.textContent=content[k];
  });
  for(let i=1;i<=3;i++){
   const img=$('photo'+i), placeholder=$('empty'+i),url=content['photo'+i]?safeMedia(content['photo'+i]):'';
   img.alt=content['caption'+i]||'A photograph';img.closest('.frame').hidden=!url;img.setAttribute('aria-label','Enlarge photograph: '+img.alt);
   if(url){img.hidden=false;placeholder.hidden=true;if(img.getAttribute('src')!==url)img.src=url;}
   else{img.hidden=true;placeholder.hidden=false;img.removeAttribute('src')}
  }
  const audio=$('music'),requested=content.musicUrl?safeMedia(content.musicUrl):'',fallback=safeMedia(DEFAULT_MUSIC),url=requested&&requested!==failedMusic?requested:fallback;
  if(mediaURL!==url){const wasPlaying=!audio.paused;audio.pause();mediaURL=url;if(url)audio.src=url;else audio.removeAttribute('src');audio.volume=.38;audio.load();if(wasPlaying&&!musicOptOut)audio.play().catch(()=>syncMusic())}
  if(giftSelected)$('giftNote').textContent=content[giftSelected+'Message'];
  if(snowOpened)$('snowNote').textContent=content.snowMessage;
  if(wishOpened)$('wishNote').textContent=content.wishMessage;
  syncMusic();countdown();scheduleFit();if(currentChapter>=0)updateChapterNavigation();
 }
 async function refresh(){
  if(draftPreview||!GiftAPI.configured||refreshing)return;
  refreshing=true;
  try{const row=await GiftAPI.read();if(row?.updated_at!==lastVersion){lastVersion=row?.updated_at;content=mergeGift(row?.content);applyContent()}}
  catch(e){console.warn('Could not refresh online gift:',e.message)}
  finally{refreshing=false}
 }
 function syncLights(){const lit=document.body.classList.contains('lit');$('lightsBtn').textContent=lit?'✧':'✧';$('lightsBtn').setAttribute('aria-pressed',String(lit));$('lightsBtn').setAttribute('aria-label',lit?'Turn fairy lights off':'Turn fairy lights on')}
 function syncMusic(){const a=$('music'),b=$('musicBtn');b.hidden=!mediaURL;b.disabled=!mediaURL;b.textContent=a.paused?'♫':'Ⅱ';b.setAttribute('aria-label',a.paused?'Play music':'Pause music');b.title=a.paused?'Play music':'Pause music';b.setAttribute('aria-pressed',String(!a.paused))}
 $('lightsBtn').addEventListener('click',()=>{document.body.classList.toggle('lit');syncLights()});
 $('musicBtn').addEventListener('click',async()=>{const a=$('music');if(!mediaURL)return;if(a.paused){musicOptOut=false;try{await a.play()}catch{$('musicBtn').setAttribute('aria-label','Music could not play; try again')}}else{musicOptOut=true;a.pause()}});
 for(const e of ['play','pause','ended'])$('music').addEventListener(e,syncMusic);
 $('music').addEventListener('error',()=>{const a=$('music'), fallback=safeMedia(DEFAULT_MUSIC);if(mediaURL&&mediaURL!==fallback){failedMusic=mediaURL;mediaURL=fallback;a.src=fallback;a.load();if(opened&&!musicOptOut)a.play().catch(syncMusic)}else if(mediaURL){$('musicBtn').setAttribute('aria-label','Music could not load');$('musicBtn').title='Music could not load'}});
 function petals(n){
  if(!animationAllowed())return;
  const holder=$('petals'),limit=innerWidth<600?17:32;
  for(let i=0;i<Math.min(n,limit-holder.childElementCount);i++){
   const p=document.createElement('span'), duration=32+Math.random()*23,delay=Math.random()*6;
   p.className='petal';p.style.left=(Math.random()<.5?Math.random()*29:71+Math.random()*29)+'%';
   p.style.animationDuration=duration+'s';p.style.animationDelay=delay+'s';
   p.style.setProperty('--drift',(Math.random()*220-110)+'px');
   p.style.setProperty('--petal-size',(7+Math.random()*8)+'px');p.style.setProperty('--petal-rotate',(180+Math.random()*220)+'deg');
   p.style.setProperty('--petal-color',['#c67891','#efbcc0','#dda3ac','#e2ac86'][i%4]);
   holder.append(p);setTimeout(()=>p.remove(),(duration+delay+1)*1000);
  }
 }
 const garland=$('garland');for(let i=0;i<34;i++){const b=document.createElement('i');b.className='bulb';b.style.animationDelay=(Math.random()*2)+'s';garland.append(b)}
 for(let i=0;i<18;i++){const s=document.createElement('i');s.className='spark';s.style.left=Math.random()*100+'%';s.style.animationDelay=Math.random()*12+'s';s.style.animationDuration=(9+Math.random()*10)+'s';$('ambient').append(s)}

 // A viewport-sized book: safe-area aware, with internal scrolling only for custom long text.
 const hero=document.querySelector('.hero'), heroInner=document.querySelector('.hero-inner'), heroFit=document.querySelector('.hero-fit');
 const story=$('story'), stage=$('chapterStage'), allChapters=Array.from(stage.querySelectorAll(':scope > section'));
 let currentChapter=-1, activeElement=null, openTimer=0, fitFrame=0, entryTimer=0;
 const visibleChapters=()=>allChapters.filter(ch=>!ch.classList.contains('memory-section')||[1,2,3].some(n=>content['photo'+n]&&safeMedia(content['photo'+n])));
 function fitHero(){if(hero.hidden)return;const height=heroFit.clientHeight,width=heroFit.clientWidth;if(!height||!width)return;const h=heroInner.offsetHeight,w=heroInner.offsetWidth;const scale=Math.max(.25,Math.min(1,height/Math.max(1,h),width/Math.max(1,w)));heroInner.style.setProperty('--hero-scale',String(scale))}
 function scheduleFit(){if(fitFrame)cancelAnimationFrame(fitFrame);fitFrame=requestAnimationFrame(()=>{fitFrame=0;fitHero()})}
 function viewport(){const v=window.visualViewport;const h=v&&Math.abs(v.scale-1)<.01?Math.min(innerHeight,v.height):innerHeight;document.documentElement.style.setProperty('--screen-h',Math.max(1,Math.floor(h))+'px');scheduleFit()}
 window.addEventListener('resize',viewport,{passive:true});window.visualViewport?.addEventListener('resize',viewport,{passive:true});
 if('ResizeObserver' in window){const ro=new ResizeObserver(scheduleFit);ro.observe(heroFit);ro.observe(heroInner)}
 if(document.fonts?.ready)document.fonts.ready.then(scheduleFit);
 try{history.scrollRestoration='manual'}catch{}
 function updateChapterNavigation(){
   const list=visibleChapters();
   if(activeElement&&!list.includes(activeElement)){showChapter(Math.max(0,Math.min(currentChapter,list.length-1)),'forward');return;}
   if(activeElement)currentChapter=list.indexOf(activeElement);
   const progress=$('chapterProgress');progress.replaceChildren();progress.setAttribute('aria-label','Chapter '+(currentChapter+1)+' of '+list.length);
   for(let i=0;i<list.length;i++){const dot=document.createElement('i');dot.className=i===currentChapter?'current':i<currentChapter?'past':'';dot.setAttribute('aria-hidden','true');progress.append(dot)}
   $('chapterNext').textContent=currentChapter===list.length-1?content.proposalReplayLabel:'Next';
 }
 function showChapter(index,direction='forward'){
   const list=visibleChapters();if(index<0){resetExperience(true);return}if(index>=list.length){resetExperience(true);return}
   currentChapter=index;activeElement=list[index];hero.hidden=true;story.classList.add('visible');story.dataset.theme=activeElement.dataset.theme||'claret';stage.dataset.direction=direction;
   allChapters.forEach(el=>{el.classList.remove('chapter-active','in');el.hidden=el!==activeElement});
   void activeElement.offsetWidth;activeElement.classList.add('chapter-active','in');
   if(activeElement.classList.contains('royal-letter')){const roll=activeElement.querySelector('.scroll-unfurl'),paper=activeElement.querySelector('.scroll-sheet');roll.style.setProperty('--unroll-height',paper.scrollHeight+'px')}
   stage.scrollTop=0;
   updateChapterNavigation();stage.scrollTop=0;
   // A fresh entrance effect every time, including when going back.
   if(animationAllowed()){clearTimeout(entryTimer);entryTimer=setTimeout(()=>{if(activeElement===list[index]){petals(index===list.length-1?8:4);if(activeElement.classList.contains('new-year'))flashAt(activeElement.querySelector('h2'),'gold',20)}},320)}
 }
 function resetRing(){
   $('ringBtn').setAttribute('aria-expanded','false');$('answerContent').hidden=true;
 }
 function replayEntrance(){document.body.classList.remove('entrance');void document.body.offsetWidth;document.body.classList.add('entrance');if(animationAllowed()){petals(6);setTimeout(()=>{if(!hero.hidden)flashAt(hero.querySelector('.recipient'),'gold',12)},1050)}}
 function resetExperience(replay=false){
   clearTimeout(openTimer);clearTimeout(entryTimer);opened=false;selected=null;giftSelected=null;snowOpened=false;wishOpened=false;currentChapter=-1;activeElement=null;
   allChapters.forEach(el=>{el.hidden=true;el.classList.remove('chapter-active','in')});
   story.classList.remove('visible');hero.hidden=false;hero.classList.remove('opened');$('envelope').classList.remove('open');$('envelopeStage').setAttribute('aria-expanded','false');$('continueBtn').hidden=true;
   $('tapHint').textContent=content.tapHint;$('flowerMessage').textContent=content.flowerPrompt;
   document.querySelectorAll('[data-gift],.flower').forEach(el=>{el.setAttribute('aria-pressed','false');el.classList.remove('opened','is-playing')});
   for(const id of ['giftNote','snowNote','wishNote']){$(id).hidden=true;$(id).textContent=''}
   resetRing();$('petals').replaceChildren();$('magic').replaceChildren();stage.scrollTop=0;window.scrollTo(0,0);viewport();if(replay)replayEntrance();
 }
 $('envelopeStage').addEventListener('click',()=>{
   if(opened)return;opened=true;if(!musicOptOut&&mediaURL&&$('music').paused)$('music').play().catch(syncMusic);hero.classList.add('opened');$('envelopeStage').setAttribute('aria-expanded','true');$('envelope').classList.add('open');$('tapHint').textContent=content.letterOpenedHint;petals(12);flashAt($('envelopeStage'),'heart',18);scheduleFit();
   openTimer=setTimeout(()=>{if(!opened||hero.hidden)return;$('continueBtn').hidden=false;scheduleFit()},animationAllowed()?1550:0);
 });
 $('continueBtn').addEventListener('click',()=>showChapter(0));
 $('chapterBack').addEventListener('click',()=>showChapter(currentChapter-1,'back'));
 $('chapterNext').addEventListener('click',()=>showChapter(currentChapter+1,'forward'));
 document.addEventListener('keydown',e=>{if(currentChapter<0||e.altKey||e.ctrlKey||e.metaKey||e.target.closest?.('input,textarea,select,dialog'))return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();showChapter(currentChapter+(e.key==='ArrowLeft'?-1:1),e.key==='ArrowLeft'?'back':'forward')}});
 let touchStart=null;
 stage.addEventListener('touchstart',e=>{if(e.target.closest('button,a,input,textarea,.royal-scroll'))return;if(e.touches.length===1)touchStart={x:e.touches[0].clientX,y:e.touches[0].clientY}},{passive:true});
 stage.addEventListener('touchend',e=>{if(!touchStart||!e.changedTouches.length)return;const t=e.changedTouches[0],dx=t.clientX-touchStart.x,dy=t.clientY-touchStart.y;touchStart=null;if(Math.abs(dx)>80&&Math.abs(dx)>2*Math.abs(dy))showChapter(currentChapter+(dx<0?1:-1),dx<0?'forward':'back')},{passive:true});
 window.addEventListener('pageshow',e=>{if(e.persisted){animations=!motion.matches;syncMotion();resetExperience(true)}else{viewport();window.scrollTo(0,0)}});
 $('ringBtn').addEventListener('click',()=>{if($('ringBtn').getAttribute('aria-expanded')==='true')return;$('ringBtn').setAttribute('aria-expanded','true');$('answerContent').hidden=false;flashAt($('ringBtn'),'gold',46);petals(8);});
 document.querySelectorAll('.flower').forEach(btn=>btn.addEventListener('click',()=>{selected=btn.dataset.flower;document.querySelectorAll('.flower').forEach(x=>{x.classList.toggle('opened',x===btn);x.setAttribute('aria-pressed',String(x===btn))});$('flowerMessage').textContent=content[selected];petals(8)}));
 
 function syncMotion(){const effective=animations&&!motion.matches;document.body.classList.toggle('motion-off',!effective);$('motionBtn').setAttribute('aria-pressed',String(effective));$('motionBtn').setAttribute('aria-label',effective?'Turn animations off':'Turn animations on');$('motionBtn').disabled=motion.matches;if(!effective&&activeElement)activeElement.classList.add('in')}
 $('motionBtn').addEventListener('click',()=>{animations=!animations;syncMotion()});
 if(motion.addEventListener)motion.addEventListener('change',()=>{animations=!motion.matches;syncMotion()});
 function flashAt(el,kind='heart',n=20){
  if(!animationAllowed())return;
  const r=el.getBoundingClientRect(), holder=$('magic');if(holder.childElementCount>100)return;const cols=kind==='gold'?['#f5d58e','#fff1cc','#dbb16e']:['#efb4b6','#f4d7b7','#d67f96','#f7e2c2'];
  const glyph=kind==='gold'?['✦','✧','·']:kind==='petal'?['✿','❋','✧']:['♥','♡','✧'];
  for(let i=0;i<n;i++){
    const p=document.createElement('span');p.className='magic-particle';p.textContent=glyph[i%glyph.length];
    const angle=(Math.PI*2*i/n)+(Math.random()*.25), radius=55+Math.random()*Math.min(180,innerWidth*.36);
    p.style.setProperty('--x',Math.max(10,Math.min(innerWidth-10,r.left+r.width/2))+'px');p.style.setProperty('--y',Math.max(10,Math.min(innerHeight-10,r.top+r.height*.45))+'px');
    p.style.setProperty('--dx',Math.cos(angle)*radius+'px');p.style.setProperty('--dy',Math.sin(angle)*radius+'px');p.style.setProperty('--size',(10+Math.random()*18)+'px');p.style.setProperty('--spin',Math.round(Math.random()*260-130)+'deg');p.style.setProperty('--color',cols[i%cols.length]);holder.append(p);setTimeout(()=>p.remove(),1500);
  }
 }
 function revealNote(node,text){node.textContent=text;node.hidden=!text;node.classList.remove('replay');void node.offsetWidth;node.classList.add('replay')}
 document.querySelectorAll('[data-gift]').forEach(btn=>btn.addEventListener('click',()=>{
  giftSelected=btn.dataset.gift;document.querySelectorAll('[data-gift]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
  btn.classList.remove('is-playing');void btn.offsetWidth;btn.classList.add('is-playing');setTimeout(()=>btn.classList.remove('is-playing'),780);
  revealNote($('giftNote'),content[giftSelected+'Message']);flashAt(btn,giftSelected==='bouquet'?'petal':giftSelected==='present'?'gold':'heart',26);if(giftSelected==='bouquet')petals(12);
 }));
 const snowHolder=$('globeSnow');for(let i=0;i<20;i++){const snow=document.createElement('span');snow.style.setProperty('--l',Math.random()*100+'%');snow.style.setProperty('--s',(2+Math.random()*4)+'px');snow.style.setProperty('--dur',(3+Math.random()*5)+'s');snow.style.setProperty('--delay',(-Math.random()*5)+'s');snow.style.setProperty('--drift',(Math.random()*44-22)+'px');snowHolder.append(snow)}
 $('snowGlobe').addEventListener('click',()=>{snowOpened=true;const g=$('snowGlobe');g.classList.remove('shake');void g.offsetWidth;g.classList.add('shake');setTimeout(()=>g.classList.remove('shake'),900);revealNote($('snowNote'),content.snowMessage);flashAt(g,'gold',18)});
 $('wishBtn').addEventListener('click',()=>{wishOpened=true;revealNote($('wishNote'),content.wishMessage);flashAt($('wishBtn'),'gold',38)});

 // Automatic ambient petals, limited to a handful and always respecting motion preferences.
 setInterval(()=>{if(animationAllowed()&&document.body.classList.contains('lit'))petals(1)},6200);
 syncMotion();

 const dialog=document.createElement('dialog');dialog.className='photo-dialog';dialog.innerHTML='<img alt=""><p></p><button type="button">Close photograph</button>';document.body.append(dialog);dialog.querySelector('button').onclick=()=>dialog.close();
 for(let i=1;i<=3;i++){const img=$('photo'+i);img.addEventListener('error',()=>{img.hidden=true;$('empty'+i).hidden=false});img.addEventListener('load',()=>{img.hidden=false;$('empty'+i).hidden=true});img.tabIndex=0;img.setAttribute('role','button');const show=()=>{if(!img.hidden&&img.src){dialog.querySelector('img').src=img.src;dialog.querySelector('img').alt=img.alt;dialog.querySelector('p').textContent=img.alt;dialog.showModal()}};img.onclick=show;img.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();show()}}}
 function countdown(){
  const target=Date.parse(content.anniversaryDate)||Date.parse(D.anniversaryDate), diff=Math.max(0,target-Date.now()),vals=[Math.floor(diff/86400000),Math.floor(diff/3600000)%24,Math.floor(diff/60000)%60,Math.floor(diff/1000)%60];
  ['days','hours','minutes','seconds'].forEach((id,i)=>$(id).textContent=String(vals[i]).padStart(2,'0'));
  $('countdownStatus').textContent=diff===0?content.countdownComplete:content.countdownLabel;
 }
 if(draftPreview){try{content=mergeGift(JSON.parse(localStorage.getItem('gift-local-preview')||'null'))}catch{} const label=document.createElement('div');label.textContent='Local draft preview';label.style.cssText='position:fixed;bottom:10px;left:10px;z-index:100;background:#fff0d4;color:#4a1020;padding:7px 12px;font:12px Arial;border:1px solid #aa8955';document.body.append(label)}
 applyContent();syncLights();resetExperience(false);
 const initialRefresh=refresh();
 const startEntrance=()=>{if(!entrancePending)return;entrancePending=false;syncTheme();document.documentElement.classList.remove('theme-pending');if(!opened&&!hero.hidden)replayEntrance()};
 if(draftPreview||visitorTheme||!GiftAPI.configured)startEntrance();
 else Promise.race([initialRefresh,new Promise(resolve=>setTimeout(resolve,1800))]).then(startEntrance);
 setInterval(countdown,1000);setInterval(()=>{if(!document.hidden)refresh()},20000);window.addEventListener('focus',refresh);
})();
