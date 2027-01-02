/* ---- obrasci ---- */
const drafts = {}; let lastAdd = null;
const dkey = c => c && c[0]+':'+(c[1]?.id||c[1]?.kind||c[1]?.plan||(typeof c[1]==='string'?c[1]:''));
const isAdd = c => c && ['item','sched','daily','plan','wtask'].includes(c[0]) && !c[1]?.id;
/* polje za tekst je visoko jedan red i raste dok pišeš */
const rasti = e => { e.style.height = '50px'; if (e.scrollHeight>52) e.style.height = Math.min(260,e.scrollHeight)+'px' };
function form(title, fields, onSave, o={}){
  const dlg = $('dlg'), inp = {}, elOf = {}, me = cur, key = dkey(cur), dr = drafts[key], err = h('div',{className:'warn',role:'alert'}), info = h('p',{style:'font-weight:600'}); let ack = null;
  const sub = h('button',{textContent:o.label||'Spremi',className:'p',style:'flex:1'});
  const touch = () => { drafts[key] = read(); refresh() };
  const els = fields.filter(Boolean).map(f=>{ const val = dr && f.name in dr ? dr[f.name] : f.value; return elOf[f.name] = (()=>{
    if (f.type==='node'){ const n = f.make(val,touch); inp[f.name] = n; return n.el }
    if (f.type==='days'){ const b = [0,1,2,3,4,5,6].map(i=>h('input',{type:'checkbox',checked:(val||[]).includes(i)})); inp[f.name] = b;
      return h('div',{}, h('label',{textContent:f.label,style:'margin-bottom:6px'}), h('div',{className:'days'}, ...[1,2,3,4,5,6,0].map(i=>h('label',{},b[i],DAYS[i])))) }
    if (f.type==='checks'){ const b = f.options.map(x=>h('input',{type:'checkbox',checked:dr?.[f.name]?dr[f.name].includes(x[0]):x[2],style:'width:22px;height:22px;margin:0;appearance:auto;-webkit-appearance:auto;flex:none'})); inp[f.name] = b; b.vals = f.options.map(x=>x[0]);
      return h('div',{}, ...f.options.map((x,i)=>h('label',{className:'row nw',style:'padding:10px 0;font-size:16px;color:var(--ink)'},b[i],x[1]))) }
    const e = f.options ? h('select',{}, ...f.options.map(x=>h('option',{value:x[0],textContent:x[1]}))) : f.type==='area' ? h('textarea',{className:'rast',rows:1,oninput:e=>rasti(e.target)}) : h('input',{type:f.type||'text'});
    if (f.type==='number'){ e.inputMode = 'decimal'; e.step = 'any' }
    if (f.ph) e.placeholder = f.ph;
    e.id = 'f-'+f.name; e.value = val ?? ''; inp[f.name] = e; return h('label',{className:f.half?'half':''}, f.label, e); })() });
  const read = () => { const v = {}; for (const k in inp) v[k] = inp[k].get ? inp[k].get() : !Array.isArray(inp[k]) ? inp[k].value.trim() : inp[k].vals ? inp[k].vals.filter((_,i)=>inp[k][i].checked) : [0,1,2,3,4,5,6].filter(i=>inp[k][i].checked); return v };
  const refresh = () => { const v = read(); if (o.info) info.textContent = o.info(v)||''; if (o.show){ const s = o.show(v); for (const k in s) elOf[k].hidden = !s[k] } };
  const showWarn = () => { const c = o.check?.(read()); if (!c){ err.replaceChildren(); sub.textContent = o.label||'Spremi'; return null }
    err.replaceChildren(h('p',{textContent:c.msg}), ...(c.free!=null ? [h('div',{style:'margin-top:8px'}, btn('Stavi u '+fmt(c.free),()=>{ inp.time.value = fmt(c.free); touch(); showWarn() }))] : [])); return c.msg };
  const f = h('form',{noValidate:true,oninput:touch,onchange:()=>{ touch(); if (o.check) showWarn() },onsubmit:ev=>{ ev.preventDefault();
    if (o.check){ const w = showWarn(); if (w && w!==ack){ ack = w; sub.textContent = 'Svejedno spremi'; return } }
    const msg = onSave(read()); if (msg) err.textContent = msg; else { delete drafts[key]; if (cur===me && f.isConnected) dlg.close() } }},
    h('h2',{textContent:title}), dr && h('div',{className:'sp'}, mute('Nastavljaš gdje si stao.'), btn('Ispočetka',()=>{ delete drafts[key]; isAdd(me) && me[0]!=='wtask' ? open('pick') : open(...me) })), o.note && mute(o.note), ...els, o.info && info, o.extra, err, h('div',{className:'row'}, sub, btn(o.odustani||'Odustani',()=>{ delete drafts[key]; dlg.close() })));
  if (inp.title && !Array.isArray(inp.title)) for (const k in inp) if (inp[k].onTitle){ const go = () => inp[k].onTitle(inp.title.value||''); inp.title.addEventListener('input',go); go() }
  refresh(); dlg.replaceChildren(f); if (!dlg.open) dlg.showModal(); f.querySelectorAll('.rast').forEach(rasti);
}
const delBtn = id => id && btn('Obriši',arm(()=>{ delete drafts[dkey(cur)]; remove(id); $('dlg').close() }));
const flexField = v => ({name:'flex',label:'Može li se odgoditi?',options:[['no','Neodgodivo: nikad se ne miče'],['maybe','Potencijalno odgodivo: ako baš mora'],['yes','Odgodivo: može i drugi dan']],value:v});
function itemForm(it){
  const k = it.kind, make = v => ({...it,...v,id:it.id,dur:+v.dur,min:Math.max(1,Math.min(+(v.min||v.dur),+v.dur)),prio:+(v.prio||2)});
  form(it.id?'Uredi':{routine:'Nova rutina',task:'Novi zadatak',event:'Novi termin'}[k], [
    {name:'title',label:'Naziv',value:it.title},
    {name:'cat',half:1,label:'Kategorija',options:[['ob','Obaveze'],['ps','Posao'],['ed','Osobni kutak'],['tr','Trening']],value:catOf({title:'',...it})}, {name:'dur',half:1,label:'Trajanje (min)',type:'number',value:it.dur||30},
    flexField(it.id?flexOf(it):it.flex||(k==='event'?'no':'yes')),
    k!=='routine' && {name:'date',half:1,label:k==='task'?'Od kojeg dana':'Datum',type:'date',value:it.date||addDays(today(),V.offset)},
    {name:'time',half:k!=='routine',label:k==='event'?'Vrijeme':'Vrijeme (prazno = samo nađe)',type:'time',value:it.time},
    k==='routine' && {name:'days',type:'days',label:'Dani',value:it.days||[0,1,2,3,4,5,6]},
    k!=='event' && {name:'min',half:1,label:'Najmanje, kad je gužva',type:'number',value:it.min||15}, k!=='event' && {name:'prio',half:1,label:'Važnost',options:[[1,'Visoka'],[2,'Srednja'],[3,'Niska']],value:it.prio||2},
    k!=='event' && {name:'from',half:1,label:'Ne prije (po želji)',type:'time',value:it.from}, k==='task' && {name:'due',half:1,label:'Rok (po želji)',type:'date',value:it.due}
  ], v=>{
    if (!v.title) return 'Upiši naziv.'; if (!(+v.dur>0 && +v.dur<=960)) return 'Trajanje mora biti od 1 do 960 min.';
    if (k==='event' && !v.time) return 'Upiši vrijeme.'; if (k==='routine' && !v.days.length) return 'Odaberi barem jedan dan.'; if (k!=='routine' && !v.date) return 'Upiši datum.';
    save({...make(v),id:it.id||newId()});
  }, {check:v=>clashFor(make(v)),extra:delBtn(it.id)});
}
function planForm(it={}){
  form(it.id?'Uredi trening':'Novi trening', [
    {name:'title',label:'Naziv',value:it.title,ph:'npr. Prsa + triceps'}, ...actFields(actOf(it),it.kcalh),
    {name:'exs',type:'node',value:exList(it),make:(v,t)=>exField(v,t)}, {name:'dur',label:'Predviđeno trajanje (min)',type:'number',value:it.dur||60}
  ], v=>{ const {ex,sport,...rest} = it, act = actIn(v), title = v.title || (act!=='gym'?ACT_[act][1].split(',')[0].replace(' (procjena)',''):''); if (!title) return 'Upiši naziv.'; if (!(+v.dur>0 && +v.dur<=600)) return 'Trajanje mora biti od 1 do 600 min.'; if (v.kcalh && !(num(v.kcalh)>0 && num(v.kcalh)<3000)) return 'Provjeri kcal na sat.';
    save({...rest,title,act,kcalh:v.kcalh,exs:v.exs,dur:+v.dur,min:+v.dur,kind:'routine',cat:'tr',days:it.days||[],time:it.time||'',flex:it.id?flexOf(it):'maybe',prio:it.prio||1,id:it.id||newId()}) },
  {extra:delBtn(it.id),note:'Dan, vrijeme i odgodivost biraš kad trening staviš u Obaveze.',show:v=>({...actShow(v),exs:v.type==='gym'}),info:v=>actInfo(actIn(v),v.kcalh)});
}
function schedForm({plan:pid}={}){
  const ps = kind('routine').filter(i=>catOf(i)==='tr');
  if (!ps.length) return sheet('Prvo složi trening', h('p',{textContent:'Još nemaš nijedan trening. Složi ga jednom, pa ga stavljaš u raspored kad želiš.'}), btn('Složi trening',()=>open('plan'),'p'));
  const p0 = items[pid]||ps[0], day = addDays(today(),V.offset), get = v => items[v.p];
  form('Trening u raspored', [{name:'p',label:'Koji trening',options:ps.map(p=>[p.id,p.title]),value:p0.id}, {name:'rep',label:'Koliko često',options:[['one','Jednom'],['week','Svaki tjedan']],value:pid&&p0.days.length?'week':'one'},
    {name:'date',label:'Dan',type:'date',value:day}, {name:'days',type:'days',label:'Dani',value:p0.days}, {name:'time',label:'Vrijeme (prazno = program ga sam smjesti)',type:'time',value:pid?p0.time:''}, flexField(flexOf(p0))], v=>{
    const p = get(v);
    if (v.rep==='week') return void save({...p,days:v.days,time:v.time,flex:v.flex});
    if (!v.date) return 'Odaberi dan.'; const o = ov(v.date)[p.id]; if ((p.days.includes(D(v.date).getDay()) && !o?.skip) || (o?.add && !o.skip)) return 'Taj dan već imaš ovaj trening.';
    save({id:'ov-'+v.date,kind:'ov',date:v.date,m:{...ov(v.date),[p.id]:{add:true,time:v.time,flex:v.flex}}});
  }, {check:v=>{ const p = get(v); return v.rep==='week' ? (v.days.length?clashFor({...p,days:v.days,time:v.time}):null) : clashFor({...p,kind:'event',date:v.date,time:v.time}) },
    show:v=>({date:v.rep==='one',days:v.rep==='week'}), info:v=>avgTxt(get(v))});
}
/* težina treninga: od 1 do 10; stariji zapisi imaju samo jednu od četiri riječi */
const RPE = {1:'Lagano',2:'Srednje',3:'Teško',4:'Do kraja'}, TEZ = ['','Jako lagano','Lagano','Lagano','Umjereno','Umjereno','Naporno','Teško','Teško','Jako teško','Do kraja'];
const rpeOd = t => t ? t<=3?1:t<=6?2:t<=8?3:4 : null, tezTxt = l => l.tez ? `težina ${l.tez}/10` : RPE[l.rpe]||'';
function tezField(v,touch){ v = +v||0; const o = h('b'), b = h('div',{className:'tez',role:'group',ariaLabel:'Koliko je bilo teško, od 1 do 10'}), draw = () => { o.textContent = v ? v+', '+TEZ[v].toLowerCase() : ''; [...b.children].forEach((x,i)=>{ x.setAttribute('aria-pressed',i+1===v); x.classList.toggle('do',i<v) }) };
  b.append(...Array.from({length:10},(_,i)=>h('button',{type:'button',textContent:i+1,onclick:()=>{ v = v===i+1?0:i+1; draw(); touch?.() }}))); draw(); return {el:h('div',{style:'display:grid;gap:8px'}, h('div',{className:'sp'}, h('span',{className:'lab',textContent:'Koliko je bilo teško?'}), o), b),get:()=>v||null} }
function logForm({plan:pid,key}){
  const p = items[pid]||{}, i = dayItems(key).find(x=>x.id===pid), n = new Date(), alt = rdy(key,pid)?.alt, src = alt || exList(p), a0 = alt ? 'gym' : actOf(p), own0 = alt ? '' : p.kcalh, est = v=>{ const act = p.id?a0:actIn(v); return v.kcal ? num(v.kcal) : perH(act,p.id?own0:v.kcalh,null,v.tez||5)*(+v.dur||0)/60 };
  form('Kako je prošlo?', [{name:'title',label:'Trening',value:p.title&&rdy(key,pid)?.alt?p.title+' (zamjena)':p.title}, ...(p.id?[]:actFields('gym','')),
    {name:'exs',type:'node',value:src.map(e=>({...e,plan:setTxt(e)})),make:(v,t)=>exField(v,t,true)},
    {name:'dur',half:1,label:'Stvarno trajalo (min)',type:'number',ph:p.dur?'plan '+p.dur:'',value:''}, {name:'start',half:1,label:'Počeo u',type:'time',value:i?.s!=null?fmt(i.s):fmt(Math.max(0,n.getHours()*60+n.getMinutes()-(p.dur||60)))},
    {name:'ready',label:'Koliko ti je trebalo doma i pod tuš (min)? Ako još nisi, ostavi prazno.',type:'number'},
    {name:'tez',type:'node',value:null,make:tezField}, {name:'kcal',label:'Potrošene kcal',type:'number',ph:'ako znaš'}, {name:'note',label:'Bilješka (po želji)',value:''}], v=>{
    if (!v.title) return 'Upiši naziv.'; if (!(+v.dur>0 && +v.dur<=600)) return 'Upiši koliko je stvarno trajalo.'; if (v.ready && !(+v.ready>0 && +v.ready<=480)) return 'Provjeri minute za put i tuš.'; if (v.kcal && !(num(v.kcal)>0 && num(v.kcal)<10000)) return 'Provjeri kalorije.';
    const id = newId(), act = p.id?a0:actIn(v), ex = act==='gym'?v.exs:[], l = {id,kind:'log',plan:pid||null,date:key,title:v.title,act,exs:ex,what:ex.length?ex.map(exTxt).join('\n'):act==='gym'?'':ACT_[act][1],start:v.start,dur:+v.dur,ready:+v.ready||null,tez:v.tez,rpe:rpeOd(v.tez),note:v.note};
    save(l,true); putKcal(l,est(v));
    if (p.id) save(p.kind==='task'?{...p,doneOn:key}:{...p,done:{...(p.done||{}),[key]:true}},true);
    V.sub = 'dnevnik'; V.log = id; go('tr'); advise(id);
  },{show:v=>p.id?{exs:a0==='gym'}:{...actShow(v),exs:v.type==='gym'},info:v=>v.kcal ? `U kalorije ide ${Math.round(num(v.kcal))||0} kcal.` : +v.dur>0 ? `U kalorije ide oko ${Math.round(est(v))} kcal. Ako znaš točno, upiši gore.` : actInfo(p.id?a0:actIn(v),p.id?own0:v.kcalh)});
}
function skipForm({plan:pid,key}){
  form('Nisi trenirao', [{name:'a',label:'Što s treningom?',options:[['day','Prebaci na drugi dan'],['cancel','Preskoči ga']]}, {name:'date',half:1,label:'Dan',type:'date',value:addDays(key,1)}, {name:'time',half:1,label:'Vrijeme (po želji)',type:'time'}, {name:'note',label:'Zašto (po želji)'}], v=>{
    if (v.a==='day' && !(v.date>key)) return 'Odaberi neki kasniji dan.';
    const p = items[pid]; if (v.a==='day' && p.kind==='routine' && p.days.includes(D(v.date).getDay())) return 'Taj dan već imaš ovaj trening. Odaberi drugi.';
    const id = newId(); save({id,kind:'log',plan:pid,date:key,title:p.title,skipped:true,note:v.note,dur:0},true);
    applyRows(key,[{id:pid,a:v.a,date:v.date,time:v.time}],[{id,doc:null}]);
  });
}
function wakeForm(key){
  const n = new Date(), isNow = key===iso(n);
  form(isNow?'Kad si se probudio?':'Spavanje, '+short(key), [{name:'w',half:1,label:'Probudio sam se',type:'time',value:settings.wakes[key]||(isNow?fmt(n.getHours()*60+n.getMinutes()):'')}, {name:'s',half:1,label:'Zaspao sam (po želji)',type:'time',value:settings.sleeps?.[key]}], v=>{
    if (!v.w) return 'Upiši kad si se probudio.'; if (isNow && hm(v.w)>n.getHours()*60+n.getMinutes()+5) return 'To vrijeme još nije došlo.';
    const cap = o => Object.fromEntries(Object.entries(o).filter(x=>x[1]).sort().slice(-90));
    save({...settings,wakes:cap({...settings.wakes,[key]:v.w}),sleeps:cap({...(settings.sleeps||{}),[key]:v.s})});
    if (key===today()) startDeal(key,'wake');
  });
}
function workForm(){
  const n = new Date(), key = today();
  form('Uletio mi posao', [{name:'title',label:'Što',value:'Posao'}, {name:'time',half:1,label:'Od',type:'time',value:fmt(n.getHours()*60+n.getMinutes())}, {name:'hours',half:1,label:'Koliko sati',type:'number',value:2}], v=>{
    const dur = Math.round(num(v.hours)*60); if (!v.time || !(dur>0 && dur<=960)) return 'Upiši početak i trajanje.';
    save({id:newId(),kind:'event',cat:'ps',flex:'no',title:v.title||'Posao',time:v.time,dur,date:key}); startDeal(key,'work');
  });
}
function dailyForm(it={}){
  const key = addDays(today(),V.offset);
  form('Dnevni zadatak',[{name:'title',label:'Naziv',value:it.title}, {name:'rep',label:'Ponavljanje',options:[['all','Svaki dan'],['one','Samo '+short(it.date||key)]],value:it.date?'one':'all'}], v=>{
    if (!v.title) return 'Upiši naziv.'; const promj = it.id && it.title!==v.title; save({...it,kind:'daily',id:it.id||newId(),title:v.title,since:it.since||(it.id?dzOd(it):today()),...(promj?{hist:[...(it.hist||[]),{d:today(),od:it.title,u:v.title}].slice(-20)}:{}),date:v.rep==='one'?(it.date||key):null}) }, {extra:delBtn(it.id)});
}
const moveForm = ({id,key}) => { const i = dayItems(key).find(x=>x.id===id); if (!i) return;
  form('Pomakni: '+i.it.title, [{name:'date',half:1,label:'Dan',type:'date',value:key},{name:'time',half:1,label:'Vrijeme',type:'time',value:i.s!=null?fmt(i.s):''}], v=>{
    if (!v.date) return 'Odaberi dan.';
    if (v.date!==key && i.it.kind==='routine' && i.it.days.includes(D(v.date).getDay())) return 'Taj dan to već imaš.';
    if (i.it.kind==='event' && !v.time) return 'Upiši vrijeme.';
    applyRows(key,[{id,a:v.date===key?'today':'day',date:v.date,time:v.time}]);
  }, {check:v=>v.date&&v.time?clash(v.date,hm(v.time),i.dur+i.tail,id):null}) };
const sheet = (title,...k) => { $('dlg').replaceChildren(h('div',{className:'pick'}, h('h2',{textContent:title}), ...k, btn('Zatvori',()=>$('dlg').close()))); if (!$('dlg').open) $('dlg').showModal() };
const big = (t,s,fn) => h('button',{type:'button',onclick:fn}, t, s && h('small',{textContent:s}));
function pickForm(){
  sheet('Što dodaješ?', big('Termin','Točan datum i sat',()=>open('item',{kind:'event'})), big('Zadatak','Jednom, program mu može sam naći vrijeme',()=>open('item',{kind:'task'})),
    big('Rutina','Ponavlja se na dane koje odabereš',()=>open('item',{kind:'routine'})), big('Trening','Odaberi složeni trening, dan i vrijeme',()=>open('sched',{})), big('Poslovni zadatak','S projektom, rokom i koracima',()=>open('wtask',{kind:'task'})), big('Dnevni zadatak','Samo kvačica, bez vremena',()=>open('daily')));
}
function infoForm({id,key,s,e}){
  const i = dayItems(key).find(x=>x.id===id); if (!i) return $('dlg').close();
  const close = f => () => { $('dlg').close(); f() };
  sheet(i.it.title, mute([CAT[i.cat], s!=null && fmt(s)+' do '+fmt(e), FLEX[i.flex].toLowerCase(), i.it.due&&'rok '+short(i.it.due)].filter(Boolean).join(' · ')), catOf(i.it)==='tr' && actOf(i.it)==='gym' && exList(i.it).length>0 && h('p',{className:'body-text',textContent:exList(i.it).map(exTxt).join('\n')}), i.cat==='tr' && mute(avgTxt(i.it)),
    big(i.done?'Vrati kao neobavljeno':i.cat==='tr'?'Odradio sam':'Obavljeno',null,()=>{ if (i.cat==='tr'&&!i.done) toggle(i); else close(()=>toggle(i))() }),
    !i.done && big('Pomakni',null,()=>open('move',{id,key})), big('Uredi',i.it.kind==='routine'?'Mijenja sva ponavljanja':null,()=>edit(i.it)),
    !i.done && big('Otkaži',i.it.kind==='routine'?'Samo za ovaj dan':null,close(()=>applyRows(key,[{id,a:'cancel'}]))));
}
const edit = it => it.kind==='task'&&it.cat==='ps' ? open('wtask',it) : it.kind==='daily' ? open('daily',it) : it.kind==='routine'&&catOf(it)==='tr' ? open('plan',it) : open('item',it);
