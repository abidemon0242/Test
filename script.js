// Navigation compatibility and restrained page motion.
const toggle=document.querySelector('.menu'),nav=document.querySelector('.navlinks');
if(toggle&&nav){toggle.addEventListener('click',()=>{nav.classList.toggle('open');toggle.textContent=nav.classList.contains('open')?'×':'☰'});nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>nav.classList.remove('open')));}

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

// Official product photography, animated as deforming swimming sprites rather than sliding images.
const seafoodImages=[
  'https://www.geminiseafood.com/prod/fish/Mackerel.png',
  'https://www.geminiseafood.com/prod/black_tiger/BT3.jpg',
  'https://www.geminiseafood.com/prod/black_tiger/BT2.jpg'
];
const oceanCanvas=document.createElement('canvas');
oceanCanvas.className='ocean-motion-canvas';
oceanCanvas.setAttribute('aria-hidden','true');
document.body.appendChild(oceanCanvas);
const oceanCtx=oceanCanvas.getContext('2d',{alpha:true});
const sprites=seafoodImages.map((src,i)=>{
  const image=new Image();image.crossOrigin='anonymous';image.src=src;
  return {image,index:i,x:Math.random()*innerWidth,y:innerHeight*(.18+i*.27),scale:.62+i*.13,
    speed:.22+i*.09,phase:Math.random()*Math.PI*2,direction:i===1?-1:1,amplitude:3.5+i*1.3};
});
let oceanWidth=0,oceanHeight=0,lastFrame=0,frameHandle=0;
function resizeOcean(){
  const dpr=Math.min(devicePixelRatio||1,1.5);
  oceanWidth=innerWidth;oceanHeight=innerHeight;
  oceanCanvas.width=Math.round(oceanWidth*dpr);oceanCanvas.height=Math.round(oceanHeight*dpr);
  oceanCanvas.style.width=oceanWidth+'px';oceanCanvas.style.height=oceanHeight+'px';
  oceanCtx.setTransform(dpr,0,0,dpr,0,0);
}
function drawSwimmingSprite(sprite,time){
  const {image}=sprite;if(!image.complete||!image.naturalWidth)return;
  const baseW=190*sprite.scale,baseH=baseW*image.naturalHeight/image.naturalWidth;
  const x=sprite.x,y=sprite.y+Math.sin(time*.0012+sprite.phase)*8;
  oceanCtx.save();oceanCtx.globalAlpha=.24+sprite.index*.035;
  oceanCtx.globalCompositeOperation='multiply';
  oceanCtx.translate(x+baseW/2,y+baseH/2);
  if(sprite.direction<0)oceanCtx.scale(-1,1);
  oceanCtx.translate(-baseW/2,-baseH/2);
  // Vertical mesh slices create a subtle travelling tail/body wave.
  const slices=44,sourceSlice=image.naturalWidth/slices,destSlice=baseW/slices;
  for(let i=0;i<slices;i++){
    const progress=i/(slices-1);
    const tailWeight=Math.max(0,(progress-.58)/.42);
    const wave=Math.sin(time*.008+sprite.phase-progress*5.2)*sprite.amplitude*tailWeight;
    oceanCtx.drawImage(image,i*sourceSlice,0,sourceSlice+1,image.naturalHeight,
      i*destSlice,y===-999?0:wave,destSlice+1,baseH);
  }
  oceanCtx.restore();
}
function animateOcean(time){
  if(document.hidden){frameHandle=0;return;}
  const delta=Math.min(34,time-(lastFrame||time));lastFrame=time;
  oceanCtx.clearRect(0,0,oceanWidth,oceanHeight);
  sprites.forEach(sprite=>{
    const image=sprite.image;
    if(image.complete&&image.naturalWidth){
      const w=190*sprite.scale;
      sprite.x+=sprite.speed*delta*sprite.direction;
      if(sprite.direction>0&&sprite.x>oceanWidth+260){sprite.x=-w-80;sprite.y=80+Math.random()*oceanHeight*.76;}
      if(sprite.direction<0&&sprite.x<-w-260){sprite.x=oceanWidth+80;sprite.y=80+Math.random()*oceanHeight*.76;}
      drawSwimmingSprite(sprite,time);
    }
  });
  // Sparse rising bubbles add depth without turning the scene into a visual effect demo.
  for(let i=0;i<13;i++){
    const phase=time*.00022+i*2.41;
    const x=(i*173+Math.sin(phase)*24)%Math.max(1,oceanWidth);
    const y=(oceanHeight-((time*.018+i*91)%(oceanHeight+40)));
    oceanCtx.beginPath();oceanCtx.arc(x,y,1.2+(i%3)*.55,0,Math.PI*2);
    oceanCtx.strokeStyle='rgba(185,239,235,.16)';oceanCtx.lineWidth=1;oceanCtx.stroke();
  }
  frameHandle=requestAnimationFrame(animateOcean);
}
resizeOcean();
if(!reduceMotion){frameHandle=requestAnimationFrame(animateOcean);}
window.addEventListener('resize',resizeOcean,{passive:true});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(frameHandle)cancelAnimationFrame(frameHandle);frameHandle=0;}
  else if(!reduceMotion&&!frameHandle){lastFrame=0;frameHandle=requestAnimationFrame(animateOcean);}
});

const geminiMark='<svg class="brand-emblem" viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M31 8c-8 5-12 13-10 21 2 7 7 10 11 15 4-5 9-8 11-15 2-8-2-16-10-21Z"/><path d="M22 18c-8-2-13 1-15 7 6 2 11 1 15-3M42 18c8-2 13 1 15 7-6 2-11 1-15-3"/><path d="M21 29c-8 0-13 4-15 10 7 1 12-1 16-6M43 29c8 0 13 4 15 10-7 1-12-1-16-6"/><path d="M24 39c-7 2-10 7-10 13 7-1 11-4 13-9M40 39c7 2 10 7 10 13-7-1-11-4-13-9"/><path d="M32 14v37M27 52h10"/></g></svg>';

function startWelcome(){
  if(sessionStorage.getItem('geminiOceanWelcomeSeen'))return;
  sessionStorage.setItem('geminiOceanWelcomeSeen','1');
  const welcome=document.createElement('section');welcome.className='ocean-welcome';
  welcome.setAttribute('role','dialog');welcome.setAttribute('aria-label','Welcome to Gemini Sea Food');
  welcome.innerHTML='<div class="ocean-welcome__light"></div><div class="ocean-welcome__water"></div><div class="ocean-welcome__content"><div class="ocean-welcome__mark">'+geminiMark+'</div><div class="ocean-welcome__eyebrow">GEMINI SEA FOOD PLC · BANGLADESH</div><h1>From our waters.<br><em>To your world.</em></h1><p>Seafood excellence since 1982</p><button class="ocean-welcome__skip" type="button">Explore the company <span>↗</span></button></div>';
  document.body.appendChild(welcome);
  let closed=false;
  const close=()=>{
    if(closed)return;closed=true;welcome.classList.add('is-leaving');
    document.querySelector('.sitehead')?.classList.add('ocean-arrived');
    window.setTimeout(()=>welcome.remove(),950);
  };
  welcome.querySelector('button').addEventListener('click',close);
  window.setTimeout(close,reduceMotion?1200:5200);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',startWelcome,{once:true});else startWelcome();
