/* ---- pomoćno ---- */
const $ = id => document.getElementById(id);
function h(tag, props={}, ...kids){
  const e = document.createElement(tag);
  for (const k in props) if (props[k]!=null) e[k] = props[k];
  e.append(...kids.flat().filter(k=>k!=null && k!==false && k!=='')); return e;
}
const btn = (txt, fn, cls) => h('button',{type:'button',textContent:txt,onclick:fn,className:cls||''});
const iso = d => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const D = key => new Date(key+'T12:00');
const addDays = (s,n) => { const d = D(s); d.setDate(d.getDate()+n); return iso(d) };
const DAYS = ['Ned','Pon','Uto','Sri','Čet','Pet','Sub'], DAYL = ['Nedjelja','Ponedjeljak','Utorak','Srijeda','Četvrtak','Petak','Subota'];
const MON = ['siječnja','veljače','ožujka','travnja','svibnja','lipnja','srpnja','kolovoza','rujna','listopada','studenoga','prosinca'];
const MONN = ['Siječanj','Veljača','Ožujak','Travanj','Svibanj','Lipanj','Srpanj','Kolovoz','Rujan','Listopad','Studeni','Prosinac'];
const long = key => D(key).getDate()+'. '+MON[D(key).getMonth()], short = key => D(key).getDate()+'.'+(D(key).getMonth()+1)+'.';
const mins = m => { m = Math.round(m); return m<60 ? m+' min' : Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'') };
const stvari = n => n+' '+(n%10===1&&n%100!==11?'stvar':'stvari');
const num = v => +String(v).replace(',','.');
const newId = () => 'i'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const P = {lokot:'<path d="M7 10.500h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2zM8.500 10.500V7.500a3.500 3.500 0 0 1 7 0v3"/>', ljudi:'<path d="M9 11.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 19.500c.8-3.300 3.400-5 6.500-5s5.700 1.700 6.500 5M15.500 4.800a3.500 3.500 0 0 1 0 6.400M18 14.800c1.800.8 3 2.400 3.500 4.700"/>', osoba:'<path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20.500c1-4 4-5.500 7.500-5.500s6.500 1.500 7.500 5.500"/>', home:'<path d="M4 11l8-7 8 7v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/>', tr:'<path d="M3 10v4M6.500 7v10M17.500 7v10M21 10v4M6.500 12h11"/>', ed:'<path d="M12 6c-2-1.500-5-2-9-2v14c4 0 7 .5 9 2 2-1.500 5-2 9-2V4c-4 0-7 .5-9 2zM12 6v14"/>',
  arr:'<path d="M8 16l8-8M9 8h7v7"/>', gear:'<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1.200l2-1.500-2-3.400-2.300 1a7 7 0 0 0-2.100-1.200L14.200 3h-4.400l-.3 2.700a7 7 0 0 0-2.100 1.200l-2.300-1-2 3.400 2 1.500a7 7 0 0 0 0 2.400l-2 1.500 2 3.400 2.300-1a7 7 0 0 0 2.100 1.200l.3 2.700h4.400l.3-2.700a7 7 0 0 0 2.100-1.200l2.300 1 2-3.400-2-1.500c.1-.4.1-.8.1-1.200z"/>',
  grid:'<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>', list:'<path d="M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01"/>', board:'<rect x="4" y="4" width="6.500" height="16" rx="2"/><rect x="13.500" y="4" width="6.500" height="10" rx="2"/>', gantt:'<path d="M4 6h9M8 12h9M12 18h8"/>', goal:'<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="3.500"/>', folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2.500 2.500H19a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>', clk:'<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>', cal:'<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/>', flag:'<path d="M6 21V4M6 4.500h11l-2.500 4 2.500 4H6"/>', rep:'<path d="M4 11a7 7 0 0 1 12.500-3.500L19 10M19 5v5h-5M20 13a7 7 0 0 1-12.500 3.500L5 14M5 19v-5h5"/>',
  ps:'<rect x="3" y="7" width="18" height="13" rx="3.500"/><path d="M9 7V5.500A1.500 1.500 0 0 1 10.500 4h3A1.500 1.500 0 0 1 15 5.500V7M3 12.500h18M12 11.500v2"/>', ob:'<path d="M4 6.500l1.500 1.500L8 5M4 12.500l1.500 1.500L8 11M4 18.500l1.500 1.500L8 17M12 6.500h8M12 12.500h8M12 18.500h8"/>', up:'<path d="M6 14l6-6 6 6"/>', down:'<path d="M6 10l6 6 6-6"/>', grip:'<path d="M5 9h14M5 15h14"/>', plus:'<path d="M12 5v14M5 12h14"/>', cl:'<rect x="3" y="5" width="18" height="16" rx="4"/><path d="M8 3v4M16 3v4M3 10.500h18"/>', dn:'<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM9 9h6M9 13h4"/>', l:'<path d="M15 5l-7 7 7 7"/>', r:'<path d="M9 5l7 7-7 7"/>', ok:'<path d="M5 12.500l4.500 4.500L19 7.500"/>', x:'<path d="M6 6l12 12M18 6L6 18"/>'};
const svg = n => { const s = h('span'); s.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">'+P[n]+'</svg>'; return s.firstChild };
const ibtn = (n,label,fn) => h('button',{type:'button',className:'i',ariaLabel:label,onclick:fn}, svg(n));
const check = (done,label,fn) => h('button',{type:'button',className:'ck',ariaLabel:(done?'Vrati: ':'Obavljeno: ')+label,onclick:fn}, h('span',{},svg('ok')));
/* naslov kategorije: svugdje ista slova na istom mjestu */
const naslov = (t,...desno) => h('div',{className:'sp glava'}, h('h1',{textContent:t}), ...desno);
const plus = () => innerWidth<900 && h('button',{type:'button',className:'i plu',ariaLabel:'Dodaj',onclick:()=>openAdd()}, svg('plus'));
const sec = (title,...k) => h('section',{}, title && h('h2',{textContent:title}), ...k);
const mute = t => h('p',{className:'mute',textContent:t});
const arm = fn => { let on = false; return e => { if (on) return fn(); on = true; const b = e.currentTarget; b.className = ''; b.textContent = 'Sigurno?' } };
let toastT; const toast = t => { $('toast').textContent = t; clearTimeout(toastT); toastT = setTimeout(()=>$('toast').textContent='',5000) };

/* ---- podaci ---- */
let items = {}, settings = {id:'settings',kind:'settings',sleep:8,wakes:{},sleeps:{}}, col = null, assets = null, ready = false, status = '', back = null, cur = null;
let V = {tab:'home',sub:'danas',view:'dan',offset:0,month:null,kday:0,topic:null,filter:'sve',log:null,lesson:null,cf:'sve'}, deal = null;
const kind = k => Object.values(items).filter(i=>i.kind===k);
const chain = {};
function write(id, fn, msg){
  if (!col) return;
  chain[id] = (chain[id]||Promise.resolve()).then(()=>fn(col.doc(id))).catch(()=>{ status = msg; render() });
}
function save(o, quiet){
  o = JSON.parse(JSON.stringify(o)); if (window.racun && ZAJ.hvata(o,quiet)) return;
  if (o.id==='settings') settings = o; else items[o.id] = o;
  if (!quiet) render();
  const {id,...data} = o; write(id, d=>d.set(data), 'Nije spremljeno. Provjeri vezu pa pokušaj ponovno.');
}
function remove(id, quiet){ if (window.racun && ZAJ.brise(id,quiet)) return; delete items[id]; if (!quiet) render(); write(id, d=>d.delete(), 'Brisanje nije uspjelo.') }

/* ---- vrijeme i san ---- */
function today(){
  const now = new Date(), last = Object.entries(settings.wakes).sort().pop();
  if (last){ const age = (now - new Date(last[0]+'T'+last[1]))/36e5; if (age >= 0 && age < 24-settings.sleep+2) return last[0] }
  return iso(now);
}
const nowMin = key => Math.round((Date.now() - new Date(key+'T00:00'))/60000);
const wakeKey = () => { const c = iso(new Date()); return settings.wakes[c] ? null : c };
function usualWake(except){
  const w = Object.entries(settings.wakes).filter(([k])=>k!==except).sort().slice(-14).map(x=>hm(x[1])).sort((a,b)=>a-b);
  return w.length>=3 ? w[Math.floor(w.length/2)] : 540;
}
const slept = key => settings.sleeps?.[key] && settings.wakes[key] ? (hm(settings.wakes[key])-hm(settings.sleeps[key])+1440)%1440 : null;

/* ---- stavke dana ---- */
const CAT = {tr:'Trening',ed:'Osobni kutak',ps:'Posao',ob:'Obaveze'};
const FLEX = {no:'Neodgodivo',maybe:'Potencijalno odgodivo',yes:'Odgodivo'};
const catOf = it => it.cat || (/^Učenje:/.test(it.title)?'ed':'ob');
const flexOf = it => it.flex || (it.kind==='event'||it.time?'no':'yes');
const ov = key => items['ov-'+key]?.m || {};
function tailOf(it){ if (catOf(it)!=='tr') return 0; const a = avgOf(it); return Math.max(0,Math.round((a.dur+a.ready-it.dur)/5)*5) }
const bornOn = it => { const t = /^i[0-9a-z]{12}$/.test(it.id) ? parseInt(it.id.slice(1,9),36) : 0; return t>1.6e12 ? iso(new Date(t)) : '' };
function dayItems(key){
  const isToday = key===today(), wd = D(key).getDay(), m = ov(key), out = [];
  for (const it of Object.values(items)){
    let time = it.time, done, fx = null;
    if (it.kind==='routine'){
      const o = m[it.id]; if (o?.skip || !(it.days.includes(wd) || o?.add)) continue;
      if (o && 'time' in o) time = o.time; fx = o?.flex; done = !!it.done?.[key]; if (!done && key<today() && key<bornOn(it)) continue;
    } else if (it.kind==='event'){ if (it.date!==key || it.cancelled) continue; done = !!it.done?.[key] }
    else if (it.kind==='task'){
      if (it.cancelled || !(it.doneOn ? it.doneOn===key : it.date && (isToday ? it.date<=key : it.date===key))) continue;
      if (it.date!==key) time = ''; done = !!it.doneOn;
    } else continue;
    let s = time ? hm(time) : null; if (s!=null && s<240) s += 1440;
    out.push({it,id:it.id,key,s,dur:it.dur,min:Math.min(it.min||it.dur,it.dur),tail:tailOf(it),flex:fx||flexOf(it),cat:catOf(it),done});
  }
  return out;
}
const span = key => { const wake = settings.wakes[key] ? hm(settings.wakes[key]) : usualWake(key); return {wake, end:wake+(24-settings.sleep)*60} };
const busy = i => ({s:i.s,e:i.s+i.dur+i.tail,i});
function dayData(key, extra){
  const isToday = key===today(), {wake,end} = span(key), all = [...dayItems(key),...(extra||[])];
  const open = all.filter(i=>!i.done), fixed = open.filter(i=>i.s!=null);
  const rank = i => [{no:0,maybe:1,yes:2}[i.flex], i.it.due&&i.it.due<=key?0:1, i.it.prio||2, i.it.due||'9999', i.id].join('|');
  const flex = open.filter(i=>i.s==null).sort((a,b)=>rank(a)<rank(b)?-1:1).map(i=>({inst:i,dur:i.dur+i.tail,min:i.min+i.tail,after:i.it.from?hm(i.it.from):undefined}));
  const start = isToday ? Math.ceil(Math.max(wake,nowMin(key))/5)*5 : wake;
  const r = plan(fixed.map(busy), flex, start, end);
  const rows = [...fixed.map(i=>({i,s:i.s,e:i.s+i.dur,t:i.tail})), ...r.placed.map(p=>({i:p.it.inst,s:p.s,e:p.e-p.it.inst.tail,t:p.it.inst.tail,auto:true}))].sort((a,b)=>a.s-b.s);
  return {wake,end,start,all,rows,out:r.out.map(o=>o.inst),done:all.filter(i=>i.done)};
}
const carried = key => { const t = today(); return key===addDays(t,1) ? dayData(t).out.filter(i=>i.it.kind==='task').map(i=>({...i,key,s:null})) : null };

/* ---- upozorenja ---- */
function freeSlot(taken, len, from, end){
  let t = Math.ceil(from/5)*5;
  for (const b of [...taken].sort((a,b)=>a.s-b.s)) if (t<b.e && t+len>b.s) t = b.e;
  return t+len<=end ? t : null;
}
function clash(key, s, len, except){
  if (s<240) s += 1440;
  const taken = dayItems(key).filter(i=>!i.done && i.s!=null && i.id!==except).map(busy).sort((a,b)=>a.s-b.s);
  const b = taken.find(b=>s<b.e && s+len>b.s); if (!b) return null;
  const n = b.i.it.title, free = freeSlot(taken,len,Math.max(s,b.e),span(key).end);
  const msg = b.s>s ? `Preklapa se: „${n}“ počinje u ${fmt(b.s)}, a ovo bi trajalo do ${fmt(s+len)}.`
    : b.i.cat==='tr' ? `Nije pametno prije ${fmt(b.e)}. „${n}“ počinje u ${fmt(b.s)}, a u prosjeku ti treba do ${fmt(b.e)} da završiš i spremiš se.`
    : `Nije pametno prije ${fmt(b.e)}. „${n}“ traje od ${fmt(b.s)} do ${fmt(b.e)}.`;
  return {msg, free};
}
function clashFor(o){ /* o: stavka iz obrasca */
  if (!o.time || !(o.dur>0)) return null;
  const len = o.dur + tailOf(o);
  if (o.kind!=='routine') return o.date ? clash(o.date,hm(o.time),len,o.id) : null;
  for (let n=0;n<14;n++){ const k = addDays(today(),n); if (!o.days.includes(D(k).getDay())) continue;
    const c = clash(k,hm(o.time),len,o.id); if (c) return {...c,msg:DAYL[D(k).getDay()]+' '+short(k)+': '+c.msg} }
  return null;
}

/* ---- promjene s mogućnošću vraćanja ---- */
function applyRows(key, rows, extraBefore){
  const touched = {}, text = [], before = [...(extraBefore||[])];
  const get = id => touched[id] ||= JSON.parse(JSON.stringify(items[id] || {id,kind:'ov',date:id.slice(3),m:{}}));
  const ovSet = (k,id,v) => { get('ov-'+k).m[id] = v };
  for (const r of rows){
    const it = items[r.id]; if (!it || r.a==='stay') continue;
    if (r.a==='today'){ text.push(`${it.title}: danas u ${r.time||'prvo slobodno vrijeme'}`);
      if (it.kind==='routine') ovSet(key,r.id,{...(ov(key)[r.id]||{}),time:r.time||''}); else Object.assign(get(r.id),{date:key,time:r.time||''}) }
    if (r.a==='day'){ text.push(`${it.title}: ${short(r.date)}${r.time?' u '+r.time:''}`);
      if (it.kind==='routine'){ ovSet(key,r.id,{skip:true}); ovSet(r.date,r.id,{add:true,time:r.time||'',flex:ov(key)[r.id]?.flex||flexOf(it)}) } else Object.assign(get(r.id),{date:r.date,time:r.time||''}) }
    if (r.a==='cancel'){ text.push(`${it.title}: otkazano`); if (it.kind==='routine') ovSet(key,r.id,{skip:true}); else if (it.kind==='task' && it.cat==='ps') Object.assign(get(r.id),{date:'',time:''}); else get(r.id).cancelled = key }
  }
  if (!text.length) return 0;
  for (const id in touched) before.push({id,doc:items[id]||null});
  for (const id in touched) save(touched[id],true);
  save({id:'undo',kind:'undo',date:key,before,text}); return text.length;
}
function undo(){ const u = items.undo; if (!u) return; for (const b of u.before) b.doc ? save(items[b.id] && ZAJ.gdje(b.id) ? {...items[b.id],date:b.doc.date,time:b.doc.time,flex:b.doc.flex,min:b.doc.min} : b.doc,true) : remove(b.id,true); remove('undo'); toast('Raspored je vraćen kako je bio.') }
const undoBox = () => { const u = items.undo; return u && u.date===today() && h('div',{className:'card'}, h('div',{className:'sp'}, h('h2',{textContent:'Promijenjeno'}), btn('Vrati',undo)), ...u.text.map(t=>h('p',{textContent:t}))) };
function toggle(i){
  const {it,key} = i;
  if (i.cat==='tr' && !i.done) return open('log',{plan:it.id,key});
  if (it.kind==='task' && it.cat==='ps') return wDone(it,key);
  if (it.kind==='task') save({...it, doneOn:it.doneOn?null:key}); else save({...it, done:{...(it.done||{}),[key]:!it.done?.[key]}});
}

/* ---- dogovor oko rasporeda ---- */
function startDeal(key, why, force){
  const {end} = span(key), start = Math.ceil(Math.max(span(key).wake, key===today()?nowMin(key):0)/5)*5;
  const all = dayItems(key).filter(i=>!i.done), out = new Set(dayData(key).out.map(i=>i.id));
  const locked = all.filter(i=>i.flex==='no' && i.s!=null), taken = locked.filter(i=>i.s+i.dur>start).map(busy), rows = [], bad = [];
  for (const i of all.filter(i=>!locked.includes(i)).sort((a,b)=>(a.s??1e4)-(b.s??1e4))){
    const b = i.s!=null && busy(i);
    if (b ? i.s<start || taken.some(t=>b.s<t.e && b.e>t.s) || b.e>end+i.tail : out.has(i.id)) bad.push(i);
    else { rows.push({id:i.id,a:'stay'}); if (b) taken.push(b) }
  }
  const missed = locked.filter(i=>i.s<start);
  bad.sort((a,b)=>(a.flex==='yes')-(b.flex==='yes') || (a.it.prio||2)-(b.it.prio||2));
  for (const i of bad){
    const len = i.dur+i.tail, t = freeSlot(taken,len,Math.max(start,i.it.from?hm(i.it.from):0),end); let r = null;
    if (t!=null){ r = {a:'today',time:fmt(t)}; taken.push({s:t,e:t+len}) }
    else for (let n=1;n<=6 && !r;n++){
      const k = addDays(key,n); if (i.it.kind==='routine' && i.it.days.includes(D(k).getDay())) continue;
      const sp = span(k), f = freeSlot(dayItems(k).filter(x=>x.s!=null).map(busy),len,sp.wake+60,sp.end); if (f!=null) r = {a:'day',date:k,time:fmt(f)};
    }
    rows.push({id:i.id,bad:true,...(r||{a:'cancel'})});
  }
  if (!bad.length && !missed.length && !force){ toast('Sve i dalje stane, raspored je u redu.'); return false }
  deal = {key,why,start,rows:rows.sort((a,b)=>!!b.bad-!!a.bad)}; $('dlg').close?.(); go('deal'); return true;
}
function dealCheck(){
  const all = dayItems(deal.key).filter(i=>!i.done), {end} = span(deal.key), t = [], msg = [], loose = [];
  for (const i of all){
    const r = deal.rows.find(r=>r.id===i.id);
    if (!r || r.a==='stay'){ if (i.s==null) loose.push(i); else if (i.s+i.dur>deal.start) t.push(busy(i)) }
    else if (r.a==='today'){ if (!r.time) loose.push(i); else { let s = hm(r.time); if (s<240) s += 1440; if (s<deal.start) msg.push(`„${i.it.title}“ je u ${r.time}, a to je već prošlo.`); t.push(busy({...i,s})) } }
    else if (r.a==='day'){
      if (!r.date || r.date<=deal.key) msg.push(`„${i.it.title}“: odaberi neki kasniji dan.`);
      else if (i.it.kind==='routine' && i.it.days.includes(D(r.date).getDay())) msg.push(`„${i.it.title}“ već imaš ${short(r.date)}`);
      else if (r.time){ const c = clash(r.date,hm(r.time),i.dur+i.tail,i.id); if (c) msg.push(short(r.date)+' '+c.msg) }
    }
  }
  t.sort((a,b)=>a.s-b.s);
  t.forEach((b,n)=>{ const p = t[n-1]; if (p && b.s<p.e) msg.push(`„${b.i.it.title}“ počinje u ${fmt(b.s)}, a „${p.i.it.title}“ te drži do ${fmt(p.e)}.`); if (b.e>end) msg.push(`„${b.i.it.title}“ ti uzima od ${settings.sleep} h sna.`) });
  const o = plan(t, loose.map(i=>({it:i.it,dur:i.dur+i.tail,min:i.min+i.tail})), deal.start, end).out;
  for (const x of o) msg.push(`Za „${x.it.title}“ danas više nema mjesta.`);
  return msg;
}
function renderDeal(root){
  const {key,why} = deal, sp = span(key), late = settings.wakes[key] ? sp.wake-usualWake(key) : 0, st = h('div',{role:'status',style:'display:grid;gap:6px'});
  const upd = () => { const m = dealCheck(); st.replaceChildren(...(m.length ? m.map(x=>h('p',{className:'warn',textContent:x})) : [h('p',{textContent:'Ovako sve stane u dan.',style:'font-weight:600'})])) };
  const locked = dayItems(key).filter(i=>!i.done && !deal.rows.some(r=>r.id===i.id)).sort((a,b)=>(a.s??0)-(b.s??0));
  root.append(h('div',{}, h('h1',{textContent:why==='wake'?`Probudio si se u ${fmt(sp.wake)}`:why==='work'?'Uletio ti je posao':'Presloži dan'}),
    h('p',{className:'sumline',style:'margin-top:10px',textContent:(why==='wake'&&late>=30?`To je ${mins(late)} kasnije nego inače. `:'')+(deal.rows.some(r=>r.bad)?'Ne stane sve kako je bilo zamišljeno. Predložio sam rješenje, a ti promijeni što želiš.':'Pogledaj što ostaje i promijeni što želiš.')})));
  if (locked.length) root.append(sec('Neodgodivo', h('div',{className:'card',style:'gap:0'}, ...locked.map(i=>h('div',{className:'it '+i.cat}, h('i',{className:'dot'}), h('div',{className:'grow'}, h('b',{textContent:i.it.title}),
    i.s!=null && i.s+i.dur<=deal.start ? h('div',{className:'warn',textContent:`Bilo je u ${fmt(i.s)} i već je prošlo. Javi se ako te netko čekao.`}) : i.s!=null && i.s<deal.start ? h('div',{className:'warn',textContent:`Počelo je u ${fmt(i.s)}, kasniš.`}) : h('div',{className:'mute',textContent:'ostaje u '+fmt(i.s??0)})))))));
  root.append(sec('Što s ostalim?', ...deal.rows.map(r=>{
    const i = dayItems(key).find(x=>x.id===r.id); if (!i) return null;
    const box = h('div',{className:'row nw'}), set = a => { r.a = a; if (a==='day' && !r.date) r.date = addDays(key,1); render() };
    if (r.a==='today'||r.a==='day') box.append(...[r.a==='day'&&['date','Dan'],['time','Vrijeme']].filter(Boolean).map(([t,l])=>h('label',{style:'flex:1'}, l, h('input',{type:t,value:r[t]||'',onchange:e=>{ r[t] = e.target.value; upd() }}))));
    const past = i.s!=null && i.s<deal.start;
    return h('div',{className:'card '+i.cat}, h('div',{className:'row nw'}, h('i',{className:'dot'}), h('div',{className:'grow'}, h('b',{textContent:i.it.title}), h('div',{className:'mute',textContent:[i.s!=null?'bilo u '+fmt(i.s):'bez vremena',mins(i.dur),FLEX[i.flex].toLowerCase()].join(' · ')}))),
      h('div',{className:'opts'}, ...[['stay','Ostaje'],['today','Danas'],['day','Drugi dan'],['cancel','Otkaži']].filter(o=>!(o[0]==='stay'&&past)).map(([a,l])=>{ const b = btn(l,()=>set(a)); b.setAttribute('aria-pressed',r.a===a); return b })),
      box.childNodes.length>0 && box, r.a==='day' && i.flex==='maybe' && mute('Označeno kao potencijalno odgodivo, pa provjeri može li stvarno čekati.')) })));
  root.append(st, h('div',{className:'row'}, btn('Potvrdi',()=>{ const n = applyRows(key,deal.rows); deal = null; V.offset = 0; V.view = 'tjedan'; go('ob'); toast(n?'Raspored je presložen. Možeš ga vratiti do kraja dana.':'Ništa nije promijenjeno.') },'p'), btn('Ne diraj ništa',()=>{ deal = null; go('home') })));
  upd();
}
