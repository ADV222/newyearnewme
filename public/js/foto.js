/* ---- fotografije iz dnevnika ----
   Slika se na uređaju smanji i očisti od skrivenih podataka (npr. gdje je snimljena), spremi u preglednik i pošalje na račun. Bez interneta pričeka. */
const FOTO = (() => {
  const url = {}, tr = (m,f) => otvori().then(d=>new Promise((ok,ne)=>{ const t = d.transaction('f',m), r = f(t.objectStore('f')); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => ne(t.error) })); let db = null, radi = false, ceka = 0;
  const otvori = () => db ||= new Promise((ok,ne)=>{ const r = indexedDB.open('moj-dan-foto',1); r.onupgradeneeded = () => r.result.createObjectStore('f',{keyPath:'id'}); r.onsuccess = () => ok(r.result); r.onerror = () => { db = null; ne(r.error) } });
  const sve = () => tr('readonly',s=>s.getAll()).catch(()=>[]), ja = () => window.racun?.user()?.id || '';
  const slika = f => createImageBitmap(f,{imageOrientation:'from-image'}).catch(()=>new Promise((ok,ne)=>{ const i = new Image(), u = URL.createObjectURL(f); i.onload = () => { URL.revokeObjectURL(u); ok(i) }; i.onerror = () => { URL.revokeObjectURL(u); ne(Error('slika')) }; i.src = u }));
  async function smanji(f){ const i = await slika(f), w = i.width||i.naturalWidth, v = i.height||i.naturalHeight; let naj = 1600, q = .8;
    for (let n=0;n<6;n++){ const k = Math.min(1,naj/Math.max(w,v)), c = h('canvas',{width:Math.max(1,Math.round(w*k)),height:Math.max(1,Math.round(v*k))}), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(i,0,0,c.width,c.height); const b = await new Promise(ok=>c.toBlob(ok,'image/jpeg',q)); if (b && b.size<=5e5) return b; n%2 ? naj *= .8 : q -= .12 } throw Error('velika') }
  /* šalje što čeka; brisanja isto pričekaju mrežu */
  async function posalji(){ if (radi || !ja()) return; radi = true; try { const l = (await sve()).filter(x=>x.ja===ja() && (x.novo||x.brisi)); ceka = l.length; for (const x of l){ const r = await fetch('/api/foto/'+x.id,x.brisi?{method:'DELETE',credentials:'same-origin'}:{method:'PUT',credentials:'same-origin',headers:{'content-type':'image/jpeg'},body:x.b}); if (r.ok){ const sad = await tr('readonly',s=>s.get(x.id)); if (x.brisi) await tr('readwrite',s=>s.delete(x.id)); else if (!sad?.brisi) await tr('readwrite',s=>s.put({...x,novo:false})); ceka-- } else if (r.status===413){ toast('Prostor za fotografije je pun. Nova slika ostaje samo na ovom uređaju.'); await tr('readwrite',s=>s.put({...x,novo:false,samo:true})); ceka-- } else break } } catch(e){} finally { radi = false } }
  addEventListener('online',()=>setTimeout(posalji,500)); setInterval(()=>{ if (!document.hidden) posalji() },60000); setTimeout(posalji,4000);
  return {
    dodaj:async f=>{ const b = await smanji(f), id = 'f'+Date.now().toString(36)+Math.random().toString(36).slice(2,10); await tr('readwrite',s=>s.put({id,b,ja:ja(),novo:true})); url[id] = URL.createObjectURL(b); ceka++; posalji(); return id },
    url:async id=>{ if (url[id]) return url[id]; let x = await tr('readonly',s=>s.get(id)).catch(()=>null), b = x && !x.brisi && x.ja===ja() && x.b; if (!b){ const r = await fetch('/api/foto/'+id,{credentials:'same-origin'}); if (!r.ok) throw Error('nema'); b = await r.blob(); tr('readwrite',s=>s.put({id,b,ja:ja(),novo:false})).catch(()=>{}) } return url[id] = URL.createObjectURL(b) },
    brisi:async id=>{ if (url[id]){ URL.revokeObjectURL(url[id]); delete url[id] } await tr('readwrite',s=>s.put({id,ja:ja(),brisi:true})).catch(()=>{}); posalji() },
    ceka:()=>ceka, posalji, ocisti:async()=>{ for (const k in url){ URL.revokeObjectURL(url[k]); delete url[k] } try { (await otvori()).close() } catch(e){} db = null; indexedDB.deleteDatabase('moj-dan-foto') }
  };
})();
