/* ---- pokretanje ---- */
const F = {pick:pickForm,sched:schedForm,wtask:wtaskForm,pass:passForm,reccode:recForm,delacc:delAccForm,wsched:wschedForm,wst:statusForm,wprio:prioForm,wdue:dueForm,wproj:wprojForm,wgoal:wgoalForm,wtime:wtimeForm,liveadd:liveAdd,after:afterForm,dose:doseForm,protein:protForm,item:itemForm,plan:planForm,log:logForm,skip:skipForm,daily:dailyForm,wake:wakeForm,work:workForm,move:moveForm,info:infoForm,food:foodForm,burn:burnForm,profile:profileForm,sup:supForm,injury:injForm,name:nameForm,topic:topicForm,folder:folderForm,gid:gidForm,lesson:lessonForm,interest:interestForm};
function open(name,arg){ cur = [name,arg]; F[name](arg) }
$('dlg').addEventListener('close',()=>{ if (!$('dlg').open) cur = null });
const openAdd = () => { if (!['ob','cl'].includes(V.tab)) V.offset = 0; V.tab==='ps' ? open('wtask',{kind:'task',project:items[V.wp]?V.wp:''}) : lastAdd && drafts[dkey(lastAdd)] ? open(...lastAdd) : open('pick') };
$('fab').onclick = openAdd;
const dismiss = () => { if (isAdd(cur) && drafts[dkey(cur)]) lastAdd = cur; $('dlg').close() };
{ const out = e => { const r = $('dlg').getBoundingClientRect(); return e.target===$('dlg') && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) }; let down = false; $('dlg').addEventListener('pointerdown',e=>{ down = out(e) }); $('dlg').addEventListener('click',e=>{ if (down && out(e)) dismiss(); down = false }); $('dlg').addEventListener('cancel',e=>{ e.preventDefault(); dismiss() }) }
function go(t){ if (t==='ed' && V.tab!=='ed') V.lesson = null; V.tab = t; $('app').replaceChildren(); if ($('dlg').open) $('dlg').close(); render(); scrollTo(0,0) }
function render(){
  if (!ready) return;
  const root = $('app'), hello = isNewbie();
  if ([...root.querySelectorAll('video')].some(v=>!v.paused)) return;
  if (hello && $('wiz')) return;
  if (V.tab==='deal' && !deal) V.tab = 'home'; if (V.tab==='live' && !L) V.tab = 'tr';
  const lock = !hello && locked(); if (lock && !['deal','live','rac'].includes(V.tab)) V.tab = 'home';
  $('nav').hidden = hello; $('fab').hidden = hello || lock || !['ob','cl','ps'].includes(V.tab);
  $('nav').replaceChildren(...[['home','Početna'],['tr','Trening'],['ed','Edukacija'],['ps','Posao'],['ob','Obaveze'],['cl','Kalendar']].map(([k,n])=>{ const off = lock && k!=='home', b = h('button',{type:'button',className:off?'off':'',onclick:()=>{ if (off) return toast('Prvo pročitaj današnji pregled i klikni „Pročitao sam“.'); if (k==='ed'){ V.topic = null; V.lesson = null } if (k==='tr') V.log = null; if (k==='ps'){ V.wt = null; V.wp = null } if (k==='ob'||k==='cl'){ V.offset = 0; V.month = null } go(k) }}, svg(k), h('span',{textContent:n})); b.setAttribute('aria-current',V.tab===k||(k==='tr'&&V.tab==='live')); if (off) b.setAttribute('aria-disabled','true'); return b }));
  const view = h('div'); (hello?renderHello:{home:renderHome,live:renderLive,kat:renderKat,tr:renderTr,ed:renderEd,ob:renderOb,cl:renderCl,ps:renderPs,rac:renderRac,deal:renderDeal}[V.tab])(view);
  document.body.dataset.tab = hello?'':V.tab; document.body.dataset.sub = V.tab==='tr'?V.sub:V.tab==='ob'?V.view:V.tab==='cl'?V.cview:'';
  document.body.classList.toggle('pson',V.tab==='ps'&&!hello);
  root.replaceChildren(...(status?[h('p',{className:'warn',role:'alert',textContent:status})]:[]), ...[...view.childNodes].filter(n=>n.nodeType===1));
  drawBar(); document.body.classList.toggle('haslive',!$('livebar').hidden);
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
    items = {}; for (const d of snap.docs){ const o = {...d.data(),id:d.id}; if (d.id==='settings') settings = {...settings,...o}; else items[d.id] = o }
    clearTimeout(timer); const lv = syncLive(); ready = true; const a = document.activeElement; if (V.tab==='live' && L && $('livewrap')){ if (lv && !(a && $('app').contains(a) && a.tagName==='INPUT')) render() } else if (!(a && $('app').contains(a) && /INPUT|SELECT|TEXTAREA/.test(a.tagName))) render();
  }, ()=>{ clearTimeout(timer); status = 'Veza sa spremištem je prekinuta. Otvori stranicu ponovno.'; ready = true; col = null; render() });
}
{
  const hot = window.claude?.hot, start = s => { if (s?.V){ V = {...V,...s.V}; deal = s.deal; Object.assign(drafts,s.drafts||{}); lastAdd = s.lastAdd||null; if (s.cur) back = s } init() };
  hot?.snapshot?.(()=>({V,deal,drafts,lastAdd,cur:cur&&cur.slice(0,2)}));
  if (hot?.ready) hot.ready(start); else start(hot?.data);
}
setInterval(()=>{ const a = document.activeElement; if (!$('dlg').open && V.tab!=='deal' && V.tab!=='live' && !(a && $('app').contains(a) && /INPUT|SELECT|TEXTAREA/.test(a.tagName))) render() }, 60000);
