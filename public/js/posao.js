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
  if (ZAJ.smeta(t)) return; setTimeout(()=>ZAJ.oslobodiAko(t));
  if (t.doneOn){ const n = items[t.nextId]; if (n && !n.doneOn) remove(n.id,true); return save({...t,doneOn:null,nextId:null}) }
  if (items.wrun?.task===t.id) stopRun(true);
  let nextId = null;
  if (t.rep){ let due = t.due||key||today(); do due = shiftDate(due,t.rep); while (due<today()); nextId = newId(); save({...t,id:nextId,due,start:t.start&&t.due?addDays(due,Math.round((D(t.start)-D(t.due))/864e5)):'',log:[],date:'',time:'',st:'todo',doneOn:null,nextId:null,subs:(t.subs||[]).map(s=>({...s,ok:false}))},true) }
  save({...t,doneOn:key||today(),nextId}); toast(nextId?'Gotovo. Sljedeći rok je '+short(items[nextId].due):'Gotovo: '+t.title);
}
const setSt = (t,s) => s==='done' ? (t.doneOn||wDone(t)) : save({...t,st:s,doneOn:null});

/* mjerenje vremena */
/* zajednički zadatak prvo treba zauzeti, da dvoje ne radi isto */
async function startRun(id){ const z = items[id]; if (!z) return; if (ZAJ.je(z.project)){ if (!await ZAJ.uzmi(z,'rad')) return; if (items.wrun?.task===id) return render() }
  if (items.wrun) stopRun(true); const t = items[id]; if (!t.doneOn && wst(t)!=='doing') save({...t,st:'doing'},true); save({id:'wrun',kind:'wrun',task:id,start:Date.now()}) }
function stopRun(quiet){ const r = items.wrun; if (!r) return; const t = items[r.task], zaj = !!t && ZAJ.je(t.project), min = Math.min(zaj?120:1440,Math.round((Date.now()-r.start)/6e4)); if (zaj) setTimeout(()=>ZAJ.oslobodiAko(t));
  if (min>=1) save({id:newId(),kind:'wtime',task:r.task,title:t?.title||'Rad',project:t?.project||'',...(t?.demo?{demo:true}:{}),date:iso(new Date(r.start)),min:Math.min(min,1440)},true);
  remove('wrun',quiet); if (!quiet) toast(min>=1?'Zabilježeno: '+mins(min):'Manje od minute, nije zabilježeno.') }
const wtick = () => { const e = $('wclock'), r = items.wrun; if (e && r) e.textContent = clock((Date.now()-r.start)/1000) };
setInterval(wtick,1000);
const runBox = () => { const r = items.wrun; return r && h('div',{className:'box'}, h('div',{className:'sp'}, h('div',{className:'grow tap',onclick:()=>openTask(r.task)}, h('b',{textContent:items[r.task]?.title||'Rad'}), h('div',{className:'num',id:'wclock',role:'timer',style:'font-size:26px',textContent:clock((Date.now()-r.start)/1000)})), btn('Zaustavi',()=>stopRun(),'p'))) };

/* obrasci */
const projOpts = v => [['','Bez projekta'],...projs().filter(p=>p.st!=='done'||p.id===v).map(p=>[p.id,p.title])];
const wdel = id => id && btn('Obriši',arm(()=>{ delete drafts[dkey(cur)]; const k = items[id]?.kind;
  if (k==='wproj') for (const x of Object.values(items)) if (x.project===id) save({...x,project:''},true);
  if (k==='wgoal') for (const x of wtasks()) if (x.goal===id) save({...x,goal:''},true);
  if (items.wrun?.task===id) remove('wrun',true); if (V.wt===id) V.wt = null; if (V.wp===id) V.wp = null; $('dlg').close(); remove(id) }));
const wtPolja = t => ({title:t.title||'',project:t.project||'',goal:t.goal||'',start:t.start||'',due:t.due||'',prio:t.prio||2,dur:t.dur||60,rep:t.rep||'',subs:(t.subs||[]).map(s=>s.t).join('\n'),note:t.note||''});
const wtKoraci = (s,t) => { const old = Object.fromEntries((t.subs||[]).map(x=>[x.t,x.ok])); return String(s||'').split('\n').map(x=>x.trim()).filter(Boolean).slice(0,50).map(x=>({t:x,ok:!!old[x]})) };
/* spremi samo ono što je u obrascu stvarno promijenjeno (kad vrijeme za rad istekne) */
function wtSpremi(t,v,o){ const n = {}; for (const k in o) if (v[k]!==undefined && String(v[k])!==String(o[k])){ if (k==='title'){ if (v.title) n.title = v.title } else if (k==='prio') n.prio = +v.prio; else if (k==='dur'){ if (+v.dur>0 && +v.dur<=960) n.dur = +v.dur } else if (k==='subs') n.subs = wtKoraci(v.subs,t); else n[k] = v[k] } if (Object.keys(n).length) save({...t,...n},true) }
function wtaskForm(t={}){
  if (t.id && ZAJ.je(t.project)){ if (!ZAJ.moj(t)) return void ZAJ.uredi(t); ZAJ.otvorena(t) }
  form(t.id?'Uredi zadatak':'Poslovni zadatak',[{name:'title',label:'Što treba napraviti',value:t.title},
    {name:'project',half:1,label:'Projekt',options:projOpts(t.project),value:t.project||''},{name:'goal',half:1,label:'Cilj',options:[['','Bez cilja'],...goalsW().filter(g=>!g.doneOn||g.id===t.goal).map(g=>[g.id,g.title])],value:t.goal||''},
    {name:'start',half:1,label:'Početak (po želji)',type:'date',value:t.start},{name:'due',half:1,label:'Rok (po želji)',type:'date',value:t.due},{name:'prio',label:'Važnost',options:[[1,'Visoka'],[2,'Srednja'],[3,'Niska']],value:t.prio||2},
    {name:'dur',half:1,label:'Procjena (min)',type:'number',value:t.dur||60},{name:'rep',half:1,label:'Ponavljanje',options:Object.entries(REP),value:t.rep||''},
    {name:'subs',label:'Koraci, svaki u svoj red (po želji)',type:'area',value:(t.subs||[]).map(s=>s.t).join('\n')},{name:'note',label:'Opis (po želji)',type:'area',value:t.note}],v=>{
    if (!v.title) return 'Upiši što treba napraviti.'; if (v.start&&v.due&&v.start>v.due) return 'Početak je nakon roka.'; const dur = +v.dur; if (!(dur>0 && dur<=960)) return 'Procjena mora biti od 1 do 960 min.';
    save({flex:'yes',st:'todo',...t,...v,kind:'task',cat:'ps',id:t.id||newId(),dur,min:Math.min(dur,30),prio:+v.prio,subs:wtKoraci(v.subs,t)}) },{info:v=>ZAJ.je(t.project)&&t.id&&v.project!==t.project?'Ljudi na starom projektu više neće vidjeti ovaj zadatak.':ZAJ.je(v.project)?'Ovaj zadatak vide svi na projektu.':'',extra:wdel(t.id)});
}
function wschedForm(id){ const t = items[id]; if (!t) return;
  form('Kad ćeš to raditi?',[{name:'date',half:1,label:'Dan',type:'date',value:t.date&&t.date>=today()?t.date:today()},{name:'time',half:1,label:'Vrijeme (prazno = samo nađe)',type:'time',value:t.time},{name:'dur',label:'Koliko dugo (min)',type:'number',value:t.dur||60},flexField(flexOf(t))],v=>{
    if (!v.date) return 'Odaberi dan.'; if (!(+v.dur>0 && +v.dur<=960)) return 'Trajanje mora biti od 1 do 960 min.'; save({...t,date:v.date,time:v.time,dur:+v.dur,min:Math.min(+v.dur,30),flex:v.flex}); toast('Dodano u raspored: '+short(v.date)) },
  {check:v=>v.date&&v.time&&+v.dur>0?clash(v.date,hm(v.time),+v.dur,t.id):null,note:t.title+(t.due?', rok '+short(t.due):''),info:v=>t.due&&v.date>t.due?'Ovo je nakon roka.':'',extra:t.date&&btn('Makni iz rasporeda',()=>{ save({...t,date:'',time:''}); $('dlg').close() })}); }
function wprojForm(p={}){ form(p.id?'Uredi projekt':'Novi projekt',[{name:'title',label:'Naziv',value:p.title},{name:'client',half:1,label:'Klijent (po želji)',value:p.client},{name:'due',half:1,label:'Rok (po želji)',type:'date',value:p.due},{name:'st',half:1,label:'Stanje',options:Object.entries(PST),value:p.st||'on'},{name:'color',half:1,label:'Boja',options:[['','Automatski'],...COLORS.map((c,i)=>[c,['Plava','Ljubičasta','Roza','Narančasta','Žuta','Zelena','Tirkizna','Siva'][i]])],value:p.color||''},{name:'note',label:'Bilješke, linkovi, dogovori',type:'area',value:p.note}],v=>{ if (!v.title) return 'Upiši naziv.'; save({...p,...v,kind:'wproj',id:p.id||newId()}) },ZAJ.je(p.id)?{note:ZAJ.p(p.id).vl?'Ovo vide svi na projektu. Da ga obrišeš, prvo ga prestani dijeliti.':'Ovo vide svi na projektu.'}:{extra:wdel(p.id)}) }
function wgoalForm(g={}){ form(g.id?'Uredi cilj':'Novi cilj',[{name:'title',label:'Što želiš postići',value:g.title,ph:'npr. 2 nova klijenta mjesečno'},{name:'why',label:'Zašto ti je važno (po želji)',value:g.why},{name:'type',label:'Kako mjerimo napredak',options:[['tasks','Po obavljenim zadacima'],['num','Brojkom']],value:g.type||'tasks'},{name:'target',half:1,label:'Ciljna brojka',type:'number',value:g.target},{name:'unit',half:1,label:'Čega',value:g.unit,ph:'npr. klijenata'},{name:'due',half:1,label:'Do kada (po želji)',type:'date',value:g.due},{name:'project',half:1,label:'Projekt',options:projOpts(g.project),value:g.project||''}],v=>{
  if (!v.title) return 'Upiši cilj.'; if (v.type==='num' && !(num(v.target)>0)) return 'Upiši ciljnu brojku.'; save({cur:0,...g,...v,target:num(v.target)||0,kind:'wgoal',id:g.id||newId()}) },{show:v=>({target:v.type==='num',unit:v.type==='num'}),extra:wdel(g.id)}) }
function wtimeForm(){ const l = wtasks().filter(t=>!t.doneOn||t.doneOn>=addDays(today(),-7)).sort(wsort);
  form('Upiši vrijeme',[{name:'task',label:'Zadatak',options:[['','Bez zadatka'],...l.map(t=>[t.id,t.title])],value:V.wt||''},{name:'title',label:'Što si radio',value:''},{name:'date',half:1,label:'Dan',type:'date',value:today()},{name:'min',half:1,label:'Koliko minuta',type:'number'}],v=>{
    const t = items[v.task], min = Math.round(num(v.min)); if (!t && !v.title) return 'Odaberi zadatak ili upiši što si radio.'; if (!v.date) return 'Odaberi dan.'; if (!(min>0 && min<=1440)) return 'Upiši minute.'; save({id:newId(),kind:'wtime',task:v.task,title:t?t.title:v.title,project:t?.project||'',date:v.date,min}) },{show:v=>({title:!v.task})}) }

/* dijelovi prikaza */
const huge = () => innerWidth>=1100;
const SC = {todo:'s-todo',doing:'s-doing',wait:'s-wait',done:'s-done'};
const COLORS = ['#0b63f6','#7a4be8','#c0307c','#d9480f','#b97a00','#0f9d6b','#0b7f92','#5f6b7a'];
const pCol = p => { const x = typeof p==='string' ? items[p] : p; if (!x) return 'var(--mute)'; if (COLORS.includes(x.color)) return x.color; let n = 0; for (const c of x.id) n = (n*31+c.charCodeAt(0))>>>0; return COLORS[n%COLORS.length] };
const openTask = id => { if (items[id]){ V.wt = id; go('ps') } };
const ico = (n,cls) => { const s = svg(n); s.setAttribute('class','ic '+(cls||'')); return s };
const pill2 = s => h('span',{className:'st '+SC[s],textContent:WST[s]});
const pTag = id => pName(id) && h('span',{className:'ptag'}, h('i',{style:'background:'+pCol(id)}), h('span',{textContent:pName(id)}));
const dueT = d => { const t = today(); return d===t?'Danas':d===addDays(t,1)?'Sutra':d===addDays(t,-1)?'Jučer':short(d) };
const subN = t => (t.subs||[]).filter(s=>s.ok).length;
/* brze izmjene bez otvaranja zadatka */
const statusForm = id => { const t = items[id]; if (!t) return; sheet('Stanje zadatka', mute(t.title), ...Object.keys(WST).map(s=>{ const b = h('button',{type:'button',className:'srow',onclick:()=>{ $('dlg').close(); if (wst(t)!==s) setSt(t,s) }}, pill2(s), wst(t)===s && ico('ok')); return b })) };
const prioForm = id => { const t = items[id]; if (!t) return; sheet('Važnost', mute(t.title), ...[1,2,3].map(p=>h('button',{type:'button',className:'srow',onclick:()=>{ $('dlg').close(); save({...t,prio:p}) }}, h('span',{className:'row nw'}, ico('flag','p'+p), PRIO[p].split(' ')[0]), (t.prio||2)===p && ico('ok')))) };
const dueForm = id => { const t = items[id]; if (t) form('Početak i rok',[{name:'start',half:1,label:'Početak (po želji)',type:'date',value:t.start},{name:'due',half:1,label:'Rok',type:'date',value:t.due}],v=>{ if (v.start&&v.due&&v.start>v.due) return 'Početak je nakon roka.'; save({...t,start:v.start,due:v.due}) },{note:t.title}) };
const bSt = t => h('button',{type:'button',className:'stb '+SC[wst(t)],ariaLabel:'Stanje: '+t.title+', '+WST[wst(t)],onclick:e=>{ e.stopPropagation(); open('wst',t.id) }}, h('i',{}, t.doneOn && svg('ok')));
const bDue = t => h('button',{type:'button',className:'cell'+(late(t)?' warn':t.due===today()&&!t.doneOn?' now2':''),ariaLabel:'Rok: '+t.title+(t.due?', '+dueT(t.due):', nema'),onclick:e=>{ e.stopPropagation(); open('wdue',t.id) }}, ico('cal'), t.due ? dueT(t.due) : huge() ? '' : 'Rok');
const bPrio = (t,txt) => h('button',{type:'button',className:'cell',ariaLabel:'Važnost: '+t.title+', '+PRIO[t.prio||2],onclick:e=>{ e.stopPropagation(); open('wprio',t.id) }}, ico('flag','p'+(t.prio||2)), txt && PRIO[t.prio||2].split(' ')[0]);
const bPlan = t => t.doneOn ? h('span',{className:'cell',textContent:'gotovo '+short(t.doneOn)+(t.doneBy&&ZAJ.je(t.project)?' · '+ZAJ.ime(t.project,t.doneBy):'')}) : h('button',{type:'button',className:'cell'+(t.date?' on':''),ariaLabel:'Zakaži: '+t.title,onclick:e=>{ e.stopPropagation(); open('wsched',t.id) }}, t.date ? (t.date<=today()?'Danas':short(t.date))+(t.time&&t.date>=today()?' '+t.time:'') : 'Zakaži');
const bTime = t => { const m = spent(x=>x.task===t.id); return h('span',{className:'cell'+(m>t.dur?' warn':'')}, ico('clk'), (m?mins(m)+' / ':'')+mins(t.dur)) };
const subI = t => t.subs?.length>0 && h('span',{className:'mini2'}, ico('list'), subN(t)+'/'+t.subs.length);
const repI = t => t.rep && !t.doneOn && h('span',{className:'mini2',title:REP[t.rep]}, ico('rep'), huge()?'':REP[t.rep].toLowerCase());
function trow(t, o={}){
  const name = h('button',{type:'button',className:'tname',onclick:()=>openTask(t.id)}, h('span',{textContent:t.title}));
  if (huge() && !o.compact) return h('div',{className:'tr2'+(t.doneOn?' fin':'')+(o.proj?' wp':'')}, bSt(t), h('div',{className:'tcell'}, name, subI(t), repI(t), bWho(t), bLok(t)), o.proj && h('div',{className:'tcell'}, pTag(t.project)), bDue(t), bPrio(t,true), bTime(t), bPlan(t));
  return h('div',{className:'tr3'+(t.doneOn?' fin':'')}, bSt(t), h('div',{className:'grow'}, name, h('div',{className:'tmeta'}, o.proj!==false && pTag(t.project), bDue(t), bPrio(t), bWho(t), bLok(t), subI(t), repI(t), bPlan(t))));
}
function addRow(key, o){ const i = h('input',{id:'wadd-'+key,type:'text',maxLength:200,placeholder:'Dodaj zadatak',ariaLabel:'Dodaj zadatak: '+(o.label||''),autocomplete:'off'});
  return h('form',{className:'addrow',onsubmit:e=>{ e.preventDefault(); const t = i.value.trim(); if (!t) return i.focus(); i.value = ''; i.blur(); const {label,...x} = o; save({id:newId(),kind:'task',cat:'ps',title:t,project:V.wp||'',goal:'',prio:2,dur:60,min:30,flex:'yes',st:'todo',subs:[],date:'',time:'',due:'',start:'',...x}); $('wadd-'+key)?.focus() }}, ico('plus'), i, h('button',{textContent:'Dodaj',className:'p'})) }
function goalProg(g){ if (g.type==='num') return {p:g.target?g.cur/g.target:0,txt:`${kgT(g.cur||0)} od ${kgT(g.target)} ${g.unit||''}`.trim()}; const l = wtasks().filter(t=>t.goal===g.id), d = l.filter(t=>t.doneOn).length; return {p:l.length?d/l.length:0,txt:l.length?`zadaci: ${d} od ${l.length}`:'još nema zadataka'} }
function goalCard(g){ const x = goalProg(g), over = !g.doneOn && g.due && g.due<today(), add = n => save({...g,cur:Math.max(0,Math.round(((g.cur||0)+n)*100)/100)});
  return h('div',{className:'box'+(g.doneOn?' done':'')}, h('div',{className:'sp'}, h('div',{className:'grow'}, h('b',{textContent:g.title}), h('div',{className:over?'warn':'mute',style:'font-size:14px',textContent:[pName(g.project),g.doneOn?'postignuto '+short(g.doneOn):g.due&&(over?'rok je prošao ':'do ')+short(g.due)].filter(Boolean).join(' · ')})), h('span',{className:'num',style:'font-size:20px',textContent:Math.round(x.p*100)+' %'}), ibtn('r','Uredi cilj: '+g.title,()=>open('wgoal',g))),
    g.why && h('p',{className:'mute',textContent:g.why}), h('div',{className:'meter ps'}, h('i',{style:`width:${Math.min(100,x.p*100)}%`})),
    h('div',{className:'sp'}, h('span',{className:'mute',textContent:x.txt}), h('div',{className:'row'}, !g.doneOn && g.type==='num' && [btn('−1',()=>add(-1)),btn('+1',()=>add(1))], !g.doneOn && g.type!=='num' && btn('Dodaj zadatak',()=>open('wtask',{kind:'g'+g.id,goal:g.id,project:g.project})), btn(g.doneOn?'Vrati':'Postignuto',()=>save({...g,doneOn:g.doneOn?null:today()}),x.p>=1&&!g.doneOn?'p':'')))) }

/* primjer: sve što doda nosi oznaku demo, pa se briše jednim klikom, bez diranja pravih podataka */
const demoItems = () => Object.values(items).filter(x=>x.demo);
function posaoPrimjer(){
  const t = today(), d = n => addDays(t,n), id = () => newId(), P1 = id(), P2 = id(), G1 = id(), G2 = id(), T1 = id(), T2 = id(), T3 = id(), all = [];
  const task = (i,title,o) => all.push({id:i||id(),kind:'task',cat:'ps',title,project:'',goal:'',prio:2,dur:60,min:30,flex:'yes',st:'todo',subs:[],date:'',time:'',due:'',note:'',rep:'',...o}), subs = (...s) => s.map(x=>({t:x.replace(/^\+/,''),ok:x[0]==='+'}));
  all.push({id:P1,kind:'wproj',title:'Web stranica za kafić',client:'Kafić Lavanda',color:COLORS[5],st:'on',due:d(18),note:'Dogovoreno: početna, cjenik i kontakt.\nKlijent šalje slike.'},{id:P2,kind:'wproj',title:'Moje reklame',client:'',color:COLORS[3],st:'on',due:'',note:'Dvije objave tjedno.'},
    {id:G1,kind:'wgoal',title:'2 nova klijenta mjesečno',why:'Da imam stalan prihod',type:'num',cur:1,target:2,unit:'klijenta',due:d(30),project:''},{id:G2,kind:'wgoal',title:'Predati stranicu na vrijeme',why:'',type:'tasks',cur:0,target:0,unit:'',due:d(18),project:P1});
  task(T1,'Složiti početnu stranicu',{project:P1,goal:G2,prio:1,st:'doing',start:d(-2),due:d(2),dur:120,date:t,subs:subs('+Skica','+Odabrati boje','Ubaciti slike','Provjeriti na mobitelu'),note:'Klijent voli jednostavno i svijetlo.',log:[{d:short(d(-1))+' u 14:20',t:'Klijentu se sviđa skica, želi veće slike.'}]});
  task(T2,'Poslati ponudu frizerskom salonu',{goal:G1,prio:1,due:d(-1),dur:30,note:'Tražili su cijenu za stranicu i održavanje.'});
  task('','Složiti cjenik',{project:P1,goal:G2,start:d(3),due:d(8),dur:90}); task('','Dobiti slike od klijenta',{project:P1,goal:G2,st:'wait',start:d(-1),due:d(3),dur:15});
  task(T3,'Dogovoriti sadržaj stranice',{project:P1,goal:G2,st:'todo',doneOn:t}); task('','Objava na Instagramu',{project:P2,due:d(1),dur:45,rep:'week'}); task('','Istražiti novi alat za fakture',{prio:3});
  all.push({id:id(),kind:'wtime',task:T3,title:'Dogovoriti sadržaj stranice',project:P1,date:t,min:50},{id:id(),kind:'wtime',task:T1,title:'Složiti početnu stranicu',project:P1,date:t,min:75});
  return all;
}
function addDemo(){ for (const x of posaoPrimjer()) save({...x,demo:true},true); V.wv = 'pregled'; V.wt = null; V.wp = null; render(); scrollTo(0,0); toast('Primjer je dodan. Slobodno klikaj po njemu.') }
function delDemo(){
  const ids = new Set(demoItems().map(x=>x.id)); if (ids.has(items.wrun?.task)) remove('wrun',true); if (items.undo?.before?.some(b=>ids.has(b.id))) remove('undo',true);
  for (const x of Object.values(items)) if (!x.demo && (ids.has(x.project)||ids.has(x.goal)||ids.has(x.task))) save({...x,project:ids.has(x.project)?'':x.project||'',...(x.goal!==undefined?{goal:ids.has(x.goal)?'':x.goal}:{}),...(x.task!==undefined?{task:ids.has(x.task)?'':x.task}:{})},true);
  makniSan(); for (const i of ids) remove(i,true); V.wt = null; V.wp = null; V.log = null; V.topic = null; V.lesson = null; render(); toast('Primjeri su obrisani. Tvoji podaci su ostali.');
}
const demoBox = () => demoItems().length>0 && h('div',{className:'box'}, h('div',{className:'sp'}, h('div',{className:'grow'}, h('b',{textContent:'Gledaš izmišljeni primjer'}), mute('Klikaj, mijenjaj i isprobaj sve. Brisanje primjera ne dira tvoje podatke.')), btn('Obriši primjer',arm(delDemo))));

/* stranice */
const WV = {pregled:['Pregled','grid'],popis:['Popis','list'],ploca:['Ploča','board'],crta:['Vremenska crta','gantt'],ciljevi:['Ciljevi','goal'],projekti:['Projekti','folder'],vrijeme:['Vrijeme','clk']};
const inP = t => !V.wp || (V.wp==='none' ? !pName(t.project) : t.project===V.wp);
function pickProj(id){ V.wp = id; V.wt = null; if (!['popis','ploca','crta'].includes(V.wv)) V.wv = 'popis'; go('ps') }
function sideNav(){
  const open_ = f => wtasks().filter(t=>!t.doneOn&&f(t)).length, it = (label,on,n,fn,mark) => { const b = h('button',{type:'button',className:on?'on':'',onclick:fn}, mark, h('span',{className:'grow',textContent:label}), n>0 && h('small',{textContent:n})); if (on) b.setAttribute('aria-current','true'); return b }, sq = c => h('i',{className:'sq',style:'background:'+c}), list = ['popis','ploca','crta'].includes(V.wv), act = projs().filter(p=>p.st!=='done'), none = open_(t=>!pName(t.project));
  return h('aside',{className:'side2'}, it('Pregled',V.wv==='pregled',0,()=>{ V.wv = 'pregled'; V.wp = null; V.wt = null; go('ps') },ico('grid')), it('Svi zadaci',list&&!V.wp,open_(()=>true),()=>pickProj(null),ico('list')), it('Ciljevi',V.wv==='ciljevi',goalsW().filter(g=>!g.doneOn).length,()=>{ V.wv = 'ciljevi'; V.wt = null; go('ps') },ico('goal')), it('Vrijeme',V.wv==='vrijeme',0,()=>{ V.wv = 'vrijeme'; V.wt = null; go('ps') },ico('clk')),
    h('div',{className:'sp sh'}, h('span',{textContent:'Projekti'}), ibtn('plus','Novi projekt',()=>open('wproj'))), ...act.map(p=>it(p.title,list&&V.wp===p.id,open_(t=>t.project===p.id),()=>pickProj(p.id),sq(pCol(p)))), none>0 && act.length>0 && it('Bez projekta',list&&V.wp==='none',none,()=>pickProj('none'),sq('var(--mute)')), projs().some(p=>p.st==='done') && it('Svi projekti',V.wv==='projekti',0,()=>{ V.wv = 'projekti'; V.wt = null; go('ps') },ico('folder')));
}
function renderPs(root){
  if (!WV[V.wv]) V.wv = 'pregled'; if (V.wp && V.wp!=='none' && !items[V.wp]) V.wp = null; if (V.wt && !items[V.wt]) V.wt = null;
  const p = items[V.wp], main = h('div',{className:'wmain'}), wrap = h('div',{className:'work'}, huge() && sideNav(), main), list = ['popis','ploca','crta'].includes(V.wv); if (huge()) root.append(naslov('Posao',btn('Novi zadatak',()=>open('wtask',{kind:'task',project:p?p.id:''}),'p'))); root.append(wrap);
  const db = demoBox(), r = runBox(); if (V.wt){ if (r && items.wrun.task!==V.wt) main.append(r); return wTaskPage(main,items[V.wt]) }
  if (!huge()) main.append(naslov('Posao',plus()));
  if (p || V.wp==='none' || huge() && V.wv!=='pregled') main.append(h('div',{className:'sp'}, h('div',{className:'row nw grow'}, p && h('i',{className:'sq big2',style:'background:'+pCol(p)}), h('h2',{textContent:p?p.title:V.wp==='none'?'Bez projekta':list?'Svi zadaci':WV[V.wv][0]})), p && h('div',{className:'row nw'}, ljudiGumb(p), btn('Uredi',()=>open('wproj',p)))));
  const tabs = huge() ? (list?['popis','ploca','crta']:[]) : Object.keys(WV);
  if (tabs.length) main.append(h('div',{className:'tabs2',role:'group',ariaLabel:'Prikaz'}, ...tabs.map(k=>{ const b = h('button',{type:'button',onclick:()=>{ V.wv = k; render() }}, huge() && ico(WV[k][1]), !huge() && k==='crta' ? 'Crta' : WV[k][0]); b.setAttribute('aria-pressed',V.wv===k); return b })));
  if (!huge() && list){ const s = h('select',{ariaLabel:'Projekt',onchange:e=>{ e.target.blur(); V.wp = e.target.value||null; render() }}, h('option',{value:'',textContent:'Svi projekti'}), ...projs().map(x=>h('option',{value:x.id,textContent:x.title})), h('option',{value:'none',textContent:'Bez projekta'})); s.value = V.wp||''; main.append(s) }
  { const z = window.racun && poziviBox(); if (z) main.append(z) } if (db) main.append(db); if (r) main.append(r); if (p && list) main.append(projInfo(p));
  ({pregled:wHome,popis:wList,ploca:wBoard,crta:wGantt,ciljevi:wGoals,projekti:wProjs,vrijeme:wTime}[V.wv])(main);
}
function projInfo(p){ const l = wtasks().filter(t=>t.project===p.id), d = l.filter(t=>t.doneOn).length, m = spent(x=>x.project===p.id), g = goalsW().filter(x=>x.project===p.id&&!x.doneOn);
  return h('div',{className:'box'}, h('div',{className:'sp'}, h('span',{className:'mute',textContent:[p.client,PST[p.st||'on'],p.due&&'rok '+dueT(p.due).toLowerCase(),m&&(ZAJ.je(p.id)?'tvoje vrijeme ':'utrošeno ')+mins(m)].filter(Boolean).join(' · ')}), h('span',{className:'num',textContent:d+'/'+l.length})), h('div',{className:'meter'}, h('i',{style:`width:${l.length?d/l.length*100:0}%;background:${pCol(p)}`})), ...g.map(x=>h('div',{className:'sp',style:'font-size:15px'}, h('span',{className:'row nw'}, ico('goal'), x.title), h('span',{className:'num',textContent:Math.round(goalProg(x).p*100)+' %'}))), p.note && noteEl(p.note), window.racun && !p.demo && h('div',{}, btn('Kopije projekta',()=>open('kopije',p.id)))) }

/* pregled s karticama */
function wHome(root){
  const t = today(), l = wtasks().filter(x=>!x.doneOn&&ZAJ.moje(x)), mon = monday(), day = l.filter(x=>x.date && x.date<=t).sort(wsort), lateL = l.filter(late).sort(wsort), week = addDays(t,7);
  const next = l.filter(x=>x.st!=='wait'&&!late(x)&&!(x.date&&x.date<=t)).sort((a,b)=>{ const s = x => (x.due&&x.due<=addDays(t,2)?1:x.prio===1?2:x.st==='doing'?3:x.due?4:5); return s(a)-s(b)||wsort(a,b) }).slice(0,8), sets = {danas:['Danas',day],kasni:['Kasni',lateL],dalje:['Sljedeće',next],ceka:['Čeka',l.filter(x=>x.st==='wait').sort(wsort)]};
  if (!wtasks().length && !projs().length && !goalsW().length) return root.append(h('div',{className:'box'}, h('p',{textContent:'Kreni od projekta ili cilja, pa ga razbij na zadatke. Ili odmah upiši prvi zadatak.'}), h('div',{className:'row'}, btn('Novi projekt',()=>open('wproj'),'p'), btn('Novi cilj',()=>open('wgoal')), btn('Pokaži mi primjer',addDemo))), h('div',{className:'grp'}, addRow('prvi',{label:'prvi'})));
  if (!sets[V.wm]) V.wm = day.length?'danas':lateL.length?'kasni':'dalje';
  const cur = sets[V.wm][1], cnt = Object.keys(WST).map(s=>[s,wtasks().filter(x=>wst(x)===s&&(s!=='done'||x.doneOn>=mon)).length]), tot = cnt.reduce((a,x)=>a+x[1],0)||1, ps = projs().filter(p=>p.st!=='done'), g = goalsW().filter(x=>!x.doneOn), days = Array.from({length:7},(_,i)=>addDays(mon,i)), dm = days.map(d=>spent(x=>x.date===d)), mx = Math.max(60,...dm), sum = dm.reduce((a,b)=>a+b,0);
  root.append(h('div',{className:'dash'},
    h('div',{className:'box w2'}, h('div',{className:'sp'}, h('b',{className:'bt',textContent:'Moj posao'})), h('div',{className:'tabs2 in'}, ...Object.entries(sets).map(([k,[n,x]])=>{ const b = h('button',{type:'button',onclick:()=>{ V.wm = k; render() }}, n, h('small',{textContent:x.length})); b.setAttribute('aria-pressed',V.wm===k); return b })), h('div',{}, ...(cur.length?cur.map(x=>trow(x,{compact:true})):[h('p',{className:'mute',style:'padding:14px 0',textContent:{danas:'Danas nema posla u rasporedu. Zakaži nešto iz „Sljedeće“.',kasni:'Ništa ne kasni.',dalje:'Nema sljedećih zadataka.',ceka:'Ništa ne čeka na druge.'}[V.wm]})])), addRow('dom',{label:'moj posao',...(V.wm==='danas'?{date:t}:V.wm==='ceka'?{st:'wait'}:{})})),
    h('div',{className:'box'}, h('b',{className:'bt',textContent:'Zadaci po stanju'}), h('div',{className:'sbar'}, ...cnt.filter(x=>x[1]).map(([s,n])=>h('i',{className:SC[s],style:`width:${n/tot*100}%`,title:WST[s]+': '+n}))), h('div',{className:'leg'}, ...cnt.map(([s,n])=>h('button',{type:'button',onclick:()=>{ V.wg = 'st'; V.wd = s==='done'||V.wd; pickProj(null); }}, h('i',{className:'dt '+SC[s]}), h('span',{className:'grow',textContent:WST[s]+(s==='done'?' ovaj tjedan':'')}), h('span',{className:'num',textContent:n}))))),
    h('div',{className:'box'}, h('div',{className:'sp'}, h('b',{className:'bt',textContent:'Rad ovaj tjedan'}), h('span',{className:'num',textContent:mins(sum)})), h('div',{className:'cols'}, ...days.map((d,i)=>h('div',{className:d===t?'td':'',title:DAYL[D(d).getDay()]+': '+mins(dm[i])}, h('span',{}, h('i',{style:`height:${dm[i]/mx*100}%`})), h('small',{textContent:DAYS[D(d).getDay()]}))))),
    ps.length>0 && h('div',{className:'box'}, h('b',{className:'bt',textContent:'Projekti'}), ...ps.slice(0,6).map(p=>{ const x = wtasks().filter(t=>t.project===p.id), d = x.filter(t=>t.doneOn).length; return h('button',{type:'button',className:'pline',onclick:()=>pickProj(p.id)}, h('span',{className:'sp'}, h('span',{className:'row nw'}, h('i',{className:'sq',style:'background:'+pCol(p)}), p.title), h('span',{className:'mute',textContent:d+'/'+x.length})), h('span',{className:'meter'}, h('i',{style:`width:${x.length?d/x.length*100:0}%;background:${pCol(p)}`}))) })),
    g.length>0 && h('div',{className:'box'}, h('b',{className:'bt',textContent:'Ciljevi'}), ...g.slice(0,5).map(x=>{ const y = goalProg(x); return h('button',{type:'button',className:'pline',onclick:()=>{ V.wv = 'ciljevi'; render() }}, h('span',{className:'sp'}, h('span',{textContent:x.title}), h('span',{className:'num',textContent:Math.round(y.p*100)+' %'})), h('span',{className:'meter ps'}, h('i',{style:`width:${Math.min(100,y.p*100)}%`}))) }))));
  if (!demoItems().length) root.append(h('div',{className:'row'}, btn('Pokaži mi primjer',addDemo)));
}

/* popis po grupama */
const GRPS = {st:'Stanje',due:'Rok',prio:'Važnost',proj:'Projekt'};
function groups(l){ const t = today(), eow = addDays(monday(),6);
  if (V.wg==='due') return [['kasni','Kasni','s-late',l.filter(late),{}],['danas','Danas','s-doing',l.filter(x=>x.due===t&&!x.doneOn),{due:t}],['tjedan','Ovaj tjedan','s-wait',l.filter(x=>x.due>t&&x.due<=eow&&!x.doneOn),{due:eow}],['kasnije','Kasnije','s-todo',l.filter(x=>x.due>t&&x.due>eow&&!x.doneOn),null],['bez','Bez roka','s-todo',l.filter(x=>!x.due&&!x.doneOn),{}],['done','Gotovo','s-done',l.filter(x=>x.doneOn),null]].filter(g=>g[0]!=='kasni'||g[3].length).map(g=>g[0]==='kasni'?[...g.slice(0,4),null]:g);
  if (V.wg==='prio') return [1,2,3].map(p=>['p'+p,PRIO[p],['','s-late','s-wait','s-todo'][p],l.filter(x=>(x.prio||2)===p),{prio:p}]);
  if (V.wg==='proj') return [...projs().filter(p=>p.st!=='done'||l.some(x=>x.project===p.id)).map(p=>[p.id,p.title,pCol(p),l.filter(x=>x.project===p.id),{project:p.id}]),['none','Bez projekta','s-todo',l.filter(x=>!pName(x.project)),{project:''}]];
  return ['doing','todo','wait','done'].map(s=>[s,WST[s],SC[s],l.filter(x=>wst(x)===s),s==='done'?null:{st:s}]) }
function wList(root){
  const box = h('div',{className:'grps'}), gs = h('select',{ariaLabel:'Grupiraj',onchange:e=>{ V.wg = e.target.value; draw() }}, ...Object.entries(GRPS).map(([k,n])=>h('option',{value:k,textContent:'Po: '+n.toLowerCase()}))); gs.value = V.wg ||= 'st';
  const q = h('input',{id:'wsearch',type:'text',placeholder:'Traži',ariaLabel:'Traži zadatak',value:V.wq||'',oninput:e=>{ V.wq = e.target.value; draw() }}), dn = btn('',()=>{ V.wd = !V.wd; draw() });
  const draw = () => { const nq = norm(V.wq), l = wtasks().filter(x=>inP(x)&&(V.wd||!x.doneOn)&&(!nq||norm(x.title+' '+(x.note||'')+' '+pName(x.project)).includes(nq))).sort((a,b)=>a.doneOn&&b.doneOn?(a.doneOn<b.doneOn?1:-1):wsort(a,b)), proj = !V.wp; dn.textContent = V.wd?'Sakrij gotove':'Prikaži gotove'; V.wc ||= {};
    box.replaceChildren(...groups(l).filter(g=>g[3].length||(!nq&&g[4])).map(([k,n,c,x,add])=>{ const key = V.wg+k, shut = V.wc[key], col = c[0]==='#'||c.startsWith('var');
      return h('section',{className:'grp'}, h('button',{type:'button',className:'gh',ariaExpanded:String(!shut),onclick:()=>{ V.wc[key] = !shut; draw() }}, ico('r',shut?'':'dn3'), h('span',{className:'st '+(col?'':c),style:col?`background:${c};color:#fff`:'',textContent:n}), h('small',{textContent:x.length})),
        !shut && x.length>0 && huge() && h('div',{className:'tr2 th'+(proj?' wp':'')}, h('span'), h('span',{textContent:'Naziv'}), proj && h('span',{textContent:'Projekt'}), h('span',{textContent:'Rok'}), h('span',{textContent:'Važnost'}), h('span',{textContent:'Vrijeme'}), h('span',{textContent:'Raspored'})),
        ...(shut?[]:x.slice(0,200).map(y=>trow(y,{proj}))), !shut && add && addRow(key,{label:n,...add})) })); if (!box.childNodes.length) box.append(mute('Nema zadataka.')) };
  draw(); root.append(h('div',{className:'tools'}, q, gs, dn), box);
}

/* ploča */
function wBoard(root){
  const t = today(), all = wtasks().filter(inP), ks = Object.keys(WST);
  root.append(h('div',{className:'board'}, ...ks.map((s,i)=>{ let l = all.filter(x=>wst(x)===s).sort(wsort); if (s==='done') l = l.filter(x=>x.doneOn>=addDays(t,-14)).sort((a,b)=>a.doneOn<b.doneOn?1:-1);
    return h('section',{className:'bcol '+SC[s],ondragover:e=>{ e.preventDefault(); e.currentTarget.classList.add('over') },ondragleave:e=>{ if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.classList.remove('over') },ondrop:e=>{ e.preventDefault(); e.currentTarget.classList.remove('over'); const x = items[e.dataTransfer.getData('text/plain')]; if (x?.cat==='ps' && wst(x)!==s) setSt(x,s) }}, h('div',{className:'sp'}, pill2(s), h('span',{className:'num mute',textContent:l.length})),
      ...l.map(x=>h('div',{className:'bcard'+(x.doneOn?' fin':''),draggable:true,ondragstart:e=>{ e.dataTransfer.setData('text/plain',x.id); e.dataTransfer.effectAllowed = 'move' }}, !V.wp && pTag(x.project), h('button',{type:'button',className:'tname',onclick:()=>openTask(x.id)}, h('span',{textContent:x.title})), x.subs?.length>0 && h('div',{className:'meter',style:'height:5px'}, h('i',{style:`width:${subN(x)/x.subs.length*100}%`})),
        h('div',{className:'tmeta'}, bDue(x), bPrio(x), bWho(x), bLok(x), subI(x), repI(x), h('span',{className:'grow'}), i>0 && ibtn('l',`Pomakni u ${WST[ks[i-1]]}: ${x.title}`,()=>setSt(x,ks[i-1])), i<3 && ibtn('r',`Pomakni u ${WST[ks[i+1]]}: ${x.title}`,()=>setSt(x,ks[i+1]))))), s!=='done' && addRow('b'+s,{label:WST[s],st:s})) })));
}

/* vremenska crta */
function wGantt(root){
  const t = today(), from = addDays(monday(),(V.wx||0)*7-(V.wx?0:7)), N = 35, to = addDays(from,N-1), W = 34, ix = d => Math.round((D(d)-D(from))/864e5), l = wtasks().filter(x=>inP(x)&&x.due&&(!x.doneOn||V.wd)).map(x=>{ const s = [x.start,x.due].filter(Boolean).sort()[0]; return {x,s:x.start?s:x.due<s?x.due:s} }).filter(o=>o.x.due>=from&&o.s<=to).sort((a,b)=>a.s<b.s?-1:a.s>b.s?1:wsort(a.x,b.x)), no = wtasks().filter(x=>inP(x)&&!x.doneOn&&!x.due).length;
  const cells = Array.from({length:N},(_,i)=>addDays(from,i)), grid = h('div',{className:'gin',style:`width:${N*W}px`}, h('div',{className:'gdays'}, ...cells.map((d,i)=>h('span',{className:(d===t?'td ':'')+([0,6].includes(D(d).getDay())?'we':''),style:`width:${W}px`}, h('small',{textContent:i===0||D(d).getDate()===1?MONN[D(d).getMonth()].slice(0,3):DAYS[D(d).getDay()][0]}), String(D(d).getDate())))),
    ...l.map(({x,s})=>{ const a = Math.max(0,ix(s)), b = Math.min(N-1,ix(x.due)), w = (b-a+1)*W-4, inB = w>=130; return h('div',{className:'grow2'}, h('button',{type:'button',className:'gbar '+(late(x)?'s-late':SC[wst(x)]),style:`left:${a*W+2}px;width:${w}px`,ariaLabel:`${x.title}, ${x.start?short(s)+' do ':'rok '}${short(x.due)}`,onclick:()=>openTask(x.id)}, inB && h('span',{textContent:x.title})), !inB && h('span',{className:'glab',style:b>N-8?`right:${(N-a)*W+6}px`:`left:${(b+1)*W+4}px`,textContent:x.title})) }), ix(t)>=0&&ix(t)<N && h('i',{className:'gnow',style:`left:${ix(t)*W+W/2}px`}));
  const sc = h('div',{className:'gantt'}, grid);
  root.append(h('div',{className:'sp'}, h('b',{textContent:short(from)+' do '+short(to)}), h('div',{className:'row nw'}, V.wx ? btn('Danas',()=>{ V.wx = 0; render() }) : null, ibtn('l','Ranije',()=>{ V.wx = (V.wx||0)-2; render() }), ibtn('r','Kasnije',()=>{ V.wx = (V.wx||0)+2; render() }))), l.length ? sc : h('div',{className:'box'}, h('p',{textContent:'U ovom razdoblju nema zadataka s rokom.'})), no ? mute(`Zadataka bez roka: ${no}.`) : '');
  requestAnimationFrame(()=>{ if (!V.wx) sc.scrollLeft = Math.max(0,(ix(t)-2)*W) });
}
function wGoals(root){
  const g = goalsW(), o = settings.goals, hint = o?.pg && !g.some(x=>x.title===o.pg);
  root.append(h('div',{className:'row'}, btn('Novi cilj',()=>open('wgoal'),huge()?'':'p')));
  if (hint) root.append(h('div',{className:'box'}, h('p',{textContent:`Pri upoznavanju si upisao cilj: „${o.pg}“.`}), h('div',{}, btn('Dodaj ga ovdje',()=>open('wgoal',{title:o.pg})))));
  root.append(h('div',{className:'dash two2'}, ...g.filter(x=>!x.doneOn).map(goalCard))); if (!g.length && !hint) root.append(mute('Dobar cilj ima brojku ili rok, npr. „2 nova klijenta do kraja ožujka“.'));
  const d = g.filter(x=>x.doneOn); if (d.length) root.append(sec('Postignuto', h('div',{className:'dash two2'}, ...d.map(goalCard))));
}
function wProjs(root){
  const all = projs(); root.append(h('div',{className:'row'}, btn('Novi projekt',()=>open('wproj'),'p'))); if (!all.length) root.append(mute('Projekt okuplja zadatke, rok, bilješke i utrošeno vrijeme.'));
  root.append(h('div',{className:'dash two2'}, ...all.map(p=>{ const l = wtasks().filter(t=>t.project===p.id), d = l.filter(t=>t.doneOn).length, k = l.filter(late).length; return h('button',{type:'button',className:'box pcard',onclick:()=>pickProj(p.id)}, h('span',{className:'sp'}, h('span',{className:'row nw'}, h('i',{className:'sq',style:'background:'+pCol(p)}), h('b',{textContent:p.title}), ZAJ.je(p.id) && ico('ljudi')), k>0 && h('span',{className:'st s-late',textContent:'kasni '+k})), h('span',{className:'mute',textContent:[p.client,PST[p.st||'on'],p.due&&'rok '+short(p.due)].filter(Boolean).join(' · ')}), h('span',{className:'meter'}, h('i',{style:`width:${l.length?d/l.length*100:0}%;background:${pCol(p)}`})), h('span',{className:'mute',textContent:l.length?`zadaci: ${d} od ${l.length}`:'još nema zadataka'})) })));
  if (window.racun) root.append(h('div',{className:'row'}, btn('Obrisani projekti',()=>open('obrisani'))));
}
/* linkovi u bilješkama */
function noteEl(s){ const p = h('p',{className:'body-text'}); for (const x of s.split(/(https?:\/\/[^\s<>"]+)/)) p.append(/^https?:\/\//.test(x) ? h('a',{href:x,target:'_blank',rel:'noopener noreferrer',textContent:x}) : x); return p }

/* stranica zadatka */
function wTaskPage(root,t){
  const zaj = ZAJ.je(t.project), tudi = zaj && !!ZAJ.drugi(t), upd = o => save({...(items[t.id]||t),...o}), run = items.wrun?.task===t.id, min = spent(x=>x.task===t.id), subs = t.subs||[], add = h('input',{id:'wsub',type:'text',placeholder:'Novi korak',ariaLabel:'Novi korak',maxLength:200}), com = h('textarea',{id:'wcom',placeholder:'Upiši komentar ili što je dogovoreno',ariaLabel:'Komentar',maxLength:2000,style:'height:84px'});
  const prop = (n,ic,v) => h('div',{className:'prop'}, h('span',{className:'row nw mute'}, ico(ic), n), h('div',{}, v||'–')), log = t.log||[], kom = zaj ? ZAJ.komentari(t) : [], kadT = a => { const n = new Date(a); return short(iso(n))+' u '+fmt(n.getHours()*60+n.getMinutes()) };
  root.append(h('div',{className:'crumb'}, ibtn('l','Natrag',()=>{ V.wt = null; render() }), h('span',{className:'grow'}, pTag(t.project)||h('span',{className:'mute',textContent:'Bez projekta'})), !tudi && btn('Uredi',()=>open('wtask',t))), h('h1',{textContent:t.title}), ...[zaj && lokBox(t), zaj && ZAJ.moj(t) && obavBox()].filter(Boolean));
  const left = h('div',{className:'col'+(tudi?' tudi':''),style:'gap:20px',inert:tudi}, h('div',{className:'box props'},
      prop('Stanje','goal',h('button',{type:'button',className:'st '+SC[wst(t)],ariaLabel:'Promijeni stanje, sada '+WST[wst(t)],textContent:WST[wst(t)],onclick:()=>open('wst',t.id)})), prop('Važnost','flag',bPrio(t,true)), zaj && prop('Tko radi','osoba',bWho(t,true)), prop('Rok','cal',h('button',{type:'button',className:'cell'+(late(t)?' warn':''),ariaLabel:'Promijeni rok',onclick:()=>open('wdue',t.id),textContent:t.due?(t.start?short(t.start)+' do ':'')+long(t.due)+(late(t)?', kasni':''):'Dodaj rok'})), prop(zaj?'Tvoj raspored':'Raspored','ob',bPlan(t)), prop(zaj?'Tvoje vrijeme':'Vrijeme','clk',h('span',{className:'cell'+(min>t.dur?' warn':''),textContent:`${mins(min)} od ${mins(t.dur)}`})), prop(zaj?'Tvoj cilj':'Cilj','goal',items[t.goal]&&h('span',{className:'cell',textContent:items[t.goal].title})), t.rep && prop('Ponavljanje','rep',h('span',{className:'cell',textContent:REP[t.rep]}))),
    h('div',{className:'row'}, !t.doneOn && (run ? !zaj && btn('Zaustavi mjerenje',()=>stopRun(),'p') : btn('Počni raditi',()=>startRun(t.id),'p')), run && h('b',{className:'num',id:'wclock',role:'timer',style:'font-size:24px',textContent:clock((Date.now()-items.wrun.start)/1000)}), btn(t.doneOn?'Vrati kao neobavljeno':'Označi gotovim',()=>wDone(t)), btn('Upiši vrijeme',()=>open('wtime'))),
    sec('Opis', t.note ? h('div',{className:'box'}, noteEl(t.note)) : h('div',{}, btn('Dodaj opis',()=>open('wtask',t)))),
    sec('Koraci'+(subs.length?` (${subN(t)} od ${subs.length})`:''), h('div',{className:'grp'}, subs.length>0 && h('div',{className:'meter',style:'height:5px;margin:4px 14px 8px'}, h('i',{style:`width:${subN(t)/subs.length*100}%`})), ...subs.map((s,i)=>h('div',{className:'sub2'+(s.ok?' fin':'')}, h('button',{type:'button',className:'stb '+(s.ok?'s-done':'s-todo'),ariaLabel:(s.ok?'Vrati: ':'Obavljeno: ')+s.t,onclick:()=>upd({subs:subs.map((x,n)=>n===i?{...x,ok:!x.ok}:x)})}, h('i',{}, s.ok && svg('ok'))), h('span',{className:'grow',textContent:s.t}), ibtn('x','Obriši korak: '+s.t,()=>upd({subs:subs.filter((_,n)=>n!==i)})))), h('form',{className:'addrow',onsubmit:e=>{ e.preventDefault(); const x = add.value.trim(); if (!x) return; add.blur(); upd({subs:[...subs,{t:x,ok:false}]}); $('wsub')?.focus() }}, ico('plus'), add, h('button',{className:'p',textContent:'Dodaj'})))));
  const right = sec('Komentari', h('div',{className:'box'}, ...(log.length?log.map((c,i)=>h('div',{className:'com'}, h('div',{className:'sp'}, h('span',{className:'mute',textContent:c.d}), ibtn('x','Obriši komentar',arm(()=>upd({log:log.filter((_,n)=>n!==i)})))), noteEl(c.t))):zaj?[]:[mute('Ovdje bilježiš napredak i dogovore. Ostaju uz zadatak.')]), ...(zaj?kom.map(c=>h('div',{className:'com'}, h('div',{className:'sp'}, h('span',{className:'row nw mute'}, av(c.by===ZAJ.ja()?settings.name:ZAJ.ime(t.project,c.by)), ZAJ.ime(t.project,c.by)+', '+kadT(c.at)), (c.by===ZAJ.ja()||ZAJ.p(t.project).vl) && ibtn('x','Obriši komentar',arm(()=>remove(c.id)))), noteEl(c.t))):[]), zaj && !log.length && !kom.length && mute('Ovdje se dogovarate. Komentare vide svi na projektu.'), h('form',{style:'gap:8px',onsubmit:e=>{ e.preventDefault(); const x = com.value.trim(); if (!x) return; com.value = ''; com.blur(); if (zaj) return save({id:newId(),kind:'wkom',project:t.project,task:t.id,t:x}); const n = new Date(); upd({log:[...log,{t:x,d:short(iso(n))+' u '+fmt(n.getHours()*60+n.getMinutes())}].slice(-200)}) }}, com, h('div',{}, h('button',{textContent:'Dodaj komentar'})))));
  root.append(h('div',{className:'tpage'}, left, right));
}
function wTime(root){
  const o = V.wo||0, mon = addDays(monday(),o*7), end = addDays(mon,6), l = kind('wtime').filter(x=>x.date>=mon&&x.date<=end).sort((a,b)=>a.date<b.date?1:-1), sum = l.reduce((a,x)=>a+x.min,0), by = {}, days = Array.from({length:7},(_,i)=>addDays(mon,i)), dm = days.map(d=>l.filter(x=>x.date===d).reduce((a,x)=>a+x.min,0)), mx = Math.max(60,...dm);
  for (const x of l) by[pName(x.project)||'Bez projekta'] = (by[pName(x.project)||'Bez projekta']||0)+x.min;
  root.append(h('div',{className:'sp'}, h('h2',{textContent:o===0?'Ovaj tjedan':short(mon)+' do '+short(end)}), h('div',{className:'row nw'}, ibtn('l','Prethodni tjedan',()=>{ V.wo = o-1; render() }), ibtn('r','Sljedeći tjedan',()=>{ V.wo = Math.min(0,o+1); render() }))), h('div',{className:'big',style:'font-size:52px',textContent:mins(sum)}),
    h('div',{className:'box ps',style:'gap:8px'}, ...days.map((d,i)=>h('div',{className:'wday'}, h('span',{textContent:DAYS[D(d).getDay()]}), h('div',{className:'meter'}, h('i',{style:`width:${dm[i]/mx*100}%`})), h('span',{className:'num',textContent:dm[i]?mins(dm[i]):'–'})))));
  if (sum) root.append(sec('Po projektima', h('div',{className:'box',style:'gap:0'}, ...Object.entries(by).sort((a,b)=>b[1]-a[1]).map(([n,m])=>h('div',{className:'it'}, h('div',{className:'grow'}, h('b',{textContent:n})), h('span',{className:'num',textContent:mins(m)}))))), sec('Zapisi', h('div',{className:'box',style:'gap:0'}, ...l.map(x=>h('div',{className:'it'}, h('div',{className:'grow'}, h('b',{textContent:x.title}), mute([short(x.date),pName(x.project)].filter(Boolean).join(' · '))), h('span',{className:'num',textContent:mins(x.min)}), ibtn('x','Obriši zapis: '+x.title,arm(()=>remove(x.id))))))));
  root.append(h('div',{className:'row'}, btn('Upiši vrijeme',()=>open('wtime'),'p')), mute('Vrijeme mjeriš na zadatku gumbom „Počni raditi“, a možeš ga i upisati naknadno.'));
}
matchMedia('(min-width:1100px)').addEventListener('change',()=>render());
