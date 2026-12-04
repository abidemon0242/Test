// Navigation compatibility and restrained page motion.
const toggle=document.querySelector('.menu'),nav=document.querySelector('.navlinks');
if(toggle&&nav){toggle.addEventListener('click',()=>{nav.classList.toggle('open');toggle.textContent=nav.classList.contains('open')?'×':'☰'});nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>nav.classList.remove('open')));}

const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if(!reduceMotion){
  document.body.classList.add('motion-ready');
  const revealItems=document.querySelectorAll('main .section, main .strip, main .banner');
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>{
      entries.forEach(entry=>{
        if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target);}
      });
    },{threshold:0.12});
    revealItems.forEach(item=>{item.classList.add('motion-reveal');observer.observe(item);});
  }
}

// These are genuine product photographs published on Gemini Sea Food's own site.
const seafoodImages=[
  {src:'https://www.geminiseafood.com/prod/fish/Mackerel.png',alt:'Gemini Sea Food mackerel product'},
  {src:'https://www.geminiseafood.com/prod/black_tiger/BT3.jpg',alt:'Gemini Sea Food black tiger prawns'},
  {src:'https://www.geminiseafood.com/prod/black_tiger/BT2.jpg',alt:'Gemini Sea Food shrimp product'}
];
function makeFish(cls,item){
  const fish=document.createElement('div');fish.className='ocean-fish-photo '+cls;
  const img=document.createElement('img');img.src=item.src;img.alt=item.alt;img.loading='eager';img.decoding='async';
  fish.appendChild(img);return fish;
}
const school=document.createElement('div');school.className='ocean-school';school.setAttribute('aria-hidden','true');
seafoodImages.forEach((item,i)=>school.appendChild(makeFish('ocean-fish-photo--'+(i+1),item)));
document.body.appendChild(school);

const geminiMark='<svg class="brand-emblem" viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M31 8c-8 5-12 13-10 21 2 7 7 10 11 15 4-5 9-8 11-15 2-8-2-16-10-21Z"/><path d="M22 18c-8-2-13 1-15 7 6 2 11 1 15-3M42 18c8-2 13 1 15 7-6 2-11 1-15-3"/><path d="M21 29c-8 0-13 4-15 10 7 1 12-1 16-6M43 29c8 0 13 4 15 10-7 1-12-1-16-6"/><path d="M24 39c-7 2-10 7-10 13 7-1 11-4 13-9M40 39c7 2 10 7 10 13-7-1-11-4-13-9"/><path d="M32 14v37M27 52h10"/></g></svg>';

function startWelcome(){
  if(sessionStorage.getItem('geminiOceanWelcomeSeen'))return;
  sessionStorage.setItem('geminiOceanWelcomeSeen','1');
  const welcome=document.createElement('section');welcome.className='ocean-welcome';
  welcome.setAttribute('role','dialog');welcome.setAttribute('aria-label','Welcome to Gemini Sea Food');
  welcome.innerHTML='<div class="ocean-welcome__light"></div><div class="ocean-welcome__water"></div><div class="ocean-welcome__content"><div class="ocean-welcome__mark">'+geminiMark+'</div><div class="ocean-welcome__eyebrow">GEMINI SEA FOOD PLC · BANGLADESH</div><h1>From our waters.<br><em>To your world.</em></h1><p>Seafood excellence since 1982</p><button class="ocean-welcome__skip" type="button">Explore the company <span>↗</span></button></div>';
  seafoodImages.forEach((item,i)=>welcome.appendChild(makeFish('ocean-fish-photo--'+(i+1),item)));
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
