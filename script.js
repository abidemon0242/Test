// Navigation compatibility and subtle page motion.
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

const fishSvg='<svg viewBox="0 0 100 48" aria-hidden="true"><path d="M8 24C22 5 58 5 76 24 58 43 22 43 8 24ZM76 24 97 8 97 40Z"/><circle cx="27" cy="20" r="2.7" fill="#062b3a"/></svg>';
function makeFish(cls){const fish=document.createElement('div');fish.className='ocean-fish '+cls;fish.innerHTML=fishSvg;return fish;}
const school=document.createElement('div');school.className='ocean-school';school.setAttribute('aria-hidden','true');
['ocean-fish--one','ocean-fish--two','ocean-fish--three'].forEach(cls=>school.appendChild(makeFish(cls)));
document.body.appendChild(school);

function startWelcome(){
  if(sessionStorage.getItem('geminiOceanWelcomeSeen'))return;
  sessionStorage.setItem('geminiOceanWelcomeSeen','1');
  const welcome=document.createElement('section');welcome.className='ocean-welcome';welcome.setAttribute('role','dialog');welcome.setAttribute('aria-label','Welcome to Gemini Sea Food');
  welcome.innerHTML='<div class="ocean-welcome__water"></div><div class="ocean-welcome__content"><div class="ocean-welcome__mark">G</div><div class="ocean-welcome__eyebrow">Seafood excellence · Bangladesh</div><h1>Welcome</h1><p>Gemini Sea Food PLC</p><button class="ocean-welcome__skip" type="button">Enter website</button></div>';
  ['ocean-fish--one','ocean-fish--two','ocean-fish--three'].forEach(cls=>welcome.appendChild(makeFish(cls)));
  document.body.appendChild(welcome);
  let closed=false;
  const close=()=>{if(closed)return;closed=true;welcome.classList.add('is-leaving');document.querySelector('.sitehead')?.classList.add('ocean-arrived');window.setTimeout(()=>welcome.remove(),650);};
  welcome.querySelector('button').addEventListener('click',close);
  window.setTimeout(close,reduceMotion?1200:3600);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',startWelcome,{once:true});else startWelcome();
