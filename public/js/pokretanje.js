/* ---- pokretanje ---- */
const F = {josrad:josRadForm,radkraj:radKrajForm,kopije:kopijeForm,obrisani:obrisaniForm,pozovi:pozoviForm,zkod:kodForm,dijeli:dijeliForm,wwho:whoForm,jostr:josTr,zab:zabForm,zavrsi:zavrsiForm,pokreni:pokreniForm,zasto:zastoForm,model:modelForm,pick:pickForm,sched:schedForm,wtask:wtaskForm,pass:passForm,reccode:recForm,delacc:delAccForm,wsched:wschedForm,wst:statusForm,wprio:prioForm,wdue:dueForm,wproj:wprojForm,wgoal:wgoalForm,wtime:wtimeForm,liveadd:liveAdd,after:afterForm,dose:doseForm,protein:protForm,item:itemForm,plan:planForm,log:logForm,skip:skipForm,daily:dailyForm,wake:wakeForm,work:workForm,move:moveForm,info:infoForm,food:foodForm,burn:burnForm,profile:profileForm,sup:supForm,injury:injForm,name:nameForm,topic:topicForm,folder:folderForm,gid:gidForm,lesson:lessonForm,interest:interestForm};
function open(name,arg){ cur = [name,arg]; F[name](arg) }
$('dlg').addEventListener('close',()=>{ if (!$('dlg').open) cur = null });
const openAdd = () => { if (V.tab!=='ob') V.offset = 0; V.tab==='ps' ? open('wtask',{kind:'task',project:items[V.wp]?V.wp:''}) : lastAdd && drafts[dkey(lastAdd)] ? open(...lastAdd) : open('pick') };
$('fab').onclick = openAdd;
const dismiss = () => { if (isAdd(cur) && drafts[dkey(cur)]) lastAdd = cur; $('dlg').close() };
{ const out = e => { const r = $('dlg').getBoundingClientRect(); return e.target===$('dlg') && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) }; let down = false; $('dlg').addEventListener('pointerdown',e=>{ down = out(e) }); $('dlg').addEventListener('click',e=>{ if (down && out(e)) dismiss(); down = false }); $('dlg').addEventListener('pointerup',e=>{ if (down && out(e)) setTimeout(()=>{ if (down && $('dlg').open){ down = false; dismiss() } },350) }); $('dlg').addEventListener('cancel',e=>{ e.preventDefault(); dismiss() }) }
function go(t){ dnSpremi(); if (t!=='tr') V.zab = null; if (t==='ed' && V.tab!=='ed'){ V.lesson = null; if (!V.vodic){ V.dn = null; V.dnO = false } } V.tab = t; $('app').replaceChildren(); if ($('dlg').open) $('dlg').close(); render(); scrollTo(0,0) }
/* izbornik ostaje isti element, pa se odabir prelijeva s jednog gumba na drugi */
const RED = [['home','Početna'],['ob','Obaveze'],['tr','Trening'],['ps','Posao'],['ed','Osobni kutak']];
function odaberi(k){ if (locked() && k!=='home' && V.tab!=='deal') return toast('Prvo pročitaj današnji pregled i klikni „Pročitao sam“.'); if (k==='ed'){ V.topic = null; V.lesson = null } if (k==='tr'){ V.log = null; V.tf = null } if (k==='ps'){ V.wt = null; V.wp = null } if (k==='ob'){ V.view = 'dan'; V.offset = 0; V.month = null } go(k) }
function izbornik(lock){
  const n = $('nav'); if (!n.childNodes.length) n.append(...RED.map(([k,t])=>h('button',{type:'button',name:k,onclick:()=>odaberi(k)}, svg(k), h('span',{textContent:t}))));
  for (const b of n.children){ const k = b.name, off = lock && k!=='home'; b.className = off?'off':''; off ? b.setAttribute('aria-disabled','true') : b.removeAttribute('aria-disabled'); b.setAttribute('aria-current',V.tab===k||(k==='tr'&&V.tab==='live')) }
}
/* prst na izborniku: zadrži i vuci lijevo ili desno, a kategorije se mijenjaju pod prstom */
{ const n = $('nav'); let s = null, gutaj = false;
  n.addEventListener('pointerdown',e=>{ gutaj = false; s = {id:e.pointerId,x:e.clientX,y:e.clientY,on:false,k:''} });
  n.addEventListener('pointermove',e=>{ if (!s || e.pointerId!==s.id || e.pointerType==='mouse' && !e.buttons) return; const uspr = innerWidth>=900; if (uspr) return;
    if (!s.on){ if (Math.abs(e.clientX-s.x)<10) return; s.on = true; n.classList.add('vuci'); try { n.setPointerCapture(s.id) } catch(x){} }
    const r = n.getBoundingClientRect(), k = RED[Math.max(0,Math.min(RED.length-1,Math.floor((e.clientX-r.left)/r.width*RED.length)))][0]; if (k!==s.k){ s.k = k; if (k!==V.tab) odaberi(k) } });
  const kraj = e => { if (!s || e.pointerId!==s.id) return; gutaj = s.on; s = null; n.classList.remove('vuci'); setTimeout(()=>{ gutaj = false },80) }; n.addEventListener('pointerup',kraj); n.addEventListener('pointercancel',kraj);
  n.addEventListener('click',e=>{ if (gutaj){ e.stopPropagation(); e.preventDefault(); gutaj = false } },true); }
/* povlačenje bilo gdje po zaslonu lijevo ili desno vodi na susjednu kategoriju */
{ const a = $('app'), D_ = document, rub_ = matchMedia('(display-mode:standalone)').matches || navigator.standalone ? 3 : 6; let s = null;
  const smije = e => innerWidth<900 && e.touches.length===1 && !$('dlg').open && RED.some(x=>x[0]===V.tab) && !locked() && !$('nav').hidden && !(V.tab==='ps'&&V.wt || V.tab==='tr'&&V.log) && !V.vodic && !e.target.closest?.('nav,dialog,#livebar,#toast,#fab,.seg,.vrp,.tabs2,.board,.gantt,input,textarea,select,video,.srt,.fot,.tri30') && !(e.target.closest?.('.opor .poz') && naTijelu(e.touches[0].clientX)) && e.touches[0].clientX>rub_ && e.touches[0].clientX<innerWidth-rub_;
  const kraj = ok => { if (!s) return; const {on,dx,t} = s, i = RED.findIndex(x=>x[0]===V.tab), cilj = RED[i+(dx<0?1:-1)]; s = null; if (!on) return; a.classList.remove('vuce');
    if (ok && cilj && (Math.abs(dx)>70 || Math.abs(dx)>28 && performance.now()-t<260)) odaberi(cilj[0]); else if (!RM.matches){ a.classList.add('vrati'); setTimeout(()=>a.classList.remove('vrati'),300) } a.style.removeProperty('--dx') };
  D_.addEventListener('touchstart',e=>{ s = smije(e) ? {x:e.touches[0].clientX,y:e.touches[0].clientY,dx:0,t:performance.now(),on:false} : null },{passive:true});
  D_.addEventListener('touchmove',e=>{ if (!s) return; if (e.touches.length>1) return kraj(false); const dx = e.touches[0].clientX-s.x, dy = e.touches[0].clientY-s.y;
    if (!s.on){ if (Math.abs(dy)>10 && Math.abs(dy)>Math.abs(dx)) return void(s = null); if (Math.abs(dx)<12 || Math.abs(dx)<Math.abs(dy)*1.3) return; s.on = true; a.classList.remove('ud','ul'); a.classList.add('vuce') }
    if (e.cancelable) e.preventDefault(); s.dx = dx; const i = RED.findIndex(x=>x[0]===V.tab), rub = !RED[i+(dx<0?1:-1)]; a.style.setProperty('--dx',dx*(rub?.2:.75)+'px') },{passive:false});
  D_.addEventListener('touchend',()=>kraj(true)); D_.addEventListener('touchcancel',()=>kraj(false)); }
/* prijelazi: nova stranica uđe sa strane, a otvorena stavka se raširi iz svoje kartice */
let potpis = '', dub = 0, redBr = 0, dodir = null, blokovi = {}, pil = null, vrpca = {};
document.addEventListener('click',e=>{ const b = e.target.closest?.('button,.tap,.card'); dodir = b && $('app').contains(b) ? {r:(b.closest('.it,.pcard,.red,.tr2,.tr3,.bcard')||b).getBoundingClientRect(),t:performance.now()} : null },true);
function prijelaz(root){
  const p = [V.tab,V.sub,V.view,V.wv,V.wt,V.wp,V.topic,V.lesson,V.log].join('|'), d = [V.tab==='ps'&&V.wt,V.tab==='tr'&&V.log,V.tab==='ed'&&V.topic,V.tab==='ed'&&V.lesson,V.tab==='rac',V.tab==='live'].filter(Boolean).length, r = Math.max(0,RED.findIndex(x=>x[0]===V.tab)), nova = p!==potpis, prvi = !potpis;
  root.className = ''; 
  if (nova && !prvi && !RM.matches){
    if (d>dub && dodir && performance.now()-dodir.t<800 && dodir.r.width){ scrollTo(0,0); const a = root.getBoundingClientRect(), o = dodir.r, px = n => Math.max(0,Math.round(n))+'px'; root.animate([{clipPath:`inset(${px(o.top-a.top)} ${px(a.right-o.right)} ${px(a.bottom-o.bottom)} ${px(o.left-a.left)} round 26px)`,opacity:.4},{opacity:1,offset:.35},{clipPath:`inset(0px 0px ${px(a.bottom-innerHeight)} 0px round 0px)`,opacity:1}],{duration:520,easing:'cubic-bezier(.25,.85,.25,1)'}) }
    else root.className = d<dub || r<redBr ? 'ul' : 'ud';
  } else if (prvi) root.className = 'ud';
  if (nova && !RM.matches) for (const e of root.querySelectorAll('.cnt')) broji(e);
  potpis = p; dub = d; redBr = r;
  /* vrpca s karticama ostaje gdje je bila, a odabrana kartica uđe u kadar */
  { const e = root.querySelector(':scope>.seg,:scope>.vrp,.tabs2:not(.in)'), x = e?.querySelector('[aria-pressed=true]'); if (x && e.scrollWidth>e.clientWidth+1){ e.scrollLeft = vrpca.t===V.tab?vrpca.x:0; e.scrollTo({left:x.offsetLeft-e.offsetLeft-(e.clientWidth-x.offsetWidth)/2,behavior:RM.matches?'auto':'smooth'}); e.onscroll = () => { vrpca = {t:V.tab,x:e.scrollLeft} } } }
  /* blokovi u rasporedu i oznaka dana u kalendaru kliznu na novo mjesto */
  if (V.tab==='ob'){ const k = String(V.offset), m = {}; for (const e of root.querySelectorAll('.bl[name]')){ const y = parseFloat(e.style.top), old = blokovi.k===k ? blokovi.m[e.name] : null; m[e.name] = y; if (old!=null && Math.abs(old-y)>1 && !RM.matches) e.animate([{transform:`translateY(${old-y}px)`},{transform:'none'}],{duration:750,easing:'cubic-bezier(.3,1.15,.3,1)'}) } blokovi = {k,m} }
  const q = root.querySelector('.cblock .pil'); if (q){ const b = q.parentNode, n = {x:b.offsetLeft,y:b.offsetTop,m:b.closest('.cblock').querySelector('h2').textContent}; if (pil && pil.m===n.m && !nova && (pil.x!==n.x||pil.y!==n.y) && !RM.matches) q.animate([{transform:`translate(${pil.x-n.x}px,${pil.y-n.y}px)`},{transform:'none'}],{duration:450,easing:'cubic-bezier(.3,1.2,.3,1)'}); pil = n } else pil = null;
}
/* brojke se pri ulasku odbroje do svoje vrijednosti */
function broji(e){ const t = e.textContent; if (!/\d/.test(t)) return; const t0 = performance.now(), f = () => { const x = Math.min(1,(performance.now()-t0)/750), k = 1-Math.pow(1-x,3); e.textContent = x<1 ? t.replace(/\d+/g,n=>Math.round(n*k)) : t; if (x<1 && e.isConnected) requestAnimationFrame(f); else e.textContent = t }; f() }
const visinaTrake = () => document.body.style.setProperty('--lb',$('livebar').hidden?'0px':$('livebar').offsetHeight+10+'px');
function render(){
  if (!ready) return;
  const root = $('app'), hello = isNewbie();
  if ([...root.querySelectorAll('video')].some(v=>!v.paused)) return;
  if (hello && $('wiz')) return;
  if (V.tab==='deal' && !deal) V.tab = 'home'; if (V.tab==='live' && !L) V.tab = 'tr';
  const lock = !hello && locked(); if (lock && !['deal','live','rac'].includes(V.tab)) V.tab = 'home';
  $('nav').hidden = hello; $('fab').hidden = hello || lock || !['ob','ps'].includes(V.tab);
  izbornik(lock); $('nav').querySelector('[name=ps]')?.classList.toggle('ima',!!window.racun && ZAJ.pozivi().length>0);
  const view = h('div'); (hello?renderHello:{home:renderHome,live:renderLive,kat:renderKat,tr:renderTr,ed:renderEd,ob:renderOb,ps:renderPs,rac:renderRac,deal:renderDeal}[V.tab])(view);
  document.body.dataset.tab = hello?'':V.tab; document.body.dataset.sub = V.tab==='tr'?V.sub:V.tab==='ob'?V.view:'';
  document.body.classList.toggle('pson',V.tab==='ps'&&!hello);
  root.replaceChildren(...(status?[h('p',{className:'warn',role:'alert',textContent:status})]:[]), ...[...view.childNodes].filter(n=>n.nodeType===1));
  drawBar(); document.body.classList.toggle('haslive',!$('livebar').hidden); visinaTrake(); stane(root); prijelaz(root);
  if (back && !hello){ const f = back; back = null; try { open(f.cur[0],f.cur[1]??undefined) } catch(e){} }
}
async function init(){
  if (window.racun) await openAccount();
  const timer = setTimeout(()=>{ if (!ready) $('app').replaceChildren(h('h1',{textContent:'Moj dan'}), h('p',{textContent:'Podaci se ne učitavaju. Provjeri internet i otvori ponovno.'})) },12000);
  let db = null, uid = null;
  try { const [d,u] = await Promise.all(['db','user'].map(n=>window.claude?.use(n) ?? null)); db = d; uid = u && await u.id() } catch(e){}
  Promise.resolve(window.claude?.use('downloads')).then(x=>{ dl = x; if (x && V.tab==='home' && !$('dlg').open) render() }).catch(()=>{});
  Promise.resolve(window.claude?.use('assets')).then(a=>assets=a).catch(()=>{});
  if (!db || !uid){ clearTimeout(timer); ready = true; status = 'Spremanje trenutno nije dostupno: ono što upišeš nestat će kad zatvoriš stranicu.'; return render() }
  col = db.collection('data/users/'+uid);
  col.onSnapshot(snap=>{
    if (snap.metadata?.fromCache && !snap.docs.length) return;
    items = {}; for (const d of snap.docs){ const o = {...d.data(),id:d.id}; if (d.id==='settings') settings = {...settings,...o}; else items[d.id] = o } if (window.racun) ZAJ.spoji(items);
    clearTimeout(timer); const lv = syncLive(); if (!ready && window.racun) ZAJ.plan(600); ready = true; const a = document.activeElement; if (V.tab==='live' && L && $('livewrap')){ if (lv && !(a && $('app').contains(a) && a.tagName==='INPUT')) render() } else if (!(a && $('app').contains(a) && /INPUT|SELECT|TEXTAREA/.test(a.tagName))) render();
  }, ()=>{ clearTimeout(timer); status = 'Veza sa spremištem je prekinuta. Otvori stranicu ponovno.'; ready = true; col = null; render() });
}
{
  const hot = window.claude?.hot, start = s => { if (s?.V){ V = {...V,...s.V}; deal = s.deal; Object.assign(drafts,s.drafts||{}); lastAdd = s.lastAdd||null; if (s.cur) back = s } init() };
  hot?.snapshot?.(()=>({V,deal,drafts,lastAdd,cur:cur&&cur.slice(0,2)}));
  if (hot?.ready) hot.ready(start); else start(hot?.data);
}
setInterval(()=>{ const a = document.activeElement; if (!$('dlg').open && V.tab!=='deal' && V.tab!=='live' && !(a && $('app').contains(a) && /INPUT|SELECT|TEXTAREA/.test(a.tagName))) render() }, 60000);
