/* ---- edukacija ---- */
const FOLDER = 'Edukacija_videa';
let mcp = null, drive = {state:'idle',files:[],topics:[]};
async function driveSearch(query){
  let out = [], token;
  for (let n=0;n<10;n++){
    const r = await mcp.callTool('Google Drive','search_files',{query,pageSize:100,excludeContentSnippets:true,...(token?{pageToken:token}:{})});
    let p = r.payload ?? r.content?.find(c=>c.type==='text')?.text; if (typeof p==='string') p = JSON.parse(p);
    out.push(...(p?.files||[])); token = p?.nextPageToken; if (!token) break;
  }
  return out;
}
async function viaClaude(){
  mcp = mcp || await window.claude?.use('mcp'); if (!mcp) throw new Error('ovdje nije dostupan');
  const isF = "mimeType = 'application/vnd.google-apps.folder'", roots = await driveSearch(`title = '${FOLDER}' and ${isF}`); if (!roots.length) return {roots,fs:[],vs:[]};
  const inR = '('+roots.map(f=>`'${f.id}' in ancestors`).join(' or ')+')'; return {roots,fs:await driveSearch(`${inR} and ${isF}`),vs:await driveSearch(`${inR} and mimeType contains 'video/'`)};
}
async function loadDrive(){
  const G = window.mojDrive; if (G && !G.on()){ const c = G.cache(); G.prepare(); drive = c ? {...c,state:'ok'} : {state:'off',files:[],topics:[]}; return render() }
  drive = {...drive,state:'loading'}; render();
  try {
    const {roots,fs,vs} = G ? await G.list(FOLDER) : await viaClaude();
    if (!roots.length) drive = {state:'nofolder',files:[],topics:[]};
    else {
      const by = Object.fromEntries(fs.map(f=>[f.id,f])), rid = new Set(roots.map(r=>r.id)), seen = new Set();
      const topic = id => { let f = by[id], n = 0; while (f && !rid.has(f.parentId) && by[f.parentId] && n++<20) f = by[f.parentId]; return f ? f.title : 'Ostalo' };
      drive = {state:'ok',topics:[...new Set(fs.filter(f=>rid.has(f.parentId)).map(f=>f.title))],files:vs.filter(v=>!seen.has(v.id)&&seen.add(v.id)).map(v=>({id:v.id,title:v.title.replace(/\.[a-z0-9]{2,4}$/i,''),url:v.viewUrl,topic:topic(v.parentId)}))};
      if (G) G.cache({files:drive.files,topics:drive.topics});
    }
  } catch(e){ drive = {state:'error',files:[],topics:[],msg:e.message||'nepoznata greška'} }
  render();
}
const byFolder = f => kind('topic').find(t=>t.folder && t.folder===f)?.title || f;
function lessons(){
  const used = new Set(kind('lesson').map(l=>l.drive).filter(Boolean));
  const own = kind('lesson').map(l=>{ const f = drive.files.find(f=>f.id===l.drive), v = f?.url || l.url; return {id:l.id,own:l,title:l.title,topic:l.topic||'Ostalo',body:l.body,url:v,type:l.body&&(v||l.drive)?'oboje':v||l.drive?'video':'tekst',seen:l.seen} });
  const l = [...own, ...drive.files.filter(f=>!used.has(f.id)).map(f=>({id:f.id,drive:f,title:f.title,topic:byFolder(f.topic),url:f.url,type:'video',seen:items['seen-'+f.id]?.on})), ...kind('video').map(v=>({id:v.id,old:v,title:v.title,topic:'Ostalo',url:v.url,asset:v.asset,type:'video',seen:v.seen}))];
  const pos = x => { const o = settings.order?.[x.topic], i = o ? o.indexOf(x.id) : -1; return i<0 ? 1e6 : i };
  return l.sort((a,b)=>pos(a)-pos(b) || a.title.localeCompare(b.title,'hr',{numeric:true}));
}
const topics = all => [...new Set([...kind('topic').map(t=>t.title),...drive.topics.map(byFolder),...all.map(l=>l.topic)])].sort((a,b)=>(a==='Ostalo')-(b==='Ostalo')||a.localeCompare(b,'hr'));
const setOrder = (t,ids) => save({...settings,order:{...(settings.order||{}),[t]:ids}});
/* preslagivanje: strelice ili povlačenje za ručku */
function sorter(topic, list){
  let ids = list.map(l=>l.id); const box = h('div',{className:'card',style:'gap:0'}), by = Object.fromEntries(list.map(l=>[l.id,l]));
  const move = (id,to) => { const n = ids.filter(x=>x!==id); n.splice(Math.max(0,Math.min(n.length,to)),0,id); ids = n };
  const draw = () => box.replaceChildren(...ids.map((id,i)=>{
    const grip = h('button',{type:'button',className:'i grip',ariaLabel:'Povuci: '+by[id].title}, svg('grip')), row = h('div',{className:'it srt'}, grip, h('span',{className:'num',textContent:i+1+'.'}), h('div',{className:'grow',textContent:by[id].title}));
    row.dataset.id = id;
    for (const [d,n,l] of [[-1,'up','Pomakni gore: '],[1,'down','Pomakni dolje: ']]) row.append(h('button',{type:'button',className:'i',ariaLabel:l+by[id].title,disabled:i+d<0||i+d>=ids.length,onclick:()=>{ move(id,i+d); setOrder(topic,ids) }}, svg(n)));
    grip.onpointerdown = e => { e.preventDefault(); row.classList.add('drag');
      const mv = m => { if (m.pointerId!==e.pointerId) return; for (;;){ const p = row.previousElementSibling, n = row.nextElementSibling, mid = x => { const r = x.getBoundingClientRect(); return r.top+r.height/2 };
        if (p && m.clientY<mid(p)) row.after(p); else if (n && m.clientY>mid(n)) row.before(n); else break } };
      const end = m => { if (m.pointerId!==e.pointerId) return; removeEventListener('pointermove',mv); removeEventListener('pointerup',end); removeEventListener('pointercancel',end); row.classList.remove('drag'); ids = [...box.children].map(x=>x.dataset.id); setOrder(topic,ids) };
      addEventListener('pointermove',mv); addEventListener('pointerup',end); addEventListener('pointercancel',end) };
    return row }));
  draw(); return box;
}
function driveBox(){
  const G = window.mojDrive; if (!G) return null; const acc = G.account(), go = async()=>{ try { await G.connect(); drive.state = 'idle'; await loadDrive() } catch(e){ toast(e.message) } };
  if (!G.web) return h('div',{className:'card'}, h('b',{textContent:'Google Drive'}), mute('Google ne dopušta prijavu iz datoteke otvorene dvoklikom. Kad aplikaciju staviš na web adresu, ovdje će biti gumb za prijavu.'));
  if (!G.id()) return h('div',{className:'card'}, h('b',{textContent:'Google Drive'}), mute('Prije prve prijave treba jednom upisati Googleov Client ID.'), h('div',{}, btn('Postavi Google prijavu',()=>open('gid'),'p')));
  return h('div',{className:'card'}, h('div',{}, h('b',{textContent:'Google Drive'}), mute(acc?(G.on()?'Povezan račun: ':'Zadnji račun: ')+acc:'Prijavi se bilo kojim Google računom.')), h('div',{className:'row'}, G.on() ? btn('Osvježi',loadDrive) : btn(acc?'Poveži ponovno':'Prijavi se Googleom',go,'p'), acc && G.on() && btn('Drugi račun',go), acc && btn('Odjavi',async()=>{ await G.disconnect(); drive = {state:'off',files:[],topics:[]}; render() }), !G.fixed && btn('Postavke',()=>open('gid'))));
}
const gidForm = () => form('Googleov Client ID',[{name:'cid',label:'Client ID',value:window.mojDrive.id(),ph:'…apps.googleusercontent.com'}],v=>{ if (v.cid && !/^[\w-]+\.apps\.googleusercontent\.com$/.test(v.cid)) return 'Client ID završava na .apps.googleusercontent.com'; window.mojDrive.setId(v.cid); window.mojDrive.prepare(); render() },{note:'Adresa ove aplikacije za Googleove postavke: '+window.mojDrive.origin+'. Client secret ne upisuj nigdje.'});
const TYPE = {tekst:'Tekst',video:'Video',oboje:'Video i tekst'};
const mark = l => { const on = l.seen?null:today(); l.own ? save({...l.own,seen:on}) : l.old ? save({...l.old,seen:on}) : on ? save({id:'seen-'+l.id,kind:'seen',on}) : remove('seen-'+l.id) };
function renderEd(root){
  if (drive.state==='idle') setTimeout(()=>{ if (drive.state==='idle') loadDrive() });
  const all = lessons(), ts = topics(all), off = settings.off || [], shown = ts.filter(t=>!off.includes(t));
  const cur = V.lesson && all.find(l=>l.id===V.lesson);
  if (cur){
    root.append(h('div',{className:'row nw'}, ibtn('l','Natrag',()=>{ V.lesson = null; render() }), h('div',{}, h('h2',{textContent:cur.title}), mute(cur.topic+' · '+TYPE[cur.type]))));
    if (cur.asset) root.append(h('video',{controls:true,playsInline:true,preload:'metadata',src:'/_blob/'+encodeURIComponent(cur.asset)}));
    if (cur.url?.startsWith('https://')) root.append(h('div',{className:'card ed'}, h('a',{href:cur.url,target:'_blank',rel:'noopener',textContent:cur.drive||cur.own?.drive?'Gledaj na Driveu':'Otvori video'})));
    if (cur.body) root.append(h('div',{className:'card body-text',textContent:cur.body}));
    root.append(h('div',{className:'row'}, btn(cur.seen?'Vrati kao neprođeno':'Prošao sam',()=>mark(cur),cur.seen?'':'p'), btn('Stavi u raspored',()=>open('item',{kind:'task',cat:'ed',flex:'yes',title:cur.title,dur:45,min:20})),
      cur.own ? btn('Uredi',()=>open('lesson',cur.own)) : cur.drive ? btn('Dodaj tekst',()=>open('lesson',{drive:cur.id,title:cur.title,topic:cur.topic})) : btn('Obriši',arm(async()=>{ try { if (cur.asset&&assets) await assets.delete(cur.asset) } catch(e){} V.lesson = null; remove(cur.id) }))));
    return;
  }
  root.append(h('h1',{textContent:'Edukacija'}));
  const dbx = !V.topic && driveBox(); if (dbx) root.append(dbx);
  const note = {loading:'Čitam videa s Drivea…',nofolder:`Na Driveu nema mape ${FOLDER}. Napravi je, a unutra podmapu za svaku temu.`,error:'Drive se nije učitao: '+drive.msg}[drive.state];
  if (V.topic && ts.includes(V.topic)){
    const every = all.filter(x=>x.topic===V.topic), l = every.filter(x=>V.filter==='sve'||x.type===V.filter), mine = kind('topic').find(t=>t.title===V.topic), next = every.find(x=>!x.seen);
    root.append(h('div',{className:'row nw'}, ibtn('l','Sve teme',()=>{ V.topic = null; V.sort = false; render() }), h('h2',{textContent:V.topic})));
    if (V.sort) return void root.append(mute('Povuci za ručku ili koristi strelice. Redoslijed se odmah sprema.'), sorter(V.topic,every), h('div',{className:'row'}, btn('Gotovo',()=>{ V.sort = false; render() },'p'), settings.order?.[V.topic] && btn('Vrati po nazivu',()=>{ const o = {...settings.order}; delete o[V.topic]; save({...settings,order:o}) })));
    root.append(seg([['sve','Sve'],['tekst','Tekst'],['video','Video'],['oboje','Video i tekst']],V.filter,k=>{ V.filter = k; render() }),
      l.length ? h('div',{className:'card',style:'gap:0'}, ...l.map(x=>h('div',{className:'it ed'+(x.seen?' done':'')}, h('span',{className:'num',textContent:every.indexOf(x)+1+'.'}), h('div',{className:'grow tap',onclick:()=>{ V.lesson = x.id; go('ed') }}, h('b',{textContent:x.title}), h('div',{className:'mute',textContent:TYPE[x.type]+(x.seen?' · prođeno '+short(x.seen):x===next?' · sljedeće':'')})), check(!!x.seen,x.title,()=>mark(x))))) : mute('Ovdje još nema ničega.'),
      h('div',{className:'row'}, every.length>1 && btn('Promijeni redoslijed',()=>{ V.sort = true; render() }), btn('Dodaj lekciju',()=>open('lesson',{topic:V.topic}),every.length?'':'p'), mine && btn('Odaberi mapu',()=>open('folder',mine.id)), mine && !every.length && btn('Obriši temu',arm(()=>{ V.topic = null; remove(mine.id) }))));
    return;
  }
  if (note) root.append(mute(note));
  root.append(shown.length ? h('div',{className:'card topics',style:'gap:0'}, ...shown.map(t=>{ const l = all.filter(x=>x.topic===t), d = l.filter(x=>x.seen).length;
    return h('div',{className:'it tap ed',onclick:()=>{ V.topic = t; V.filter = 'sve'; go('ed') }}, h('div',{className:'grow',style:'display:grid;gap:7px'}, h('b',{textContent:t}), h('div',{className:'meter',style:'height:6px'}, h('i',{style:`width:${l.length?d/l.length*100:0}%`})), h('div',{className:'mute',textContent:l.length?`prođeno ${d} od ${l.length}`:'prazno'})), ibtn('r','Otvori: '+t,()=>{})) })) : drive.state!=='loading' && mute('Otvori prvu temu ili dodaj podmapu na Driveu.'),
    h('div',{className:'row'}, btn('Nova tema',()=>open('topic'),shown.length?'':'p'), btn('Dodaj lekciju',()=>open('lesson',{})), ts.length>0 && btn('Što me zanima',()=>open('interest')), !window.mojDrive && btn('Osvježi Drive',loadDrive)));
}
const folderField = v => ({name:'folder',label:`Podmapa iz ${FOLDER}`,options:[['','Bez mape'],...[...new Set([...drive.topics,...(v?[v]:[])])].map(t=>[t,t])],value:v||''});
const folderTaken = (f,id) => f && kind('topic').some(t=>t.folder===f && t.id!==id);
const topicForm = () => form('Nova tema',[{name:'title',label:'Naziv',ph:'npr. Engleski'},folderField('')],v=>{ if (!v.title) return 'Upiši naziv.'; if (v.title!==v.folder && topics(lessons()).some(t=>norm(t)===norm(v.title))) return 'Ta tema već postoji.'; if (folderTaken(v.folder)) return 'Ta je mapa već u drugoj temi.'; save({id:newId(),kind:'topic',title:v.title,folder:v.folder}) },{note:drive.topics.length?'Videa iz odabrane mape dodaju se sama, poredana po broju u nazivu.':'Kad povežeš Drive, ovdje ćeš moći odabrati i mapu.'});
const folderForm = id => { const t = items[id]; if (t) form('Mapa za temu '+t.title,[folderField(t.folder)],v=>{ if (folderTaken(v.folder,id)) return 'Ta je mapa već u drugoj temi.'; save({...t,folder:v.folder}) }) };
const interestForm = () => { const ts = topics(lessons()), off = settings.off||[]; form('Što te zanima?',[{name:'on',type:'checks',options:ts.map(t=>[t,t,!off.includes(t)])}],v=>save({...settings,off:ts.filter(t=>!v.on.includes(t))}),{note:'Neoznačene teme se skrivaju, ništa se ne briše.'}) };
function lessonForm(l={}){
  const ts = topics(lessons()); if (l.topic && !ts.includes(l.topic)) ts.push(l.topic); if (!ts.includes('Ostalo')) ts.push('Ostalo');
  form(l.id?'Uredi lekciju':'Nova lekcija',[{name:'title',label:'Naziv',value:l.title},{name:'topic',label:'Tema',options:ts.map(t=>[t,t]),value:l.topic||ts[0]},{name:'body',label:'Tekst (po želji)',type:'area',value:l.body},
    {name:'drive',label:'Video s Drivea (po želji)',options:[['','Bez videa'],...drive.files.map(f=>[f.id,f.topic+': '+f.title]),...(l.drive&&!drive.files.some(f=>f.id===l.drive)?[[l.drive,'Trenutni video']]:[])],value:l.drive||''},{name:'url',label:'ili link na video (https://…)',type:'url',value:l.url}],v=>{
    if (!v.title) return 'Upiši naziv.'; if (v.url && !v.url.startsWith('https://')) return 'Link mora početi s https://'; if (!v.body && !v.drive && !v.url) return 'Dodaj tekst, video ili oboje.'; const id = l.id||newId(); if (V.lesson && V.lesson===l.drive) V.lesson = id; save({...l,...v,kind:'lesson',id}) },{extra:delBtn(l.id)});
}

