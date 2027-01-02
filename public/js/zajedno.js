/* ---- prijatelji i zajednički projekti ----
   Dijeli se samo odabrani projekt: njegovi podaci, zadaci i komentari. Raspored, ciljevi, mjereno vrijeme i svi ostali projekti ostaju u osobnoj bazi i nikad se ne šalju ovamo.
   Zajednički projekt ima vlastitu bazu. Na uređaju se čuva kopija, pa radi i bez interneta, a šalju se samo promijenjena polja. */
const ZAJ = (() => {
  const POLJA = {wproj:['title','client','due','st','color','note'],task:['title','note','start','due','prio','dur','rep','subs','st','doneOn','doneBy','nextId','log','who'],wkom:['task','t','by','at']};
  /* osobni dio zadatka: kad ga JA radim i uz koji moj cilj ide */
  const MOJE = {date:'',time:'',flex:'yes',min:30,goal:''}, PID = /^i[a-z0-9]{6,30}$/, ima = Object.hasOwn, J = JSON.stringify;
  const ja = () => window.racun?.user()?.id || '', kljuc = () => 'moj-dan-zaj:'+ja();
  let st = null, cij = '', busy = false, jos = false, t = null, kad = 0, veza = true; const snim = new Map(); let sn = 0;
  const S = () => { if (!st || cij!==ja()){ cij = ja(); try { st = JSON.parse(localStorage.getItem(kljuc())) } catch(e){ st = null } if (!st?.p) st = {p:{},prijatelji:null,pozivi:[],n:0} } return st };
  const zapisi = () => { try { if (ja()) localStorage.setItem(kljuc(),J(st)) } catch(e){ toast('Na ovom uređaju nema više mjesta za zajedničke projekte.') } };
  const samo = (k,o) => { const r = {}; for (const f of POLJA[k]) if (ima(o,f) && o[f]!==undefined) r[f] = o[f]; return r };
  const gdje = id => { const p = S().p; for (const k in p) if (ima(p[k].docs,id)) return k; return '' };

  /* tuđi unos se ne uzima zdravo za gotovo: svako polje mora biti onog oblika koji aplikacija očekuje */
  const txt = (x,n=200) => typeof x==='string' ? x.slice(0,n) : '', dat = x => typeof x==='string' && /^\d{4}-\d\d-\d\d$/.test(x) && !isNaN(D(x)) ? x : '', niz = x => Array.isArray(x) ? x.filter(y=>y && typeof y==='object') : [], jed = (x,o,z) => typeof x==='string' && ima(o,x) ? x : z;
  const cisti = (d,pid,id) => d.kind==='wproj' ? {id,kind:'wproj',title:txt(d.title)||'Projekt',client:txt(d.client),due:dat(d.due),st:jed(d.st,PST,'on'),color:COLORS.includes(d.color)?d.color:'',note:txt(d.note,2e4)}
    : d.kind==='task' ? {id,kind:'task',cat:'ps',project:pid,title:txt(d.title)||'Zadatak',note:txt(d.note,2e4),start:dat(d.start),due:dat(d.due),prio:[1,2,3].includes(d.prio)?d.prio:2,dur:d.dur>0&&d.dur<=960?+d.dur:60,rep:jed(d.rep,REP,''),subs:niz(d.subs).slice(0,100).map(s=>({t:txt(s.t),ok:!!s.ok})),st:['todo','doing','wait'].includes(d.st)?d.st:'todo',doneOn:dat(d.doneOn)||null,doneBy:txt(d.doneBy,40),nextId:PID.test(d.nextId)?d.nextId:null,log:niz(d.log).slice(-200).map(c=>({t:txt(c.t,2000),d:txt(c.d,60)})),who:txt(d.who,40)}
    : {id,kind:'wkom',project:pid,task:txt(d.task,40),t:txt(d.t,2000),by:txt(d.by,40),at:+d.at||0};
  const slozi = (pid,id,moj) => { const o = cisti(S().p[pid].docs[id],pid,id); if (o.kind==='task') for (const k in MOJE) o[k] = moj && ima(moj,k) ? moj[k] : MOJE[k]; if (o.kind!=='wkom'){ snim.set(++sn,o); o._v = sn; if (snim.size>4000) for (const k of snim.keys()){ if (snim.size<=3000) break; snim.delete(k) } } return o };
  /* ugradi zajedničke projekte među ostale podatke. Moj osobni zapis s istim brojem ima prednost, osim kad je riječ baš o projektu koji sam ja podijelio. */
  function spoji(it){ const p = S().p; for (const pid in p) for (const id in p[pid].docs){ const d = p[pid].docs[id], os = it[id]; if (!PID.test(id) || !ima(POLJA,d.kind) || (d.kind==='wproj')!==(id===pid)) continue; if (os && !(p[pid].vl && (id===pid || os.project===pid) && ['wproj','task'].includes(os.kind))) continue; it[id] = slozi(pid,id,it['moj-'+id]) } }

  const uLog = (pid,l) => l.map(c=>{ const d = new Date(c.at); return {d:`${ime(pid,c.by)}, ${short(iso(d))} u ${fmt(d.getHours()*60+d.getMinutes())}`,t:txt(c.t,2000)} });
  const mojZapis = id => { const m = items['moj-'+id]; if (m){ delete items['moj-'+id]; write('moj-'+id,d=>d.delete(),'') } };
  function spremiMoje(o){ const m = {}; for (const k in MOJE) m[k] = o[k] ?? MOJE[k]; const id = 'moj-'+o.id, old = items[id], v = {kind:'wmoj',project:o.project,...m}; if (!old && J(m)===J(MOJE)) return; const {id:_,...o2} = old||{}; if (J(o2)===J(v)) return; items[id] = {...v,id}; write(id,d=>d.set(v),'Nije spremljeno. Provjeri vezu pa pokušaj ponovno.') }
  const oznaci = (p,id) => { p.out[id] = ++S().n };
  function makniDok(pid,id){ const p = S().p[pid]; for (const k in p.docs) if (p.docs[k].kind==='wkom' && p.docs[k].task===id){ delete p.docs[k]; delete p.out[k]; delete items[k] } delete p.docs[id]; if (p.base[id] || ima(p.out,id)) oznaci(p,id) }
  function stavi(o,pid){ const p = S().p[pid], cur = p.docs[o.id], s = cur && snim.get(o._v); let d = samo(o.kind,o);
    /* ako je netko u međuvremenu promijenio drugo polje, njegova promjena ostaje */
    if (s){ const n = {...samo(o.kind,cur)}, z = samo(o.kind,s); for (const k of POLJA[o.kind]) if (J(d[k])!==J(z[k])){ if (d[k]===undefined) delete n[k]; else n[k] = d[k] } d = n }
    if (o.kind==='task'){ if (d.doneOn && !cur?.doneOn) d.doneBy = ja(); if (!d.doneOn) delete d.doneBy }
    if (o.kind==='wkom'){ d.by = ja(); d.at ||= Date.now() }
    p.docs[o.id] = {...d,kind:o.kind}; oznaci(p,o.id) }
  /* pozivaju se iz save() i remove() */
  function hvata(o,quiet){ const p = S().p, pid = o.kind==='wproj' ? (p[o.id]?o.id:'') : (o.kind==='task' && o.cat==='ps' || o.kind==='wkom') && p[o.project] ? o.project : '', old = gdje(o.id); if (!pid && !old) return false;
    if (old && old!==pid){ if (o.kind==='task') o.log = [...(o.log||[]),...uLog(old,ZAJ.komentari({id:o.id,project:old}))].slice(-200); makniDok(old,o.id); delete o._v; delete o.who }
    if (!pid){ mojZapis(o.id); for (const k of ['who','doneBy','_v']) delete o[k]; zapisi(); plan(); return false }
    stavi(o,pid); if (o.kind==='task') spremiMoje(o); if (ima(window.racun.docs(),o.id)) write(o.id,d=>d.delete(),''); zapisi(); items[o.id] = slozi(pid,o.id,items['moj-'+o.id]); plan(); if (!quiet) render(); return true }
  function brise(id,quiet){ const pid = gdje(id); if (!pid) return false; if (id===pid) return true; makniDok(pid,id); mojZapis(id); delete items[id]; zapisi(); plan(); if (!quiet) render(); return true }

  /* slanje i primanje */
  const razlika = (id,d,b) => { if (!d) return {id,del:true}; const s = samo(d.kind,d); if (!b) return {id,kind:d.kind,set:s}; const set = {}, unset = []; for (const k of POLJA[d.kind]) if (J(s[k])!==J(b[k])){ if (s[k]===undefined) unset.push(k); else set[k] = s[k] } return Object.keys(set).length || unset.length ? {id,set,unset} : null };
  const zovi = (put,b) => window.racun.api('zajedno'+put,{user:ja(),name:(settings.name||'').trim(),...b}), plan = (ms=700) => { clearTimeout(t); t = setTimeout(sync,ms) };
  const primiDok = (p,x,poslano) => { const srv = x.data ? JSON.parse(x.data) : null, novo = ima(p.out,x.id) && p.out[x.id]!==poslano, lok = p.docs[x.id], b = p.base[x.id], prije = J(lok);
    if (!novo){ if (srv) p.docs[x.id] = p.base[x.id] = srv; else { delete p.docs[x.id]; delete p.base[x.id] } delete p.out[x.id] }
    else if (!srv){ delete p.docs[x.id]; delete p.base[x.id]; delete p.out[x.id] }
    else { p.base[x.id] = srv; if (lok){ const r = razlika(x.id,lok,b||srv), n = {...srv,...(r?.set||{})}; for (const k of r?.unset||[]) delete n[k]; p.docs[x.id] = n } }
    return J(p.docs[x.id])!==prije };
  function pusti(pid,poruka){ const p = S().p[pid]; if (!p) return; const ime = items[pid]?.title || ''; for (const id in p.docs){ const m = items['moj-'+id]; if (m) mojZapis(id); delete items[id] } if (items.wrun && ima(p.docs,items.wrun.task)) remove('wrun',true); delete S().p[pid]; if (V.wp===pid) V.wp = null; if (poruka && ime) toast(poruka.replace('{x}',ime)) }
  async function sync(){
    if (!ja() || racun.user().expired || !ready) return false; if (busy){ jos = true; return false } busy = true; clearTimeout(t); const uid = ja();
    try { let dalje = true, diraj = false;
      while (dalje){
        const s = S(), posl = {}; let vel = 0; const projects = Object.entries(s.p).map(([id,p])=>{ const changes = []; for (const x of Object.keys(p.out)){ if (changes.length>=200 || vel>1e6) break; const c = !p.docs[x] && !p.base[x] ? null : razlika(x,p.docs[x],p.base[x]); if (!c){ delete p.out[x]; continue } vel += J(c).length; changes.push(c); posl[id+' '+x] = p.out[x] } return {id,since:p.rev,changes} });
        const r = await zovi('',{projects}); if (ja()!==uid) return false; const z = S(), sad = new Set(r.projects.map(p=>p.id)); dalje = false; veza = true; kad = Date.now();
        for (const pid of Object.keys(z.p)) if (!sad.has(pid)){ diraj = true; z.p[pid].gasim ? vrati(pid,Object.entries(z.p[pid].docs)) : pusti(pid,z.p[pid].izlaz?'':'Projekt „{x}“ se više ne dijeli s tobom.') }
        for (const q of r.projects){ const novi = !z.p[q.id], p = z.p[q.id] ||= {rev:0,docs:{},base:{},out:{}}, meta = J([p.ljudi,p.cekaju,p.vl]);
          for (const d of q.docs||[]) if (primiDok(p,d,posl[q.id+' '+d.id])) diraj = true;
          if (q.rev!==undefined) p.rev = q.rev; p.vl = q.owner===uid; p.ljudi = q.members; p.cekaju = q.asked; if (novi || meta!==J([p.ljudi,p.cekaju,p.vl])) diraj = true; if (q.more || Object.keys(p.out).length && !q.full) dalje = true; if (q.full) toast('Zajednički projekt je pun. Obriši stare zadatke.');
          if (pocisti(q.id)) diraj = true }
        const pr = r.friends.sort((a,b)=>a.name.localeCompare(b.name,'hr')), stari = z.prijatelji, pz = r.asks;
        if (J(stari)!==J(pr) || J(z.pozivi)!==J(pz)) diraj = true;
        if (stari) for (const x of pr) if (!stari.some(y=>y.id===x.id)) toast(`${x.name} i ti ste sad povezani.`);
        for (const x of pz) if (!z.pozivi.some(y=>y.project===x.project)) toast(`${x.from} te poziva na projekt „${x.title}“.`);
        z.prijatelji = pr; z.pozivi = pz; zapisi();
      }
      if (diraj) window.racun.osvjezi(); return true;
    } catch(e){ veza = !!e.status; if (!e.status || e.status>=500) plan(30000); return false } finally { busy = false; if (jos){ jos = false; plan(200) } }
  }
  /* zadaci ovog projekta koji su ostali u osobnoj bazi (npr. dodani na drugom uređaju bez interneta) idu u zajedničku */
  function pocisti(pid){ const p = S().p[pid], dd = window.racun.docs(); let n = 0; for (const id of Object.keys(dd)){ const d = dd[id]; if (id===pid && d.kind==='wproj' && p.vl && p.docs[pid]){ write(id,x=>x.delete(),''); n++ } else if (d.kind==='task' && d.cat==='ps' && d.project===pid && PID.test(id)){ const o = {...d,id}; if (!p.docs[id]) stavi(o,pid); spremiMoje(o); write(id,x=>x.delete(),''); n++ } } return n }

  /* zajednički projekt opet postaje samo moj */
  function vrati(pid,docs){ const svi = Object.fromEntries(docs.filter(x=>x[1])), p = S().p[pid], kom = Object.values(svi).filter(d=>d.kind==='wkom').sort((a,b)=>a.at-b.at), out = [];
    for (const id in svi) if (svi[id].kind!=='wkom' && PID.test(id)){ const o = cisti(svi[id],pid,id), m = items['moj-'+id]; if (o.kind==='task'){ for (const k in MOJE) o[k] = m && ima(m,k) ? m[k] : MOJE[k]; o.log = [...o.log,...uLog(pid,kom.filter(c=>c.task===id))].slice(-200); delete o.who; delete o.doneBy; mojZapis(id) } out.push(o) }
    for (const id in p.docs) delete items[id]; delete S().p[pid]; zapisi(); for (const o of out) save(o,true) }
  /* dok se projekt dijeli ili vraća, redovna sinkronizacija čeka */
  const red_ = async () => { while (busy) await new Promise(ok=>setTimeout(ok,60)) }, sam = async fn => { await red_(); busy = true; try { return await fn() } finally { busy = false; plan(150) } }, syncUI = async () => { await red_(); const r = await sync(); await new Promise(ok=>setTimeout(ok,20)); return r };
  const podijeli = pid => sam(async()=>{
    const proj = items[pid], tl = wtasks().filter(x=>x.project===pid), saljem = [proj,...tl].slice(0,400), slika = Object.fromEntries(saljem.map(o=>[o.id,J(samo(o.kind,o))])), r = await zovi('/podijeli',{project:pid,changes:saljem.map(o=>({id:o.id,kind:o.kind,set:samo(o.kind,o)}))}), z = S();
    const p = z.p[pid] = {rev:r.rev,vl:true,ljudi:[{id:ja(),name:settings.name}],cekaju:[],docs:{},base:{},out:{}}; for (const d of r.docs) if (d.data) p.docs[d.id] = p.base[d.id] = JSON.parse(d.data);
    for (const o of [items[pid],...wtasks().filter(x=>x.project===pid)]){ if (!o) continue; if (slika[o.id]!==J(samo(o.kind,o)) || !p.docs[o.id]) stavi(o,pid); if (o.kind==='task') spremiMoje(o); write(o.id,d=>d.delete(),'') } zapisi(); window.racun.osvjezi();
  });
  const prestani = async pid => { if (!await syncUI()) throw Error('veza'); return sam(async()=>{ const p = S().p[pid]; if (!p) return; p.gasim = true; zapisi(); try { const r = await zovi('/ugasi',{project:pid}); vrati(pid,r.docs.map(d=>[d.id,JSON.parse(d.data)])); render() } catch(e){ if (S().p[pid]){ delete S().p[pid].gasim; zapisi() } throw e } }) };

  const ime = (pid,id) => id===ja() ? 'Ti' : S().p[pid]?.ljudi?.find(x=>x.id===id)?.name || (S().prijatelji||[]).find(x=>x.id===id)?.name || 'Bivši član';
  const razmak = () => { const s = S(), n = Object.keys(s.p).length; return V.tab==='ps' ? n||s.pozivi.length ? 12e3 : 6e4 : n||s.prijatelji?.length ? 6e4 : 6e5 };
  setInterval(()=>{ if (ready && ja() && !document.hidden && Date.now()-kad>razmak() && veza) sync() },3000);
  addEventListener('online',()=>{ veza = true; plan(400) }); document.addEventListener('visibilitychange',()=>{ if (ja()) document.hidden ? ceka() && sync() : plan(300) });
  addEventListener('storage',e=>{ if (ja() && e.key===kljuc()){ st = null; window.racun.osvjezi() } });
  const ceka = () => Object.values(S().p).reduce((n,p)=>n+Object.keys(p.out).length,0);
  return {spoji,hvata,brise,sync:syncUI,plan,zovi,podijeli,prestani,pusti,ceka,ja,ime,gdje,
    je:pid=>!!S().p[pid], p:pid=>S().p[pid]||null, prijatelji:()=>S().prijatelji||[], pozivi:()=>S().pozivi, bezVeze:()=>!veza, moje:t=>!t.who||!S().p[t.project]||t.who===ja(),
    odgovoreno:pid=>{ const s = S(); s.pozivi = s.pozivi.filter(x=>x.project!==pid); zapisi() }, izlazim:pid=>{ const p = S().p[pid]; if (p){ p.izlaz = true; zapisi() } }, povezan:()=>{ S().prijatelji ||= []; zapisi() },
    komentari:t=>Object.values(items).filter(x=>x.kind==='wkom'&&x.task===t.id&&x.project===t.project).sort((a,b)=>a.at-b.at),
    ocisti:()=>{ clearTimeout(t); try { localStorage.removeItem(kljuc()) } catch(e){} st = null; cij = '' }};
})();

/* ---- sučelje ---- */
const ERZ = {limit:'Previše pokušaja. Probaj malo kasnije.',nocode:'Ovaj kod ne postoji ili je istekao. Zatraži novi.',self:'Ovo je tvoj kod. Pošalji ga prijatelju.',many:'Dosegnut je najveći broj ljudi ili projekata.',denied:'Nemaš više pristup ovome.',gone:'Ovaj poziv više ne vrijedi.',taken:'Ovaj projekt se ne može podijeliti.',big:'Projekt je prevelik za dijeljenje.'};
const errZ = e => e.status ? ERZ[e.code] || 'Nešto nije u redu na poslužitelju. Probaj malo kasnije.' : 'Za ovo treba internet. Probaj kad se spojiš.';
/* gumb koji nešto šalje: ne može se stisnuti dvaput, a greška se pokaže */
const slat = (b,fn) => async e => { const x = e.currentTarget; if (x.disabled) return; x.disabled = true; try { await fn() } catch(err){ toast(errZ(err)) } finally { x.disabled = false } };
const gumbS = (t,fn,c) => btn(t,slat(null,fn),c);
const slovo = n => (n||'').trim().charAt(0).toUpperCase() || '?';
const av = (n,cls) => h('span',{className:'avm '+(cls||''),title:n,ariaHidden:'true',textContent:slovo(n)});
/* drugi ljudi vide samo ime, pa ono mora postojati */
function trebaIme(dalje){ if ((settings.name||'').trim()) return dalje(); const i = h('input',{id:'f-zime',type:'text',maxLength:40,autocomplete:'given-name'}), err = h('p',{className:'warn',role:'alert'}); sheet('Kako se zoveš?', mute('Prijatelji vide samo ovo ime. E-mail ne vide.'), h('label',{},'Ime',i), err, btn('Nastavi',()=>{ const n = i.value.trim(); if (!n) return void(err.textContent = 'Upiši ime.'); save({...settings,name:n},true); dalje() },'p')) }

function pozoviForm(){ trebaIme(()=>{ const box = h('div',{className:'card'}, mute('Trenutak…'));
  sheet('Pozovi prijatelja', mute('Pošalji mu poziv. Kad ga prihvati, možete dijeliti projekte. Time još ništa tvoje ne vidi.'), box);
  ZAJ.zovi('/kod',{}).then(r=>{ const kod = r.code.slice(0,5)+'-'+r.code.slice(5), url = location.origin+'/#prijatelj='+r.code, tekst = `Dodaj me u aplikaciji Moj dan: ${url}\nAko link ne radi, upiši kod ${kod}`, c = h('div',{className:'code',textContent:kod});
    const kop = btn('Kopiraj poziv',async()=>{ try { await navigator.clipboard.writeText(tekst); kop.textContent = 'Kopirano' } catch(e){ toast('Kopiranje nije uspjelo. Prepiši kod.') } },navigator.share?'':'p');
    box.replaceChildren(...[c, mute('Vrijedi 7 dana, za jednu osobu.'), h('div',{className:'row'}, navigator.share && btn('Pošalji',()=>navigator.share({text:tekst}).catch(()=>{}),'p'), kop)].filter(Boolean)) }).catch(e=>box.replaceChildren(h('p',{className:'warn',textContent:errZ(e)}))) }) }

function kodForm(kod){ trebaIme(()=>{ const i = h('input',{id:'f-zkod',type:'text',value:kod||'',maxLength:20,autocomplete:'off',autocapitalize:'characters',spellcheck:false,placeholder:'npr. K7PM3-XQ9AB'}), err = h('p',{className:'warn',role:'alert'}), tijelo = h('div',{style:'display:grid;gap:8px'});
  const vidi = async () => { err.textContent = ''; try { const r = await ZAJ.zovi('/prihvati',{code:i.value}); tijelo.replaceChildren(h('div',{className:'card'}, h('div',{className:'row nw'}, av(r.name,'v'), h('p',{className:'grow',textContent:r.already?`${r.name} i ti ste već povezani.`:`${r.name} te želi dodati za prijatelja.`}))), ...(r.already?[]:[gumbS('Prihvati',async()=>{ await ZAJ.zovi('/prihvati',{code:i.value,yes:true}); $('dlg').close(); ZAJ.povezan(); await ZAJ.sync(); render() },'p')])) } catch(e){ err.textContent = errZ(e) } };
  tijelo.append(h('label',{},'Kod koji ti je prijatelj poslao',i), err, gumbS('Dalje',vidi,'p')); sheet('Upiši kod', tijelo); if (kod) vidi() }) }

/* Račun i postavke */
function prijateljiBox(){ const l = ZAJ.prijatelji(); return sec('Prijatelji', h('div',{className:'card'}, mute(l.length?'S prijateljima možeš dijeliti pojedine projekte iz Posla. Ostalo ne vide.':'Dodaj prijatelja pa možete zajedno raditi na projektu. Vidi samo ono što podijeliš.'),
  ...l.map(f=>h('div',{className:'it'}, av(f.name,'v'), h('div',{className:'grow'}, h('b',{textContent:f.name})), btn('Ukloni',arm(async()=>{ try { await ZAJ.zovi('/makni',{who:f.id}); await ZAJ.sync(); render(); toast('Uklonjeno. Projekti koje već dijelite ostaju zajednički.') } catch(e){ toast(errZ(e)) } })))), h('div',{className:'row'}, btn('Pozovi prijatelja',()=>open('pozovi'),'p'), btn('Upiši kod',()=>open('zkod'))))) }

/* Posao: pozivi na čekanju */
const poziviBox = () => { const l = ZAJ.pozivi(); return l.length>0 && h('div',{className:'box'}, ...l.map(x=>h('div',{className:'poz2'}, av(x.from,'v'), h('div',{className:'grow'}, h('b',{textContent:x.title}), mute(`${x.from} te poziva na ovaj projekt.`)), h('div',{className:'row nw'},
  gumbS('Prihvati',async()=>{ await ZAJ.zovi('/odgovori',{project:x.project,yes:true}); ZAJ.odgovoreno(x.project); await ZAJ.sync(); if (ZAJ.je(x.project)) pickProj(x.project); else render() },'p'), gumbS('Odbij',async()=>{ await ZAJ.zovi('/odgovori',{project:x.project,yes:false}); ZAJ.odgovoreno(x.project); render() }))))) };

/* tko je na projektu */
function dijeliForm(pid){ const p = items[pid]; if (!p) return $('dlg').close(); if (p.demo){ sheet('Podijeli projekt', h('p',{textContent:'Ovo je izmišljeni primjer, pa se ne može dijeliti. Napravi svoj projekt i podijeli njega.'})); return }
  const z = ZAJ.p(pid), fr = ZAJ.prijatelji(), red = (n,pod,...g) => h('div',{className:'it'}, av(n,'v'), h('div',{className:'grow'}, h('b',{textContent:n}), pod && mute(pod)), ...g), opet = () => { if ($('dlg').open && cur?.[0]==='dijeli') dijeliForm(pid) };
  if (!z || z.vl){ const clan = new Set((z?.ljudi||[]).map(x=>x.id)), cek = new Set((z?.cekaju||[]).map(x=>x.id)), slob = fr.filter(f=>!clan.has(f.id)&&!cek.has(f.id));
    sheet('Podijeli projekt', h('div',{className:'card'}, h('b',{textContent:p.title}), mute('Vide i mijenjaju: naziv, klijenta, rok, bilješke, zadatke i komentare ovog projekta.'), mute('Ne vide: tvoj raspored, ciljeve, mjereno vrijeme, druge projekte ni ostatak aplikacije.')),
      z && h('div',{className:'card',style:'gap:0'}, ...z.ljudi.map(x=>red(x.id===ZAJ.ja()?x.name+' (ti)':x.name,x.id===ZAJ.ja()?'vlasnik':'', x.id!==ZAJ.ja() && btn('Ukloni',arm(async()=>{ try { await ZAJ.zovi('/izbaci',{project:pid,who:x.id}); await ZAJ.sync(); opet() } catch(e){ toast(errZ(e)) } })))), ...z.cekaju.map(x=>red(x.name,'čeka odgovor', gumbS('Poništi',async()=>{ await ZAJ.zovi('/izbaci',{project:pid,who:x.id}); await ZAJ.sync(); opet() })))),
      slob.length>0 && h('div',{className:'card',style:'gap:0'}, ...slob.map(f=>red(f.name,'', gumbS('Pozovi',async()=>{ if (!(settings.name||'').trim()) return trebaIme(()=>open('dijeli',pid)); if (!ZAJ.je(pid)) await ZAJ.podijeli(pid); await ZAJ.zovi('/pozovi',{project:pid,who:f.id,title:items[pid].title}); await ZAJ.sync(); opet() },'p')))),
      !fr.length && h('p',{textContent:'Još nemaš nijednog prijatelja u aplikaciji.'}), h('div',{className:'row'}, btn('Pozovi prijatelja',()=>open('pozovi'),fr.length?'':'p'), btn('Upiši kod',()=>open('zkod'))),
      z && btn('Prestani dijeliti',arm(async()=>{ try { await ZAJ.prestani(pid); $('dlg').close(); toast('Projekt je opet samo tvoj.') } catch(e){ toast(errZ(e)) } })), z && z.ljudi.length>1 && mute('Ako prestaneš dijeliti, ostali ga više ne vide, a sve ostaje kod tebe.')) }
  else sheet('Zajednički projekt', h('div',{className:'card',style:'gap:0'}, ...z.ljudi.map(x=>red(x.id===ZAJ.ja()?x.name+' (ti)':x.name,''))), mute('Svi na projektu vide i mijenjaju njegove zadatke, bilješke i komentare. Tvoj raspored, ciljeve i mjereno vrijeme ne vide.'),
    btn('Izađi iz projekta',arm(async()=>{ try { ZAJ.izlazim(pid); await ZAJ.zovi('/izbaci',{project:pid,who:ZAJ.ja()}); await ZAJ.sync(); $('dlg').close(); V.wp = null; render(); toast('Više nisi na ovom projektu.') } catch(e){ toast(errZ(e)) } })));
}
const ljudiGumb = p => { const z = ZAJ.p(p.id); if (!z) return window.racun && btn('Podijeli',()=>open('dijeli',p.id)); return h('button',{type:'button',className:'ljudi',ariaLabel:'Ljudi na projektu: '+z.ljudi.map(x=>x.name).join(', '),onclick:()=>open('dijeli',p.id)}, ...z.ljudi.slice(0,4).map(x=>av(x.name)), z.ljudi.length>4 && h('span',{textContent:'+'+(z.ljudi.length-4)}), z.ljudi.length===1 && h('span',{textContent:z.cekaju?.length?'čeka odgovor':'samo ti'})) };
/* tko radi zadatak */
const bWho = (t,dug) => { if (!ZAJ.je(t.project)) return null; const n = t.who && ZAJ.ime(t.project,t.who); return h('button',{type:'button',className:'cell kto',ariaLabel:'Tko radi: '+t.title+', '+(n||'nitko'),onclick:e=>{ e.stopPropagation(); open('wwho',t.id) }}, n ? av(n==='Ti'?settings.name:n) : ico('osoba'), (dug || !n && innerWidth<1100) && (n||(dug?'Nitko':'Tko radi'))) };
const whoForm = id => { const t = items[id], z = t && ZAJ.p(t.project); if (!z) return $('dlg').close(); const red = (who,n,a) => h('button',{type:'button',className:'srow',onclick:()=>{ $('dlg').close(); save({...items[id],who}) }}, h('span',{className:'row nw'}, a, n), (t.who||'')===who && ico('ok')); sheet('Tko radi?', mute(t.title), red('','Nitko određen',ico('osoba')), ...z.ljudi.map(x=>red(x.id,x.id===ZAJ.ja()?x.name+' (ti)':x.name,av(x.name)))) };

/* link s pozivom: pričeka prijavu i kraj upoznavanja */
{ const m = location.hash.match(/^#prijatelj=([A-Za-z0-9-]{10,14})$/); if (m){ let mir = 0; const c = setInterval(()=>{ if (!ready || !ZAJ.ja() || isNewbie() || V.vodic || $('dlg').open || document.hidden) return void(mir = 0); if (++mir<3) return; clearInterval(c); history.replaceState(null,'',location.pathname+location.search); open('zkod',m[1]) },700) } }
