/* ---- model tijela i oporavak mišića ----
   Trening snage boji mišiće: isti i sljedeći dan jako, dan poslije blaže, treći dan najblaže. Nakon 72 sata boja nestaje. */
const TG = {chest:'pr',lats:'le',upper_back:'le',lower_back:'le',shoulders:'ra',biceps:'bi',triceps:'tc',forearms:'po',abs:'tb',obliques:'tb',serratus:'tb',quads:'kv',hip_flexors:'kv',adductors:'kv',hamstrings:'lo',glutes:'gl',calves:'li',tibialis:'li'};
const RM = matchMedia('(prefers-reduced-motion:reduce)'), NS = 'http://www.w3.org/2000/svg';
const spol = () => settings.profile?.sex==='f' ? 'f' : 'm';
const se = (t,a={}) => { const e = document.createElementNS(NS,t); for (const k in a) e.setAttribute(k,a[k]); return e };
const glavni = (m,v,s) => Object.keys(TG).find(g=>TG[g]===m && SIDRA[s+v][g]);
/* stari model, dvije slike (rezerva): dvije strane, svaka sa svojim mišićima; element se čuva da se boje i pokreti prelijevaju */
function modelSlika(naKlik){
  const el = h('div',{className:'tij'}), tijelo = h('div',{className:'tij-o'}); el.append(h('div',{className:'tij-s'}), tijelo); let sex = '', strane = {}, v0 = '';
  const slozi = s => { sex = s; strane = {}; tijelo.replaceChildren(...['p','z'].map(v=>{
    const boja = se('svg',{viewBox:'0 0 361.16 541.87',class:'tij-b','aria-hidden':'true'}), klik = se('svg',{viewBox:'0 0 361.16 541.87','aria-hidden':'true'}), m = [];
    OBRISI[s+v].forEach(([g,d],n)=>{ const a = se('path',{d,fill:'#ff1e14'}), b = se('path',{d,fill:'#ff2a1e'}); a.style.transitionDelay = (n%6)*.05+'s'; if (TG[g] && naKlik) b.addEventListener('click',()=>naKlik(TG[g])); boja.append(a); klik.append(b); m.push([TG[g],a,b]) });
    const e = h('div',{className:'tij-l'}, h('img',{src:`/tijelo/${s}-${v}.webp`,alt:'',draggable:false}), boja, klik); strane[v] = {e,m}; return e })) };
  /* okretanje: 3D tijelo zamijeni sliku dok se vrti, a na kraju se slika vrati */
  let kut = 0, jak0 = {}, kadar = 0, vrti = false, red = 0;
  const kljuc = () => sex+JSON.stringify(jak0), oboji = () => { if (modelSlika.k!==kljuc()){ T3.boje(sex,jak0); modelSlika.k = kljuc() } }, pripremi = () => { clearTimeout(red); red = setTimeout(()=>{ if (!el.isConnected || vrti) return; T3.spremi(sex); T3.moze(sex) ? oboji() : red = setTimeout(pripremi,500) },450) };
  const moze = () => sex && !RM.matches && T3.moze(sex) && (!modelSlika.tko || modelSlika.tko===el);
  const pokaziSve = v => { v0 = v; for (const k in strane) strane[k].e.classList.toggle('na',k===v) };
  const pocni = () => { cancelAnimationFrame(kadar); if (!vrti){ vrti = true; modelSlika.tko = el; oboji(); T3.crtaj(sex,kut); modelSlika.g?.cancel(); el.append(T3.platno()); tijelo.classList.add('bez'); tijelo.style.visibility = 'hidden' } };
  const gotovo = v => { kut = v==='z'?Math.PI:0; T3.crtaj(sex,kut); pokaziSve(v); tijelo.style.visibility = ''; vrti = false; modelSlika.tko = null; const c = T3.platno(); requestAnimationFrame(()=>{ if (vrti || modelSlika.tko) return; const g = modelSlika.g = c.animate([{opacity:1},{opacity:0}],{duration:110,fill:'forwards'}); g.onfinish = () => { if (!vrti){ tijelo.classList.remove('bez'); if (!modelSlika.tko && c.parentNode===el) c.remove() } g.cancel() } }) };
  const do_ = (cilj,ms,lako,kraj) => { const a = kut, t0 = performance.now(), v = Math.abs(Math.round(cilj/Math.PI))%2?'z':'p'; pokaziSve(v); const f = () => { if (!T3.moze(sex)){ vrti = false; modelSlika.tko = null; tijelo.style.visibility = ''; kut = v==='z'?Math.PI:0; return kraj?.(v) } const x = Math.min(1,(performance.now()-t0)/ms); kut = a+(cilj-a)*lako(x); T3.crtaj(sex,kut); if (x<1) kadar = requestAnimationFrame(f); else { gotovo(v); kraj?.(v) } }; f() };
  const meko = x => x<.5 ? 4*x*x*x : 1-Math.pow(-2*x+2,3)/2, stani = x => 1-Math.pow(1-x,3);
  const prst = {moze, pocni:()=>{ pocni(); prst.a = kut }, pomak:dx=>{ if (!T3.moze(sex)) return; kut = prst.a+dx*Math.PI/230; T3.crtaj(sex,kut) }, pusti:(brzina,kraj)=>{ const c = Math.round((kut+brzina*150*Math.PI/230)/Math.PI)*Math.PI; do_(c,Math.max(260,Math.min(800,Math.abs(c-kut)*330)),stani,kraj) }};
  return {el, prst, crtaj({v,jak={},fok=null,t}){
    if (sex!==spol()){ slozi(spol()); v0 = ''; kut = v==='z'?Math.PI:0 } jak0 = jak;
    for (const k in strane) for (const [m,a,b] of strane[k].m){ const j = jak[m]||0; a.style.fillOpacity = j; b.style.fillOpacity = j*.2; b.classList.toggle('fok',!!m && m===fok) }
    if (v0 && v0!==v && el.isConnected && moze()){ pocni(); let c = Math.ceil(kut/Math.PI+.35); if ((Math.abs(c)%2?'z':'p')!==v) c++; do_(c*Math.PI,1050,meko) }
    else { const novo = v0 && v0!==v; if (!vrti){ pokaziSve(v); kut = v==='z'?Math.PI:0 } if (novo && !vrti && !RM.matches) tijelo.animate([{transform:'scaleX(1)',filter:'brightness(1)'},{transform:'scaleX(.4)',filter:'brightness(.5)',offset:.46},{transform:'scaleX(1)',filter:'brightness(1)'}],{duration:780,easing:'cubic-bezier(.45,.05,.35,1)'}) }
    el.style.transform = t; pripremi() }};
}
const MW = 357, MH = 535;
const sirina = () => innerWidth>=1700 ? 480 : Math.min(390,innerWidth);
const poravnaj = (fy,cy,m) => `translate(${sirina()/2-.5*MW*m}px,${cy-fy*MH*m}px) scale(${m})`;

/* koji se mišići oporavljaju danas (n=0) ili za n dana, računajući i planirane treninge */
const misici = o => { const x = o.exs?.length ? o.exs.filter(e=>!o.date || setsOf(e).some(s=>s.r||s.kg)) : []; return x.length ? [...new Set(x.flatMap(e=>exInfo(e).gl))] : actOf(o)==='gym' ? musInText([o.title,o.what].filter(Boolean).join(' ')) : [] };
function oporavak(n=0){
  const t = today(), cilj = addDays(t,n), sad = Date.now()+n*864e5, out = {};
  const stavi = (m,dan,kraj,izvor) => { const proslo = Math.max(0,(sad-kraj)/36e5); if (proslo>=72) return; const r = Math.round((D(cilj)-D(dan))/864e5), j = r<=1?1:r===2?.58:.28; for (const k of m) if (!out[k] || kraj>out[k].kraj) out[k] = {kraj,jos:Math.max(1,Math.ceil(72-proslo)),proslo,j,...izvor} };
  for (const l of real()) if (l.date>=addDays(t,-4) && l.date<=t){ const a = hm(l.start||'18:00'); stavi(misici(l),l.date,+new Date(l.date+'T00:00')+((a<240?a+1440:a)+(l.dur||0))*6e4,{log:l}) }
  for (let k=0;k<=n && n>0;k++){ const key = addDays(t,k); for (const r of dayData(key).rows) if (r.i.cat==='tr'){ const kraj = +new Date(key+'T00:00')+r.e*6e4; if (kraj<=sad) stavi(misici({...r.i.it,exs:exList(r.i.it),date:null}),key,kraj,{plan:r.i.it,dan:key}) } }
  return out;
}
/* mišići koji su samo pomagali ne boje se, ali se za njih zna koliko su radili: napravljene serije x udio */
function pomoc(k,key=today()){
  const d = {}; for (const l of real()) if (l.date<=key && l.date>=addDays(key,-2) && !misici(l).includes(k)) for (const e of l.exs||[]){ const x = exInfo(e), n = setsOf(e).filter(s=>s.r||s.kg).length;
    for (const [lista,udio] of [[x.po,.5],[x.bl,.25]]) for (const q of lista) if (DIO[q][0]===k){ const o = d[l.date+l.id] ||= {l,n:0,dio:{},v:{},uz:new Set()}; o.n += n*udio; o.dio[q] = (o.dio[q]||0)+n*udio; o.v[e.n] = (o.v[e.n]||0)+n*udio; o.uz.add(x.gl[0]) } }
  const o = Object.values(d).filter(x=>x.n>=1 && (x.n>2.5 || x.l.date>=addDays(key,-1))).sort((a,b)=>b.l.date>a.l.date?1:b.l.date<a.l.date?-1:b.n-a.n)[0]; if (!o) return null;
  const jak = o.n>5?2:o.n>2.5?1:0, dij = Object.keys(o.dio), q = dij.length===1?dij[0]:k, [,ime,gl,rad] = DIO[q], r = Math.round((D(key)-D(o.l.date))/864e5), v = Object.entries(o.v).sort((a,b)=>b[1]-a[1]).slice(0,2).map(x=>x[0]);
  return {jak, ime, gl, rad, uz:`uz ${akuz([...o.uz])} (${v.map(x=>x.replace(/ \(.*\)/,'').toLowerCase()).join(', ')})`, kad:['danas','jučer','prekjučer'][r]};
}
/* isti razlog za više mišića ide u jednu rečenicu */
function pomocTxt(l){ const g = {}; for (const x of l) (g[[x.jak,x.kad,x.uz]] ||= []).push(x);
  return Object.values(g).map(a=>{ const x = a[0], n = a.map(y=>y.ime), ime = n.length<2?n[0]:n.slice(0,-1).join(', ')+' i '+n[n.length-1]; return `${ime[0].toUpperCase()+ime.slice(1)} ${n.length>1?'su':x.gl} ${x.kad} ${['blago','umjereno','dosta'][x.jak]} ${n.length>1?'radili':x.rad} ${x.uz}.` }) }
const akuz = l => { const n = l.map(m=>({lo:'stražnju ložu',gl:'stražnjicu',li:'listove'}[m]||DIO[m][1])); return n.length<2?n.join(''):n.slice(0,-1).join(', ')+' i '+n[n.length-1] };
/* napomena na dan treninga: samo za mišiće koje taj trening stvarno radi, a nisu već crveni */
function pomocZa(p,key){ const op = oporavak(), m = [...new Set(exList(p).flatMap(e=>exInfo(e).gl))], l = (m.length?m:[...musclesOf(p)]).filter(k=>!op[k]).map(k=>pomoc(k,key)).filter(Boolean); if (!l.length) return null;
  return {l:pomocTxt(l), kraj:l.some(x=>x.jak===2)?'Možda ćeš danas biti malo slabiji, pa kreni lakše.':'To ne bi trebalo smetati današnjem treningu.'} }
const zadnjiPut = m => real().filter(l=>misici(l).includes(m)).sort((a,b)=>a.date+a.start<b.date+b.start?1:-1)[0];
/* natpisi uz tijelo: strana zaslona i visina */
const MJ = {p:{ra:['L',34],bi:['L',112],pr:['R',34],tb:['R',112],kv:['R',330],li:['L',395]},z:{ra:['L',34],tc:['L',112],le:['R',34],gl:['R',112],lo:['R',330],li:['L',395]}};
/* kad je tijelo ukoso: natpis ide na onu stranu na kojoj je mišić, gore uz glavu i ruke, dolje uz noge */
const mjesta = (l,W) => { const g = {}; for (const x of l.sort((a,b)=>b[2]-a[2])){ const k = (x[1].X<W/2?'L':'R')+(['kv','lo','li'].includes(x[0])?330:34); (g[k] ||= []).length<2 && g[k].push(x) } return Object.entries(g).flatMap(([k,a])=>a.sort((a,b)=>a[1].Y-b[1].Y).map((x,i)=>[x[0],[k[0],+k.slice(1)+i*(k.endsWith('330')?65:78)]])) };
let OP = null;
/* koliko se model približi pojedinoj skupini */
const ZUM = {pr:2.75,le:2.15,ra:3.1,bi:3.1,tc:3.1,po:2.9,tb:2.4,kv:2.1,lo:2.2,gl:2.8,li:2.5};
const naTijelu = x => x>innerWidth*.15 && x<innerWidth*.85;
function oporavakBox(){
  V.ts ||= 'p'; V.td ||= 0;
  if (!OP){
    const poz = h('div',{className:'poz'}), lin = se('svg',{class:'poz-l','aria-hidden':'true'}), nat = h('div'), kart = h('div'), m = model(k=>OP.klik(k));
    poz.append(h('div',{className:'poz-u'}, m.el, lin, nat)); OP = {el:h('div',{className:'opor'},poz,kart),poz,lin,nat,kart,m};
    OP.klik = k => { V.tf = V.tf===k ? null : k; if (V.tf && m.pravi?.() && ['tc','le','gl','lo'].includes(k)) V.ts = 'z'; else if (V.tf && !glavni(k,V.ts,spol())) V.ts = V.ts==='p'?'z':'p'; OP.crtaj(true); OP.natpis() };
    OP.natpis = () => { const e = $('strana'); if (e) e.textContent = V.ts==='p'?'Straga':'Sprijeda' };
    OP.okreni = () => { V.tf = null; V.ts = V.ts==='p'?'z':'p'; OP.crtaj(true,.8); OP.natpis() };
    /* tijelo se vrti i prstom ili mišem, a kad ga pustiš, stane na bližu stranu */
    { let s = null, gutaj = false; const sakrij = x => { lin.style.opacity = nat.style.opacity = x?0:'' };
      poz.addEventListener('pointerdown',e=>{ gutaj = false; /* rubovi zaslona ostaju za listanje kategorija */ if (e.pointerType!=='mouse' && innerWidth<900 && !naTijelu(e.clientX)) return void(s = null); if (e.isPrimary && !e.button) s = {id:e.pointerId,x:e.clientX,y:e.clientY,on:false,z:[]} });
      poz.addEventListener('pointermove',e=>{ if (!s || e.pointerId!==s.id) return; const dx = e.clientX-s.x; if (!s.on){ if (Math.abs(dx)<8 || Math.abs(dx)<Math.abs(e.clientY-s.y)) return; s.on = true; s.x = e.clientX; s.tri = m.prst.moze(); try { poz.setPointerCapture(s.id) } catch(x){} if (V.tf){ V.tf = null; OP.crtaj(true) } sakrij(true); if (s.tri) m.prst.pocni(); return }
        s.z.push([performance.now(),e.clientX]); if (s.z.length>6) s.z.shift(); if (s.tri) m.prst.pomak(e.clientX-s.x) });
      const kraj = e => { if (!s || e.pointerId!==s.id) return; const q = s; s = null; if (!q.on) return; gutaj = true; setTimeout(()=>{ gutaj = false },60); sakrij(false); const a = q.z[0], b = q.z[q.z.length-1], v = a && b && b[0]>a[0] && performance.now()-b[0]<80 ? (b[1]-a[1])/(b[0]-a[0]) : 0;
        if (q.tri){ sakrij(true); m.prst.pusti(Math.max(-2.5,Math.min(2.5,v)),x=>{ sakrij(false); V.ts = x; OP.crtaj(true); OP.natpis() }) } else if (Math.abs(e.clientX-q.x)>50) OP.okreni() };
      poz.addEventListener('pointerup',kraj); poz.addEventListener('pointercancel',kraj); poz.addEventListener('click',e=>{ if (gutaj){ e.stopPropagation(); e.preventDefault() } },true) }
    OP.crtaj = (pokret,kasni=.1) => {
      const s = spol(), v = V.ts, op = oporavak(V.td), W = sirina(), q = innerWidth<900?.9:1, f = V.tf, x = f && SIDRA[s+v][glavni(f,v,s)];
      const vis = OP.vis = poz.clientHeight || OP.vis || (innerWidth<900?455:560), mj = innerWidth<900 ? 1 : Math.max(1,vis/560), dolje = y => mj>1 ? y*mj : y>200 ? y-505+Math.min(505,vis) : y; lin.setAttribute('viewBox',`0 0 ${W} ${vis}`); kart.style.marginTop = f ? (innerWidth<900?309:364*mj)-vis+'px' : ''; m.crtaj({v,vis,kad:f?{k:f,m:ZUM[f],cy:innerWidth<900?176:210*mj}:null,spreman:()=>OP.crtaj(true,.9),jak:Object.fromEntries(Object.entries(op).map(([k,o])=>[k,o.j])),fok:f,t:x ? poravnaj(x[1],innerWidth<900?170:205,1.62) : `translate(${W/2-MW/2*q}px,8px) scale(${q})`});
      poz.classList.toggle('uz',!!f); const kosi = m.kosi?.(), vid = kosi && !f ? m.vidljivo() : {}, dio = f || m.pravi?.() && !m.tocka('pr') && !m.tocka('le') ? [] : kosi ? mjesta(Object.keys(op).map(k=>[k,vid[k],op[k].j]).filter(x=>x[1]),W) : Object.entries(MJ[v]).filter(([k])=>op[k]);
      lin.replaceChildren(...dio.flatMap(([k,[st,top]])=>{ const a = SIDRA[s+v][glavni(k,v,s)], t3 = vid[k] || m.tocka?.(k,st); if (!a && !t3) return []; const X = t3 ? t3.X : W/2+(st==='R'?1:-1)*(a[0]-.5)*MW*q, Y = t3 ? t3.Y : 8+a[1]*MH*q, ux = Math.max(98,34+MUS[k][0].length*7.6), lx = st==='R'?W-ux:ux, ly = dolje(top)+22; return [se('path',{d:`M${lx} ${ly}L${lx+(st==='R'?-10:10)} ${ly}L${X} ${Y}`}),se('circle',{cx:X,cy:Y,r:3.5})] }));
      nat.replaceChildren(...dio.map(([k,[st,top]])=>h('button',{type:'button',className:'nat '+(st==='R'?'de':'li'),style:`top:${dolje(top)}px`,onclick:()=>OP.klik(k)}, h('b',{textContent:MUS[k][0]}), h('span',{textContent:'još '+op[k].jos+' h'}))));
      if (pokret && !RM.matches) for (const e of [lin,nat]) e.animate([{opacity:0},{opacity:1}],{duration:420,delay:kasni*1000,fill:'backwards'});
      kart.replaceChildren(f ? OP.list(f,op[f]) : OP.dani(op)); if (pokret && !RM.matches && OP.f0!==f) kart.animate([{opacity:0,transform:'translateY(22px)'},{opacity:1,transform:'none'}],{duration:460,easing:'cubic-bezier(.16,.84,.24,1)'}); OP.f0 = f; kart.className = f?'uz':'' };
    OP.dani = op => { const t = today(), red = (a,b) => b[1].jos-a[1].jos, l = Object.entries(op).sort(red), ime = x => { const n = x.map(([k])=>MUS[k][0].toLowerCase()); return n.length<2?n.join(''):n.slice(0,-1).join(', ')+' i '+n[n.length-1] }, jak = l.filter(x=>x[1].j===1), glag = x => x.length===1 && !['pr','le','ra','po','li'].includes(x[0][0]) ? 'oporavlja' : 'oporavljaju', ikad = real().some(x=>misici(x).length);
      const b = h('div',{className:'pet',style:`--n:${V.td}`}, h('i'), ...[0,1,2,3,4].map(n=>{ const e = btn(n?DAYS[D(addDays(t,n)).getDay()]:'Danas',()=>{ V.td = n; b.style.setProperty('--n',n); OP.crtaj(true) }); e.setAttribute('aria-pressed',V.td===n); return e }));
      if (OP.b0!=null && OP.b0!==V.td && !RM.matches) b.firstChild.animate([{transform:`translateX(${OP.b0*100}%)`},{transform:`translateX(${V.td*100}%)`}],{duration:450,easing:'cubic-bezier(.3,1.25,.4,1)'}); OP.b0 = V.td;
      return h('div',{className:'card dani'}, h('p',{role:'status',textContent:jak.length?'Još se '+glag(jak)+' '+ime(jak)+'.':l.length?'Još se malo '+glag(l)+' '+ime(l)+'.':ikad||V.td?'Svi su mišići spremni.':'Kad odradiš trening snage, ovdje vidiš koji se mišići još oporavljaju.'}), b, gumbTr()) };
    OP.list = (k,o) => { const z = o?.log || zadnjiPut(k), ex = z?.exs?.find(e=>exInfo(e).gl.includes(k)), kad = o && new Date(o.kraj+72*36e5);
      const dan = key => { const r = Math.round((D(key)-D(today()))/864e5); return r===0?'danas':r===-1?'jučer':r===1?'sutra':DAYL[D(key).getDay()].toLowerCase()+', '+short(key) };
      return h('div',{className:'card mis'}, h('div',{className:'sp'}, h('div',{className:'grow'}, h('h2',{textContent:MUS[k][0]}), mute(!o?'Spremno za trening':o.j===1?'Još se oporavlja, odmori taj dio':o.j>.5?'Oporavak je prešao pola':'Skoro spremno')), ibtn('x','Zatvori',()=>OP.klik(k))), !o && !V.td && pomoc(k) && h('p',{className:'dot2',textContent:pomocTxt([pomoc(k)])[0]}),
        h('div',{className:'sati'}, h('b',{textContent:o?o.jos:'0'}), h('span',{textContent:o?'h do oporavka':'h, možeš trenirati'})), h('div',{className:'tri'}, ...[0,1,2].map(n=>h('i',{}, h('i',{className:'m'+(o?n:'ok'),style:`width:${Math.max(0,Math.min(100,((o?o.proslo:72)-n*24)/24*100))}%`})))), h('div',{className:'sp skala'}, ...['trening','24 h','48 h','72 h'].map(x=>h('span',{textContent:x}))),
        h('div',{className:'half2'}, h('div',{}, h('span',{className:'mute',textContent:o?.plan?'Planirani trening':'Zadnji put'}), h('p',{textContent:o?.plan?dan(o.dan)+', '+o.plan.title:z?[dan(z.date),ex&&ex.n+(setTxt(ex)?' '+setTxt(ex):'')].filter(Boolean).join(', '):'još nije upisano'})), h('div',{}, h('span',{className:'mute',textContent:'Spremno'}), h('p',{textContent:o?dan(iso(kad))+' oko '+kad.getHours()+' h':'sada'})))) };
  }
  OP.b0 = V.td; OP.f0 = V.tf; OP.crtaj(false); requestAnimationFrame(()=>{ if (OP.poz.clientHeight && OP.poz.clientHeight!==OP.vis) OP.crtaj(false) }); return OP.el;
}
/* odabir modela: pri upoznavanju i kasnije s ikone na treningu */
const modelIzbor = (val,fn) => { const b = h('div',{className:'izb'}), draw = () => b.replaceChildren(...[['m','Muškarac'],['f','Žena']].map(([k,n])=>{ const e = h('button',{type:'button',onclick:()=>{ val = k; for (const x of b.children) x.setAttribute('aria-pressed',x===e); fn(k) }}, h('img',{src:`/tijelo/${k}-model.webp`,alt:''}), h('span',{textContent:n})); e.setAttribute('aria-pressed',val===k); return e })); draw(); return b };
const modelForm = () => { let s = spol(); sheet('Koji model želiš vidjeti?', mute('Na njemu ti pokazujemo koji se mišići još oporavljaju.'), modelIzbor(s,k=>{ s = k }), btn('Spremi',()=>{ $('dlg').close(); save({...settings,profile:{...(settings.profile||{}),sex:s}}) },'p')) };
/* trening uživo: model se približi mišiću koji sad radiš i crveni sa svakom serijom */
let LT = null;
function liveModel(){ LT ||= (()=>{ const m = model(), el = h('div',{className:'poz liv','ariaHidden':'true'}, h('div',{className:'poz-u'}, m.el)); return {m,el} })();
  const cur = nextSet(), k = (cur?.e||L.exs[L.exs.length-1])?.m, s = spol(), jak = Object.fromEntries(Object.entries(oporavak()).map(([a,o])=>[a,o.j*.6])), n = {}, g = {};
  for (const e of L.exs) for (const q of exInfo(e).gl){ n[q] = (n[q]||0)+e.sets.length; g[q] = (g[q]||0)+e.sets.filter(x=>x.ok).length } for (const a in n) jak[a] = Math.max(g[a]/n[a],g[a]?0:0);
  const v = k && !glavni(k,'p',s) || ['tc','gl','li'].includes(k) ? 'z' : 'p', x = k && SIDRA[s+v][glavni(k,v,s)]; LT.m.crtaj({v,jak,vis:330,kad:x?{k,m:2.05,cy:160,uzivo:true}:{y:.72,m:1.45,cy:160,uzivo:true},t:x?poravnaj(x[1],170,1.7):poravnaj(.28,170,1.15)}); return LT.el }
