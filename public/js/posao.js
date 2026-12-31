/* ---- posao: projekti, ciljevi, zadaci, ploča i vrijeme ----
   Poslovni zadatak je običan zadatak (kind 'task') s kategorijom 'ps', pa se sam uklapa u raspored kad mu se odredi dan. */
const WST = {todo:'Za napraviti',doing:'U tijeku',wait:'Čeka',done:'Gotovo'};
const PST = {on:'Aktivno',pause:'Na čekanju',done:'Završeno'};
const PRIO = {1:'Visoka važnost',2:'Srednja važnost',3:'Niska važnost'};
const REP = {'':'Ne ponavlja se',day:'Svaki dan',week:'Svaki tjedan',month:'Svaki mjesec'};
const wtasks = () => kind('task').filter(t=>t.cat==='ps');
const wst = t => t.doneOn ? 'done' : t.st || 'todo';
const projs = () => kind('wproj').sort((a,b)=>(a.st==='done')-(b.st==='done')||a.title.localeCompare(b.title,'hr'));
const goalsW = () => kind('wgoal').sort((a,b)=>!!a.doneOn-!!b.doneOn||(a.due||'9')<(b.due||'9')?-1:1);
const pName = id => items[id]?.kind==='wproj' ? items[id].title : '';
const late = t => !t.doneOn && t.due && t.due<today();
const wsort = (a,b) => [a.due||'9999',a.prio||2,a.id].join()<[b.due||'9999',b.prio||2,b.id].join()?-1:1;
const monday = () => { const t = today(); return addDays(t,-((D(t).getDay()+6)%7)) };
const spent = f => kind('wtime').filter(f).reduce((a,x)=>a+x.min,0);

/* gotovo; zadatak koji se ponavlja odmah otvara sljedeći */
function shiftDate(d, rep){ if (!d) return d; if (rep==='day') return addDays(d,1); if (rep==='week') return addDays(d,7);
  const x = D(d), day = x.getDate(); x.setDate(1); x.setMonth(x.getMonth()+1); x.setDate(Math.min(day,new Date(x.getFullYear(),x.getMonth()+1,0).getDate())); return iso(x) }
function wDone(t, key){
  if (t.doneOn){ const n = items[t.nextId]; if (n && !n.doneOn) remove(n.id,true); return save({...t,doneOn:null,nextId:null}) }
  if (items.wrun?.task===t.id) stopRun(true);
  let nextId = null;
  if (t.rep){ let due = t.due||key||today(); do due = shiftDate(due,t.rep); while (due<today()); nextId = newId(); save({...t,id:nextId,due,date:'',time:'',st:'todo',doneOn:null,nextId:null,subs:(t.subs||[]).map(s=>({...s,ok:false}))},true) }
  save({...t,doneOn:key||today(),nextId}); toast(nextId?'Gotovo. Sljedeći rok je '+short(items[nextId].due):'Gotovo: '+t.title);
}
const setSt = (t,s) => s==='done' ? (t.doneOn||wDone(t)) : save({...t,st:s,doneOn:null});

/* mjerenje vremena */
function startRun(id){ if (items.wrun) stopRun(true); const t = items[id]; if (!t.doneOn && wst(t)!=='doing') save({...t,st:'doing'},true); save({id:'wrun',kind:'wrun',task:id,start:Date.now()}) }
function stopRun(quiet){ const r = items.wrun; if (!r) return; const min = Math.round((Date.now()-r.start)/6e4), t = items[r.task];
  if (min>=1) save({id:newId(),kind:'wtime',task:r.task,title:t?.title||'Rad',project:t?.project||'',...(t?.demo?{demo:true}:{}),date:iso(new Date(r.start)),min:Math.min(min,1440)},true);
  remove('wrun',quiet); if (!quiet) toast(min>=1?'Zabilježeno: '+mins(min):'Manje od minute, nije zabilježeno.') }
const wtick = () => { const e = $('wclock'), r = items.wrun; if (e && r) e.textContent = clock((Date.now()-r.start)/1000) };
setInterval(wtick,1000);
const runBox = () => { const r = items.wrun; return r && h('div',{className:'card ps'}, h('div',{className:'sp'}, h('div',{className:'grow tap',onclick:()=>openTask(r.task)}, h('b',{textContent:items[r.task]?.title||'Rad'}), h('div',{className:'num',id:'wclock',role:'timer',style:'font-size:26px',textContent:clock((Date.now()-r.start)/1000)})), btn('Zaustavi',()=>stopRun(),'p'))) };

/* obrasci */
const projOpts = v => [['','Bez projekta'],...projs().filter(p=>p.st!=='done'||p.id===v).map(p=>[p.id,p.title])];
const wdel = id => id && btn('Obriši',arm(()=>{ delete drafts[dkey(cur)]; const k = items[id]?.kind;
  if (k==='wproj') for (const x of Object.values(items)) if (x.project===id) save({...x,project:''},true);
  if (k==='wgoal') for (const x of wtasks()) if (x.goal===id) save({...x,goal:''},true);
  if (items.wrun?.task===id) remove('wrun',true); if (V.wt===id) V.wt = null; if (V.wp===id) V.wp = null; $('dlg').close(); remove(id) }));
function wtaskForm(t={}){
  form(t.id?'Uredi zadatak':'Poslovni zadatak',[{name:'title',label:'Što treba napraviti',value:t.title},
    {name:'project',half:1,label:'Projekt',options:projOpts(t.project),value:t.project||''},{name:'goal',half:1,label:'Cilj',options:[['','Bez cilja'],...goalsW().filter(g=>!g.doneOn||g.id===t.goal).map(g=>[g.id,g.title])],value:t.goal||''},
    {name:'due',half:1,label:'Rok (po želji)',type:'date',value:t.due},{name:'prio',half:1,label:'Važnost',options:[[1,'Visoka'],[2,'Srednja'],[3,'Niska']],value:t.prio||2},
    {name:'dur',half:1,label:'Procjena (min)',type:'number',value:t.dur||60},{name:'rep',half:1,label:'Ponavljanje',options:Object.entries(REP),value:t.rep||''},
    {name:'subs',label:'Koraci, svaki u svoj red (po želji)',type:'area',value:(t.subs||[]).map(s=>s.t).join('\n')},{name:'note',label:'Bilješka (po želji)',type:'area',value:t.note}],v=>{
    if (!v.title) return 'Upiši što treba napraviti.'; const dur = +v.dur; if (!(dur>0 && dur<=960)) return 'Procjena mora biti od 1 do 960 min.';
    const old = Object.fromEntries((t.subs||[]).map(s=>[s.t,s.ok]));
    save({flex:'yes',st:'todo',...t,...v,kind:'task',cat:'ps',id:t.id||newId(),dur,min:Math.min(dur,30),prio:+v.prio,subs:v.subs.split('\n').map(x=>x.trim()).filter(Boolean).slice(0,50).map(x=>({t:x,ok:!!old[x]}))}) },{extra:wdel(t.id)});
}
function wschedForm(id){ const t = items[id]; if (!t) return;
  form('Kad ćeš to raditi?',[{name:'date',half:1,label:'Dan',type:'date',value:t.date&&t.date>=today()?t.date:today()},{name:'time',half:1,label:'Vrijeme (prazno = samo nađe)',type:'time',value:t.time},{name:'dur',label:'Koliko dugo (min)',type:'number',value:t.dur||60},flexField(flexOf(t))],v=>{
    if (!v.date) return 'Odaberi dan.'; if (!(+v.dur>0 && +v.dur<=960)) return 'Trajanje mora biti od 1 do 960 min.'; save({...t,date:v.date,time:v.time,dur:+v.dur,min:Math.min(+v.dur,30),flex:v.flex}); toast('Dodano u raspored: '+short(v.date)) },
  {check:v=>v.date&&v.time&&+v.dur>0?clash(v.date,hm(v.time),+v.dur,t.id):null,note:t.title+(t.due?', rok '+short(t.due):''),info:v=>t.due&&v.date>t.due?'Ovo je nakon roka.':'',extra:t.date&&btn('Makni iz rasporeda',()=>{ save({...t,date:'',time:''}); $('dlg').close() })}); }
function wprojForm(p={}){ form(p.id?'Uredi projekt':'Novi projekt',[{name:'title',label:'Naziv',value:p.title},{name:'client',half:1,label:'Klijent (po želji)',value:p.client},{name:'due',half:1,label:'Rok (po želji)',type:'date',value:p.due},{name:'st',label:'Stanje',options:Object.entries(PST),value:p.st||'on'},{name:'note',label:'Bilješke, linkovi, dogovori',type:'area',value:p.note}],v=>{ if (!v.title) return 'Upiši naziv.'; save({...p,...v,kind:'wproj',id:p.id||newId()}) },{extra:wdel(p.id)}) }
function wgoalForm(g={}){ form(g.id?'Uredi cilj':'Novi cilj',[{name:'title',label:'Što želiš postići',value:g.title,ph:'npr. 2 nova klijenta mjesečno'},{name:'why',label:'Zašto ti je važno (po želji)',value:g.why},{name:'type',label:'Kako mjerimo napredak',options:[['tasks','Po obavljenim zadacima'],['num','Brojkom']],value:g.type||'tasks'},{name:'target',half:1,label:'Ciljna brojka',type:'number',value:g.target},{name:'unit',half:1,label:'Čega',value:g.unit,ph:'npr. klijenata'},{name:'due',half:1,label:'Do kada (po želji)',type:'date',value:g.due},{name:'project',half:1,label:'Projekt',options:projOpts(g.project),value:g.project||''}],v=>{
  if (!v.title) return 'Upiši cilj.'; if (v.type==='num' && !(num(v.target)>0)) return 'Upiši ciljnu brojku.'; save({cur:0,...g,...v,target:num(v.target)||0,kind:'wgoal',id:g.id||newId()}) },{show:v=>({target:v.type==='num',unit:v.type==='num'}),extra:wdel(g.id)}) }
function wtimeForm(){ const l = wtasks().filter(t=>!t.doneOn||t.doneOn>=addDays(today(),-7)).sort(wsort);
  form('Upiši vrijeme',[{name:'task',label:'Zadatak',options:[['','Bez zadatka'],...l.map(t=>[t.id,t.title])],value:V.wt||''},{name:'title',label:'Što si radio',value:''},{name:'date',half:1,label:'Dan',type:'date',value:today()},{name:'min',half:1,label:'Koliko minuta',type:'number'}],v=>{
    const t = items[v.task], min = Math.round(num(v.min)); if (!t && !v.title) return 'Odaberi zadatak ili upiši što si radio.'; if (!v.date) return 'Odaberi dan.'; if (!(min>0 && min<=1440)) return 'Upiši minute.'; save({id:newId(),kind:'wtime',task:v.task,title:t?t.title:v.title,project:t?.project||'',date:v.date,min}) },{show:v=>({title:!v.task})}) }

/* dijelovi prikaza */
const openTask = id => { if (items[id]){ V.wt = id; go('ps') } };
const wmeta = t => [pName(t.project),t.due&&!t.doneOn&&(late(t)?'kasni od '+short(t.due):'rok '+(t.due===today()?'danas':short(t.due))),t.subs?.length&&t.subs.filter(s=>s.ok).length+'/'+t.subs.length+' koraka',!t.doneOn&&t.prio===1&&'važno',t.rep&&!t.doneOn&&REP[t.rep].toLowerCase(),!t.doneOn&&t.date&&'u rasporedu '+(t.date<=today()?'danas':short(t.date))+(t.time&&t.date>=today()?' u '+t.time:''),t.doneOn&&'gotovo '+short(t.doneOn)].filter(Boolean).join(' · ');
const wrow = (t,sched) => h('div',{className:'it ps'+(t.doneOn?' done':'')}, check(!!t.doneOn,t.title,()=>wDone(t)), h('div',{className:'grow tap',onclick:()=>openTask(t.id)}, h('b',{textContent:t.title}), h('div',{className:late(t)?'warn':'mute',style:'font-size:14px',textContent:wmeta(t)})), sched && !t.doneOn && !t.date ? btn('Zakaži',()=>open('wsched',t.id)) : ibtn('r','Otvori: '+t.title,()=>openTask(t.id)));
const wlist = (title,l,sched) => l.length>0 && sec(title+' ('+l.length+')', h('div',{className:'card',style:'gap:0;padding-block:8px'}, ...l.map(t=>wrow(t,sched))));
function quick(){ const i = h('input',{id:'wquick',type:'text',maxLength:200,placeholder:'Novi zadatak, pa Enter',ariaLabel:'Brzi zadatak',autocomplete:'off'});
  return h('form',{className:'quick',onsubmit:e=>{ e.preventDefault(); const t = i.value.trim(); if (!t) return i.focus(); i.value = ''; i.blur(); save({id:newId(),kind:'task',cat:'ps',title:t,project:V.wt?'':V.wp||'',goal:'',prio:2,dur:60,min:30,flex:'yes',st:'todo',subs:[],date:'',time:''}); $('wquick')?.focus() }}, i, h('button',{className:'p',textContent:'Dodaj'})) }
function goalProg(g){ if (g.type==='num') return {p:g.target?g.cur/g.target:0,txt:`${kgT(g.cur||0)} od ${kgT(g.target)} ${g.unit||''}`.trim()}; const l = wtasks().filter(t=>t.goal===g.id), d = l.filter(t=>t.doneOn).length; return {p:l.length?d/l.length:0,txt:l.length?`zadaci: ${d} od ${l.length}`:'još nema zadataka'} }
function goalCard(g){ const x = goalProg(g), over = !g.doneOn && g.due && g.due<today(), add = n => save({...g,cur:Math.max(0,Math.round(((g.cur||0)+n)*100)/100)});
  return h('div',{className:'card ps'+(g.doneOn?' done':'')}, h('div',{className:'sp'}, h('div',{className:'grow'}, h('b',{textContent:g.title,style:'font-size:18px'}), h('div',{className:over?'warn':'mute',style:'font-size:14px',textContent:[pName(g.project),g.doneOn?'postignuto '+short(g.doneOn):g.due&&(over?'rok je prošao ':'do ')+short(g.due)].filter(Boolean).join(' · ')})), ibtn('r','Uredi cilj: '+g.title,()=>open('wgoal',g))),
    g.why && h('p',{textContent:g.why}), h('div',{className:'meter'}, h('i',{style:`width:${Math.min(100,x.p*100)}%`})), h('div',{className:'sp'}, h('span',{className:'mute',textContent:x.txt}), h('span',{className:'num',textContent:Math.round(x.p*100)+' %'})),
    h('div',{className:'row'}, !g.doneOn && g.type==='num' && [btn('−1',()=>add(-1)),btn('+1',()=>add(1))], !g.doneOn && g.type!=='num' && btn('Dodaj zadatak',()=>open('wtask',{kind:'g'+g.id,goal:g.id,project:g.project})), btn(g.doneOn?'Vrati':'Postignuto',()=>save({...g,doneOn:g.doneOn?null:today()}),x.p>=1&&!g.doneOn?'p':''))) }

/* primjer: sve što doda nosi oznaku demo, pa se briše jednim klikom, bez diranja pravih podataka */
const demoItems = () => Object.values(items).filter(x=>x.demo);
function addDemo(){
  const t = today(), d = n => addDays(t,n), id = () => newId(), P1 = id(), P2 = id(), G1 = id(), G2 = id(), T1 = id(), T2 = id(), T3 = id(), all = [];
  const task = (i,title,o) => all.push({id:i||id(),kind:'task',cat:'ps',title,project:'',goal:'',prio:2,dur:60,min:30,flex:'yes',st:'todo',subs:[],date:'',time:'',due:'',note:'',rep:'',...o}), subs = (...s) => s.map(x=>({t:x.replace(/^\+/,''),ok:x[0]==='+'}));
  all.push({id:P1,kind:'wproj',title:'Web stranica za kafić',client:'Kafić Lavanda',st:'on',due:d(18),note:'Dogovoreno: početna, cjenik i kontakt.\nKlijent šalje slike.'},{id:P2,kind:'wproj',title:'Moje reklame',client:'',st:'on',due:'',note:'Dvije objave tjedno.'},
    {id:G1,kind:'wgoal',title:'2 nova klijenta mjesečno',why:'Da imam stalan prihod',type:'num',cur:1,target:2,unit:'klijenta',due:d(30),project:''},{id:G2,kind:'wgoal',title:'Predati stranicu na vrijeme',why:'',type:'tasks',cur:0,target:0,unit:'',due:d(18),project:P1});
  task(T1,'Složiti početnu stranicu',{project:P1,goal:G2,prio:1,st:'doing',due:d(2),dur:120,date:t,subs:subs('+Skica','+Odabrati boje','Ubaciti slike','Provjeriti na mobitelu'),note:'Klijent voli jednostavno i svijetlo.'});
  task(T2,'Poslati ponudu frizerskom salonu',{goal:G1,prio:1,due:d(-1),dur:30,note:'Tražili su cijenu za stranicu i održavanje.'});
  task('','Složiti cjenik',{project:P1,goal:G2,due:d(5),dur:90}); task('','Dobiti slike od klijenta',{project:P1,goal:G2,st:'wait',due:d(3),dur:15});
  task(T3,'Dogovoriti sadržaj stranice',{project:P1,goal:G2,st:'todo',doneOn:t}); task('','Objava na Instagramu',{project:P2,due:d(1),dur:45,rep:'week'}); task('','Istražiti novi alat za fakture',{prio:3});
  all.push({id:id(),kind:'wtime',task:T3,title:'Dogovoriti sadržaj stranice',project:P1,date:t,min:50},{id:id(),kind:'wtime',task:T1,title:'Složiti početnu stranicu',project:P1,date:t,min:75});
  for (const x of all) save({...x,demo:true},true); V.wv = 'pregled'; V.wt = null; V.wp = null; render(); scrollTo(0,0); toast('Primjer je dodan. Slobodno klikaj po njemu.');
}
function delDemo(){
  const ids = new Set(demoItems().map(x=>x.id)); if (ids.has(items.wrun?.task)) remove('wrun',true); if (items.undo?.before?.some(b=>ids.has(b.id))) remove('undo',true);
  for (const x of Object.values(items)) if (!x.demo && (ids.has(x.project)||ids.has(x.goal)||ids.has(x.task))) save({...x,project:ids.has(x.project)?'':x.project||'',...(x.goal!==undefined?{goal:ids.has(x.goal)?'':x.goal}:{}),...(x.task!==undefined?{task:ids.has(x.task)?'':x.task}:{})},true);
  for (const i of ids) remove(i,true); V.wt = null; V.wp = null; V.wf = ''; render(); toast('Primjer je obrisan. Tvoji podaci su ostali.');
}
const demoBox = () => demoItems().length>0 && h('div',{className:'card'}, h('div',{className:'sp'}, h('div',{className:'grow'}, h('b',{textContent:'Gledaš izmišljeni primjer'}), mute('Klikaj, mijenjaj i isprobaj sve. Brisanje primjera ne dira tvoje podatke.')), btn('Obriši primjer',arm(delDemo))));

/* stranice */
function renderPs(root){
  if (V.wt && items[V.wt]) return wTaskPage(root,items[V.wt]); V.wt = null;
  root.append(h('h1',{textContent:'Posao'}), seg([['pregled','Pregled'],['zadaci','Zadaci'],['ploca','Ploča'],['ciljevi','Ciljevi'],['projekti','Projekti'],['vrijeme','Vrijeme']],V.wv||'pregled',k=>{ V.wv = k; V.wp = null; render() }));
  const db = demoBox(); if (db) root.append(db);
  const r = runBox(); if (r) root.append(r);
  ({pregled:wHome,zadaci:wTasks,ploca:wBoard,ciljevi:wGoals,projekti:wProjs,vrijeme:wTime}[V.wv]||wHome)(root);
}
function wHome(root){
  const t = today(), l = wtasks().filter(x=>!x.doneOn), mon = monday(), done = wtasks().filter(x=>x.doneOn>=mon).length, wk = spent(x=>x.date>=mon), day = l.filter(x=>x.date && x.date<=t).sort(wsort), rest = l.filter(x=>!day.includes(x) && x.st!=='wait').sort(wsort);
  const top = [...rest].sort((a,b)=>{ const s = x => (late(x)?0:x.due&&x.due<=addDays(t,2)?1:x.prio===1?2:x.st==='doing'?3:x.due?4:5); return s(a)-s(b)||wsort(a,b) }).slice(0,3), soon = rest.filter(x=>x.due&&x.due<=addDays(t,7)&&!top.includes(x)), g = goalsW().filter(x=>!x.doneOn);
  root.append(quick(), h('div',{className:'stats'}, ...[[l.length,'otvoreno'],[l.filter(late).length,'kasni'],[done,'gotovo ovaj tjedan'],[wk?mins(wk):'0 min','rada ovaj tjedan']].map(([n,x])=>h('div',{className:'card'}, h('b',{className:'num',textContent:n}), mute(x)))));
  if (!wtasks().length && !projs().length && !g.length) root.append(h('div',{className:'card'}, h('p',{textContent:'Kreni od cilja ili projekta, pa ga razbij na zadatke. Ili samo gore upiši prvi zadatak.'}), h('div',{className:'row'}, btn('Novi cilj',()=>open('wgoal'),'p'), btn('Novi projekt',()=>open('wproj')), btn('Pokaži mi primjer',addDemo))));
  root.append(...[wlist('Danas u rasporedu',day), wlist('Najvažnije sljedeće',top,true), wlist('Rok u idućih 7 dana',soon,true), wlist('Čeka na nekoga',l.filter(x=>x.st==='wait'&&!day.includes(x)).sort(wsort)), g.length>0 && sec('Ciljevi', ...g.slice(0,3).map(goalCard))].filter(Boolean));
  if (!demoItems().length && (wtasks().length||projs().length||g.length)) root.append(h('div',{className:'row'}, btn('Pokaži mi primjer',addDemo)));
}
function wTasks(root){
  const q = h('input',{id:'wsearch',type:'text',placeholder:'Traži zadatak',ariaLabel:'Traži zadatak',value:V.wq||'',oninput:e=>{ V.wq = e.target.value; draw() }}), sel = h('select',{ariaLabel:'Projekt',onchange:e=>{ V.wf = e.target.value; draw() }}, h('option',{value:'',textContent:'Svi projekti'}), ...projs().map(p=>h('option',{value:p.id,textContent:p.title}))); sel.value = V.wf||''; if (sel.selectedIndex<0){ V.wf = ''; sel.value = '' }
  const box = h('div',{className:'col'}), draw = () => { const t = today(), eow = addDays(monday(),6), nq = norm(V.wq), l = wtasks().filter(x=>(!V.wf||x.project===V.wf)&&(!nq||norm(x.title+' '+(x.note||'')+' '+pName(x.project)).includes(nq))).sort(wsort), o = l.filter(x=>!x.doneOn), d = l.filter(x=>x.doneOn).sort((a,b)=>a.doneOn<b.doneOn?1:-1);
    const parts = [wlist('Kasni',o.filter(late),true),wlist('Danas',o.filter(x=>x.due===t),true),wlist('Ovaj tjedan',o.filter(x=>x.due>t&&x.due<=eow),true),wlist('Kasnije',o.filter(x=>x.due>t&&x.due>eow),true),wlist('Bez roka',o.filter(x=>!x.due),true),V.wd&&wlist('Gotovo',d.slice(0,100))].filter(Boolean);
    box.replaceChildren(...(parts.length?parts:[mute(l.length?'Sve je gotovo.':'Nema zadataka.')]), h('div',{className:'row'}, btn('Novi zadatak',()=>open('wtask',{kind:'task',project:V.wf||''}),'p'), d.length>0 && btn(V.wd?'Sakrij gotove':`Prikaži gotove (${d.length})`,()=>{ V.wd = !V.wd; draw() }))) };
  draw(); root.append(h('div',{className:'half2'}, q, sel), box);
}
function wBoard(root, only){
  const t = today(), all = wtasks().filter(x=>!only||x.project===only), ks = Object.keys(WST);
  root.append(h('div',{className:'board'}, ...ks.map((s,i)=>{ let l = all.filter(x=>wst(x)===s).sort(wsort); if (s==='done') l = l.filter(x=>x.doneOn>=addDays(t,-14)).sort((a,b)=>a.doneOn<b.doneOn?1:-1);
    return h('section',{className:'bcol',ondragover:e=>{ e.preventDefault(); e.currentTarget.classList.add('over') },ondragleave:e=>{ if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.classList.remove('over') },ondrop:e=>{ e.preventDefault(); e.currentTarget.classList.remove('over'); const x = items[e.dataTransfer.getData('text/plain')]; if (x?.cat==='ps' && wst(x)!==s) setSt(x,s) }}, h('div',{className:'sp'}, h('h2',{textContent:WST[s],style:'font-size:17px'}), h('span',{className:'num mute',textContent:l.length})),
      ...l.map(x=>h('div',{className:'bcard ps',draggable:true,ondragstart:e=>{ e.dataTransfer.setData('text/plain',x.id); e.dataTransfer.effectAllowed = 'move' }}, h('div',{className:'tap',onclick:()=>openTask(x.id)}, h('b',{textContent:x.title}), h('div',{className:late(x)?'warn':'mute',style:'font-size:14px',textContent:wmeta(x)})),
        h('div',{className:'sp'}, i>0 ? ibtn('l',`Pomakni u ${WST[ks[i-1]]}: ${x.title}`,()=>setSt(x,ks[i-1])) : h('span'), i<3 ? ibtn('r',`Pomakni u ${WST[ks[i+1]]}: ${x.title}`,()=>setSt(x,ks[i+1])) : h('span')))), !l.length && mute(s==='done'?'Ništa zadnjih 14 dana':'Prazno')) })),
    mute('Zadatke pomičeš strelicama, a na kompjuteru ih možeš i povući.'), h('div',{className:'row'}, btn('Novi zadatak',()=>open('wtask',{kind:'task',project:only||''}),'p')));
}
function wGoals(root){
  const g = goalsW(), o = settings.goals, hint = o?.pg && !g.some(x=>x.title===o.pg);
  root.append(h('div',{className:'row'}, btn('Novi cilj',()=>open('wgoal'),'p')));
  if (hint) root.append(h('div',{className:'card'}, h('p',{textContent:`Pri upoznavanju si upisao cilj: „${o.pg}“.`}), h('div',{}, btn('Dodaj ga ovdje',()=>open('wgoal',{title:o.pg})))));
  root.append(...g.filter(x=>!x.doneOn).map(goalCard)); if (!g.length && !hint) root.append(mute('Dobar cilj ima brojku ili rok, npr. „2 nova klijenta do kraja ožujka“.'));
  const d = g.filter(x=>x.doneOn); if (d.length) root.append(sec('Postignuto', ...d.map(goalCard)));
}
function wProjs(root){
  const p = V.wp && items[V.wp], T = id => wtasks().filter(t=>t.project===id);
  if (p){ const l = T(p.id), d = l.filter(t=>t.doneOn).length, min = spent(x=>x.project===p.id);
    root.append(h('div',{className:'sp'}, h('div',{className:'row nw'}, ibtn('l','Svi projekti',()=>{ V.wp = null; render() }), h('div',{}, h('h2',{textContent:p.title}), mute([p.client,PST[p.st],p.due&&'rok '+short(p.due),min&&'utrošeno '+mins(min)].filter(Boolean).join(' · ')))), btn('Uredi',()=>open('wproj',p))),
      h('div',{className:'ps',style:'display:grid;gap:6px'}, h('div',{className:'meter'}, h('i',{style:`width:${l.length?d/l.length*100:0}%`})), mute(`Zadaci: ${d} od ${l.length}`)), quick());
    if (p.note) root.append(sec('Bilješke', h('div',{className:'card'}, noteEl(p.note))));
    const g = goalsW().filter(x=>x.project===p.id); if (g.length) root.append(sec('Ciljevi', ...g.map(goalCard))); return wBoard(root,p.id) }
  root.append(h('div',{className:'row'}, btn('Novi projekt',()=>open('wproj'),'p'))); const all = projs(); if (!all.length) root.append(mute('Projekt okuplja zadatke, rok, bilješke i utrošeno vrijeme.'));
  root.append(...all.map(p=>{ const l = T(p.id), d = l.filter(t=>t.doneOn).length, k = l.filter(late).length; return h('div',{className:'card ps tap',onclick:()=>{ V.wp = p.id; go('ps') }}, h('div',{className:'sp'}, h('div',{className:'grow'}, h('b',{textContent:p.title,style:'font-size:18px'}), mute([p.client,PST[p.st||'on'],p.due&&'rok '+short(p.due)].filter(Boolean).join(' · '))), ibtn('r','Otvori: '+p.title,()=>{})), h('div',{className:'meter'}, h('i',{style:`width:${l.length?d/l.length*100:0}%`})), h('div',{className:'sp'}, mute(l.length?`zadaci: ${d} od ${l.length}`:'još nema zadataka'), k>0 && h('span',{className:'warn',textContent:'kasni: '+k}))) }));
}
/* linkovi u bilješkama */
function noteEl(s){ const p = h('p',{className:'body-text'}); for (const x of s.split(/(https?:\/\/[^\s<>"]+)/)) p.append(/^https?:\/\//.test(x) ? h('a',{href:x,target:'_blank',rel:'noopener noreferrer',textContent:x}) : x); return p }
function wTaskPage(root,t){
  const upd = o => save({...t,...o}), run = items.wrun?.task===t.id, min = spent(x=>x.task===t.id), subs = t.subs||[], add = h('input',{id:'wsub',type:'text',placeholder:'Novi korak, pa Enter',ariaLabel:'Novi korak',maxLength:200});
  root.append(h('div',{className:'row nw'}, ibtn('l','Natrag',()=>{ V.wt = null; render() }), h('div',{}, h('h2',{textContent:t.title}), mute([pName(t.project),items[t.goal]&&'cilj: '+items[t.goal].title,PRIO[t.prio||2]].filter(Boolean).join(' · ')))),
    seg(Object.entries(WST),wst(t),s=>setSt(t,s)));
  root.append(h('div',{className:'card ps'}, h('p',{className:late(t)?'warn':'',textContent:t.due?(late(t)?'Kasni, rok je bio ':'Rok: ')+long(t.due):'Bez roka'}), h('p',{textContent:t.date?`U rasporedu: ${long(t.date<today()&&!t.doneOn?today():t.date)}${t.time&&t.date>=today()?' u '+t.time:', vrijeme bira program'}`:'Nije u rasporedu'}), h('p',{textContent:`Procjena ${mins(t.dur)}, utrošeno ${mins(min)}`+(min>t.dur?` (${mins(min-t.dur)} više)`:'')}),
    run && h('div',{className:'num',id:'wclock',role:'timer',style:'font-size:34px',textContent:clock((Date.now()-items.wrun.start)/1000)}), !t.doneOn && h('div',{className:'row'}, run ? btn('Zaustavi mjerenje',()=>stopRun(),'p') : btn('Počni raditi',()=>startRun(t.id),'p'), btn(t.date?'Promijeni raspored':'Stavi u raspored',()=>open('wsched',t.id)))));
  root.append(sec('Koraci'+(subs.length?` (${subs.filter(s=>s.ok).length} od ${subs.length})`:''), subs.length>0 && h('div',{className:'card',style:'gap:0;padding-block:8px'}, ...subs.map((s,i)=>h('div',{className:'it'+(s.ok?' done':'')}, check(s.ok,s.t,()=>upd({subs:subs.map((x,n)=>n===i?{...x,ok:!x.ok}:x)})), h('div',{className:'grow'}, h('b',{textContent:s.t})), ibtn('x','Obriši korak: '+s.t,()=>upd({subs:subs.filter((_,n)=>n!==i)}))))),
    h('form',{className:'quick',onsubmit:e=>{ e.preventDefault(); const x = add.value.trim(); if (!x) return; add.blur(); upd({subs:[...subs,{t:x,ok:false}]}); $('wsub')?.focus() }}, add, h('button',{textContent:'Dodaj'}))));
  if (t.note) root.append(sec('Bilješka', h('div',{className:'card'}, noteEl(t.note))));
  root.append(h('div',{className:'row'}, btn('Uredi zadatak',()=>open('wtask',t)), btn('Upiši vrijeme',()=>open('wtime'))));
}
function wTime(root){
  const o = V.wo||0, mon = addDays(monday(),o*7), end = addDays(mon,6), l = kind('wtime').filter(x=>x.date>=mon&&x.date<=end).sort((a,b)=>a.date<b.date?1:-1), sum = l.reduce((a,x)=>a+x.min,0), by = {}, days = Array.from({length:7},(_,i)=>addDays(mon,i)), dm = days.map(d=>l.filter(x=>x.date===d).reduce((a,x)=>a+x.min,0)), mx = Math.max(60,...dm);
  for (const x of l) by[pName(x.project)||'Bez projekta'] = (by[pName(x.project)||'Bez projekta']||0)+x.min;
  root.append(h('div',{className:'sp'}, h('h2',{textContent:o===0?'Ovaj tjedan':short(mon)+' do '+short(end)}), h('div',{className:'row nw'}, ibtn('l','Prethodni tjedan',()=>{ V.wo = o-1; render() }), ibtn('r','Sljedeći tjedan',()=>{ V.wo = Math.min(0,o+1); render() }))), h('div',{className:'big',style:'font-size:52px',textContent:mins(sum)}),
    h('div',{className:'card ps',style:'gap:8px'}, ...days.map((d,i)=>h('div',{className:'wday'}, h('span',{textContent:DAYS[D(d).getDay()]}), h('div',{className:'meter'}, h('i',{style:`width:${dm[i]/mx*100}%`})), h('span',{className:'num',textContent:dm[i]?mins(dm[i]):'–'})))));
  if (sum) root.append(sec('Po projektima', h('div',{className:'card',style:'gap:0'}, ...Object.entries(by).sort((a,b)=>b[1]-a[1]).map(([n,m])=>h('div',{className:'it'}, h('div',{className:'grow'}, h('b',{textContent:n})), h('span',{className:'num',textContent:mins(m)}))))), sec('Zapisi', h('div',{className:'card',style:'gap:0'}, ...l.map(x=>h('div',{className:'it'}, h('div',{className:'grow'}, h('b',{textContent:x.title}), mute([short(x.date),pName(x.project)].filter(Boolean).join(' · '))), h('span',{className:'num',textContent:mins(x.min)}), ibtn('x','Obriši zapis: '+x.title,arm(()=>remove(x.id))))))));
  root.append(h('div',{className:'row'}, btn('Upiši vrijeme',()=>open('wtime'),'p')), mute('Vrijeme mjeriš na zadatku gumbom „Počni raditi“, a možeš ga i upisati naknadno.'));
}
