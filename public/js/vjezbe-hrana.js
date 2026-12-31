/* ---- vježbe ---- */
const setsOf = e => e.sets || Array.from({length:Math.min(20,Math.max(1,+e.s||1))},()=>({r:String(e.r||''),kg:String(e.kg||'')}));
const kgT = k => String(k).replace('.',',');
function setTxt(e){ const s = setsOf(e).filter(x=>x.r||x.kg); if (!s.length) return '';
  if (s.every(x=>x.r===s[0].r && x.kg===s[0].kg)) return [s.length,s[0].r].filter(Boolean).join(' × ')+(s[0].kg?' · '+kgT(s[0].kg)+' kg':'');
  return s.map(x=>(x.r||'–')+(x.kg?' × '+kgT(x.kg)+' kg':'')).join(', ') }
const exTxt = e => [e.n, setTxt(e)].filter(Boolean).join(': ');
const exList = p => (p?.exs || (p?.ex||'').split('\n').filter(x=>x.trim()).map(l=>{ const m = l.match(/^(.*?)[\s,:]*(\d+)\s*[x×]\s*(\d+)\s*,?\s*(?:(\d+(?:[.,]\d+)?)\s*kg)?\s*$/i), n = (m?m[1]:l).trim(); return {n,m:EXS.find(e=>norm(e.n)===norm(n))?.m,s:m?.[2]||'',r:m?.[3]||'',kg:m?.[4]||''} })).map(e=>({n:e.n,m:e.m,plan:e.plan,rest:e.rest??90,sets:setsOf(e).map(x=>({...x}))}));
const lastEx = n => { for (const l of logs()) if (!l.skipped){ const e = l.exs?.find(x=>x.n===n); if (e && setsOf(e).some(x=>x.r||x.kg)) return {sets:setsOf(e),date:l.date} } };
const sumS = x => (x||[]).reduce((a,e)=>a+setsOf(e).filter(s=>s.r||s.kg).length,0), sumR = x => (x||[]).reduce((a,e)=>a+setsOf(e).reduce((b,s)=>b+(parseInt(s.r)||0),0),0);
/* mišići prepoznati iz naziva treninga */
const MRE = [[/\bdonj|\blower/,['kv','lo','li','gl']],[/\bnog(?!omet)|\blegs?\b/,['kv','lo','li']],[/\bgornj|\bupper/,['pr','le','ra','bi','tc','po','tb']],[/\bpush/,['pr','ra','tc']],[/\bpull/,['le','bi']],[/\bprs[aniou]|chest/,['pr']],[/\bled[aj]|\bback/,['le']],[/\bram[e]n?|shoulder/,['ra']],[/bicep/,['bi']],[/tricep/,['tc']],[/\bruk/,['bi','tc','po']],[/podlakt/,['po']],[/\btrb|\babs\b|\bcore|\bplocic/,['tb']],[/kvadr|\bquad/,['kv']],[/\bloz[aeiu]|hamstr/,['lo']],[/straznjic|glut|\bguz/,['gl']],[/\blist(ov)?/,['li']]];
const musInText = t => { const s = norm(t), m = new Set(); for (const [re,l] of MRE) if (re.test(s)) l.forEach(x=>m.add(x)); return Object.keys(MUS).filter(k=>m.has(k)) };
function searchBox(ph,fn){ return h('input',{type:'text',placeholder:ph,autocomplete:'off',oninput:e=>fn(e.target.value),onkeydown:e=>{ if (e.key==='Enter') e.preventDefault() }}) }
const pill = (l,on,fn) => { const b = btn(l,fn); b.setAttribute('aria-pressed',on); return b };
function exField(init, touch, isLog){
  let list = exList({exs:init||[]}), mus = new Set(), seen = '', q = '', openP = false;
  const el = h('div',{style:'display:grid;gap:10px'}), rows = h('div',{style:'display:grid;gap:8px'}), pick = h('div',{className:'card',style:'padding:14px'}), res = h('div',{className:'results'}), chips = h('div',{className:'col',style:'gap:4px'});
  const add = e => { const l = lastEx(e.n); list.push({n:e.n,m:e.m,sets:l ? l.sets.map(x=>({r:x.r,kg:''})) : [{r:'10',kg:''}]}); drawRows(); drawRes(); touch() };
  const drawRows = () => rows.replaceChildren(...list.map((e,i)=>{
    const l = lastEx(e.n), box = h('div',{className:'card exr'}), at = n => l.sets[Math.min(n,l.sets.length-1)].kg, hasKg = l && l.sets.some(x=>x.kg);
    const bump = d => { const any = e.sets.some((x,n)=>x.kg||at(n)); e.sets.forEach((x,n)=>{ if (any && !x.kg && !at(n)) return; const b = num(x.kg||(hasKg?at(n):0)||0); x.kg = String(Math.max(0,Math.round((b+d)*100)/100)) }); draw(); touch() };
    const draw = () => { const same = hasKg && e.sets.every((x,n)=>num(x.kg||0)===num(at(n)||0));
      box.replaceChildren(h('div',{className:'sp'}, h('div',{className:'grow'}, h('b',{textContent:e.n}), h('div',{className:'mute',textContent:[musName(e.m),isLog&&e.plan&&'plan '+e.plan].filter(Boolean).join(' · ')})), ibtn('x','Makni: '+e.n,()=>{ list.splice(i,1); drawRows(); drawRes(); touch() })),
        l ? h('div',{className:'sug'}, h('p',{textContent:`Prošli put (${short(l.date)}): ${setTxt(l)}`}), hasKg && h('div',{className:'row'}, same ? h('span',{className:'num okk',textContent:'Ista kilaža'}) : btn('Može',()=>{ e.sets.forEach((x,n)=>x.kg = String(at(n)||'')); draw(); touch() },'p'), btn('−2,5 kg',()=>bump(-2.5)), btn('+2,5 kg',()=>bump(2.5)))) : '',
        h('div',{className:'sets mute'}, h('span',{textContent:'Serija'}), h('span',{textContent:'Ponavljanja'}), h('span',{textContent:'kg'}), h('span')),
        ...e.sets.map((x,n)=>{ const f = (k,lab)=>h('input',{type:'text',inputMode:k==='r'?'text':'decimal',autocomplete:'off',value:kgT(x[k]||''),placeholder:k==='kg'&&hasKg?kgT(at(n)||''):'',ariaLabel:`${e.n}, serija ${n+1}, ${lab}`,oninput:q=>{ x[k] = q.target.value.trim(); touch() }});
          return h('div',{className:'sets'}, h('b',{textContent:n+1+'.'}), f('r','ponavljanja'), f('kg','kg'), e.sets.length>1 ? ibtn('x',`Makni seriju ${n+1}`,()=>{ e.sets.splice(n,1); draw(); touch() }) : h('span')) }),
        !isLog && (()=>{ const s = h('select',{onchange:q=>{ e.rest = +q.target.value; touch() }}, ...[...new Set([...RESTS,e.rest??90])].sort((a,b)=>a-b).map(x=>h('option',{value:x,textContent:restT(x)}))); s.value = e.rest??90; return h('label',{},'Odmor između serija',s) })() || '',
        h('div',{}, h('button',{type:'button',className:'addset',onclick:()=>{ e.sets.push({...(e.sets[e.sets.length-1]||{r:'',kg:''})}); draw(); touch() }}, svg('plus'), `Serija ${e.sets.length+1}`))) };
    draw(); return box }));
  const full = r => r==='g' ? ['pr','le','ra','bi','tc','po','tb'] : ['no','gl'], same = r => r==='sve' ? !mus.size || mus.size===9 : mus.size===full(r).length && full(r).every(k=>mus.has(k)), inG = e => !mus.size || [...mus].some(g=>GRP[g][1].includes(e.m));
  const setM = l => { mus = new Set(l); res.scrollTop = 0; drawRes() };
  const drawRes = () => { const nq = norm(q).trim(), hit = e=>nq.split(/\s+/).every(w=>norm(e.n+' '+musName(e.m)).includes(w)), f = EXS.filter(e=>inG(e)&&hit(e)), r = f.length ? f : EXS.filter(hit);
    chips.replaceChildren(h('div',{className:'seg'}, ...[['sve','Cijelo tijelo'],['g','Gornji dio'],['d','Donji dio']].map(([k,l])=>pill(l,same(k),()=>setM(k==='sve'?[]:full(k))))),
      h('div',{className:'seg'}, ...Object.entries(GRP).map(([k,v])=>pill(v[0],mus.has(k),()=>{ const n = new Set(mus); n.has(k)?n.delete(k):n.add(k); setM(n) }))));
    const top = res.scrollTop; res.replaceChildren(...r.map(e=>{ const on = list.some(x=>x.n===e.n); return h('button',{type:'button',className:on?'on':'',onclick:()=>{ if (on){ list = list.filter(x=>x.n!==e.n); drawRows(); drawRes(); touch() } else add(e) }}, h('span',{textContent:e.n}), h('small',{textContent:on?'dodano':musName(e.m)})) }), q.trim()&&!r.some(e=>norm(e.n)===nq) ? h('button',{type:'button',onclick:()=>add({n:q.trim(),m:mus.size===1?GRP[[...mus][0]][1][0]:null})}, h('span',{textContent:'Dodaj svoju: '+q.trim()})) : ''); res.scrollTop = top };
  const tog = btn('Dodaj vježbe',()=>{ openP = !openP; pick.hidden = !openP; tog.textContent = openP?'Zatvori popis':'Dodaj vježbe'; if (openP) drawRes() });
  pick.hidden = true; pick.append(searchBox('Traži ili upiši svoju',v=>{ q = v; drawRes() }), chips, res);
  el.append(h('label',{textContent:isLog?'Što si stvarno napravio':'Vježbe i koliko ćeš napraviti'}), rows, h('div',{}, tog), pick); drawRows();
  return {el, onTitle:t=>{ const x = musInText(t), m = Object.keys(GRP).filter(g=>GRP[g][1].some(q=>x.includes(q))), k = m.join(); if (k!==seen){ seen = k; setM(m) } }, get:()=>list.map(e=>({...e,sets:e.sets.map(x=>({...x}))}))};
}

/* ---- prosjek treninga ---- */
const real = () => kind('log').filter(x=>!x.skipped);
const mean = a => a.length ? a.reduce((x,y)=>x+y,0)/a.length : null;
function avgOf(p){
  const l = real().filter(x=>x.plan===p.id).sort((a,b)=>a.date<b.date?1:-1).slice(0,10), rd = l.filter(x=>x.ready>0), any = real().filter(x=>x.ready>0);
  const dur = mean(l.map(x=>x.dur)), ready = mean((rd.length?rd:any).map(x=>x.ready));
  return {n:l.length, dur:Math.round(dur ?? p.dur), ready:Math.round(ready ?? p.prep ?? 30), known:ready!=null};
}
function avgTxt(p){ const a = avgOf(p), t = mins(Math.round((a.dur+a.ready)/5)*5);
  return a.n ? `U prosjeku ti za „${p.title}“ sve skupa treba ${t}: trening ${mins(a.dur)}, put doma i tuš ${a.known?'':'(procjena) '}${mins(a.ready)}. Izračunato iz upisanih treninga: ${a.n}.`
    : `Računam ${t}: predviđeno trajanje ${mins(a.dur)}, put doma i tuš ${a.known?'u prosjeku':'okvirno'} ${mins(a.ready)}. Kad upišeš prvi trening, računat ću stvarni prosjek.` }

/* ---- ozljede i trening ---- */
const partOf = i => PARTS[i.part] ? i.part : Object.keys(PARTS).find(k=>PARTS[k][1].test(norm(i.title+' '+(i.note||'')))) || 'ostalo';
const activeInj = () => kind('injury').filter(i=>!i.healed);
function musclesOf(p){
  if (actOf(p)!=='gym') return new Set(); const m = new Set(exList(p).map(e=>e.m).filter(Boolean)); if (m.size) return m;
  musInText(p.title).forEach(x=>m.add(x));
  return m;
}
const hurts = (e,i) => { const P = PARTS[partOf(i)]; return P[2].includes(e.m) || P[3].test(norm(e.n)) };
function injFor(p){
  const m = musclesOf(p), act = actOf(p), x = act==='gym' ? exList(p) : [];
  return activeInj().filter(i=>{ const k = partOf(i), P = PARTS[k]; if (k==='ostalo' || i.pain>=7) return true; return x.some(e=>hurts(e,i)) || [...m].some(q=>P[2].includes(q)) || (act!=='gym' && (!REGION[k] || ACT_[act][3]==='b' || ACT_[act][3]===REGION[k])) || (act==='gym' && !m.size) });
}
function altFor(p, key){
  const inj = activeInj(); if (inj.some(i=>i.pain>=7 || partOf(i)==='ostalo')) return [];
  const tired = new Set(real().filter(l=>l.date===addDays(key,-1)).flatMap(l=>(l.exs||[]).map(e=>e.m)));
  const ok = EXS.filter(e=>!inj.some(i=>hurts(e,i))), g = Object.keys(MUS).filter(m=>ok.filter(e=>e.m===m).length>=2 && !(tired.has(m)&&m!=='tb')), out = [];
  for (const m of ['le','pr','kv','gl','lo','ra','bi','tc','tb','li'].filter(m=>g.includes(m)).slice(0,3)) for (const e of ok.filter(e=>e.m===m).slice(0,2)){ out.push({n:e.n,m,s:'3',r:e.m==='tb'&&/lank|hold/.test(e.n)?'30 s':'10',kg:''}) }
  return out;
}
const rdy = (key,id) => items['rd-'+key]?.m?.[id];
const setRdy = (key,id,v) => save({id:'rd-'+key,kind:'ready',date:key,m:{...(items['rd-'+key]?.m||{}),[id]:v}});
function injAsk(i){
  const inj = i.it.kind && !i.done ? injFor(i.it) : []; if (!inj.length) return null;
  const a = rdy(i.key,i.id), names = inj.map(x=>`${x.title} (bol ${x.pain}/10)`).join(', '), hard = inj.some(x=>x.pain>=7);
  if (a?.ok==='da') return h('div',{className:'sp'}, mute('Rekao si da si dobro. Stani ako zaboli.'), btn('Promijeni',()=>setRdy(i.key,i.id,null)));
  if (a?.alt) return null;
  if (a?.ok==='ne'){ const alt = altFor(i.it,i.key);
    return h('div',{className:'card'}, h('h2',{textContent:alt.length?'Umjesto toga možeš ovo':'Danas radije odmori'}), alt.length ? h('p',{className:'body-text',textContent:alt.map(exTxt).join('\n')}) : h('p',{textContent:hard?'Uz ovako jaku bol ne predlažem trening. Neka to pogleda liječnik.':'Za ovu ozljedu ne mogu predložiti siguran trening.'}),
      alt.length>0 && mute('Ove vježbe ne opterećuju izravno ozlijeđeni dio. Uzmi manju težinu i stani čim zaboli.'),
      h('div',{className:'row'}, alt.length>0 && btn('Radim ovo',()=>setRdy(i.key,i.id,{ok:'ne',alt}),'p'), btn('Odmorit ću',()=>open('skip',{plan:i.id,key:i.key}),alt.length?'':'p'), btn('Ipak sam dobro',()=>setRdy(i.key,i.id,{ok:'da'})))) }
  return h('div',{className:'card'}, h('h2',{textContent:'Jesi li dovoljno dobro za trening?'}), h('p',{textContent:`Prijavio si: ${names}. Danas je na redu „${i.it.title}“, a to bi moglo smetati.`}), hard && h('p',{className:'warn',textContent:'Bol je jaka. Bolje je odmoriti i javiti se liječniku.'}),
    h('div',{className:'row'}, btn('Dobro sam',()=>setRdy(i.key,i.id,{ok:'da'}),hard?'':'p'), btn('Nisam',()=>setRdy(i.key,i.id,{ok:'ne'}),hard?'p':'')));
}
/* ---- vrsta treninga i potrošnja ---- */
const actFields = (act,own) => [{name:'type',label:'Vrsta',options:Object.entries(TYPES),value:ACT_[act][0]},
  ...['kar','spo'].map(t=>({name:'a_'+t,label:t==='kar'?'Koji kardio':'Koji sport',options:Object.entries(ACT_).filter(x=>x[1][0]===t).map(([k,x])=>[k,x[1]]),value:ACT_[act][0]===t?act:t==='kar'?'trcanje':'nogomet'})),
  {name:'kcalh',label:'Tvoja potrošnja, kcal na sat (po želji)',type:'number',value:own,ph:'prazno = prosjek'}];
const actIn = v => v.type==='gym' ? 'gym' : v['a_'+v.type];
const actShow = v => ({a_kar:v.type==='kar',a_spo:v.type==='spo'});
const actInfo = (act,own,rpe) => num(own)>0 ? `Računam po tvom: ${Math.round(num(own))} kcal na sat.` : `${ACT_[act][1].replace(' (procjena)','')}: prosječno oko ${Math.round(perH(act,'',rpe)/10)*10} kcal na sat za ${kgT(kgNow())} kg${settings.profile?.kg?'':'. Upiši svoju težinu u kalkulator pod Kalorije za točniji broj'}.`;
/* ---- nakon treninga ---- */
const askReady = () => { const l = logs().find(x=>!x.skipped && !(x.ready>0) && !x.noReady && x.date>=addDays(today(),-2)); return l && h('div',{className:'card'}, h('h2',{textContent:'Koliko ti je trebalo doma i pod tuš?'}), mute(`Nakon „${l.title}“, ${short(l.date)}. Iz toga računam prosjek.`), h('div',{className:'row'}, btn('Upiši',()=>open('after',l.id),'p'), btn('Ne znam',()=>save({...l,noReady:true})))) };
const kcalOf = id => items['k-'+id]?.kcal;
function putKcal(l, k){ if (k>0 && k<10000) save({id:'k-'+l.id,kind:'kcal',type:'out',title:l.title+(l.dur?', '+l.dur+' min':''),kcal:Math.round(k),date:l.date},true) }
function afterForm(id){ const l = items[id]; if (!l) return;
  form('Nakon treninga',[{name:'dur',label:'Koliko je stvarno trajao trening (min)',type:'number',value:l.dur},{name:'ready',label:'Put doma i tuš (min)',type:'number',value:l.ready||''},{name:'kcal',label:'Potrošene kcal',type:'number',value:kcalOf(id)}],v=>{
    if (!(+v.dur>0 && +v.dur<=600)) return 'Upiši koliko je trajalo.'; if (v.ready && !(+v.ready>0 && +v.ready<=480)) return 'Provjeri minute za put i tuš.'; if (v.kcal && !(num(v.kcal)>0 && num(v.kcal)<10000)) return 'Provjeri kalorije.';
    const o = {...l,dur:+v.dur,ready:+v.ready||null}; putKcal(o,num(v.kcal)); save(o) }) }

/* ---- hrana ---- */
function foodField(init, touch){
  let v = {title:'',per:'',...init}, cat = null;
  const chips = h('div'), res = h('div',{className:'results'}), per = h('input',{type:'text',inputMode:'decimal',value:v.per,oninput:e=>{ v.per = e.target.value; touch() }});
  const s = searchBox('npr. piletina, pohana',x=>{ v.title = x; const f = FOODS.find(f=>norm(f.n)===norm(x)); if (f){ v.per = f.k; per.value = f.k } draw(); touch() }); s.value = v.title;
  const draw = () => { const w = norm(v.title).split(/[\s,()]+/).filter(Boolean), exact = FOODS.some(f=>f.n===v.title), r = exact||(!w.length&&!cat) ? [] : FOODS.filter(f=>(!cat||f.c===cat)&&w.every(x=>norm(f.n).includes(x))).slice(0,60);
    chips.replaceChildren(h('div',{className:'seg'}, ...Object.keys(FOODSRC).map(c=>pill(c,c===cat,()=>{ cat = c===cat?null:c; if (exact){ v.title = ''; s.value = '' } draw() }))));
    res.replaceChildren(...r.map(f=>h('button',{type:'button',onclick:()=>{ v = {title:f.n,per:f.k}; s.value = f.n; per.value = f.k; cat = null; draw(); touch() }}, h('span',{textContent:f.n}), h('small',{textContent:f.k+' kcal'})))); res.hidden = !r.length };
  draw(); return {el:h('div',{style:'display:grid;gap:8px'}, h('label',{},'Što si jeo',s), chips, res, h('label',{},'kcal na 100 g (predloženo, možeš promijeniti)',per)), get:()=>({...v})};
}
function sideField(init, touch){
  let list = (init||[]).map(x=>({...x})); const rows = h('div',{style:'display:grid;gap:8px'}), sel = h('select',{ariaLabel:'Dodaj prilog',onchange:e=>{ const s = SIDES[e.target.value]; if (s){ list.push({n:s[0],g:s[2]}); e.target.value = ''; draw(); touch() } }}, h('option',{value:'',textContent:'Dodaj prilog ili umak…'}), ...SIDES.map((s,i)=>h('option',{value:i,textContent:`${s[0]}, ${s[1]} kcal/100 g`})));
  const draw = () => rows.replaceChildren(...list.map((x,i)=>h('div',{className:'row nw'}, h('div',{className:'grow',textContent:x.n}), h('input',{type:'text',inputMode:'decimal',value:x.g,ariaLabel:'Grama: '+x.n,style:'width:84px;flex:none',oninput:e=>{ x.g = e.target.value; touch() }}), h('span',{textContent:'g'}), ibtn('x','Makni: '+x.n,()=>{ list.splice(i,1); draw(); touch() }))));
  draw(); return {el:h('div',{style:'display:grid;gap:10px'}, rows, sel), get:()=>list.map(x=>({...x}))};
}
function foodLines(v){
  const o = [], k = v.kcal ? num(v.kcal) : num(v.f.per)*num(v.g)/100, br = BREAD[v.brt];
  if (v.f.title.trim() && k>=0 && (v.kcal||v.g)) o.push([v.f.title.trim()+(v.g&&!v.kcal?', '+v.g+' g':''),k]);
  if (v.br==='da'){ const g = v.brg ? num(v.brg) : num(v.brn)*br[2]; if (g>0) o.push([br[0]+(v.brg?', '+v.brg+' g':', komada: '+v.brn),g*br[1]/100]) }
  if (v.si==='da') for (const x of v.sides){ const s = SIDES.find(s=>s[0]===x.n); if (num(x.g)>0) o.push([x.n+', '+x.g+' g',num(x.g)*s[1]/100]) }
  return o;
}
function foodForm(key){
  const yn = (n,l) => ({name:n,label:l,options:[['ne','Ne'],['da','Da']],value:'ne'});
  form('Unos hrane',[{name:'f',type:'node',make:foodField}, {name:'g',half:1,label:'Koliko grama',type:'number'},{name:'kcal',half:1,label:'ili ukupno kcal',type:'number'},
    yn('br','Jesi li uz to jeo kruh?'), {name:'brt',label:'Koji kruh',options:BREAD.map((b,i)=>[i,`${b[0]}, oko ${b[2]} g`]),value:0}, {name:'brn',half:1,label:'Koliko feta ili komada',type:'number',value:1}, {name:'brg',half:1,label:'ili točno grama',type:'number'},
    yn('si','Jesi li imao priloge ili umake?'), {name:'sides',type:'node',make:sideField}], v=>{
    if (v.f.title.trim() && !v.g && !v.kcal) return 'Upiši koliko grama ili ukupno kcal.'; if (v.f.title.trim() && !v.kcal && !(num(v.f.per)>=0 && v.f.per!=='')) return 'Upiši kcal na 100 g.';
    const l = foodLines(v); if (!l.length) return 'Odaberi što si jeo.'; if (l.some(x=>!(x[1]>=0 && x[1]<10000))) return 'Provjeri količine.'; l.forEach(([t,k],i)=>save({id:newId()+i,kind:'kcal',type:'in',title:t,kcal:Math.round(k),date:key},i<l.length-1)) },
  {show:v=>({brt:v.br==='da',brn:v.br==='da',brg:v.br==='da',sides:v.si==='da'}), info:v=>{ const l = foodLines(v).filter(x=>isFinite(x[1])); return l.length ? `Ukupno oko ${Math.round(l.reduce((a,x)=>a+x[1],0))} kcal`+(l.length>1?': '+l.map(x=>Math.round(x[1])).join(' + '):'') : '' }});
}

/* ---- suplementi ---- */
const isProt = s => /protein|whey|izolat|kazein|gainer/.test(norm(s.title));
function supForm(s={}){
  form(s.id?'Uredi suplement':'Novi suplement',[{name:'t',type:'node',value:s.title||'',make:(v,touch)=>{ const res = h('div',{className:'results'}), i = searchBox('Traži ili upiši svoj',x=>{ v = x; draw(); touch() }); i.value = v;
    const draw = () => { const r = SUPS.includes(v)?[]:SUPS.filter(x=>norm(x).includes(norm(v))); res.replaceChildren(...r.map(x=>h('button',{type:'button',onclick:()=>{ v = x; i.value = x; draw(); touch() }}, h('span',{textContent:x})))); res.hidden = !r.length }; draw(); return {el:h('div',{style:'display:grid;gap:8px'},h('label',{},'Naziv',i),res),get:()=>v.trim()} }},{name:'note',label:'Bilješka (po želji), npr. ujutro uz obrok',value:s.note}],v=>{ if (!v.t) return 'Odaberi ili upiši naziv.'; save({...s,title:v.t,note:v.note,kind:'sup',id:s.id||newId()}) },{extra:delBtn(s.id),note:'Popis služi samo za bilježenje, nije preporuka.'});
}
const logSup = s => { const id = newId(), n = new Date(); save({id,kind:'suplog',sup:s.id,title:s.title,date:today(),time:fmt(n.getHours()*60+n.getMinutes())}); return id };
function tookSup(s, again){
  const m = kind('suplog').filter(x=>x.sup===s.id && x.date===today());
  if (m.length && !again) return open('dose',s.id);
  if (isProt(s)) open('protein',s.id); else { if ($('dlg').open) $('dlg').close(); logSup(s); toast('Zabilježeno: '+s.title) }
}
function doseForm(id){ const s = items[id], m = kind('suplog').filter(x=>x.sup===id && x.date===today()).map(x=>x.time).sort();
  $('dlg').replaceChildren(h('div',{className:'pick'}, h('h2',{textContent:'Već si to zabilježio'}), h('p',{textContent:`„${s.title}“ si danas već popio u ${m.join(', ')}. Jesi li popio još jednu dozu?`}), h('div',{className:'row'}, btn('Da, još jednu',()=>tookSup(s,true),'p'), btn('Ne',()=>$('dlg').close())))); if (!$('dlg').open) $('dlg').showModal() }
function protForm(id){ const s = items[id];
  const calc = v => num(v.g||0)*num(v.per||0)/100 + (v.mi==='da'?num(v.ml||0)*MILK[v.mt][1]/100:0);
  form(s.title,[{name:'g',half:1,label:'Praha (g)',type:'number',value:s.g||30},{name:'per',half:1,label:'kcal na 100 g',type:'number',value:s.per||385},{name:'mi',label:'Jesi li stavio mlijeko?',options:[['ne','Ne, na vodi'],['da','Da']],value:s.mi||'ne'},{name:'mt',half:1,label:'Koje mlijeko',options:MILK.map((x,i)=>[i,x[0]]),value:s.mt??1},{name:'ml',half:1,label:'Koliko ml',type:'number',value:s.ml||250}],v=>{
    const k = calc(v); if (!(k>0 && k<5000)) return 'Provjeri količine.'; const l = logSup(s);
    save({id:'k-'+l,kind:'kcal',type:'in',title:s.title+(v.mi==='da'?` i ${v.ml} ml: ${MILK[v.mt][0]}`:' na vodi'),kcal:Math.round(k),date:today()},true); save({...s,g:num(v.g),per:num(v.per),mi:v.mi,mt:+v.mt,ml:num(v.ml)}); toast('Zabilježeno i dodano u kalorije.') },
  {show:v=>({mt:v.mi==='da',ml:v.mi==='da'}),info:v=>`Oko ${Math.round(calc(v)||0)} kcal ide u kalorije`,label:'Popio sam'}) }
