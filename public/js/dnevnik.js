/* ---- osobni kutak: dnevnik i učenje ---- */
/* ocjena 1–5; u podacima je zapisana kao 2–10, pa stare ocjene od 1 do 10 i dalje vrijede */
const OCJ = ['','Jako loš','Loš','Onako','Dobar','Odličan'], oc5 = z => z?.ocj ? Math.ceil(z.ocj/2) : 0;
/* krug osjećaja: u sredini šest osnovnih, oko svakog šest preciznijih */
const KRUG = [['Radost','Ponos','Zahvalnost','Uzbuđenje','Nada','Ljubav','Zabava'],['Mir','Opuštenost','Sigurnost','Zadovoljstvo','Olakšanje','Bliskost','Sabranost'],['Umor','Iscrpljenost','Dosada','Bezvoljnost','Pospanost','Praznina','Rastresenost'],['Tuga','Usamljenost','Razočaranje','Žaljenje','Nostalgija','Povrijeđenost','Krivnja'],['Strah','Briga','Stres','Nesigurnost','Nervoza','Preplavljenost','Sram'],['Ljutnja','Frustracija','Ljubomora','Nepravda','Ogorčenost','Nestrpljivost','Zavist']];
const PITANJA = [['naj','Najbolji dio dana'],['hvala','Na čemu si zahvalan'],['sutra','Što bi sutra drugačije']];
/* zapis koji se upravo piše: sprema se i prije svakog prelaska na drugi zaslon */
let dnCeka = null; const dnSpremi = () => { const f = dnCeka; dnCeka = null; f?.() };
addEventListener('pagehide',()=>dnSpremi()); document.addEventListener('visibilitychange',()=>{ if (document.hidden) dnSpremi() });
const dnId = k => 'dn-'+k, dnev = k => items[dnId(k)], dnevnici = () => kind('dnevnik').sort((a,b)=>a.date<b.date?1:-1);
const dnPrazan = z => !z || !(z.ocj || z.tekst || z.rasp?.length || z.foto?.length || PITANJA.some(([p])=>z[p]));
function renderEd(root){
  if (V.topic || V.lesson) V.ko = 'uci'; V.ko ||= 'dnevnik';
  if (!V.topic && !V.lesson) root.append(naslov('Osobni kutak'), seg([['dnevnik','Dnevnik'],['uci','Učenje']],V.ko,k=>{ dnSpremi(); V.ko = k; render() }));
  V.ko==='uci' ? renderUci(root) : renderDnevnik(root);
}
function renderDnevnik(root){
  const t = today(); if (!V.dn || V.dn>t) V.dn = t; const sir = innerWidth>=1000, svi = dnevnici().filter(z=>!dnPrazan(z));
  const idi = d => { dnSpremi(); V.dn = d; V.dnO = true; render(); scrollTo(0,0) };
  const popis = l => sec('Zapisi', l.length ? h('div',{className:'card',style:'gap:0'}, ...l.slice(0,V.dnSvi?400:12).map(z=>zapisRed(z,()=>idi(z.date)))) : mute('Ovdje će se skupljati tvoji dani.'), l.length>12 && !V.dnSvi && h('div',{}, btn('Prikaži sve',()=>{ V.dnSvi = true; render() })));
  if (!V.dnO){
    const novi = h('div',{className:'dnn'}, btn(dnPrazan(dnev(t))?'Novi unos':'Nastavi današnji unos',()=>idi(t),'p'));
    return root.append(h('div',{className:'dnv'}, ...(sir ? [h('div',{className:'col'}, novi, popis(svi)), h('div',{className:'col'}, trideset(null,idi), teskiDani()||'')] : [novi, teskiDani()||'', trideset(null,idi), popis(svi)])));
  }
  const k = V.dn, o = Math.round((D(k)-D(t))/864e5);
  const glava = h('div',{className:'dng'}, h('div',{className:'sp'}, btn('Natrag',()=>{ dnSpremi(); V.dnO = false; render(); scrollTo(0,0) }), h('div',{className:'row nw'}, ibtn('l','Prethodni dan',()=>idi(addDays(k,-1))), k<t && ibtn('r','Sljedeći dan',()=>idi(addDays(k,1))))), h('div',{}, h('h2',{textContent:o>-2?dayName(k,o):DAYL[D(k).getDay()]}), mute((o>-2?DAYL[D(k).getDay()]+', ':'')+long(k))));
  root.append(h('div',{className:'dnv'}, h('div',{className:'col'}, glava, pisanje(k)), sir && h('div',{className:'col'}, trideset(k,idi), popis(svi.filter(z=>z.date!==k)))));
}
const graf = () => { const g = document.querySelector('.tri0'); if (g && V.tab==='ed') g.replaceWith(trideset(V.dnO?V.dn:null,d=>{ dnSpremi(); V.dn = d; V.dnO = true; render() })) };
/* zadnjih 30 dana: visina stupca je ocjena dana */
function trideset(k,idi){ const t = today(), d = Array.from({length:30},(_,i)=>addDays(t,i-29)), oc = d.map(x=>oc5(dnev(x))).filter(Boolean);
  return h('div',{className:'card tri0'}, h('div',{className:'sp'}, h('b',{textContent:'Zadnjih 30 dana'}), oc.length>0 && h('span',{className:'mute',textContent:'prosjek '+kgT(Math.round(oc.reduce((a,b)=>a+b,0)/oc.length*10)/10)})), h('div',{className:'tri30'}, ...d.map(x=>{ const z = dnev(x), b = h('button',{type:'button',ariaLabel:long(x)+(z?.ocj?', ocjena '+oc5(z):', bez ocjene'),title:short(x)+(z?.ocj?': '+oc5(z)+'/5':''),onclick:()=>idi(x)}, h('i',{style:`height:${z?.ocj?oc5(z)*20:6}%;opacity:${z?.ocj?.4+oc5(z)*.12:dnPrazan(z)?.18:.45}`})); if (x===k) b.className = 'na'; return b })), h('div',{className:'sp mute'}, h('span',{textContent:short(d[0])}), h('span',{textContent:'danas'}))) }
/* nekoliko teških dana zaredom: kratka, obična poruka */
function teskiDani(){ const t = today(), l = [0,1,2,3,4].map(n=>dnev(addDays(t,-n))?.ocj).filter(Boolean); return l.length>=3 && l.filter(x=>x<=4).length>=3 && h('div',{className:'card'}, h('p',{textContent:'Zadnjih dana ti nije lako. Javi se nekome bliskom, a ako potraje, razgovor s liječnikom ili psihologom može stvarno pomoći.'})) }
const zapisRed = (z,fn) => { const s = h('span',{className:'dslk'}); if (z.foto?.length) FOTO.url(z.foto[0]).then(u=>{ s.style.backgroundImage = `url(${u})` }).catch(()=>{}); else s.textContent = oc5(z)||'–'; const tx = z.tekst || PITANJA.map(([p])=>z[p]).find(Boolean) || (z.rasp||[]).join(', ');
  return h('div',{className:'it tap',onclick:fn}, s, h('div',{className:'grow'}, h('b',{textContent:(z.date===today()?'Danas':DAYL[D(z.date).getDay()])+', '+long(z.date)}), h('div',{className:'mute dva',textContent:[z.ocj&&oc5(z)+'/5',tx].filter(Boolean).join(' · ')})), ibtn('r','Otvori '+long(z.date),()=>{})) };
/* što se taj dan dogodilo, pokupljeno iz ostatka aplikacije */
function tajDan(k){ const l = dayItems(k), ok = l.filter(i=>i.done), tr = real().filter(x=>x.date===k), sp = slept(k); return [ok.length&&'Obavljeno: '+ok.map(i=>i.it.title).slice(0,5).join(', ')+(ok.length>5?` i još ${ok.length-5}`:''), tr.length&&'Trening: '+tr.map(x=>x.title+', '+mins(x.dur)).join('; '), sp!=null&&'Spavanje: '+mins(sp)].filter(Boolean) }
/* pisanje: sprema se samo dok pišeš */
function pisanje(k){
  const z = JSON.parse(JSON.stringify(dnev(k)||{id:dnId(k),kind:'dnevnik',date:k,ocj:null,rasp:[],tekst:'',foto:[]})); z.rasp ||= []; z.foto ||= []; let tm = 0; delete z.demo;
  const st = h('span',{className:'mute',role:'status'}), box = h('div',{className:'card dnp',id:'dnpis'}), pisi = () => { clearTimeout(tm); tm = 0; dnCeka = null; if (dnPrazan(z)){ if (items[z.id]) remove(z.id,true); st.textContent = ''; graf(); return } save({...z,upd:Date.now()},true); st.textContent = 'Spremljeno'; graf() }, spremi = odmah => { if (odmah) return pisi(); clearTimeout(tm); st.textContent = ''; dnCeka = pisi; tm = setTimeout(pisi,700) };
  const oc = h('b'), red = h('div',{className:'tez',role:'group',ariaLabel:'Ocijeni dan od 1 do 5'}), crtajO = () => { oc.textContent = z.ocj ? OCJ[oc5(z)] : ''; [...red.children].forEach((x,i)=>{ x.setAttribute('aria-pressed',i+1===oc5(z)); x.classList.toggle('do',i+1<oc5(z)) }) };
  red.append(...Array.from({length:5},(_,i)=>h('button',{type:'button',textContent:i+1,ariaLabel:`${i+1}, ${OCJ[i+1]}`,onclick:()=>{ z.ocj = oc5(z)===i+1?null:(i+1)*2; crtajO(); spremi(true) }}))); crtajO();
  const rs = h('div',{className:'osj'}), zavrsi = () => { pisi(); osjKrug(z.rasp,l=>{ z.rasp = l; pisi(); zatvori() }) }, zatvori = () => { pisi(); V.dnO = false; render(); scrollTo(0,0); if (!dnPrazan(z)) toast('Zapis je spremljen.') };
  const odbaci = () => { clearTimeout(tm); dnCeka = null; V.dnO = false; const ima = !!items[z.id]; for (const id of z.foto) FOTO.brisi(id); if (ima) remove(z.id,true); render(); scrollTo(0,0); if (ima) toast('Zapis je odbačen.') }, sig = arm(odbaci);
  const crtajR = () => rs.replaceChildren(...(z.rasp.length ? [h('div',{className:'osjl'}, ...z.rasp.map(r=>h('span',{textContent:r}))), btn('Promijeni osjećaje',zavrsi)] : []), h('div',{className:'row nw zo'}, z.rasp.length ? btn('Gotovo',zatvori,'p') : btn('Završi zapis',zavrsi,'p'), btn('Odbaci zapis',e=>dnPrazan(z)?odbaci():sig(e)))); crtajR();
  const polje = (p,ph,cls) => { const e = h('textarea',{className:cls,rows:1,maxLength:20000,value:z[p]||'',placeholder:ph,ariaLabel:ph,oninput:()=>{ z[p] = e.value; vis(e); spremi() },onblur:()=>{ if (tm) spremi(true) }}), vis = x => { x.style.height = 'auto'; x.style.height = Math.max(cls==='dug'?150:50,x.scrollHeight+2)+'px' }; requestAnimationFrame(()=>vis(e)); return e };
  const fr = h('div',{className:'fot'}), ul = h('input',{type:'file',accept:'image/*',multiple:true,style:'display:none',onchange:async()=>{ const l = [...ul.files].slice(0,Math.max(0,12-z.foto.length)); ul.value = ''; if (!l.length) return toast('Na dan stane najviše 12 fotografija.'); dod.disabled = true; let lose = 0; for (const f of l) try { z.foto.push(await FOTO.dodaj(f)); crtajF(); spremi(true) } catch(e){ lose++ } dod.disabled = false; if (!box.isConnected && V.tab==='ed') render(); if (lose) toast(lose===1?'Jednu sliku ne mogu otvoriti. Probaj s JPG ili PNG slikom.':'Neke slike ne mogu otvoriti. Probaj s JPG ili PNG slikama.') }});
  const dod = h('button',{type:'button',className:'fdod',ariaLabel:'Dodaj fotografije',onclick:()=>ul.click()}, svg('plus'), h('span',{textContent:'Fotografija'}));
  const crtajF = () => fr.replaceChildren(...z.foto.map((id,i)=>{ const b = h('button',{type:'button',className:'fsl',ariaLabel:`Fotografija ${i+1}, otvori`,onclick:()=>velika(id,()=>{ z.foto = z.foto.filter(x=>x!==id); FOTO.brisi(id); crtajF(); spremi(true) })}); FOTO.url(id).then(u=>{ b.style.backgroundImage = `url(${u})` }).catch(()=>{ b.textContent = 'Nema veze' }); return b }), z.foto.length<12 && dod, ul); crtajF();
  const fakti = tajDan(k);
  box.append(...[h('div',{className:'sp'}, h('span',{className:'lab',textContent:k===today()?'Kako ti je prošao dan?':'Kakav je bio dan?'}), oc), red, polje('tekst','Piši što god želiš','dug'), fr,
    h('details',{className:'dpit',open:PITANJA.some(([p])=>z[p])}, h('summary',{textContent:'Ne znaš odakle početi?'}), h('div',{style:'display:grid;gap:10px;margin-top:12px'}, ...PITANJA.map(([p,n])=>h('label',{},n,polje(p,'','kra'))))),
    fakti.length>0 && h('div',{className:'dot2'}, ...fakti.map(x=>h('p',{textContent:x}))), rs, st].filter(Boolean));
  return box;
}
function velika(id,brisi){ const i = h('img',{alt:'Fotografija iz dnevnika',className:'fvel'}); FOTO.url(id).then(u=>{ i.src = u }); $('dlg').replaceChildren(h('div',{className:'pick'}, i, h('div',{className:'row nw'}, btn('Zatvori',()=>$('dlg').close(),'p'), btn('Obriši fotografiju',arm(()=>{ $('dlg').close(); brisi() }))))); if (!$('dlg').open) $('dlg').showModal() }
/* krug se otvori kad završiš pisanje; može se odabrati više osjećaja ili nijedan */
function osjKrug(vec,gotovo){
  const na = new Set(vec), T = (r,a) => [180+r*Math.cos(a),180+r*Math.sin(a)].map(n=>n.toFixed(1)).join(' '), isj = (r1,r2,a,b) => `M${T(r1,a)}L${T(r2,a)}A${r2} ${r2} 0 0 1 ${T(r2,b)}L${T(r1,b)}A${r1} ${r1} 0 0 0 ${T(r1,a)}Z`, K = Math.PI/3;
  const dio = (ime,r1,r2,a,b,boja,cls) => { const m = (a+b)/2, lijevo = Math.cos(m)<-.001, st = m*180/Math.PI+(lijevo?180:0), [x,y] = T((r1+r2)/2,m).split(' '); return `<g role="button" tabindex="0" data-o="${ime}" class="${cls}" aria-label="${ime}"><path d="${isj(r1,r2,a,b)}" fill="${boja}"/><text x="${x}" y="${y}" dy=".35em" ${cls==='van'?`transform="rotate(${st.toFixed(1)} ${x} ${y})"`:''}>${ime}</text></g>` };
  const s = h('div',{className:'okr'}); s.innerHTML = '<svg viewBox="0 0 360 360" role="group" aria-label="Krug osjećaja">'+KRUG.map(([o,...l],i)=>{ const a = -Math.PI/2+(i-.5)*K, t = [212,217,222][i%3], j = i%2?30:37; return l.map((x,n)=>dio(x,92,178,a+n*K/6,a+(n+1)*K/6,`hsl(${t} 46% ${j-10+(n%2)*3}%)`,'van')).join('')+dio(o,30,90,a,a+K,`hsl(${t} 52% ${j+5}%)`,'jez') }).join('')+'<text class="bro" x="180" y="180" dy=".35em"></text></svg>';
  const popis = h('div',{className:'osjl'}), crtaj = () => { s.querySelectorAll('g').forEach(g=>g.setAttribute('aria-pressed',na.has(g.dataset.o))); s.querySelector('.bro').textContent = na.size||''; popis.replaceChildren(...(na.size?[...na].map(o=>h('button',{type:'button',textContent:o,ariaLabel:'Makni: '+o,onclick:()=>{ na.delete(o); crtaj() }})):[mute('Može više njih, a može i nijedan.')])) };
  const bira = e => { const g = e.target.closest?.('g[data-o]'); if (!g) return; const o = g.dataset.o; na.has(o) ? na.delete(o) : na.add(o); crtaj() };
  s.onclick = bira; s.onkeydown = e => { if (e.key==='Enter' || e.key===' '){ e.preventDefault(); bira(e) } }; crtaj();
  $('dlg').replaceChildren(h('div',{className:'pick krp'}, h('div',{className:'kr1'}, h('h2',{textContent:'Kako se osjećaš?'}), mute('Dodirni riječ koja ti najviše odgovara.')), s, popis, h('div',{className:'row nw kr2'}, btn('Gotovo',()=>{ $('dlg').close(); gotovo([...na]) },'p'), btn('Odustani',()=>$('dlg').close()))));
  if (!$('dlg').open) $('dlg').showModal();
}
