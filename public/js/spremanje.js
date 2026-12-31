/* Lokalna verzija: podaci se spremaju samo u ovaj preglednik. */
{
  const KEY = 'moj-dan'; let docs = {}, cb = null;
  const load = () => { try { docs = JSON.parse(localStorage.getItem(KEY)) || {} } catch(e){ docs = {} } };
  const emit = () => cb && cb({docs:Object.entries(docs).map(([id,v])=>({id,data:()=>JSON.parse(JSON.stringify(v))})),metadata:{}});
  const put = () => localStorage.setItem(KEY,JSON.stringify(docs));
  try { navigator.storage?.persist?.() } catch(e){}
  load(); addEventListener('storage',e=>{ if (e.key===KEY){ load(); emit() } });
  const col = {onSnapshot:f=>{ cb = f; emit() }, doc:id=>({set:async v=>{ load(); docs[id] = v; put() }, delete:async()=>{ load(); delete docs[id]; put() }})};
  window.claude = {use:async n=>n==='db'?{collection:()=>col}:n==='user'?{id:async()=>'lokalno'}:null};
  window.mojDanLokalno = (h,btn,sec,mute,toast,first) => {
    const file = h('input',{id:'kopija',type:'file',accept:'.json,application/json',hidden:true,style:'display:none',onchange:async()=>{
      try { const d = JSON.parse(await file.files[0].text()); if (!d || typeof d.settings!=='object') throw 0; docs = d; put(); location.reload() } catch(e){ toast('Ovo nije kopija iz aplikacije Moj dan.') } }});
    if (first) return sec('Već koristiš Moj dan?', mute('Učitaj kopiju iz druge verzije i preskoči upoznavanje.'), h('div',{}, btn('Učitaj kopiju',()=>file.click()), file));
    return sec('Kopija podataka', mute('Podaci su samo u ovom pregledniku. Povremeno spremi kopiju. Učitavanje kopije zamjenjuje sve što je sad upisano.'),
      h('div',{className:'row'}, btn('Spremi kopiju',()=>{ load(); const a = h('a',{href:URL.createObjectURL(new Blob([JSON.stringify(docs)],{type:'application/json'})),download:'Moj dan kopija.json'}); document.body.append(a); a.click(); a.remove() }), btn('Učitaj kopiju',()=>file.click()), file));
  };
}
/* Google Drive bez Claudea. Client ID nije tajna; Client secret se ovdje nikad ne upisuje. */
{
  const GOOGLE_CLIENT_ID = window.MOJ_DAN?.googleClientId || '';
  const SCOPE = 'https://www.googleapis.com/auth/drive.metadata.readonly', API = 'https://www.googleapis.com/drive/v3/';
  const get = k => { try { return localStorage.getItem(k) } catch(e){ return null } }, set = (k,v) => { try { v==null ? localStorage.removeItem(k) : localStorage.setItem(k,v) } catch(e){} };
  let token = null, until = 0, gsi = null;
  const id = () => GOOGLE_CLIENT_ID || get('moj-dan-google-id') || '';
  const script = () => gsi ||= new Promise((ok,no)=>{ const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = ok; s.onerror = () => { gsi = null; no(new Error('Google se ne učitava. Provjeri internet.')) }; document.head.append(s) });
  const call = async (path,params) => {
    const r = await fetch(API+path+'?'+new URLSearchParams(params),{headers:{Authorization:'Bearer '+token}});
    if (r.status===401){ token = null; throw new Error('prijava je istekla, poveži se ponovno') }
    if (!r.ok){ const e = await r.json().catch(()=>null); throw new Error(e?.error?.message || 'Google je vratio grešku '+r.status) }
    return r.json();
  };
  const all = async q => { let out = [], pageToken; do { const p = await call('files',{q,pageSize:1000,fields:'nextPageToken,files(id,name,mimeType,parents,webViewLink)',...(pageToken?{pageToken}:{})}); out.push(...p.files); pageToken = p.nextPageToken } while (pageToken); return out };
  const FT = 'application/vnd.google-apps.folder', map = f => ({id:f.id,title:f.name,parentId:f.parents?.[0],viewUrl:f.webViewLink});
  window.mojDrive = {
    web:/^https?:$/.test(location.protocol), origin:location.origin, fixed:!!GOOGLE_CLIENT_ID, id, setId:v=>set('moj-dan-google-id',v||null), account:()=>get('moj-dan-google-racun'),
    on:()=>!!token && Date.now()<until, prepare:()=>{ if (id() && window.mojDrive.web) script().catch(()=>{}) },
    connect:async()=>{ await script(); return new Promise((ok,no)=>{ google.accounts.oauth2.initTokenClient({client_id:id(),scope:SCOPE,prompt:'select_account',
      callback:async r=>{ if (r.error || !google.accounts.oauth2.hasGrantedAllScopes(r,SCOPE)) return no(new Error('Pristup Driveu nije dopušten.')); token = r.access_token; until = Date.now()+(r.expires_in-60)*1000; try { const a = await call('about',{fields:'user(emailAddress)'}); set('moj-dan-google-racun',a.user.emailAddress) } catch(e){} ok() },
      error_callback:e=>no(new Error(e?.type==='popup_failed_to_open'?'Browser je blokirao Googleov prozor. Dopusti skočne prozore.':'Prijava je prekinuta.'))}).requestAccessToken() }) },
    disconnect:()=>new Promise(ok=>{ const t = token; token = null; set('moj-dan-google-racun',null); set('moj-dan-drive',null); t && window.google ? google.accounts.oauth2.revoke(t,()=>ok()) : ok() }),
    cache:v=>{ if (v!==undefined) return set('moj-dan-drive',JSON.stringify(v)); try { return JSON.parse(get('moj-dan-drive')) } catch(e){ return null } },
    list:async name=>{
      const roots = (await all(`name = '${name}' and mimeType = '${FT}' and trashed = false`)).map(map), fs = [], vs = [], seen = new Set(roots.map(r=>r.id)); let level = [...seen];
      while (level.length){ const next = []; for (let i=0;i<level.length;i+=30) for (const f of await all('('+level.slice(i,i+30).map(x=>`'${x}' in parents`).join(' or ')+`) and trashed = false and (mimeType = '${FT}' or mimeType contains 'video/')`)){ if (f.mimeType===FT){ if (!seen.has(f.id)){ seen.add(f.id); next.push(f.id); fs.push(map(f)) } } else vs.push(map(f)) } level = next }
      return {roots,fs,vs};
    }
  };
}
