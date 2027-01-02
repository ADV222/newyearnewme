/* Spremanje: sve se odmah zapiše u preglednik, a zatim pošalje u bazu na računu. Radi i bez interneta, promjene pričekaju. */
{
  const ANON = 'moj-dan', ACC = 'moj-dan-racun', enc = new TextEncoder();
  const read = k => { try { return JSON.parse(localStorage.getItem(k)) } catch(e){ return null } }, write = (k,v) => localStorage.setItem(k,JSON.stringify(v)), drop = k => { try { localStorage.removeItem(k) } catch(e){} };
  let acc = read(ACC), cb = null, timer = null, busy = false, again = false, listeners = [];
  const key = () => 'moj-dan:'+acc.id, box = () => { const b = read(key()); return b && b.docs ? b : {docs:{},rev:0,out:{},n:0} };
  const emit = () => { if (!cb) return; const d = box().docs; cb({docs:Object.entries(d).map(([id,v])=>({id,data:()=>JSON.parse(JSON.stringify(v))})),metadata:{}}) };
  const state = {text:'',ok:true}, say = (text,ok=true) => { state.text = text; state.ok = ok; listeners.forEach(f=>f(state)) };
  const change = (id,v) => { const b = box(); if (v===null) delete b.docs[id]; else b.docs[id] = v; b.out[id] = b.n = (b.n||0)+1; write(key(),b); plan() };
  const plan = (ms=900) => { clearTimeout(timer); timer = setTimeout(sync,ms) };
  const api = async (path,body) => { const r = await fetch('/api/'+path,{method:body?'POST':'GET',credentials:'same-origin',headers:body?{'content-type':'application/json'}:{},body:body?JSON.stringify(body):undefined}), j = await r.json().catch(()=>({})); if (!r.ok) throw Object.assign(new Error(j.error||'server'),{status:r.status,code:j.error||'server'}); return j };
  async function sync(){
    if (!acc || acc.expired) return false; if (busy){ again = true; return false } busy = true; clearTimeout(timer);
    try {
      let more = true, touched = false;
      while (more){
        const b = box(), sent = {}, changes = []; let size = 0;
        for (const id of Object.keys(b.out)){ const data = id in b.docs ? JSON.stringify(b.docs[id]) : null; size += data ? data.length : 0; if (changes.length && (changes.length>=200 || size>9e5)) break; sent[id] = b.out[id]; changes.push({id,data}) }
        if (changes.length) say('Spremam…');
        const r = await api('sync',{user:acc.id,since:b.rev,changes}), c = box();
        for (const id in sent) if (c.out[id]===sent[id]) delete c.out[id];
        for (const d of r.docs){ if (d.id in c.out) continue; const old = d.id in c.docs ? JSON.stringify(c.docs[d.id]) : null; if (old===d.data) continue; touched = true; if (d.data===null) delete c.docs[d.id]; else c.docs[d.id] = JSON.parse(d.data) }
        c.rev = r.rev; write(key(),c); more = r.more || Object.keys(c.out).length>0;
      }
      if (touched) emit(); const n = new Date(); say(`Sve je spremljeno online, ${String(n.getHours()).padStart(2,'0')}:${String(n.getMinutes()).padStart(2,'0')}`); return true;
    } catch(e){
      if (e.status===401 || e.status===409){ acc.expired = true; write(ACC,acc); say('Prijava je istekla. Osvježi stranicu i prijavi se ponovno.',false) }
      else { const n = Object.keys(box().out).length; say(e.code==='full'?'Prostor na računu je pun, nove promjene ostaju samo ovdje.':e.status?'Online spremanje trenutno ne radi. Pokušavam ponovno.':n?`Nema interneta. Promjena na čekanju: ${n}.`:'Nema interneta. Radiš s podacima na uređaju.',false); plan(30000) }
      return false;
    } finally { busy = false; if (again){ again = false; plan(200) } }
  }
  addEventListener('storage',e=>{ if (acc && e.key===key()) emit(); if (e.key===ACC && !e.newValue) location.reload() });
  addEventListener('online',()=>plan(200)); document.addEventListener('visibilitychange',()=>{ if (acc) document.hidden ? Object.keys(box().out).length && sync() : plan(200) });
  setInterval(()=>{ if (acc && !document.hidden) sync() },60000);
  try { navigator.storage?.persist?.() } catch(e){}

  /* lozinka ne napušta uređaj: šalje se samo ključ izveden iz nje */
  const derive = async (email,pass) => { const salt = await crypto.subtle.digest('SHA-256',enc.encode('moj-dan|v1|'+email.trim().toLowerCase())), k = await crypto.subtle.importKey('raw',enc.encode(pass.normalize('NFKC')),'PBKDF2',false,['deriveBits']), b = await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},k,256); return btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'') };
  const enter = r => { acc = r.user; write(ACC,acc) };
  const anon = () => { const d = read(ANON); return d && Object.keys(d).some(k=>k!=='settings') || d?.settings?.name ? d : null };
  const adopt = (d,replace) => { const b = box(); if (replace) for (const id in b.docs) if (!(id in d)){ delete b.docs[id]; b.out[id] = b.n = (b.n||0)+1 } for (const id in d) if (/^[\w-]{1,100}$/.test(id) && (replace || !(id in b.docs))){ b.docs[id] = d[id]; b.out[id] = b.n = (b.n||0)+1 } write(key(),b) };
  const col = {onSnapshot:f=>{ cb = f; emit() }, doc:id=>({set:async v=>change(id,v), delete:async()=>change(id,null)})};
  window.claude = {use:async n=>n==='db'?{collection:()=>col}:n==='user'?{id:async()=>acc.id}:null};
  window.racun = {
    api, /* tek kad se zapišu promjene koje su već u redu */ osvjezi:()=>setTimeout(emit,0), user:()=>acc, state, on:f=>{ listeners = [f] }, sync, anon, adopt, dropAnon:()=>drop(ANON), empty:()=>!Object.keys(box().docs).length, pending:()=>Object.keys(box().out).length, docs:()=>box().docs,
    register:async(email,pass)=>{ const r = await api('register',{email,key:await derive(email,pass)}); enter(r); return r.code },
    login:async(email,pass)=>{ enter(await api('login',{email,key:await derive(email,pass)})) },
    reset:async(email,code,pass)=>{ const r = await api('reset',{email,code,next:await derive(email,pass)}); enter(r); return r.code },
    password:async(old,pass)=>(await api('password',{key:await derive(acc.email,old),next:await derive(acc.email,pass)})).code,
    recovery:async pass=>(await api('recovery',{key:await derive(acc.email,pass)})).code,
    remove:async pass=>{ await api('delete',{key:await derive(acc.email,pass)}); window.racun.clear() },
    logout:async()=>{ await OBAV.odjavi(); await api('logout',{}).catch(()=>{}); window.racun.clear() },
    clear:()=>{ clearTimeout(timer); FOTO.ocisti(); ZAJ.ocisti(); if (acc) drop(key()); acc = null; for (const k of [ACC,'moj-dan-google-racun','moj-dan-drive']) drop(k) },
    known:async()=>{ if (acc) return !acc.expired; try { enter(await api('me')); return true } catch(e){ return false } }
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
