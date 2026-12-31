/* Iz koda stranice izvlači popise (vježbe, hrana, suplementi, savjeti) u datoteku koju čita aplikacija. */
const fs = require('fs'), vm = require('vm'), js = f => fs.readFileSync(__dirname+'/../public/js/'+f,'utf8'), c = vm.createContext({console,settings:{}});
vm.runInContext(js('podaci.js'),c); const vh = js('vjezbe-hrana.js'), sv = js('savjeti.js'), pr = js('profil.js'), up = js('uzivo.js'); const line = (s,k) => s.split('\n').find(l=>l.startsWith('const '+k+' ='));
vm.runInContext(line(vh,'MRE')+'\n'+sv.slice(sv.indexOf('const TIPS'),sv.indexOf('const tipsFor'))+'\n'+line(up,'RESTS')+'\n'+line(pr,'ACT'),c);
const o = JSON.parse(vm.runInContext(`JSON.stringify({mus:Object.entries(MUS).map(([k,v])=>[k,v[0]]),grp:Object.entries(GRP).map(([k,v])=>[k,v[0],v[1]]),exs:EXS,foods:FOODS,cats:Object.keys(FOODSRC),bread:BREAD,sides:SIDES,milk:MILK,sups:SUPS,
 parts:Object.entries(PARTS).map(([k,v])=>[k,v[0],v[1].source,v[2],v[3].source]),region:REGION,body:Object.fromEntries(Object.entries(ACT_).map(([k,v])=>[k,v[3]])),mre:MRE.map(([r,l])=>[r.source,l]),tips:TIPS.map(([r,t])=>[r.source,t.split('|')]),tipg:TIPG,rests:RESTS,moves:ACT})`,c));
fs.writeFileSync(__dirname+'/app/src/main/assets/popis.json',JSON.stringify(o)); console.log(Object.entries(o).map(([k,v])=>k+':'+(v.length??Object.keys(v).length)).join(' '));
