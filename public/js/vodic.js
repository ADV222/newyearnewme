/* ---- izmišljeni primjeri i vodič ----
   Novi račun dobije primjere u svim kategorijama (svaki zapis nosi oznaku demo) i kratak vodič. Primjeri se brišu jednim klikom, a tvoji podaci ostaju. */
function primjeri(){
  const t = today(), d = n => addDays(t,n), dan = n => D(d(n)).getDay(), all = [], n = new Date(), sad = n.getHours()*60+n.getMinutes();
  /* da na početnoj uvijek nešto slijedi: navečer se primjeri pomaknu iza sadašnjeg trenutka */
  const od = sad<960 ? 1020 : Math.min(1470,Math.ceil((sad+45)/30)*30), vr = m => fmt(od+m);
  const st = o => { const x = {id:newId(),...o}; all.push(x); return x }, ex = (ime,s,r,kg) => ({n:ime,m:EXS.find(e=>e.n===ime).m,rest:90,sets:Array.from({length:s},()=>({r:String(r),kg:String(kg||'')}))});
  /* obaveze */
  const ob = o => ({cat:'ob',dur:30,min:15,prio:2,flex:'yes',...o});
  st(ob({kind:'event',title:'Ručak kod bake',date:t,time:'13:30',dur:60,flex:'no',...(sad>870?{done:{[t]:true}}:{})})); st(ob({kind:'event',title:'Kino s ekipom',date:t,time:vr(180),dur:sad<960?120:90,flex:'maybe'}));
  st(ob({kind:'task',title:'Platiti račune',date:t,time:'',dur:20,due:d(2),prio:1})); st(ob({kind:'task',title:'Odnijeti paket na poštu',date:t,time:'',dur:25,doneOn:t}));
  st(ob({kind:'event',title:'Zubar',date:d(1),time:'10:30',dur:45,flex:'no'})); st(ob({kind:'event',title:'Anin rođendan',date:d(4),time:'19:00',dur:180,flex:'no'})); st(ob({kind:'routine',title:'Pospremiti stan',days:[6],time:'11:00',dur:60}));
  { const pov = (n,f) => Object.fromEntries(Array.from({length:n},(_,i)=>[d(i-n),true]).filter((_,i)=>f(i)));
    st({kind:'daily',title:'Popiti 2 l vode',since:d(-24),done:{...pov(24,i=>i>9||i%3===0),[t]:true}}); st({kind:'daily',title:'Pročitati 10 stranica',since:d(-16),hist:[{d:d(-9),od:'Pročitati 5 stranica',u:'Pročitati 10 stranica'}],done:pov(16,i=>i%4!==2)}) }
  st({id:'raz-'+d(-3)+'-primjer',kind:'razlog',date:d(-3),item:'primjer',title:'Trčanje',cat:'tr',why:'Nešto je uletjelo',to:d(-2)});
  /* trening: tri spremljena, zadnji tjedan u dnevniku */
  const tr = (title,dani,exs) => st({kind:'routine',cat:'tr',act:'gym',title,days:dani,time:vr(60),dur:60,min:60,flex:'maybe',prio:1,exs});
  const P = tr('Prsa i triceps',[dan(0)],[ex('Potisak s ravne klupe (šipka)',4,8,60),ex('Kosi potisak s bučicama',3,10,22),ex('Potisak na sajli s užetom',3,12,25)]), B = tr('Leđa i biceps',[dan(2)],[ex('Povlačenje na lat spravi',4,10,55),ex('Veslanje na sajli sjedeći',3,10,50),ex('Pregib s bučicama',3,12,12)]), G = tr('Noge',[dan(4)],[ex('Čučanj sa šipkom',4,8,70),ex('Ležeći nožni pregib',3,12,35),ex('Podizanje na prste stojeći',3,15,40)]);
  for (const [p,kad,dur,tez,kc] of [[B,-1,62,7,390],[G,-3,70,8,460],[P,-5,58,6,350]]){ const l = st({kind:'log',plan:p.id,date:d(kad),title:p.title,act:'gym',exs:JSON.parse(JSON.stringify(p.exs)).map(e=>({...e,plan:setTxt(e)})),what:'',start:'18:05',dur,ready:35,tez,rpe:rpeOd(tez),note:''}); st({id:'k-'+l.id,kind:'kcal',type:'out',title:p.title+', '+dur+' min',kcal:kc,date:d(kad)}) }
  for (const [kad,ime,k] of [[0,'Zobena kaša s bananom',420],[0,'Piletina s rižom',640],[-1,'Jaja i tost',380],[-1,'Tjestenina s tunom',690],[-1,'Skyr i voće',210]]) st({kind:'kcal',type:'in',title:ime,kcal:k,date:d(kad)});
  const K = st({kind:'sup',title:'Kreatin monohidrat',note:'ujutro uz vodu'}); st({kind:'sup',title:'Magnezij',note:'navečer'}); st({kind:'suplog',sup:K.id,title:K.title,date:t,time:'08:10'}); st({kind:'injury',title:'Desno rame',part:'rame',pain:2,since:d(-20),healed:d(-8),note:'Zaboljelo nakon potiska iznad glave.',hist:{[d(-20)]:5,[d(-14)]:3,[d(-9)]:2}});
  for (const [n_,ocj,rasp,tekst,naj] of [[-1,8,['Radost','Ponos'],'Dobar trening, a navečer šetnja uz more. Nisam gledao u mobitel cijelu večer.','Šetnja'],[-2,5,['Umor'],'Previše posla i malo sna. Sutra idem ranije leći.',''],[-4,7,['Mir','Zahvalnost'],'Miran dan. Skuhao sam ručak za sve.','Zajednički ručak']]) if (!items['dn-'+d(n_)]) st({id:'dn-'+d(n_),kind:'dnevnik',date:d(n_),ocj,rasp,tekst,naj,foto:[]});
  /* učenje */
  for (const x of ['Engleski','Kuhanje']) st({kind:'topic',title:x}); const le = (topic,title,body,seen) => st({kind:'lesson',topic,title,body,...(seen?{seen}:{})});
  le('Engleski','1. Predstavljanje','Hi, my name is Ana. I am from Split.\n\nVježba: predstavi se u tri rečenice i izgovori ih naglas.',d(-6)); le('Engleski','2. Brojevi i vrijeme','What time is it? It is half past two.\n\nVježba: pet puta danas reci koliko je sati na engleskom.',d(-2)); le('Engleski','3. U restoranu','Could I have the menu, please?\n\nVježba: naruči zamišljeni ručak od tri jela.');
  le('Kuhanje','1. Kako skuhati rižu','Jedna šalica riže, dvije šalice vode, prstohvat soli.\n\nKuhaj poklopljeno oko 15 minuta, pa pusti da odstoji pet minuta.',d(-4)); le('Kuhanje','2. Umak od rajčice','Na malo ulja lagano zagrij češnjak, dodaj pelate i kuhaj 20 minuta.');
  st({kind:'routine',cat:'ed',title:'Engleski: nova lekcija',days:[dan(0),dan(3)],time:vr(0),dur:30,min:15,flex:'yes',prio:2});
  return [...all,...posaoPrimjer()];
}
/* spavanje je u postavkama, pa se posebno pamti što je izmišljeno */
const sanPrimjer = () => { const t = today(), w = {}, s = {}, c = new Date(), m = c.getHours()*60+c.getMinutes(), bud = m<480 ? Math.max(0,m-60) : m>960 ? Math.floor((m-600)/30)*30 : 450; [[fmt(bud),fmt((bud+970)%1440)],['07:20','00:10'],['08:00','00:30'],['07:10','23:20'],['07:45','23:50'],['08:30','01:00'],['07:30','23:30']].forEach(([a,b],i)=>{ const k = addDays(t,-i); if (!settings.wakes[k]){ w[k] = a; s[k] = b } }); return {wakes:{...settings.wakes,...w},sleeps:{...(settings.sleeps||{}),...s},demoSan:Object.keys(w)} };
function dodajPrimjere(){ for (const x of primjeri()) save({...x,demo:true},true); save({...settings,...sanPrimjer()},true) }
function makniSan(){ const ds = settings.demoSan; if (!ds) return; const w = {...settings.wakes}, s = {...(settings.sleeps||{})}; for (const k of ds){ delete w[k]; delete s[k] } const {demoSan,...o} = settings; save({...o,wakes:w,sleeps:s},true) }
/* uska traka na početnoj dok su primjeri tu */
const primjerTraka = () => demoItems().length>0 && h('div',{className:'demor'}, h('span',{textContent:'Ovo su izmišljeni primjeri.'}), btn('Obriši ih',arm(()=>{ delDemo(); go('home') })));
const vodicBox = () => sec('Vodič i primjeri', h('div',{className:'card'}, mute(demoItems().length?'U aplikaciji su izmišljeni primjeri. Kad ih obrišeš, tvoji podaci ostaju.':'Kratak vodič pokazuje što je gdje. Možeš dodati i izmišljene primjere, a tvoji podaci ostaju netaknuti.'), h('div',{className:'row'}, btn('Pokreni vodič',()=>vodic()), demoItems().length ? btn('Obriši primjere',arm(delDemo)) : btn('Dodaj primjere',()=>{ dodajPrimjere(); render(); toast('Primjeri su dodani u sve kategorije.') }))));

/* ---- vodič: osvijetli dio zaslona i objasni ga u rečenici-dvije ---- */
const KORACI = () => { const sir = wide(), dm = demoItems().length>0; return [
  {t:settings.name?`Bok, ${settings.name}!`:'Bok!',x:dm?'Popunio sam sve kategorije izmišljenim primjerima, da odmah vidiš kako izgleda. Na kraju ih možeš obrisati. Idemo kratko proći što je gdje.':'Idemo kratko proći što je gdje.',k:()=>go('home')},
  {e:'.krug',t:'Tvoj dan u krugu',x:'Točka je sada, svijetli dijelovi su obaveze, a sivi je spavanje. U sredini piše koliko si dugo slobodan.'},
  {e:'.lista',t:'Što je danas na redu',x:'Kad nešto obaviš, dodirni kružić. Dodirom na naziv stvar pomakneš, urediš ili otkažeš.'},
  {e:'.brojke',t:'Kalorije, san i treninzi',x:'Brzi pregled. Dodir te vodi na detalje.'},
  {e:'#nav',t:'Kategorije',x:sir?'Ovdje mijenjaš kategoriju.':'Dodirni ikonu, povuci prstom po izborniku ili povuci cijeli zaslon lijevo i desno.'},
  {k:()=>{ V.offset = 0; V.view = 'dan'; go('ob') },e:'.dnl',t:'Obaveze',x:'Sve što danas imaš, po satu. Kad nešto obaviš, dodirni kružić. Strelicama ideš na drugi dan.'},
  {k:()=>{ V.offset = 0; V.view = 'tjedan'; go('ob') },e:'.tl',t:'Tjedan i raspored',x:'Raspored se slaže sam. Stvari bez vremena dobiju slobodno mjesto, a ako nešto uleti, klikni „Uletio mi posao“ i dogovorit ćemo ostatak dana.'},
  {k:()=>{ V.cf = 'sve'; V.offset = 0; V.month = null; V.view = 'mjesec'; go('ob') },e:sir?'.mon':'.cblock',t:'Mjesec',x:'Točkice pokazuju dane na koje nešto imaš. Dodirni dan i ispod vidiš sve što je tad bilo ili slijedi.'},
  {k:()=>{ V.sub = 'danas'; V.log = null; V.tf = null; go('tr') },e:'.opor .poz',t:'Mišići koji se oporavljaju',x:'Crveni su još umorni od treninga. Zavrti tijelo prstom ili dodirni mišić da vidiš koliko mu još treba.'},
  {e:'.kreni',t:'Započni trening',x:'Pokreće današnji trening: mjeri vrijeme i odmor, pamti kilaže i daje savjete između serija.'},
  {e:sir?'.pros':'main>.seg',t:'Dnevnik, kalorije, san i ostalo',x:'Ovdje su prošli treninzi, hrana, suplementi, spavanje i ozljede.'},
  {k:()=>{ V.wv = 'pregled'; V.wt = null; V.wp = null; go('ps') },e:innerWidth>=1100?'.side2':'.tabs2',t:'Posao',x:'Ciljevi, projekti i zadaci s rokovima. Zadatak možeš staviti u raspored i mjeriti koliko radiš na njemu.'},
  {k:()=>{ V.ko = 'dnevnik'; V.dn = today(); V.dnO = true; V.topic = null; V.lesson = null; go('ed') },e:'.dnp',t:'Osobni kutak: dnevnik',x:'Stisni Novi unos, ocijeni dan, zapiši kako je bilo i dodaj fotografije. Na kraju u krugu osjećaja odabereš kako se osjećaš.'},
  {k:()=>{ V.ko = 'uci'; V.topic = null; V.lesson = null; go('ed') },e:'.topics',t:'Osobni kutak: učenje',x:'Teme s lekcijama, tekstom i videom. Traka pokazuje koliko si prošao.'},
  {k:()=>go('home'),e:'.ava',t:'Račun i postavke',x:'Ovdje mijenjaš svoje podatke i ciljeve, a vodič možeš pokrenuti ponovno.'},
  {t:'To je to!',x:dm?'Možeš još malo razgledati s primjerima ili ih odmah obrisati i početi sa svojim danom.':'Sad je na tebi.',kraj:true}] };
function vodic(){ if (V.vodic) return; if ($('dlg').open) $('dlg').close(); V.vodic = true; const K = KORACI(); let n = 0, zadnji = '', kuca = 0;
  const rupa = h('div',{className:'rupa'}), obl = h('div',{className:'obl'}), v = h('div',{id:'vodic',role:'dialog',ariaLabel:'Vodič kroz aplikaciju',tabIndex:-1}, rupa, obl); v.setAttribute('aria-modal','true'); document.body.append(v);
  const kraj = brisi => { clearInterval(kuca); removeEventListener('resize',mjesto); document.removeEventListener('keydown',tipka,true); V.vodic = false; v.remove(); if (brisi) delDemo(); go('home') };
  const tipka = e => { if (e.key==='Escape') kraj(); else if (e.key==='ArrowRight' && n<K.length-1) idi(n+1); else if (e.key==='ArrowLeft' && n) idi(n-1); else return; e.preventDefault(); e.stopPropagation() };
  /* kartica stoji ispod, iznad ili uz osvijetljeni dio, kako stane */
  function mjesto(){ const e = K[n].e && document.querySelector(K[n].e), W = innerWidth, H = innerHeight, b = obl.getBoundingClientRect(), bw = obl.offsetWidth, bh = obl.offsetHeight, r0 = e?.getBoundingClientRect(); let x = (W-bw)/2, y = (H-bh)/2;
    if (!r0 || !r0.width){ rupa.style.cssText = `left:${W/2}px;top:${H/2}px;width:0;height:0;opacity:1`; } else { const m = 8, r = {l:Math.max(4,r0.left-m),t:Math.max(4,r0.top-m),r:Math.min(W-4,r0.right+m),b:Math.min(H-4,r0.bottom+m)}; rupa.style.cssText = `left:${r.l}px;top:${r.t}px;width:${r.r-r.l}px;height:${Math.max(0,r.b-r.t)}px`;
      x = Math.max(16,Math.min(W-bw-16,(r.l+r.r)/2-bw/2)); if (H-r.b>=bh+20) y = r.b+12; else if (r.t>=bh+20) y = r.t-bh-12; else if (W-r.r>=bw+28){ x = r.r+14; y = Math.max(16,Math.min(H-bh-16,(r.t+r.b)/2-bh/2)) } else if (r.l>=bw+28){ x = r.l-bw-14; y = Math.max(16,Math.min(H-bh-16,(r.t+r.b)/2-bh/2)) } else y = H-bh-20 }
    obl.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)` }
  function idi(i){ const q = K[i]; if (q.k) q.k(); else if (i<n){ let j = i; while (j>0 && !K[j].k) j--; if (i+1<K.length && K[i+1].k) K[j].k?.() } n = i;
    const gumb = btn(i===0?'Krenimo':'Dalje',()=>idi(n+1),'p');
    obl.replaceChildren(h('div',{className:'sp'}, h('small',{textContent:`${i+1} od ${K.length}`}), !q.kraj && h('button',{type:'button',className:'lnk',textContent:'Preskoči vodič',onclick:()=>idi(K.length-1)})), h('h2',{textContent:q.t}), h('p',{textContent:q.x}),
      q.kraj ? h('div',{className:'pick'}, demoItems().length>0 && btn('Obriši primjere i kreni',()=>kraj(true),'p'), btn(demoItems().length?'Zadrži primjere zasad':'Kreni',()=>kraj(),demoItems().length?'':'p')) : h('div',{className:'row nw'}, i>0 && btn('Natrag',()=>idi(n-1)), gumb));
    obl.getAnimations().forEach(a=>a.cancel()); if (!RM.matches) for (const e of obl.children) e.animate([{opacity:0},{opacity:1}],{duration:320,delay:80,fill:'backwards'});
    const e = q.e && document.querySelector(q.e); if (e && V.tab!=='home' && !e.closest('#nav')){ const r = e.getBoundingClientRect(); if (r.bottom>innerHeight-90 || r.top<0) scrollTo(0,Math.max(0,r.top+scrollY-Math.max(70,Math.min(140,(innerHeight-r.height)/2)))) }
    mjesto(); v.focus({preventScroll:true}) }
  addEventListener('resize',mjesto); document.addEventListener('keydown',tipka,true); kuca = setInterval(mjesto,250); idi(0) }
