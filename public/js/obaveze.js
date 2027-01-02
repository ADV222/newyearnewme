/* ---- obaveze ---- */
const openDay = key => { V.offset = Math.round((D(key)-D(today()))/864e5); render(); scrollTo(0,0) };
const dailies = key => kind('daily').filter(i=>!i.date||i.date===key);
function renderOb(root){
  root.append(naslov('Obaveze',plus()), seg([['dan','Dan'],['tjedan','Tjedan'],['mjesec','Mjesec'],['sve','Sve']],V.view,k=>{ V.view = k; if (k==='mjesec') V.month = null; render(); scrollTo(0,0) }));
  ({dan:obList,tjedan:obDay,mjesec:obMonth,sve:obAll}[V.view]||obList)(root);
}
const dnevniZ = key => h('section',{}, h('div',{className:'sp'}, h('h2',{textContent:'Dnevni zadaci'}), btn('Dodaj',()=>open('daily'))), ...dailies(key).map(it=>{ const ok = !!it.done?.[key]; return h('div',{className:'it'+(ok?' done':'')}, h('div',{className:'grow tap',onclick:()=>edit(it)}, h('b',{textContent:it.title})), check(ok,it.title,()=>save({...it,done:{...(it.done||{}),[key]:!ok}}))) }));
/* Dan: samo popis obaveza, po satu */
function obList(root){
  const t = today(), key = addDays(t,V.offset), o = V.offset, past = o<0, l = danStvari(key), idi = n => () => { V.offset += n; render(); scrollTo(0,0) };
  const red = r => { const i = r.i, x = agRow(i,r.s,r.e,past,r.van?'ne stigneš':''); if (o<=0){ const c = check(i.done,i.it.title,()=>toggle(i)); c.addEventListener('click',e=>e.stopPropagation()); x.append(c) } return x };
  root.append(h('div',{className:'sp'}, h('div',{}, h('h2',{textContent:dayName(key,o)}), mute(DAYL[D(key).getDay()]+', '+long(key))), h('div',{className:'row nw'}, o!==0 && btn('Danas',()=>openDay(t)), ibtn('l','Prethodni dan',idi(-1)), ibtn('r','Sljedeći dan',idi(1)))));
  const popis = l.length ? h('div',{className:'card dnl',style:'gap:0'}, ...l.map(red)) : h('div',{className:'card dnl'}, h('p',{textContent:o===0?'Danas nemaš nijednu obavezu.':'Ovaj dan je prazan.'}), h('div',{}, btn('Dodaj obavezu',()=>open('pick'),'p')));
  const dz = (wide() || dailies(key).length>0) && dnevniZ(key);
  root.append(h('div',{className:'two col'}, h('div',{className:'col'}, popis), ...(dz?[h('div',{className:'col'}, dz)]:[])));
}
function obDay(root){
  const t = today(), key = addDays(t,V.offset), wd = (D(key).getDay()+6)%7, d = dayData(key,carried(key)), sum = c => d.rows.filter(r=>r.i.cat===c).reduce((a,r)=>a+r.e-r.s,0);
  root.append(h('div',{className:'sp'}, h('div',{}, h('h2',{textContent:dayName(key,V.offset)}), mute(DAYL[D(key).getDay()]+', '+long(key))), h('div',{className:'row nw'}, ibtn('l','Prethodni tjedan',()=>{ V.offset -= 7; render() }), V.offset!==0 && btn('Danas',()=>openDay(t)), ibtn('r','Sljedeći tjedan',()=>{ V.offset += 7; render() }))),
    h('div',{className:'week'}, ...Array.from({length:7},(_,i)=>{ const k = addDays(key,i-wd); return h('button',{type:'button',className:k===key?'p':'',ariaLabel:DAYL[D(k).getDay()]+' '+long(k),onclick:()=>openDay(k)}, h('small',{textContent:DAYS[D(k).getDay()]}), String(D(k).getDate()), dots(k)) })));
  if (V.offset===0) root.append(h('div',{className:'row'}, btn('Uletio mi posao',()=>open('work'),'p'), btn('Presloži dan',()=>startDeal(t,'manual',true))));
  const u = V.offset===0 && undoBox(); if (u) root.append(u);
  const from = Math.max(d.start,d.wake), T = Math.max(1,d.end-d.wake), used = d.rows.reduce((a,r)=>a+r.e-r.s,0), prep = d.rows.reduce((a,r)=>a+r.t,0), free = Math.max(0,d.end-from-d.rows.reduce((a,r)=>a+Math.max(0,r.e+r.t-Math.max(from,r.s)),0));
  const side = h('div',{className:'col'}, sec('Na što ide dan', h('div',{className:'split'}, ...Object.keys(CAT).map(c=>sum(c)>0 && h('i',{className:c,style:`width:${sum(c)/T*100}%`}))), h('div',{className:'legend'}, ...Object.keys(CAT).map(c=>h('span',{className:c}, h('i',{className:'dot'}), CAT[c]+' '+mins(sum(c)))), prep>0 && h('span',{textContent:'Spremanje '+mins(prep)}), h('span',{textContent:'Slobodno '+mins(free)}))),
    dnevniZ(key));
  const main = h('div',{className:'col'}, sec('Raspored', d.rows.length||d.done.some(i=>i.s!=null) ? timeline(d,key) : h('div',{className:'card'}, h('p',{textContent:d.done.length?'Sve iz rasporeda je obavljeno.':'Ovaj dan je prazan.'}), h('div',{}, btn('Dodaj obavezu',()=>open('pick'),'p')))),
    d.out.length>0 && sec('Ne stigneš', ...d.out.map(i=>line(i)), V.offset===0 && h('div',{className:'row'}, btn('Dogovori što s time',()=>startDeal(t,'manual',true)))),
    d.done.length>0 && sec('Gotovo', h('div',{}, ...d.done.map(line))));
  const xl = innerWidth>=1700, mb = huge() && monthBlock(key,k=>{ V.month = k.slice(0,7); openDay(k) }); if (mb && !xl) side.prepend(mb);
  root.append(h('div',{className:'two col'+(xl?' x3':'')}, ...[main,side,xl&&mb]));
}
/* dnevni zadatak kroz vrijeme: od dana kad je prvi put zadan do danas */
const dzOd = it => { const id = /^i[a-z0-9]{12}$/.test(it.id) ? parseInt(it.id.slice(1,9),36) : 0, k = Object.keys(it.done||{}).filter(x=>it.done[x]).sort()[0], t = today(), c = [it.since, id>17e11 && id<=Date.now() && iso(new Date(id)), k].filter(x=>x && x<=t).sort(); return c[0] || t };
function dzPovijest(it){
  const t = today(), tap = h('div',{className:'grow tap',onclick:()=>edit(it)}, h('b',{textContent:it.title})), red = ibtn('r','Uredi: '+it.title,()=>edit(it));
  if (it.date) return h('div',{className:'card dzp'}, h('div',{className:'sp'}, h('div',{className:'grow'}, tap, mute('samo '+short(it.date))), red));
  const od = dzOd(it), n = Math.round((D(t)-D(od))/864e5)+1, svi = Array.from({length:n},(_,i)=>addDays(od,i)), ok = k => !!it.done?.[k], ob = svi.filter(ok).length; let niz = 0; for (let i=n-1-(ok(t)?0:1);i>=0 && ok(svi[i]);i--) niz++;
  const mj = [...new Set(svi.map(k=>k.slice(0,7)))], zad = svi.slice(-35);
  return h('div',{className:'card dzp'}, h('div',{className:'sp'}, h('div',{className:'grow'}, tap, mute(`Zadano ${D(od).getDate()}. ${D(od).getMonth()+1}. ${D(od).getFullYear()}. · obavljeno ${ob} od ${n} dana${niz>1?` · niz ${niz} dana`:''}`)), red),
    h('div',{className:'dzk',role:'img',ariaLabel:`Zadnjih ${zad.length} dana: obavljeno ${zad.filter(ok).length}`}, ...zad.map(k=>h('i',{className:(ok(k)?'ok':'')+(k===t?' sad':''),title:short(k)+': '+(ok(k)?'obavljeno':k===t?'još nije':'nije')}))),
    h('div',{className:'sp mute'}, h('span',{textContent:short(zad[0])}), h('span',{textContent:'danas'})),
    mj.length>1 && h('div',{className:'dzm'}, ...mj.slice(-6).map(m=>{ const l = svi.filter(k=>k.slice(0,7)===m), p = Math.round(l.filter(ok).length/l.length*100); return h('div',{}, h('span',{textContent:MONN[+m.slice(5)-1]}), h('span',{className:'meter'}, h('i',{style:`width:${p}%`})), h('span',{className:'num',textContent:p+' %'})) })),
    it.hist?.length>0 && h('div',{className:'dot2'}, ...it.hist.slice(-5).reverse().map(x=>h('p',{textContent:`${short(x.d)}: „${x.od}“ je postalo „${x.u}“`}))));
}
const line = i => h('div',{className:'it '+i.cat+(i.done?' done':'')}, h('i',{className:'dot'}), h('div',{className:'grow tap',onclick:()=>open('info',{id:i.id,key:i.key})}, h('b',{textContent:i.it.title}), h('div',{className:'mute',textContent:mins(i.dur)})), check(i.done,i.it.title,()=>toggle(i)));
function dots(key){ const c = new Set(dayItems(key).map(i=>i.cat)); return h('span',{className:'dots'}, ...Object.keys(CAT).filter(x=>c.has(x)).map(x=>h('i',{className:x}))) }
function timeline(d,key){
  /* na mobitelu današnji raspored kreće od sad, a ne od buđenja */
  const px = innerWidth<900?.84:1.05, od = key===today() && innerWidth<900 ? Math.max(d.wake,Math.min(nowMin(key),d.end-240)-30) : d.wake, rows = [...d.rows,...d.done.filter(i=>i.s!=null).map(i=>({i,s:i.s,e:i.s+i.dur,t:0,done:true}))].filter(r=>od===d.wake||r.e+r.t>od).sort((a,b)=>a.s-b.s);
  const a = Math.floor(Math.min(od,...rows.map(r=>r.s))/60)*60, z = Math.ceil(Math.max(d.end,...rows.map(r=>r.e+r.t))/60)*60, y = m => (m-a)*px, lane = h('div',{className:'lane'}), box = h('div',{className:'tl',style:`height:${y(z)+12}px`});
  for (let m=a;m<=z;m+=60) box.append(h('div',{className:'hr',style:`top:${y(m)}px`}, h('span',{textContent:fmt(m)})));
  let group = [], ge = 0; const flush = () => { const n = Math.max(1,...group.map(r=>r.c+1)); for (const r of group){ const w = 100/n, pos = `left:${r.c*w}%;width:${w}%;`, H = Math.max(26,(r.e-r.s)*px), sh = !r.done && r.e-r.s<r.i.dur;
      if (r.t>0) lane.append(h('div',{className:'prep '+r.i.cat,style:pos+`top:${y(r.s)+H}px;height:${Math.max(4,(r.e+r.t)*px-a*px-y(r.s)-H)}px`,textContent:r.t*px>=22?'spreman oko '+fmt(r.e+r.t):''}));
      lane.append(h('button',{type:'button',name:r.i.id,className:'bl '+r.i.cat+(r.i.flex==='no'?' no':'')+(r.done?' dn2':'')+(H<44?' s':''),style:pos+`top:${y(r.s)}px;height:${H}px`,onclick:()=>open('info',{id:r.i.id,key,s:r.s,e:r.e})}, h('b',{textContent:r.i.it.title}), h('small',{textContent:fmt(r.s)+' do '+fmt(r.e)+(sh?', skraćeno':'')+(r.done?', gotovo':'')}))) } group = [] };
  for (const r of rows){ if (group.length && r.s>=ge) flush(); if (!group.length) ge = 0; const used = group.filter(g=>g.e+g.t>r.s).map(g=>g.c); r.c = 0; while (used.includes(r.c)) r.c++; group.push(r); ge = Math.max(ge,r.e+r.t) } flush();
  box.append(lane); if (key===today()){ const n = nowMin(key); if (n>=a&&n<=z) box.append(h('div',{className:'now',style:`top:${y(n)}px`})) }
  return h('div',{}, box, h('p',{className:'mute',style:'margin-top:10px',textContent:'Puna boja je neodgodivo, svijetla se može pomaknuti. Spavanje do '+fmt(d.end)+'.'}));
}
function obAll(root){
  const t = today(); let any = false;
  for (const [k,n] of [['event','Termini'],['task','Zadaci'],['routine','Rutine']]){
    const l = kind(k).filter(i=>!i.cancelled && !(k==='task'&&(i.doneOn||!i.date)) && !(k==='event'&&i.date<t)).sort((a,b)=>((a.date||'')+(a.time||''))<((b.date||'')+(b.time||''))?-1:1); if (!l.length) continue; any = true;
    root.append(sec(n, h('div',{className:'card',style:'gap:0'}, ...l.map(i=>h('div',{className:'it tap '+catOf(i),onclick:()=>edit(i)}, h('i',{className:'dot'}), h('div',{className:'grow'}, h('b',{textContent:i.title}), h('div',{className:'mute',textContent:[k==='routine'?(catOf(i)==='tr'?'trening · ':'')+daysTxt(i.days):short(i.date),i.time&&'u '+i.time,mins(i.dur),FLEX[flexOf(i)].toLowerCase()].filter(Boolean).join(' · ')})), ibtn('r','Uredi: '+i.title,()=>{}))))));
  }
  const rz = razBox(); if (rz) root.append(rz);
  const dz = kind('daily').filter(i=>!i.date||i.date>=t); if (dz.length){ any = true; root.append(h('section',{}, h('div',{className:'sp'}, h('h2',{textContent:'Dnevni zadaci'}), btn('Dodaj',()=>open('daily'))), ...dz.map(dzPovijest))) }
  if (!any) root.append(h('div',{className:'card'}, h('p',{textContent:'Još ništa nije upisano.'}), h('div',{}, btn('Dodaj prvu obavezu',()=>open('pick'),'p'))));
}

