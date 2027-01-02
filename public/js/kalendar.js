/* ---- mjesec i dan (dio Obaveza) ---- */
const wide = () => innerWidth>=900;
const inF = c => V.cf==='sve' || V.cf===c;
const pickDay = key => { V.offset = Math.round((D(key)-D(today()))/864e5); V.month = key.slice(0,7); render() };
const selKey = () => addDays(today(),V.offset);
function obMonth(root){
  const key = selKey();
  const filt = h('div',{className:'legend vrp',role:'group',ariaLabel:'Kategorije'}, ...[['sve','Sve'],...Object.entries(CAT)].map(([c,l])=>{ const b = h('button',{type:'button',className:'flt '+c,onclick:()=>{ V.cf = c; render() }}, c!=='sve' && h('i',{className:'dot'}), l); b.setAttribute('aria-pressed',V.cf===c); return b }));
  clMonth(root,key,filt);
}
const clHead = (title,back,fwd,l) => h('div',{className:'sp'}, h('h2',{textContent:title}), h('div',{className:'row nw'}, V.offset!==0 || V.month && V.month!==today().slice(0,7) ? btn('Danas',()=>pickDay(today())) : null, ibtn('l','Prethodni '+l,back), ibtn('r','Sljedeći '+l,fwd)));
/* plavi mjesec: na mobitelu pod Mjesec, na širokom ekranu i uz početnu i Tjedan */
function monthBlock(key,pick){
  const t = today(), m = V.month || key.slice(0,7), f = D(m+'-01'), move = n => { const d = new Date(f); d.setMonth(d.getMonth()+n); V.month = iso(d).slice(0,7); render() }, lead = (f.getDay()+6)%7, first = addDays(m+'-01',-lead), n = Math.ceil((lead+new Date(f.getFullYear(),f.getMonth()+1,0).getDate())/7)*7;
  return h('div',{className:'cblock'}, h('div',{className:'sp'}, h('div',{}, h('span',{textContent:f.getFullYear()+'.'}), h('h2',{textContent:MONN[f.getMonth()]})), h('div',{className:'row nw'}, key!==t || m!==t.slice(0,7) ? btn('Danas',()=>{ V.month = null; pick(t) }) : null, ibtn('l','Prethodni mjesec',()=>move(-1)), ibtn('r','Sljedeći mjesec',()=>move(1)))),
    h('div',{className:'mon'}, ...[1,2,3,4,5,6,0].map(x=>h('span',{textContent:DAYS[x]})), ...Array.from({length:n},(_,x)=>{ const k = addDays(first,x), l = dayItems(k).filter(i=>!(V.tab==='ob'&&V.view==='mjesec')||inF(i.cat)); return h('button',{type:'button',className:(k===key?'sel ':'')+(k===t?'tod ':'')+(k.slice(0,7)!==m?'oth':''),ariaLabel:DAYL[D(k).getDay()]+' '+long(k)+(l.length?', '+stvari(l.length):''),onclick:()=>pick(k)}, k===key && h('span',{className:'pil'}), h('b',{textContent:D(k).getDate()}), ...l.slice(0,3).map(i=>h('i',{className:i.cat+(i.done?' ok':'')}))) })));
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
  root.append(filt);
  root.append(clHead(MONN[f.getMonth()]+' '+f.getFullYear()+'.',()=>move(-1),()=>move(1),'mjesec'), h('div',{className:'two col'}, h('div',{className:'col',style:'gap:14px'}, h('div',{className:'card',style:'padding:12px 8px'}, g)), agenda(key)));
}
function agRow(i,s,e,past,jos){
  return h('div',{className:'mini tap '+i.cat+(i.done?' done':''),onclick:()=>open('info',{id:i.id,key:i.key,s,e})}, h('span',{className:'num',textContent:s!=null?fmt(s):'–'}), h('i'), h('div',{}, h('b',{textContent:i.it.title}), h('span',{className:'mute',textContent:[mins(i.dur),i.done?'obavljeno':past?(items['raz-'+i.key+'-'+i.id] ? 'nije odrađeno: '+items['raz-'+i.key+'-'+i.id].why : 'nije označeno kao obavljeno'):'',!i.done&&!past?FLEX[i.flex].toLowerCase():'',jos].filter(Boolean).join(' · ')})));
}
/* sve obaveze jednog dana, poredane po satu */
function danStvari(k){
  const po = l => l.sort((a,b)=>(a.s??1e4)-(b.s??1e4)), cijelo = i => ({i,s:i.s,e:i.s!=null?i.s+i.dur:null}); if (k<today()) return po(dayItems(k).map(cijelo));
  const d = dayData(k,carried(k)); return po([...d.rows.map(r=>({i:r.i,s:r.s,e:r.e})),...d.done.map(cijelo),...d.out.map(i=>({i,s:null,van:true}))]);
}
const agList = k => danStvari(k).filter(r=>inF(r.i.cat)).map(r=>agRow(r.i,r.s,r.e,k<today()));
function agenda(key){
  const o = Math.round((D(key)-D(today()))/864e5), l = agList(key), log = real().filter(x=>x.date===key), kc = kind('kcal').filter(x=>x.date===key), sum = t => kc.filter(x=>x.type===t).reduce((a,x)=>a+x.kcal,0), sp = slept(key), su = kind('suplog').filter(x=>x.date===key), dl = o<=0 ? dailies(key) : [];
  const l0 = new Set(dayItems(key).map(i=>i.id)), wdue = wtasks().filter(x=>!x.doneOn&&x.due===key&&ZAJ.moje(x)).map(x=>x.title), pdue = projs().filter(x=>x.st!=='done'&&x.due===key).map(x=>'projekt '+x.title);
  const raz = razlozi().filter(x=>x.date===key && !l0.has(x.item)).map(x=>`Nije odrađeno: ${x.title} (${x.why})${x.to?', prebačeno na '+short(x.to):''}`);
  const dz = dnev(key); const facts = [...raz, !dnPrazan(dz)&&'Dnevnik: '+[dz.ocj&&oc5(dz)+'/5',(dz.tekst||'').slice(0,90)+((dz.tekst||'').length>90?'…':'')].filter(Boolean).join(', '), (wdue.length||pdue.length)&&'Rok za: '+[...pdue,...wdue].join(', '), sp!=null&&'Spavanje: '+mins(sp), ...log.map(x=>`Trening: ${x.title}, ${mins(x.dur)}${x.exs?.length?', serija: '+sumS(x.exs):''}`), sum('in')>0&&'Uneseno: '+sum('in')+' kcal', sum('out')>0&&'Potrošeno na treningu: '+sum('out')+' kcal', su.length&&'Suplementi: '+[...new Set(su.map(x=>x.title))].join(', '), dl.length&&`Dnevni zadaci: ${dl.filter(i=>i.done?.[key]).length} od ${dl.length}`].filter(Boolean);
  return h('section',{}, h('div',{className:'sp'}, h('div',{}, h('h2',{textContent:Math.abs(o)<2?dayName(key,o):DAYL[D(key).getDay()]}), mute(long(key))), btn('Cijeli raspored',()=>{ V.view = 'tjedan'; go('ob') })),
    h('div',{className:'card',style:'gap:0'}, ...(l.length?l:[mute(V.cf==='sve'?'Ništa nije upisano za ovaj dan.':'Nema ničega iz te kategorije.')])), h('div',{className:'row'}, btn('Dodaj u ovaj dan',()=>openAdd())),
    V.cf==='sve' && facts.length>0 && h('div',{className:'card',style:'gap:6px'}, h('b',{textContent:o>0?'Važno':'Zabilježeno'}), ...facts.map(x=>h('p',{textContent:x}))));
}
matchMedia('(min-width:900px)').addEventListener('change',()=>render());

matchMedia('(min-width:1700px)').addEventListener('change',()=>render());
