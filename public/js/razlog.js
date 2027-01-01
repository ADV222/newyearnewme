/* ---- neodrađeno od jučer ----
   Prvi put kad se sljedeći dan otvori početna, za svaku neodrađenu stvar pita zašto i želiš li je nadoknaditi. Odgovor ostaje kao evidencija (kind 'razlog'). */
const RAZL = ['Nisam stigao','Umor','Zaboravio sam','Nešto je uletjelo','Bolest ili ozljeda','Nije mi se dalo'];
const razlozi = () => kind('razlog').sort((a,b)=>a.date<b.date?1:-1);
const neodradeno = () => { const k = addDays(today(),-1); return dayItems(k).filter(i=>!i.done && !i.it.demo && !items['raz-'+k+'-'+i.id]).sort((a,b)=>(a.s??1e4)-(b.s??1e4)) };
let pitT = 0;
function pitajJucer(n=0){ clearTimeout(pitT); pitT = setTimeout(()=>{
  if (!ready || V.tab!=='home' || isNewbie() || V.vodic || L || $('dlg').open || V.pitano===today()) return;
  /* pričekaj podatke s drugih uređaja, da ne pita za nešto što je tamo već označeno */
  const s = window.racun?.state; if (s && s.ok && !/^Sve je/.test(s.text||'') && n<6) return pitajJucer(n+1);
  const l = neodradeno(); if (!l.length) return; V.pitano = today(); open('zasto',{id:l[0].id,key:l[0].key});
},n?700:900) }
function zastoForm({id,key}){
  const l = neodradeno(), i = l.find(x=>x.id===id); if (!i) return $('dlg').close();
  const t = today(), it = i.it, rut = it.kind==='routine', ima = d => rut && (()=>{ const o = ov(d)[id]; return it.days.includes(D(d).getDay()) && !o?.skip || o?.add && !o.skip })();
  const dalje = () => { V.pitano = null; pitajJucer() };
  form(settings.name?`Bok ${settings.name}!`:'Bok!',[
    {name:'q',type:'node',make:()=>({el:h('p',{textContent:`Jučer nisi odradio „${it.title}“. Možeš li za evidenciju napisati zašto i želiš li to nadoknaditi?`}),get:()=>''})},
    {name:'why',type:'node',value:'',make:(v,touch)=>{ const e = h('textarea',{id:'f-why',className:'rast',rows:1,maxLength:500,value:v||'',oninput:()=>rasti(e)}), p = h('div',{className:'seg'}), draw = () => p.replaceChildren(...RAZL.map(x=>pill(x,e.value.trim()===x,()=>{ e.value = x; rasti(e); draw(); touch() }))); e.addEventListener('input',draw); draw(); return {el:h('div',{style:'display:grid;gap:10px'}, h('label',{},'Zašto',e), p),get:()=>e.value.trim()} }},
    {name:'a',label:'Želiš li to nadoknaditi?',options:[['danas','Da, danas'],['dan','Da, drugi dan'],['ne','Ne']],value:ima(t)?'ne':'danas'},
    {name:'date',half:1,label:'Dan',type:'date',value:addDays(t,1)},{name:'time',half:1,label:it.kind==='event'?'Vrijeme':'Vrijeme (prazno = samo nađe)',type:'time'}],v=>{
    if (!v.why) return 'Napiši zašto, dovoljna je i jedna riječ.';
    const d = v.a==='danas'?t:v.a==='dan'?v.date:''; if (v.a!=='ne'){ if (!d || d<t) return 'Odaberi današnji ili neki kasniji dan.'; if (ima(d)) return 'Taj dan to već imaš u rasporedu. Odaberi drugi dan ili „Ne“.'; if (it.kind==='event' && !v.time) return 'Upiši vrijeme.' }
    const u0 = items.undo; save({id:'raz-'+key+'-'+id,kind:'razlog',date:key,item:id,title:it.title,cat:i.cat,why:v.why,to:d||null},true);
    if (i.cat==='tr') save({id:newId(),kind:'log',plan:id,date:key,title:it.title,skipped:true,note:v.why,dur:0},true);
    /* odbijeni termin ostaje u kalendaru kakav je bio; zadatak bi se inače sam prenio na danas */
    if (d) applyRows(key,[{id,a:'day',date:d,time:v.time}]); else if (i.cat==='tr' || it.kind==='task') applyRows(key,[{id,a:'cancel'}]);
    if (items.undo!==u0) u0 ? save(u0,true) : remove('undo',true); render(); toast(d?`Upisano. Novi termin: ${d===t?'danas':short(d)}${v.time?' u '+v.time:''}.`:'Upisano.'); dalje();
  },{odustani:'Kasnije',show:v=>({date:v.a==='dan',time:v.a!=='ne'}),check:v=>{ const d = v.a==='danas'?t:v.a==='dan'?v.date:''; return d&&v.time?clash(d,hm(v.time),i.dur+i.tail,id):null },
    extra:h('div',{className:'row'}, btn('Ipak sam odradio',()=>{ delete drafts[dkey(cur)]; if (i.cat==='tr'){ V.pitano = null; return open('log',{plan:id,key}) } $('dlg').close(); toggle(i); dalje() }), l.length>1 && mute('Još '+stvari(l.length-1)+' nakon ove.'))});
}
/* popis u Obavezama */
const razBox = () => { const l = razlozi(); return l.length>0 && sec('Nije odrađeno', h('div',{className:'card',style:'gap:0'}, ...l.slice(0,30).map(r=>h('div',{className:'it '+r.cat}, h('i',{className:'dot'}), h('div',{className:'grow'}, h('b',{textContent:r.title}), h('div',{className:'mute',textContent:[short(r.date),r.why,r.to?'prebačeno na '+short(r.to):'nije nadoknađeno'].join(' · ')})), ibtn('x','Obriši zapis: '+r.title,arm(()=>remove(r.id))))))) };
