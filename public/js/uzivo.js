/* ---- trening uživo ---- */
const RESTS = [0,15,30,45,60,75,90,120,150,180,240,300,420,600];
const clock = s => { s = Math.max(0,Math.floor(s)); const m = Math.floor(s/60), hh = Math.floor(m/60); return (hh?hh+':'+String(m%60).padStart(2,'0'):m)+':'+String(s%60).padStart(2,'0') };
const restT = s => s ? clock(s) : 'bez odmora';
let L = null, ended = null, audio = null, wake = null;
const saveLive = () => { L.upd = Date.now(); save(L,true) };
const liveSecs = () => ((L.pausedAt||Date.now())-L.start-(L.off||0))/1000;
const allSets = () => L.exs.flatMap((e,i)=>e.sets.map((s,j)=>({e,s,i,j})));
const nextSet = () => allSets().find(x=>!x.s.ok);
/* zvuk se mora otključati dodirom */
function unlock(){ try { audio ||= new (window.AudioContext||window.webkitAudioContext)(); if (audio.state!=='running') audio.resume() } catch(e){} }
function beep(){ try { for (const [i,f] of [[0,880],[.22,880],[.44,1320]]){ const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime+i; o.frequency.value = f; g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(.35,t+.02); g.gain.exponentialRampToValueAtTime(.0001,t+.18); o.connect(g).connect(audio.destination); o.start(t); o.stop(t+.2) } } catch(e){} try { navigator.vibrate?.([200,100,200]) } catch(e){} }
async function awake(){ try { if (L && !document.hidden && !wake){ wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release',()=>{ wake = null }) } } catch(e){ wake = null } }
document.addEventListener('visibilitychange',()=>{ if (!document.hidden){ awake(); tick() } });
function startLive({plan:pid,key}={}){
  unlock(); if (L){ toast('Trening već traje.'); return go('live') }
  const p = items[pid]||{}, alt = rdy(key,pid)?.alt, gym = alt || !p.id || actOf(p)==='gym';
  L = {id:'live',kind:'live',run:newId(),plan:p.id||null,key:key||today(),title:p.title?p.title+(alt?' (zamjena)':''):'Slobodni trening',gym,start:Date.now(),off:0,pausedAt:null,rest:null,
    ...rokovi(p.dur),exs:gym?(alt?exList({exs:alt}):p.id?exList(p):[]).map(e=>{ const l = lastEx(e.n); return {n:e.n,m:e.m||null,plan:setTxt(e),rest:e.rest??90,sets:e.sets.map((x,n)=>({r:x.r,kg:x.kg||(l?String(l.sets[Math.min(n,l.sets.length-1)].kg||''):''),ok:false}))} }):[]};
  saveLive(); awake(); go('live'); OBAV.zakazi();
}
function endLive(){ if (!L) return; ended = L.run; L = null; remove('live',true); try { wake?.release() } catch(e){} wake = null; drawBar(); OBAV.zakazi() }
function syncLive(){ const x = items.live;
  if (x && x.run!==ended && (!L || (x.upd||0)>(L.upd||0))){ const was = L; L = JSON.parse(JSON.stringify(x)); if (was && V.tab==='live') return true; awake() }
  else if (!x && L && Date.now()-L.upd>15000){ ended = L.run; L = null; return true }
  return false }
function setDone(i,j){
  unlock(); const e = L.exs[i], s = e.sets[j]; s.ok = !s.ok;
  if (s.ok){ L.tip = (L.tip??Math.floor(Math.random()*30))+1; const n = nextSet(); L.rest = n && e.rest>0 ? {end:Date.now()+e.rest*1000,total:e.rest,i,j,rang:false} : null; if (!n) toast('Sve serije su gotove. Klikni „Završi trening“.') }
  else if (L.rest?.i===i && L.rest?.j===j) L.rest = null;
  saveLive(); drawLive(); drawBar();
}
function setRest(i,sec){ const e = L.exs[i]; e.rest = sec; const p = items[L.plan], x = p?.exs?.find(x=>x.n===e.n); if (x && !/\(zamjena\)$/.test(L.title)){ const c = JSON.parse(JSON.stringify(p)); c.exs.find(x=>x.n===e.n).rest = sec; save(c,true) } saveLive(); drawLive() }
const bump = d => { if (!L?.rest) return; L.rest.end = Math.max(Date.now(),L.rest.end+d*1000); L.rest.total = Math.max(L.rest.total,(L.rest.end-Date.now())/1000); if (d>0) L.rest.rang = false; saveLive(); drawBar() };
function pauseLive(){ unlock(); if (L.pausedAt){ const d = Date.now()-L.pausedAt; L.off += d; if (L.rest) L.rest.end += d; L.pausedAt = null } else L.pausedAt = Date.now(); saveLive(); drawLive(); drawBar() }
/* donja traka: odmor, a na drugim stranicama i trajanje */
function drawBar(){
  const b = $('livebar'), r = L?.rest; b.hidden = !L || (V.tab==='live' && !r); if (b.hidden){ b.replaceChildren(); return visinaTrake() }
  const n = nextSet(), nx = n ? `Slijedi: ${n.e.n}, serija ${n.j+1}` : 'Zadnja serija je gotova';
  b.replaceChildren(...(r ? [h('div',{className:'sp'}, h('div',{className:'grow'}, h('b',{id:'rtxt',role:'timer'}), h('div',{className:'sm',textContent:nx})), V.tab!=='live' && btn('Trening',()=>go('live'))), h('div',{className:'meter'}, h('i',{id:'rbar'})), settings.tips!==false && h('div',{className:'tip'}, h('p',{textContent:tipNow()}), h('button',{type:'button',textContent:'Drugi',ariaLabel:'Drugi savjet',onclick:()=>{ L.tip = (L.tip||0)+1; L.rest.tip = null; tipNow(); saveLive(); drawBar() }})), h('div',{className:'row nw'}, btn('−15 s',()=>bump(-15)), btn('+15 s',()=>bump(15)), btn('Preskoči',()=>{ L.rest = null; saveLive(); drawBar() }))]
    : [h('div',{className:'sp'}, h('div',{className:'grow'}, h('b',{id:'btime'}), h('div',{className:'sm',textContent:L.title})), btn('Nastavi trening',()=>go('live')))]));
  tick(); visinaTrake();
}
function tick(){
  if (!L) return; provjeriRok(); if (!L) return; const t = clock(liveSecs()), set = (id,x) => { const e = $(id); if (e && e.textContent!==x) e.textContent = x };
  set('ltime',t); set('btime',(L.pausedAt?'Pauza ':'Trening ')+t);
  const r = L.rest; if (!r) return; const left = (r.end-(L.pausedAt||Date.now()))/1000;
  if (left<=0 && !r.rang && !L.pausedAt){ r.rang = true; if (left>-30) beep(); saveLive() }
  set('rtxt',left>0?'Odmor '+clock(Math.ceil(left)):'Odmor je gotov, kreni!'); const b = $('rbar'); if (b) b.style.width = Math.max(0,Math.min(100,left/r.total*100))+'%'; $('livebar').classList.toggle('go',left<=0);
}
setInterval(tick,250);
function renderLive(root){ root.append(h('div',{id:'livewrap',className:'col'})); drawLive(root.firstChild) }
function drawLive(el){
  const w0 = el || $('livewrap'); if (!w0 || !L) return; if (!w0.querySelector('.lrest')) w0.replaceChildren(h('div',{className:'lhead'}), h('div',{className:'col lrest'})); const lh = w0.firstChild, w = w0.lastChild; const sets = allSets(), done = sets.filter(x=>x.s.ok).length, cur = nextSet();
  { const tij = L.gym && L.exs.some(e=>e.m) && liveModel(); lh.classList.toggle('ima',!!tij); if (tij && tij.parentNode!==lh) lh.replaceChildren(tij); else if (!tij) lh.replaceChildren(); while (lh.childNodes.length>(tij?1:0)) lh.lastChild.remove(); lh.append(h('div',{className:'ltxt'}, h('p',{className:'mute',textContent:L.title}), h('div',{id:'ltime',className:'big num',role:'timer',textContent:clock(liveSecs())}), L.pausedAt && h('p',{className:'warn',textContent:'Pauza'}), sets.length>0 && h('div',{style:'margin-top:14px;display:grid;gap:6px'}, h('div',{className:'meter tr'}, h('i',{style:`width:${done/sets.length*100}%`})), mute(`Serije: ${done} od ${sets.length}`)))) }
  w.replaceChildren(...[h('div',{className:'row'}, btn(L.pausedAt?'Nastavi':'Pauza',pauseLive), btn('Završi trening',()=>open('zavrsi'),'p')),
    ...L.exs.map((e,i)=>{ const l = lastEx(e.n), sel = h('select',{ariaLabel:'Odmor između serija: '+e.n,onchange:x=>setRest(i,+x.target.value)}, ...[...new Set([...RESTS,e.rest])].sort((a,b)=>a-b).map(s=>h('option',{value:s,textContent:restT(s)}))); sel.value = e.rest;
      return h('div',{className:'card exr'+(e.sets.every(s=>s.ok)?' alldone':'')}, h('div',{className:'sp'}, h('div',{className:'grow'}, h('b',{textContent:e.n,style:'font-size:18px'}), h('div',{className:'mute',textContent:[e.plan&&'plan '+e.plan,l&&'prošli put '+setTxt(l)].filter(Boolean).join(' · ')})), h('label',{className:'rest'},'Odmor',sel)),
        h('div',{className:'sets mute'}, h('span',{textContent:'Serija'}), h('span',{textContent:'Ponavljanja'}), h('span',{textContent:'kg'}), h('span')),
        ...e.sets.map((s,j)=>{ const f = (k,lab)=>h('input',{type:'text',inputMode:k==='r'?'text':'decimal',autocomplete:'off',value:kgT(s[k]||''),ariaLabel:`${e.n}, serija ${j+1}, ${lab}`,oninput:x=>{ s[k] = x.target.value.trim() },onchange:saveLive});
          return h('div',{className:'sets lv'+(s.ok?' ok':'')+(cur?.i===i&&cur?.j===j?' cur':'')}, h('b',{textContent:j+1+'.'}), f('r','ponavljanja'), f('kg','kg'), h('button',{type:'button',className:'tick',ariaLabel:(s.ok?'Vrati seriju ':'Gotova serija ')+(j+1)+': '+e.n,onclick:()=>setDone(i,j)}, svg('ok'))) }),
        h('div',{className:'row'}, h('button',{type:'button',className:'addset',onclick:()=>{ const x = e.sets[e.sets.length-1]; e.sets.push({r:x?.r||'',kg:x?.kg||'',ok:false}); saveLive(); drawLive(); drawBar() }}, svg('plus'), `Serija ${e.sets.length+1}`), e.sets.length>1 && !e.sets[e.sets.length-1].ok && btn('Makni zadnju',()=>{ e.sets.pop(); saveLive(); drawLive(); drawBar() }))) }),
    obavBox(), h('div',{className:'row'}, L.gym && btn('Dodaj vježbu',()=>open('liveadd')), btn(settings.tips===false?'Uključi savjete':'Isključi savjete',()=>{ save({...settings,tips:settings.tips===false},true); drawLive(); drawBar() }), btn('Odbaci trening',arm(()=>{ endLive(); go('tr') }))),
    L.gym && mute('Odmor kreće kad označiš seriju. Zvuk radi dok je aplikacija otvorena i zaslon upaljen.')].filter(Boolean));
}
const liveAdd = () => form('Dodaj vježbe',[{name:'exs',type:'node',value:[],make:(v,t)=>exField(v,t,false,true)}],v=>{ if (!v.exs.length) return 'Odaberi barem jednu vježbu.'; if (!L) return; L.exs.push(...v.exs.map(e=>({n:e.n,m:e.m||null,plan:'',rest:e.rest??90,sets:e.sets.map(s=>({r:s.r,kg:s.kg,ok:false}))}))); saveLive(); drawLive(); drawBar() });

/* ---- početak treninga ----
   Današnji planirani trening kreće odmah; ako ga nema, biraš spremljeni ili slobodni. */
const danasTr = () => dayItems(today()).filter(i=>i.cat==='tr' && !i.done);
function zapocni(pid){ if (L) return go('live'); const t = today(), l = danasTr(); if (!pid && l.length!==1) return open('pokreni'); const id = pid||l[0].id, i = l.find(x=>x.id===id) || items[id] && {it:items[id],id,key:t,done:false};
  /* kod prijavljene ozljede prvo pita jesi li dobro */
  const a = rdy(t,id), q = i && !(a?.ok==='da'||a?.alt) && injAsk(i);
  if (q){ q.className = 'pick'; q.addEventListener('click',e=>{ if (!e.target.closest('button')) return; setTimeout(()=>{ if (!q.isConnected) return; $('dlg').close(); zapocni(id) }) }); $('dlg').replaceChildren(q); if (!$('dlg').open) $('dlg').showModal(); return }
  if ($('dlg').open) $('dlg').close(); startLive({plan:id,key:t}) }
function slobodni(){ $('dlg').close(); startLive({key:today()}); setTimeout(()=>open('liveadd'),250) }
function pokreniForm(){ const t = danasTr(), ids = new Set(t.map(i=>i.id)), svi = kind('routine').filter(i=>catOf(i)==='tr'&&!ids.has(i.id)), opis = p => [actOf(p)==='gym'?exList(p).length&&'vježbi: '+exList(p).length:ACT_[actOf(p)][1],'oko '+mins(avgOf(p).dur)].filter(Boolean).join(' · ');
  sheet('Koji trening?', ...t.map(i=>big(i.it.title,'Danas u planu · '+opis(i.it),()=>zapocni(i.id))), ...svi.map(p=>big(p.title,opis(p),()=>zapocni(p.id))), big('Slobodni trening','Sam dodaješ vježbe dok treniraš',slobodni)) }
const gumbTr = () => { const l = danasTr(), x = L ? L.title : l.length===1 ? l[0].it.title : ''; return h('div',{className:'kreni'}, h('button',{type:'button',className:'p',onclick:()=>zapocni()}, h('b',{textContent:L?'Nastavi trening':'Započni trening'}), x && h('small',{textContent:x})), !L && l.length===1 && btn('Drugi',()=>open('pokreni'))) };

/* ---- kraj treninga: sve na jednom zaslonu, ništa nije obavezno ---- */
function zavrsiForm(){ if (!L) return $('dlg').close(); const T = L, p = items[T.plan]||{}, act = T.gym?'gym':actOf(p), svih = allSets().length, ok = allSets().filter(x=>x.s.ok).length; let min = Math.max(1,Math.round(liveSecs()/60)), sve = false;
  const traj = h('div',{className:'big num'}), proc = h('b'), err = h('p',{className:'warn',role:'alert'}), kc = h('input',{id:'f-kcal',type:'text',inputMode:'numeric',autocomplete:'off',maxLength:5,ariaLabel:'Potrošene kalorije, ako znaš točan broj',placeholder:'kcal'});
  const tez = tezField(null,()=>draw()), est = () => Math.round(perH(act,T.gym?'':p.kcalh,null,tez.get()||5)*min/60/5)*5, draw = () => { traj.textContent = mins(min); proc.textContent = `oko ${est()} kcal` };
  const upis = h('input',{id:'f-dur',type:'text',inputMode:'numeric',maxLength:3,hidden:true,ariaLabel:'Trajanje u minutama',oninput:()=>{ const n = Math.round(num(upis.value)); if (n>0 && n<=600){ min = n; draw() } }}), isp = btn('Ispravi',()=>{ upis.hidden = !upis.hidden; traj.hidden = !upis.hidden; isp.textContent = upis.hidden?'Ispravi':'U redu'; if (!upis.hidden){ upis.value = min; upis.focus(); upis.select() } });
  const ser = svih>ok && h('button',{type:'button',className:'srow',onclick:()=>{ sve = !sve; ser.setAttribute('aria-pressed',sve); ser.firstChild.textContent = sve?`Upisujem svih ${svih} serija`:`Označio si ${ok} od ${svih} serija` }}, h('span',{textContent:`Označio si ${ok} od ${svih} serija`}), h('span',{className:'st',textContent:'Upiši sve'})); if (ser) ser.setAttribute('aria-pressed',false);
  draw();
  $('dlg').replaceChildren(h('form',{className:'zav',noValidate:true,onsubmit:e=>{ e.preventDefault(); if (L!==T && L?.run!==T.run) return $('dlg').close(); const k = kc.value.trim(); if (!upis.hidden){ const n = Math.round(num(upis.value)); if (!(n>0 && n<=600)) return void(err.textContent = 'Trajanje mora biti od 1 do 600 min.') } if (k && !(num(k)>0 && num(k)<10000)) return void(err.textContent = 'Provjeri kalorije.');
      const d = new Date(T.start), ex = T.gym ? T.exs.map(e=>({n:e.n,m:e.m,plan:e.plan,rest:e.rest,sets:e.sets.filter(s=>sve||s.ok).map(({r,kg})=>({r,kg}))})).filter(e=>e.sets.length) : [], id = newId();
      const l = {id,kind:'log',plan:T.plan||null,date:T.key,title:T.title,act,exs:ex,what:ex.length?ex.map(exTxt).join('\n'):act==='gym'?'':ACT_[act][1],start:fmt(d.getHours()*60+d.getMinutes()),dur:min,ready:null,tez:tez.get(),rpe:rpeOd(tez.get()),note:''};
      save(l,true); putKcal(l,k?num(k):est()); if (p.id) save(p.kind==='task'?{...p,doneOn:T.key}:{...p,done:{...(p.done||{}),[T.key]:true}},true); endLive(); V.sub = 'dnevnik'; V.log = id; go('tr'); advise(id) }},
    h('div',{}, h('p',{className:'mute',textContent:(/trening/i.test(T.title)?T.title:`Trening „${T.title}“`)+' je trajao'}), h('div',{className:'sp'}, traj, upis, isp)), tez.el,
    h('div',{className:'kal'}, h('p',{}, 'Mislim da si potrošio ', proc, '.'), h('label',{}, h('span',{textContent:'Znaš točan broj?'}), kc)), ser||'', err,
    h('div',{className:'row nw'}, h('button',{className:'p',textContent:'Završi trening',style:'flex:1'}), btn('Natrag',()=>$('dlg').close()))));
  if (!$('dlg').open) $('dlg').showModal(); $('dlg').querySelector('.zav>.row .p').focus({preventScroll:true}) }

/* ---- zaboravljeni trening ----
   Kad prođe predviđeno vrijeme, pita traje li još (obavijest stigne i kad je aplikacija zatvorena). Nakon 2 sata trening se ugasi sam, a kod idućeg ulaska u Trening pita koliko je stvarno trajao. */
const MINT = 6e4, rokovi = dur => { const d = +dur>0 ? +dur : 75, s = Date.now(); return {rok:s+d*MINT,kraj:s+Math.max(120,d+30)*MINT} };
const uskladeno = () => { const s = window.racun?.state; return !s || s.ok && /^Sve je/.test(s.text||'') };
let rokT = 0;
function provjeriRok(){
  const n = Date.now(); if (n-rokT<1000) return; rokT = n; if (!L.rok) Object.assign(L,{rok:L.start+75*MINT,kraj:L.start+120*MINT});
  if (n>=L.kraj){ if (uskladeno()) ugasiSam(); return }
  if (n>=L.rok && !document.hidden && !$('dlg').open && !V.vodic && ready && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName||'')) open('jostr');
}
const josTr = () => { if (!L) return $('dlg').close(); const T = L; sheet('Jesi li zaboravio ugasiti trening?', mute(`Trening „${T.title}“ traje već ${mins(Math.round((Date.now()-T.start)/MINT))}.`), big('Još treniram','Pitat ću te opet za 45 min',()=>{ $('dlg').close(); if (!L) return; L.rok = Date.now()+45*MINT; L.kraj = Math.max(L.kraj,Date.now()+90*MINT); saveLive(); OBAV.zakazi() }), big('Završi trening','Trajanje možeš ispraviti',()=>{ if (!L) return $('dlg').close(); go('live'); open('zavrsi') }));
  /* zatvaranje bez odgovora: pita opet za 15 min */
  $('dlg').addEventListener('close',()=>{ if (L && L.run===T.run && L.rok<=Date.now()){ L.rok = Date.now()+15*MINT; saveLive() } },{once:true}) };
function ugasiSam(){
  const T = L, p = items[T.plan]||{}, act = T.gym?'gym':actOf(p), d = new Date(T.start), dur = Math.min(600,Math.round((T.kraj-T.start)/MINT)), ex = T.gym ? T.exs.map(e=>({n:e.n,m:e.m,plan:e.plan,rest:e.rest,sets:e.sets.filter(s=>s.ok).map(({r,kg})=>({r,kg}))})).filter(e=>e.sets.length) : [];
  const l = {id:'l-'+T.run,kind:'log',plan:T.plan||null,date:T.key,title:T.title,act,exs:ex,what:ex.length?ex.map(exTxt).join('\n'):act==='gym'?'':ACT_[act][1],start:fmt(d.getHours()*60+d.getMinutes()),dur,ready:null,tez:null,rpe:null,note:'',pita:true};
  save(l,true); putKcal(l,Math.round(perH(act,T.gym?'':p.kcalh,null,5)*dur/60/5)*5); if (p.id) save(p.kind==='task'?{...p,doneOn:T.key}:{...p,done:{...(p.done||{}),[T.key]:true}},true);
  if ($('dlg').open && cur && ['jostr','zavrsi','liveadd'].includes(cur[0])) $('dlg').close(); endLive(); if (V.tab==='live') V.tab = 'tr'; render();
}
const zabLog = () => kind('log').filter(l=>l.pita).sort((a,b)=>a.date<b.date?1:-1)[0];
function pitajZab(){ const l = zabLog(); if (!l || V.zab===l.id || V.vodic) return; setTimeout(()=>{ if (V.tab!=='tr' || $('dlg').open || !items[l.id]?.pita) return; V.zab = l.id; open('zab',l.id) },500) }
function zabForm(id){ const l = items[id]; if (!l) return $('dlg').close(); const p = items[l.plan]||{}, zapisi = dur => { const x = {...l,dur}; delete x.pita; save(x,true); if (dur!==l.dur) putKcal(x,Math.round(perH(l.act,l.act==='gym'?'':p.kcalh,null,l.tez||5)*dur/60/5)*5); $('dlg').close(); render(); toast('Upisano: '+mins(dur)+'.') };
  const koliko = () => { let n = null; const upis = h('input',{id:'f-zab',type:'text',inputMode:'numeric',maxLength:3,autocomplete:'off',oninput:()=>{ n = null; crtaj() }}), err = h('p',{className:'warn',role:'alert'}), red = h('div',{className:'seg'}), crtaj = () => red.replaceChildren(...[30,45,60,75,90,105].map(m=>pill(mins(m),n===m,()=>{ n = m; upis.value = m; crtaj() }))); crtaj();
    sheet('Koliko je otprilike trajao?', red, h('label',{},'Ili upiši minute',upis), err, btn('Spremi',()=>{ const m = Math.round(num(upis.value)); m>0 && m<=600 ? zapisi(m) : err.textContent = 'Upiši od 1 do 600 minuta.' },'p')) };
  sheet('Jesi li zaboravio ugasiti trening?', mute(`„${l.title}“, ${DAYL[D(l.date).getDay()].toLowerCase()} ${long(l.date)}. Ugasio sam ga nakon ${mins(l.dur)}.`), big('Da, zaboravio sam','Upiši koliko je otprilike trajao',koliko), big(`Ne, trajao je ${mins(l.dur)}`,'Ostaje kako je zapisano',()=>zapisi(l.dur))) }
/* ---- obavijesti na uređaju ---- */
const OBAV = (() => {
  const moze = () => 'Notification' in window && 'PushManager' in window && 'serviceWorker' in navigator && !!window.racun, zovi = (p,b) => window.racun.api('push/'+p,b||{});
  const bajtovi = s => Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
  async function prijavi(){ const r = await navigator.serviceWorker.ready, {key} = await zovi('kljuc'), k = bajtovi(key); let s = await r.pushManager.getSubscription();
    /* pretplata nekog drugog računa na istom uređaju se zamijeni */
    if (s){ const a = s.options?.applicationServerKey && new Uint8Array(s.options.applicationServerKey); if (!a || a.length!==k.length || a.some((x,i)=>x!==k[i])){ await s.unsubscribe(); s = null } }
    s ||= await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:k}); await zovi('prijavi',{endpoint:s.endpoint}) }
  return {moze, stanje:()=>moze()?Notification.permission:'nema',
    ukljuci:async()=>{ try { if (await Notification.requestPermission()!=='granted'){ render(); return toast('Obavijesti nisu uključene.') } await prijavi(); await OBAV.zakazi(); toast('Obavijesti su uključene.') } catch(e){ toast('Obavijesti se sad ne mogu uključiti. Pokušaj kasnije.') } if (window.racun && typeof ZAJ!=='undefined') ZAJ.podsjeti(); V.tab==='live' ? drawLive() : render() },
    zakazi:async()=>{ if (!moze() || Notification.permission!=='granted') return; try { if (L) await prijavi(); await zovi('trening',{at:L?Math.round(L.rok):null}) } catch(e){} },
    rad:async n=>{ if (!moze() || Notification.permission!=='granted') return; try { if (n) await prijavi(); await zovi('rad',{at:n?Math.round(n.at):null,title:n?.title||''}) } catch(e){} },
    odjavi:async()=>{ if (!moze()) return; try { const s = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription(); if (s){ await zovi('odjavi',{endpoint:s.endpoint}).catch(()=>{}); await s.unsubscribe() } } catch(e){} }};
})();
function obavBox(post){ const s = OBAV.stanje(), ios = /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone; if (s==='granted' && !post) return null;
  const k = (...a) => h('div',{className:'card obav'}, h('b',{textContent:'Podsjetnici'}), ...a);
  if (s==='granted') return k(mute('Uključeni. Javim ti ako zaboraviš ugasiti trening ili završiti rad na zajedničkom zadatku.'));
  if (s==='default') return k(mute('Javim ti ako zaboraviš ugasiti trening ili završiti rad na zajedničkom zadatku, i kad je aplikacija zatvorena.'), h('div',{}, btn('Uključi obavijesti',()=>OBAV.ukljuci())));
  if (s==='denied') return post ? k(mute('Obavijesti su blokirane. Dopusti ih za ovu stranicu u postavkama preglednika ili mobitela.')) : null;
  return ios ? k(mute('Za obavijesti na iPhoneu dodaj aplikaciju na početni zaslon i otvori je odande.')) : null }
navigator.serviceWorker?.addEventListener('message',e=>{ if (e.data==='rad' && ready){ const t = wtasks().find(x=>ZAJ.moj(x)); if (t) openTask(t.id); setTimeout(ZAJ.nadzor,400) } if (e.data==='trening' && ready && L){ L.rok = Math.min(L.rok||0,Date.now()); go('live'); rokT = 0; tick() } });
