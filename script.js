// Mobile navigation is always visible as a horizontal, scrollable link row.

const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if(!reduceMotion){
  document.body.classList.add('motion-ready');
  const revealItems=document.querySelectorAll('main .section, main .strip, main .banner');
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target);}
    }),{threshold:0.12});
    revealItems.forEach(item=>{item.classList.add('motion-reveal');observer.observe(item);});
  }
}

if(!reduceMotion && matchMedia('(min-width: 901px)').matches){
// Abstract ocean-current animation: flowing light ribbons and fine suspended particles.
// No fish illustrations or moving product photographs.
const currentCanvas=document.createElement('canvas');
currentCanvas.className='ocean-current-canvas';
currentCanvas.setAttribute('aria-hidden','true');
document.body.appendChild(currentCanvas);
const currentCtx=currentCanvas.getContext('2d',{alpha:true});
let cw=0,ch=0,dpr=1,raf=0,last=0;
const motes=Array.from({length:innerWidth<760?22:54},(_,i)=>({
  x:Math.random(),y:Math.random(),r:.45+Math.random()*1.35,
  speed:.000025+Math.random()*.000075,phase:Math.random()*Math.PI*2,
  drift:.008+Math.random()*.018
}));
function sizeCurrent(){
  dpr=Math.min(devicePixelRatio||1,innerWidth<760?1:1.5);cw=innerWidth;ch=innerHeight;
  currentCanvas.width=Math.round(cw*dpr);currentCanvas.height=Math.round(ch*dpr);
  currentCanvas.style.width=cw+'px';currentCanvas.style.height=ch+'px';
  currentCtx.setTransform(dpr,0,0,dpr,0,0);
}
function drawCurrent(time){
  if(document.hidden){raf=0;return;}
  const dt=Math.min(40,time-(last||time));last=time;
  currentCtx.clearRect(0,0,cw,ch);
  // Broad, slow caustic ribbons create a sense of depth and moving water.
  for(let band=0;band<(innerWidth<760?3:5);band++){
    const base=ch*(.23+band*.145);
    currentCtx.beginPath();
    for(let x=-30;x<=cw+30;x+=12){
      const nx=x/cw;
      const y=base+
        Math.sin(nx*4.6+time*.00019+band*1.7)*ch*.035+
        Math.sin(nx*9.1-time*.00012+band)*ch*.012;
      if(x===-30)currentCtx.moveTo(x,y);else currentCtx.lineTo(x,y);
    }
    const alpha=.025+(band%2)*.012;
    currentCtx.strokeStyle='rgba(105,224,218,'+alpha+')';
    currentCtx.lineWidth=18+(band%3)*13;
    currentCtx.shadowBlur=26;currentCtx.shadowColor='rgba(60,190,202,.12)';
    currentCtx.stroke();currentCtx.shadowBlur=0;
  }
  // Fine motes drift along the current, with occasional soft glints.
  motes.forEach((m,i)=>{
    m.x+=m.speed*dt;
    m.y+=Math.sin(time*.00028+m.phase)*m.drift*dt*.001;
    if(m.x>1.02){m.x=-.02;m.y=Math.random();}
    const x=m.x*cw,y=m.y*ch;
    const pulse=.35+.65*(.5+.5*Math.sin(time*.001+m.phase));
    currentCtx.beginPath();currentCtx.arc(x,y,m.r*pulse,0,Math.PI*2);
    currentCtx.fillStyle='rgba(196,245,239,'+(.13+pulse*.22)+')';currentCtx.fill();
    if(i%9===0){
      currentCtx.beginPath();currentCtx.arc(x,y,5+pulse*5,0,Math.PI*2);
      currentCtx.fillStyle='rgba(102,222,221,.025)';currentCtx.fill();
    }
  });
  raf=requestAnimationFrame(drawCurrent);
}
sizeCurrent();
raf=requestAnimationFrame(drawCurrent);

}
const currentPageLink=document.querySelector('.navlinks a[aria-current="page"]');
if(currentPageLink&&matchMedia('(max-width: 900px)').matches)currentPageLink.scrollIntoView({block:'nearest',inline:'center'});
if(!reduceMotion && matchMedia('(min-width: 901px)').matches){
  window.addEventListener('resize',sizeCurrent,{passive:true});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){if(raf)cancelAnimationFrame(raf);raf=0;}
    else if(!raf){last=0;raf=requestAnimationFrame(drawCurrent);}
  });
}

const geminiMark='<svg class="brand-emblem" viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M31 8c-8 5-12 13-10 21 2 7 7 10 11 15 4-5 9-8 11-15 2-8-2-16-10-21Z"/><path d="M22 18c-8-2-13 1-15 7 6 2 11 1 15-3M42 18c8-2 13 1 15 7-6 2-11 1-15-3"/><path d="M21 29c-8 0-13 4-15 10 7 1 12-1 16-6M43 29c8 0 13 4 15 10-7 1-12-1-16-6"/><path d="M24 39c-7 2-10 7-10 13 7-1 11-4 13-9M40 39c7 2 10 7 10 13-7-1-11-4-13-9"/><path d="M32 14v37M27 52h10"/></g></svg>';

function startWelcome(){
  if(sessionStorage.getItem('geminiOceanWelcomeSeen'))return;
  sessionStorage.setItem('geminiOceanWelcomeSeen','1');
  const welcome=document.createElement('section');
  welcome.className='ocean-welcome';
  welcome.setAttribute('role','dialog');
  welcome.setAttribute('aria-modal','true');
  welcome.setAttribute('aria-label','Welcome to the independent Gemini Sea Food website concept');
  welcome.innerHTML='<div class="ocean-welcome__light"></div><div class="ocean-welcome__content"><div class="ocean-welcome__mark">'+geminiMark+'</div><div class="ocean-welcome__eyebrow">INDEPENDENT WEBSITE CONCEPT · BANGLADESH</div><h1>From our waters.<br><em>To your world.</em></h1><p>Seafood processing · Company profile · Export markets</p><div class="ocean-welcome__rule"><span></span><span></span><span></span></div><button class="ocean-welcome__skip" type="button">Explore the concept <b>↗</b></button></div>';
  const background=[document.querySelector('.sitehead'),document.querySelector('main'),document.querySelector('.sitefoot')].filter(Boolean);
  const previousInert=background.map(el=>el.inert);
  background.forEach(el=>el.inert=true);
  document.body.appendChild(welcome);
  const action=welcome.querySelector('button');
  let closed=false;
  const close=()=>{
    if(closed)return;
    closed=true;
    welcome.classList.add('is-leaving');
    document.querySelector('.sitehead')?.classList.add('ocean-arrived');
    window.setTimeout(()=>{
      welcome.remove();
      background.forEach((el,i)=>el.inert=previousInert[i]);
      document.querySelector('#main-content')?.focus();
    },reduceMotion?0:950);
  };
  welcome.addEventListener('keydown',event=>{
    if(event.key==='Escape'){event.preventDefault();close();}
    if(event.key==='Tab'){event.preventDefault();action.focus();}
  });
  action.addEventListener('click',close);
  action.focus();
  window.setTimeout(close,reduceMotion?1200:4800);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',startWelcome,{once:true});else startWelcome();
