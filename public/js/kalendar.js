/* ---- kalendar ---- */
const wide = () => innerWidth>=900;
const inF = c => V.cf==='sve' || V.cf===c;
const pickDay = key => { V.offset = Math.round((D(key)-D(today()))/864e5); V.month = key.slice(0,7); render() };
const selKey = () => addDays(today(),V.offset);
function renderCl(root){
  const key = selKey();
  root.append(h('h1',{textContent:'Kalendar'}), seg([['mjesec','Mjesec'],['tjedan','Tjedan'],['popis','Što slijedi']],V.cview,k=>{ V.cview = k; V.month = key.slice(0,7); render() }));
  const filt = h('div',{className:'legend'}, ...[['sve','Sve'],...Object.entries(CAT)].map(([c,l])=>{ const b = h('button',{type:'button',className:'flt '+c,onclick:()=>{ V.cf = c; render() }}, c!=='sve' && h('i',{className:'dot'}), l); b.setAttribute('aria-pressed',V.cf===c); return b }));
  ({mjesec:clMonth,tjedan:clWeek,popis:clNext})[V.cview](root,key,filt);
}
const clHead = (title,back,fwd,l) => h('div',{className:'sp'}, h('h2',{textContent:title}), h('div',{className:'row nw'}, V.offset!==0 || V.month && V.month!==today().slice(0,7) ? btn('Danas',()=>pickDay(today())) : null, ibtn('l','Prethodni '+l,back), ibtn('r','Sljedeći '+l,fwd)));
/* plavi mjesec: na mobitelu u Kalendaru, na širokom ekranu i uz početnu i Obaveze */
function monthBlock(key,pick){
  const t = today(), m = V.month || key.slice(0,7), f = D(m+'-01'), move = n => { const d = new Date(f); d.setMonth(d.getMonth()+n); V.month = iso(d).slice(0,7); render() }, lead = (f.getDay()+6)%7, first = addDays(m+'-01',-lead), n = Math.ceil((lead+new Date(f.getFullYear(),f.getMonth()+1,0).getDate())/7)*7;
  return h('div',{className:'cblock'}, h('div',{className:'sp'}, h('div',{}, h('span',{textContent:f.getFullYear()+'.'}), h('h2',{textContent:MONN[f.getMonth()]})), h('div',{className:'row nw'}, key!==t || m!==t.slice(0,7) ? btn('Danas',()=>{ V.month = null; pick(t) }) : null, ibtn('l','Prethodni mjesec',()=>move(-1)), ibtn('r','Sljedeći mjesec',()=>move(1)))),
    h('div',{className:'mon'}, ...[1,2,3,4,5,6,0].map(x=>h('span',{textContent:DAYS[x]})), ...Array.from({length:n},(_,x)=>{ const k = addDays(first,x), l = dayItems(k).filter(i=>V.tab!=='cl'||inF(i.cat)); return h('button',{type:'button',className:(k===key?'sel ':'')+(k===t?'tod ':'')+(k.slice(0,7)!==m?'oth':''),ariaLabel:DAYL[D(k).getDay()]+' '+long(k)+(l.length?', '+stvari(l.length):''),onclick:()=>pick(k)}, k===key && h('span',{className:'pil'}), h('b',{textContent:D(k).getDate()}), ...l.slice(0,3).map(i=>h('i',{className:i.cat+(i.done?' ok':'')}))) })));
}
function clMonth(root,key,filt){
  const t = today(), m = V.month || key.slice(0,7), f = D(m+'-01'), move = n => { const d = new Date(f); d.setMonth(d.getMonth()+n); V.month = iso(d).slice(0,7); render() };
  const g = h('div',{className:'mon'}, ...[1,2,3,4,5,6,0].map(n=>h('span',{className:'mute',textContent:DAYS[n]}))), first = addDays(m+'-01',-((f.getDay()+6)%7)), len = new Date(f.getFullYear(),f.getMonth()+1,0).getDate(), n = Math.ceil(((f.getDay()+6)%7+len)/7)*7;
  for (let x=0;x<n;x++){
    const k = addDays(first,x), l = dayItems(k).filter(i=>inF(i.cat)).sort((a,b)=>(a.s??1e4)-(b.s??1e4)), max = wide()?3:4;
    g.append(h('button',{type:'button',className:(k===key?'sel ':'')+(k===t?'tod ':'')+(k.slice(0,7)!==m?'oth':''),ariaLabel:DAYL[D(k).getDay()]+' '+long(k)+(l.length?', '+stvari(l.length):''),onclick:()=>pickDay(k)}, h('b',{textContent:D(k).getDate()}),
      ...l.slice(0,max).map(i=>h('i',{className:i.cat+(i.done?' ok':'')}, wide() ? i.it.title : '')), wide() && l.length>max && h('small',{textContent:'još '+(l.length-max)})));
  }
  if (!wide()) return void root.append(monthBlock(key,pickDay), filt, agenda(key));
  root.append(clHead(MONN[f.getMonth()]+' '+f.getFullYear()+'.',()=>move(-1),()=>move(1),'mjesec'), h('div',{className:'two col'}, h('div',{className:'col',style:'gap:14px'}, h('div',{className:'card',style:'padding:12px 8px'}, g), filt), agenda(key)));
}
function clRows(k){ const d = dayData(k,carried(k)); return [...(k<today()?dayItems(k).filter(i=>!i.done&&i.s!=null).map(i=>({i,s:i.s,e:i.s+i.dur})):d.rows), ...d.done.filter(i=>i.s!=null).map(i=>({i,s:i.s,e:i.s+i.dur,done:true}))].filter(r=>inF(r.i.cat)).sort((a,b)=>a.s-b.s) }
function clWeek(root,key,filt){
  const t = today(), mon = addDays(key,-((D(key).getDay()+6)%7)), ks = Array.from({length:7},(_,i)=>addDays(mon,i)), all = ks.map(clRows), fl = all.flat();
  const a = Math.floor(Math.min(480,...fl.map(r=>r.s))/60)*60, z = Math.ceil(Math.max(1320,...fl.map(r=>r.e))/60)*60, px = wide()?.85:.72, w = ks[6];
  const box = h('div',{className:'wk',style:`height:${(z-a)*px+10}px`}); for (let m=a;m<=z;m+=wide()?60:120) box.append(h('div',{className:'hr',style:`top:${(m-a)*px}px`}, h('span',{textContent:fmt(m)})));
  const lanes = h('div',{className:'lanes'}, ...all.map((rows,n)=>{ const lane = h('div',{className:ks[n]===key?'sel':''}), ends = [];
    for (const r of rows){ let c = ends.findIndex(e=>e<=r.s); if (c<0) c = ends.length; ends[c] = r.e; r.c = c } const cols = Math.max(1,ends.length);
    lane.append(...rows.map(r=>h('button',{type:'button',className:'bl '+r.i.cat+(r.i.flex==='no'?' no':'')+(r.done?' dn2':''),title:r.i.it.title,ariaLabel:r.i.it.title+', '+fmt(r.s)+' do '+fmt(r.e),style:`top:${(r.s-a)*px}px;height:${Math.max(18,(r.e-r.s)*px)}px;left:${r.c/cols*100}%;width:${100/cols}%`,onclick:()=>open('info',{id:r.i.id,key:ks[n],s:r.s,e:r.e})}, h('b',{textContent:r.i.it.title}))));
    if (ks[n]===t){ const m = nowMin(t); if (m>=a&&m<=z) lane.append(h('div',{className:'now',style:`top:${(m-a)*px}px;left:0`})) } return lane }));
  box.append(lanes);
  root.append(clHead(short(mon)+' do '+short(w),()=>pickDay(addDays(key,-7)),()=>pickDay(addDays(key,7)),'tjedan'),
    h('div',{}, h('div',{className:'week',style:'padding-left:44px'}, ...ks.map(k=>h('button',{type:'button',className:k===key?'p':'',ariaLabel:DAYL[D(k).getDay()]+' '+long(k),onclick:()=>pickDay(k)}, h('small',{textContent:DAYS[D(k).getDay()]}), String(D(k).getDate())))), box), filt, agenda(key));
}
function agRow(i,s,e,past){
  return h('div',{className:'mini tap '+i.cat+(i.done?' done':''),onclick:()=>open('info',{id:i.id,key:i.key,s,e})}, h('span',{className:'num',textContent:s!=null?fmt(s):'–'}), h('i'), h('div',{}, h('b',{textContent:i.it.title}), h('span',{className:'mute',textContent:[mins(i.dur),i.done?'obavljeno':past?'nije označeno kao obavljeno':'',!i.done&&!past?FLEX[i.flex].toLowerCase():''].filter(Boolean).join(' · ')})));
}
function agList(k){
  const past = k<today(); if (past) return dayItems(k).filter(i=>inF(i.cat)).sort((a,b)=>(a.s??1e4)-(b.s??1e4)).map(i=>agRow(i,i.s,i.s!=null?i.s+i.dur:null,true));
  const d = dayData(k,carried(k)); return [...d.rows.map(r=>({i:r.i,s:r.s,e:r.e})),...d.done.map(i=>({i,s:i.s,e:i.s!=null?i.s+i.dur:null})),...d.out.map(i=>({i,s:null}))].filter(r=>inF(r.i.cat)).sort((a,b)=>(a.s??1e4)-(b.s??1e4)).map(r=>agRow(r.i,r.s,r.e));
}
function agenda(key){
  const o = Math.round((D(key)-D(today()))/864e5), l = agList(key), log = real().filter(x=>x.date===key), kc = kind('kcal').filter(x=>x.date===key), sum = t => kc.filter(x=>x.type===t).reduce((a,x)=>a+x.kcal,0), sp = slept(key), su = kind('suplog').filter(x=>x.date===key), dl = o<=0 ? dailies(key) : [];
  const wdue = wtasks().filter(x=>!x.doneOn&&x.due===key).map(x=>x.title), pdue = projs().filter(x=>x.st!=='done'&&x.due===key).map(x=>'projekt '+x.title);
  const facts = [(wdue.length||pdue.length)&&'Rok za: '+[...pdue,...wdue].join(', '), sp!=null&&'Spavanje: '+mins(sp), ...log.map(x=>`Trening: ${x.title}, ${mins(x.dur)}${x.exs?.length?', serija: '+sumS(x.exs):''}`), sum('in')>0&&'Uneseno: '+sum('in')+' kcal', sum('out')>0&&'Potrošeno na treningu: '+sum('out')+' kcal', su.length&&'Suplementi: '+[...new Set(su.map(x=>x.title))].join(', '), dl.length&&`Dnevni zadaci: ${dl.filter(i=>i.done?.[key]).length} od ${dl.length}`].filter(Boolean);
  return h('section',{}, h('div',{className:'sp'}, h('div',{}, h('h2',{textContent:Math.abs(o)<2?dayName(key,o):DAYL[D(key).getDay()]}), mute(long(key))), btn('Cijeli raspored',()=>{ V.view = 'dan'; go('ob') })),
    h('div',{className:'card',style:'gap:0'}, ...(l.length?l:[mute(V.cf==='sve'?'Ništa nije upisano za ovaj dan.':'Nema ničega iz te kategorije.')])), h('div',{className:'row'}, btn('Dodaj u ovaj dan',()=>openAdd())),
    V.cf==='sve' && facts.length>0 && h('div',{className:'card',style:'gap:6px'}, h('b',{textContent:o>0?'Važno':'Zabilježeno'}), ...facts.map(x=>h('p',{textContent:x}))));
}
function clNext(root,key,filt){
  const t = today(), days = Array.from({length:21},(_,i)=>addDays(t,i)).map(k=>[k,agList(k)]).filter(x=>x[1].length);
  root.append(filt, mute('Sljedeća 3 tjedna'), ...(days.length ? days.map(([k,l],n)=>h('section',{}, h('div',{className:'sp'}, h('h2',{textContent:(k===t?'Danas':k===addDays(t,1)?'Sutra':DAYL[D(k).getDay()])+', '+short(k)})), h('div',{className:'card',style:'gap:0'}, ...l))) : [h('div',{className:'card'}, h('p',{textContent:'Ništa ne slijedi.'}), h('div',{}, btn('Dodaj',()=>openAdd(),'p')))]));
}
matchMedia('(min-width:900px)').addEventListener('change',()=>render());

matchMedia('(min-width:1700px)').addEventListener('change',()=>render());
