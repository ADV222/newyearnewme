/* ---- pravi 3D model tijela ----
   Anatomski model s odvojenim mišićima (tijelo/*.tj). Crta ga WebGL samo kad se nešto promijeni. Stara verzija sa slikama ostaje u tijelo.js i javlja se sama ako model ne može raditi. */
const M3 = (() => {
  const KOD = ['','pr','le','ra','bi','tc','po','tb','kv','lo','gl','li'], podaci = {}, ok = typeof DecompressionStream==='function' && (()=>{ try { return !!document.createElement('canvas').getContext('webgl') } catch(e){ return false } })();
  /* datoteka: točke, normale, skupine i trokuti zapisani kao razlike */
  async function ucitaj(s){
    const r = await fetch(`/tijelo/${s==='f'?'zena':'muskarac'}.tj`); if (!r.ok) throw Error(r.status);
    const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), d = new DataView(b), u = new Uint8Array(b); if (d.getUint32(0)!==0x544a3100) throw Error('tj');
    const nv = d.getUint32(4,true), nt = d.getUint32(8,true), ns = d.getUint32(12,true), lo = [16,20,24].map(i=>d.getFloat32(i,true)), m = d.getFloat32(28,true); let o = 32;
    const sesn = (n,c) => { const a = new Uint16Array(n*c), h_ = o+n*c; for (let k=0;k<c;k++) for (let i=0,p=0;i<n;i++){ const j = k*n+i, z = u[o+j]|u[h_+j]<<8; p = (p+((z>>>1)^-(z&1)))&65535; a[j] = p } o += 2*n*c; return a }, osam = (n,c) => { const a = new Uint8Array(n*c); for (let k=0;k<c;k++) for (let i=0,p=0;i<n;i++){ p = (p+u[o+k*n+i])&255; a[k*n+i] = p } o += n*c; return a };
    const P = sesn(nv,3), U = sesn(nv,1), N = osam(nv,3), K = u.subarray(o,o+=nv), T = osam(nv,1), A = osam(nv,1), I = sesn(nt*3,1), sidra = JSON.parse(new TextDecoder().decode(u.subarray(o,o+ns))), v = new ArrayBuffer(nv*16), v16 = new Uint16Array(v), v8 = new Uint8Array(v);
    for (let i=0;i<nv;i++){ const a = i*8, c = i*16; v16[a] = P[i]; v16[a+1] = P[nv+i]; v16[a+2] = P[2*nv+i]; v16[a+3] = U[i]; v8[c+8] = N[i]; v8[c+9] = N[nv+i]; v8[c+10] = N[2*nv+i]; v8[c+12] = K[i]; v8[c+13] = T[i]; v8[c+14] = A[i] }
    return {v,I,lo,m,sidra,vis:s==='f'?1.615:1.709};
  }
  const spremi = s => podaci[s] ||= ucitaj(s).then(x=>podaci[s].d = x,e=>{ delete podaci[s]; throw e });
  const VS = `attribute vec3 p,n;attribute vec3 w;attribute float u;uniform vec4 o,k;uniform vec3 b;uniform vec2 r;uniform float lv[12],fv[12];varying vec3 N,G;varying vec2 F;varying vec4 D;void main(){G=o.xyz+p*o.w;vec3 q=o.xyz+p*o.w-vec3(0.,b.x,.07);vec3 g=vec3(q.x*r.x+q.z*r.y,q.y,q.z*r.x-q.x*r.y);vec3 m=n/127.;N=vec3(m.x*r.x+m.z*r.y,m.y,m.z*r.x-m.x*r.y);int i=int(w.x+.5);float l=0.,f=0.;for(int j=0;j<12;j++)if(j==i){l=lv[j];f=fv[j];}D=vec4(w.x,w.y,w.z/255.,l);F=vec2(u,f);float h=1.-g.z*.28;gl_Position=vec4(g.x*k.x+k.z*h,g.y*k.y+k.w*h,-g.z*.5*h,h);}`;
  /* vlakna se vide tek kad se model približi: nepravilan šum uzduž mišića, bez ravnih pruga */
  const FS = iv => (iv?'#extension GL_OES_standard_derivatives : enable\n':'')+`precision highp float;varying vec3 N,G;varying vec2 F;varying vec4 D;uniform float pik,bl,za;
float ra(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float su(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ra(i),ra(i+vec2(1.,0.)),f.x),mix(ra(i+vec2(0.,1.)),ra(i+1.),f.x),f.y);}
void main(){if(pik>.5){gl_FragColor=vec4(D.x/255.,0.,0.,1.);return;}vec3 n=normalize(N);if(!gl_FrontFacing)n=-n;float ao=clamp(D.z*1.1,0.,1.),L=D.w,te=D.y<2.5?0.:smoothstep(0.,1.,(D.y-3.)/252.);
float fib=0.;${iv?'if(D.y>2.5&&bl>.01){float y=dot(G,vec3(21.,17.,19.)),w=fwidth(F.x);fib=(su(vec2(F.x*48.,y*.8))-.5)*(1.-smoothstep(.25,.7,w*48.))+(su(vec2(F.x*120.+7.,y*1.5))-.5)*.7*(1.-smoothstep(.25,.7,w*120.));fib*=bl*(1.-te*.6);}':''}
vec3 b=mix(vec3(.43,.455,.50),vec3(.66,.685,.72),te*.75);if(D.y<2.5)b=D.y<.5?vec3(.27,.30,.35):D.y<1.5?vec3(.60,.625,.665):vec3(.52,.545,.59);
float q=pow(L,.72);vec3 c=mix(vec3(.60,.030,.030),vec3(.70,.22,.19),te*.6);b=mix(b,b*vec3(1.02,.74,.68),min(1.,L*3.));b=mix(b,c,q*(1.-.2*te));b=mix(b,vec3(.34,.58,.96),F.y*(1.-min(1.,L*3.))*.62);b*=1.+fib*.44;
vec3 l1=normalize(vec3(-.55,.72,.50));float w1=dot(n,l1),d1=max(w1*.88+.12,0.),d2=max(dot(n,normalize(vec3(.85,.05,.30))),0.),r=pow(1.-max(n.z,0.),2.8),pod=max(-n.y,0.);
vec3 am=mix(vec3(.17,.20,.28),vec3(.36,.40,.48),n.y*.5+.5);vec3 li=am+vec3(1.10,1.05,.98)*d1*d1*1.05+vec3(.26,.38,.60)*d2*.5+vec3(.20)*max(n.z,0.);
/* sjena u udubinama: crvena ide u tamnu, ne u crnu */
float s=mix(.14,1.,pow(ao,1.5))*(1.-.22*pod);vec3 o=b*li*mix(vec3(s),vec3(pow(s,.72),s,s),q);
o+=vec3(.34,.55,1.)*r*.34*ao*(.5+.5*max(dot(n,normalize(vec3(.1,.5,-1.)))+.6,0.))*(1.-.45*q);
float sp=max(dot(n,normalize(l1+vec3(0.,0.,1.))),0.);o+=mix(vec3(.9,.95,1.),vec3(1.,.72,.64),q)*(pow(sp,22.)*.13+pow(sp,70.)*.10)*ao*(1.+te*.6)*(1.+fib*1.5);o*=mix(1.,mix(.34,1.14,F.y),za);
o=mix(o/(1.+max(max(o.r,o.g),o.b)*.22)*1.16,(1.-exp(-o*vec3(1.22,1.1,1.1)))*1.06,q);gl_FragColor=vec4(pow(o,vec3(.88)),1.);}`;
  /* jedno platno s jednim tijelom */
  function platno(){
    const cv = h('canvas',{}), gl = cv.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true}); if (!gl) throw Error('webgl'); let pr, L = {}, d = null, n = 0;
    const iv = !!gl.getExtension('OES_standard_derivatives'), sh = (t,x) => { const s = gl.createShader(t); gl.shaderSource(s,x); gl.compileShader(s); if (!gl.getShaderParameter(s,gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(s)); return s };
    const slozi = () => { pr = gl.createProgram(); gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS)); gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS(iv))); gl.linkProgram(pr); gl.useProgram(pr); for (const x of ['o','k','b','r','lv','fv','pik','bl','za']) L[x] = gl.getUniformLocation(pr,x); gl.enable(gl.DEPTH_TEST) };
    const tijelo = x => { d = x; n = x.I.length; gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,x.v,gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,x.I,gl.STATIC_DRAW);
      for (const [a,c,t,o] of [['p',3,gl.UNSIGNED_SHORT,0],['n',3,gl.BYTE,8],['w',3,gl.UNSIGNED_BYTE,12]]){ const i = gl.getAttribLocation(pr,a); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i,c,t,false,16,o) } const i = gl.getAttribLocation(pr,'u'); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i,1,gl.UNSIGNED_SHORT,true,16,6); gl.uniform4f(L.o,...x.lo,x.m) };
    slozi();
    const crtaj = (s,pik) => { const q = Math.min(2.5,devicePixelRatio||1), w = Math.round(s.W*q), v = Math.round(s.H*q); if (cv.width!==w || cv.height!==v){ cv.width = w; cv.height = v } gl.viewport(0,0,w,v); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(L.k,2*s.m/s.W,2*s.m/s.H,-2*(s.x||0)*s.m/s.W,1-2*s.cy/s.H); gl.uniform3f(L.b,s.y,0,0); gl.uniform2f(L.r,Math.cos(s.kut),Math.sin(s.kut)); gl.uniform1fv(L.lv,s.lv); gl.uniform1fv(L.fv,s.fv); gl.uniform1f(L.pik,pik?1:0); gl.uniform1f(L.za,s.sj?Math.max(...s.fv):0); gl.uniform1f(L.bl,Math.max(0,Math.min(1,(s.m-330)/130))); gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_SHORT,0) };
    /* koji je mišić pod prstom: najbliži u malom krugu oko dodira */
    const pod = (s,x,y) => { crtaj(s,true); const q = cv.width/s.W, R = Math.round(11*q), D_ = 2*R+1, p = new Uint8Array(D_*D_*4); gl.readPixels(Math.round(x*q)-R,cv.height-Math.round(y*q)-R,D_,D_,gl.RGBA,gl.UNSIGNED_BYTE,p); crtaj(s); let naj = 0, u = 1e9; for (let j=0;j<D_;j++) for (let i=0;i<D_;i++){ const c = (j*D_+i)*4, k = p[c], r = (i-R)**2+(j-R)**2; if (p[c+3]===255 && k>0 && k<12 && r<u && r<=R*R){ u = r; naj = k } } return KOD[naj] };
    /* kad je tijelo ukoso: gdje se koji mišić stvarno vidi (sredina vidljivog dijela) */
    const vidljivo = s => { crtaj(s,true); const w = cv.width, v = cv.height, q = w/s.W, p = new Uint8Array(w*v*4), o = {}, K_ = Math.max(2,Math.round(2*q)); gl.readPixels(0,0,w,v,gl.RGBA,gl.UNSIGNED_BYTE,p); const a = Math.ceil(w/K_), b = Math.ceil(v/K_), m = new Uint8Array(a*b); for (let y=0;y<b;y++) for (let x=0;x<a;x++){ const c = (y*K_*w+x*K_)*4; if (p[c+3]===255 && p[c]<12) m[y*a+x] = p[c] }
      for (let i=0;i<m.length;i++) if (m[i]){ const k = m[i], l = [i]; m[i] = 0; for (let n=0;n<l.length;n++){ const c = l[n], x = c%a; for (const d of [x?c-1:-1,x<a-1?c+1:-1,c-a,c+a]) if (d>=0 && d<m.length && m[d]===k){ m[d] = 0; l.push(d) } } if (l.length>24 && l.length>(o[k]?.length||0)) o[k] = l }
      const r = {}; for (const k in o){ const l = o[k].map(c=>[c%a*K_/q,s.H-Math.floor(c/a)*K_/q]), X = l.reduce((a,b)=>a+b[0],0)/l.length, Y = l.reduce((a,b)=>a+b[1],0)/l.length, n = l.reduce((a,b)=>(b[0]-X)**2+(b[1]-Y)**2<(a[0]-X)**2+(a[1]-Y)**2?b:a); r[KOD[k]] = {X:n[0],Y:n[1]} } return r };
    cv.addEventListener('webglcontextlost',e=>e.preventDefault()); cv.addEventListener('webglcontextrestored',()=>{ try { slozi(); if (d) tijelo(d); cv.dispatchEvent(new Event('ponovno')) } catch(e){} });
    return {cv,tijelo,crtaj,pod,vidljivo,ima:()=>!!d && !gl.isContextLost()};
  }
  return {ok,KOD,spremi,platno,gotov:s=>!!podaci[s]?.d};
})();
/* pokretni model: kut, kamera i boje teku prema cilju. Isti dogovor kao stari model: {el, prst, crtaj}, i još tocka() za natpise */
function modelPravi(naKlik){
  const el = h('div',{className:'tijm'}), P = Math.PI, NULE = () => new Float32Array(12); let g = null, stari = null, zadnje = null, sex = '', dat = null, kadar = 0, st = 'p', fok = null, prije = 0;
  const s = {W:390,H:505,kut:0,sj:true,x:0,y:.85,cy:250,m:280,lv:NULE(),fv:NULE()}, cilj = {kut:0,x:0,y:.85,cy:250,m:280,lv:NULE(),fv:NULE()}; let ok_ = null, kam = null;
  const meko = x => x<.5 ? 4*x*x*x : 1-Math.pow(-2*x+2,3)/2, stani = x => 1-Math.pow(1-x,3), strana = k => Math.cos(k)>=0?'p':'z';
  try { g = M3.platno(); el.append(g.cv); g.cv.addEventListener('ponovno',()=>slika()) } catch(e){ padni() }
  function padni(){ if (stari) return; stari = modelSlika(naKlik); el.className = ''; el.replaceChildren(stari.el); if (zadnje) stari.crtaj(zadnje) }
  const slika = () => { if (g?.ima()) g.crtaj(s) };
  const korak = t => { kadar = 0; if (!el.isConnected){ dovrsi(); return } const dt = Math.min(60,t-(prije||t)); prije = t; let zivo = false;
    if (ok_){ const x = Math.min(1,Math.max(0,(t-ok_.t)/ok_.ms)); s.kut = ok_.a+(ok_.b-ok_.a)*ok_.f(x); if (x<1) zivo = true; else { const k = ok_.kraj; ok_ = null; k?.(st) } }
    if (kam){ const x = Math.min(1,Math.max(0,(t-kam.t)/kam.ms)), e = meko(x); for (const k of ['x','y','cy']) s[k] = kam[k]+(cilj[k]-kam[k])*e; s.m = kam.m*Math.pow(cilj.m/kam.m,e); if (x<1) zivo = true; else kam = null }
    for (const [a,brz] of [['lv',900],['fv',320]]) for (let i=1;i<12;i++){ const r = cilj[a][i]-s[a][i]; if (r){ s[a][i] = Math.abs(r)<=dt/brz ? cilj[a][i] : s[a][i]+Math.sign(r)*dt/brz; zivo = true } }
    slika(); if (zivo || ok_) kreni(); else prije = 0 };
  const kreni = () => { kadar ||= requestAnimationFrame(korak) };
  const dovrsi = () => { cancelAnimationFrame(kadar); kadar = 0; prije = 0; s.kut = cilj.kut; for (const k of ['x','y','cy','m']) s[k] = cilj[k]; s.lv.set(cilj.lv); s.fv.set(cilj.fv); const k = ok_?.kraj; ok_ = kam = null; k?.(st) };
  const okreni = (b,ms,f,kraj) => { cilj.kut = b; if (Math.abs(b-s.kut)<.002 && !kraj) return; ok_ = {a:s.kut,b,ms,f,kraj,t:performance.now()}; kreni() };
  const ulaz = () => { if (!dat || !g) return; g.tijelo(dat); dovrsi(); if (RM.matches){ slika(); return } s.kut = cilj.kut-1.25; okreni(cilj.kut,1300,stani); g.cv.animate([{opacity:0},{opacity:1}],{duration:500,easing:'ease-out'}); slika() };
  const ucitaj = x => { dat = null; M3.spremi(x).then(d=>{ if (sex!==x || stari) return; dat = d; if (zadnje) kamera(zadnje); ulaz(); zadnje?.spreman?.() }).catch(()=>{ if (sex===x) padni() }) };
  const sredina = k => { const l = dat?.sidra[k]; if (!l?.length) return dat?dat.vis/2:.85; const q = l.filter(a=>(st==='p')===(a[5]>0)), n = q.length?q:l; return n.reduce((a,b)=>a+b[1],0)/n.length };
  /* ruke su daleko od sredine, pa kamera ode na jednu ruku; sredina se računa za kut na kojem model stane */
  const uStranu = (k,kut) => { if (!['ra','bi','tc','po'].includes(k) || !dat) return 0; const c = Math.cos(kut), z = Math.sin(kut); let n = null; for (const a of dat.sidra[k]||[]){ const o = a[5]*c-a[3]*z, x = a[0]*c+(a[2]-.07)*z; if (o>.2 && x<0 && (!n || o>n.o)) n = {o,x} } return n ? n.x*.95 : 0 };
  const kamera = ({vis,kad}) => { cilj.x = 0; s.sj = !kad?.uzivo; s.W = sirina(); s.H = vis; const V_ = dat?.vis||1.709, puno = (vis-27)/1.709; if (kad){ cilj.m = puno*kad.m; cilj.cy = kad.cy; cilj.y = kad.k ? sredina(kad.k) : V_*kad.y } else { cilj.m = puno; cilj.cy = vis/2-(1.709-V_)*puno*.12; cilj.y = V_/2 } };
  if (naKlik && g) g.cv.addEventListener('click',e=>{ if (!dat || !g.ima()) return; const r = g.cv.getBoundingClientRect(), k = g.pod(s,(e.clientX-r.left)*s.W/r.width,(e.clientY-r.top)*s.H/r.height); if (k) naKlik(k) });
  const prst = {moze:()=>stari ? stari.prst.moze() : !!dat, pocni:()=>{ if (stari) return stari.prst.pocni(); ok_ = null; prst.a = s.kut }, pomak:dx=>{ if (stari) return stari.prst.pomak(dx); s.kut = cilj.kut = prst.a+dx*P/230; st = strana(s.kut); kreni() },
    /* kad ga pustiš, još se malo zavrti; blizu prednje ili stražnje strane sam se poravna, inače ostane kako jest */
    pusti:(brzina,kraj)=>{ if (stari) return stari.prst.pusti(brzina,kraj); let b = s.kut+brzina*170*P/230; const c = Math.round(b/P)*P; if (Math.abs(b-c)<.5) b = c; st = strana(b); if (RM.matches){ s.kut = cilj.kut = b; slika(); return kraj(st) } okreni(b,Math.max(240,Math.min(900,Math.abs(b-s.kut)*420)),stani,kraj) }};
  return {el, prst, pravi:()=>!stari, kosi:()=>{ const x = cilj.kut/P; return !stari && Math.abs(x-Math.round(x))>.06 },
    vidljivo:()=>{ if (stari || !g?.ima()) return {}; const o = g.vidljivo({...s,kut:cilj.kut,y:cilj.y,cy:cilj.cy,m:cilj.m}); slika(); return o },
    /* gdje je mišić na zaslonu kad se sve smiri; null ako je okrenut od nas */
    tocka(k,rub){ if (stari || !dat) return null; const c = Math.cos(cilj.kut), z = Math.sin(cilj.kut); let naj = null; for (const a of dat.sidra[k]||[]){ const nz = a[5]*c-a[3]*z; if (nz<.28) continue; const x = a[0]*c+(a[2]-.07)*z, d = (a[2]-.07)*c-a[0]*z, w = 1-d*.28, X = s.W/2+x*cilj.m/w, Y = cilj.cy-(a[1]-cilj.y)*cilj.m/w, o = nz+(rub&&(X>s.W/2)===(rub==='R')?1:0); if (!naj || o>naj.o) naj = {X,Y,o} } return naj },
    crtaj(o){ zadnje = o; if (stari) return stari.crtaj(o); const {v,jak={},fok:f=null} = o, prvi = !sex;
      if (sex!==spol()){ sex = spol(); ucitaj(sex) }
      M3.KOD.forEach((k,i)=>{ cilj.lv[i] = k&&jak[k]||0; cilj.fv[i] = k&&k===f?1:0 });
      const nagib = f ? (v==='p'?-.42:.42) : 0, blizu = (b,par) => { let n = Math.round(b/P); if ((Math.abs(n)%2?'z':'p')!==par) n += b/P>n?1:-1; return n*P };
      let b = cilj.kut; if (prvi){ st = v; b = (v==='z'?P:0)+nagib } else if (st!==v){ st = v; b = f ? blizu(cilj.kut,v)+nagib : (()=>{ let n = Math.ceil(cilj.kut/P+.35); if ((Math.abs(n)%2?'z':'p')!==v) n++; return n*P })() } else if (f!==fok && (f||fok)) b = blizu(cilj.kut,v)+nagib; fok = f;
      const s0 = {x:s.x,y:s.y,cy:s.cy,m:s.m}, H0 = s.H; kamera(o); if (f) cilj.x = uStranu(f,b);
      if (prvi || !el.isConnected || RM.matches || !dat){ cilj.kut = b; if (dat){ dovrsi(); slika() } else s.kut = b; if (dat && el.isConnected===false) requestAnimationFrame(slika); return }
      if (Math.abs(b-cilj.kut)>.001) okreni(b,Math.abs(b-s.kut)>1.6?1250:1100,meko);
      if (['x','y','cy','m'].some(k=>Math.abs(cilj[k]-(kam?NaN:s0[k]))>.0005) || kam || H0!==s.H) kam = {...s0,ms:Math.abs(b-s.kut)>1.6?1250:1100,t:performance.now()}; kreni() }};
}
/* 'model' je pravi 3D model, 'slika' vraća staru verziju */
const TIJELO = 'model';
const model = k => TIJELO==='model' && M3.ok ? modelPravi(k) : modelSlika(k);
if (TIJELO==='model' && M3.ok) setTimeout(()=>M3.spremi(spol()).catch(()=>0),2500);
