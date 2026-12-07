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
if(!reduceMotion)raf=requestAnimationFrame(drawCurrent);
const currentPageLink=document.querySelector('.navlinks a[aria-current="page"]');
if(currentPageLink&&matchMedia('(max-width: 900px)').matches)currentPageLink.scrollIntoView({block:'nearest',inline:'center'});
window.addEventListener('resize',sizeCurrent,{passive:true});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(raf)cancelAnimationFrame(raf);raf=0;}
  else if(!reduceMotion&&!raf){last=0;raf=requestAnimationFrame(drawCurrent);}
});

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
  window.setTimeout(close,reduceMotion?1200:1050);
}
// Opening welcome screen disabled: load the homepage immediately.


// Independent concept assistant — local scripted demo, not a live company chatbot.
(function(){
  if(document.getElementById('concept-chat')) return;
  const root=document.createElement('div');
  root.id='concept-chat';
  root.innerHTML=`
    <button class="concept-chat-launch" type="button" aria-label="Open concept assistant" aria-expanded="false">
      <span class="concept-chat-launch__dot" aria-hidden="true"></span><span>Ask the demo</span>
    </button>
    <section class="concept-chat-panel" aria-label="Concept assistant" aria-hidden="true">
      <header class="concept-chat-head">
        <div><span class="concept-chat-status">INDEPENDENT WEBSITE CONCEPT</span><strong>Concept Assistant</strong><small>Guided demo · Not an official company service</small></div>
        <button class="concept-chat-close" type="button" aria-label="Close assistant">×</button>
      </header>
      <div class="concept-chat-log" role="log" aria-live="polite">
        <div class="concept-chat-message concept-chat-message--bot">Hello. I can explain this website concept. Please note that this is an independent redesign demonstration, still under development—not Gemini Sea Food's official website or live enquiry service.</div>
      </div>
      <div class="concept-chat-suggestions">
        <button type="button">Is this website live?</button>
        <button type="button">Can I place an order?</button>
        <button type="button">Are you the official company?</button>
      </div>
      <form class="concept-chat-form">
        <label class="concept-chat-sr" for="concept-chat-input">Ask a question</label>
        <input id="concept-chat-input" type="text" maxlength="240" placeholder="Ask about this demo…" autocomplete="off">
        <button type="submit" aria-label="Send message">Send</button>
      </form>
      <p class="concept-chat-foot">Demo assistant · Messages are not stored or sent anywhere.</p>
    </section>`;
  document.body.appendChild(root);
  const launcher=root.querySelector('.concept-chat-launch');
  const panel=root.querySelector('.concept-chat-panel');
  const close=root.querySelector('.concept-chat-close');
  const form=root.querySelector('.concept-chat-form');
  const input=root.querySelector('#concept-chat-input');
  const log=root.querySelector('.concept-chat-log');
  const reply='Thanks for your question. This is an independent website redesign concept and it is still under development. The pages and interactive features are for demonstration only; this is not Gemini Sea Food’s official website and it is not connected to the company’s live systems. You cannot place an order or submit a live enquiry through this demo, and messages here are not stored. For official information, please use the company contact details on the Contact page.';
  function setOpen(open){
    panel.classList.toggle('is-open',open);
    panel.setAttribute('aria-hidden',String(!open));
    launcher.setAttribute('aria-expanded',String(open));
    if(open) input.focus(); else launcher.focus();
  }
  function addMessage(text,kind){
    const item=document.createElement('div');
    item.className='concept-chat-message concept-chat-message--'+kind;
    item.textContent=text;
    log.appendChild(item);
    log.scrollTop=log.scrollHeight;
  }
  function answer(question){
    addMessage(question,'user');
    window.setTimeout(()=>addMessage(reply,'bot'),180);
  }
  launcher.addEventListener('click',()=>setOpen(!panel.classList.contains('is-open')));
  close.addEventListener('click',()=>setOpen(false));
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const question=input.value.trim();
    if(!question)return;
    answer(question);
    input.value='';
  });
  root.querySelectorAll('.concept-chat-suggestions button').forEach(button=>{
    button.addEventListener('click',()=>answer(button.textContent));
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&panel.classList.contains('is-open'))setOpen(false);
  });
})();
