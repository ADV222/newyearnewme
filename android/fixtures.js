/* Slaže nasumične dane i računa ih kodom stranice; ParityTest provjerava da aplikacija dobije isto. */
const vm = require('vm'), fs = require('fs'), js = f => fs.readFileSync(__dirname+'/../public/js/'+f,'utf8');
let seed = 7; const R = n => { seed = (seed*1103515245+12345)%2147483648; return Math.floor(seed/2147483648*n) }, pick = a => a[R(a.length)];
const RD = Date; let NOW = 0; class FD extends RD { constructor(...a){ a.length ? super(...a) : super(NOW) } static now(){ return NOW } }
const el = {close(){},textContent:''};
const c = vm.createContext({Date:FD,console,setTimeout:()=>0,clearTimeout(){},document:{getElementById:()=>el,createElement:()=>({append(){}})}});
for (const f of ['raspored.js','podaci.js','osnova.js']) vm.runInContext(js(f),c);
const vh = js('vjezbe-hrana.js'), a = vh.indexOf('/* ---- prosjek treninga ---- */'), b = vh.indexOf('function avgTxt'); vm.runInContext(vh.slice(a,b)+';function render(){};function go(){};function open(){}',c);
const run = s => vm.runInContext(s,c), hhmm = () => String(R(24)).padStart(2,'0')+':'+String(R(12)*5).padStart(2,'0'), add = (k,n) => run(`addDays('${k}',${n})`), out = [];
for (let n=0;n<400;n++){
  const day = add('2026-01-05',R(500)); NOW = +new RD(day+'T'+hhmm()); const items = {}, wakes = {};
  for (let i=0;i<R(20);i++) wakes[add(day,-R(16))] = String(6+R(7)).padStart(2,'0')+':'+String(R(60)).padStart(2,'0');
  for (let i=0;i<2+R(9);i++){ const k = pick(['routine','event','task','task']), id = pick(['x'+n+'x'+i,'i'+(NOW-R(9)*864e5).toString(36)+'ab'+String(i).padStart(2,'0')]), dur = 5+R(30)*5, o = {id,kind:k,title:'S'+i,cat:pick(['tr','ed','ps','ob',undefined]),flex:pick(['no','maybe','yes','',undefined]),dur,min:pick([dur,5+R(4)*5,undefined]),prio:pick([1,2,3,undefined]),time:pick(['','',hhmm(),hhmm(),undefined,null]),from:pick(['','','14:00'])};
    if (k==='routine'){ o.days = [0,1,2,3,4,5,6].filter(()=>R(2)); o.done = R(3)?{}:{[add(day,R(3)-1)]:true} } else { o.date = add(day,R(6)-2); if (k==='event') o.time = hhmm(); if (!R(8)) o.cancelled = day; if (k==='task'){ o.doneOn = R(5)?null:day; o.due = pick(['',add(day,R(5)-2)]) } }
    items[id] = o }
  for (let i=0;i<R(5);i++){ const p = pick(Object.values(items)); items['l'+i] = {id:'l'+i,kind:'log',plan:p.id,date:add(day,-R(30)-i*31),dur:30+R(60),ready:pick([null,20+R(40)])} }
  const rs = Object.values(items).filter(i=>i.kind==='routine'); if (rs.length && R(2)){ const k = add(day,R(3)); items['ov-'+k] = {id:'ov-'+k,kind:'ov',date:k,m:{[pick(rs).id]:pick([{skip:true},{add:true,time:hhmm(),flex:'no'},{time:'',flex:'maybe'}])}} }
  c.__i = JSON.parse(JSON.stringify(items)); c.__s = {id:'settings',kind:'settings',sleep:pick([8,8,7]),wakes,sleeps:{}}; const input = JSON.parse(JSON.stringify({items:c.__i,settings:c.__s}));
  const res = JSON.parse(run(`items=__i;settings=__s;deal=null;JSON.stringify((()=>{const t=today(),o={today:t,days:[]};for(let n=-1;n<4;n++){const k=addDays(t,n),d=dayData(k,carried(k));o.days.push({k,wake:d.wake,end:d.end,start:d.start,rows:d.rows.map(r=>[r.s,r.e,r.t,r.i.id,r.i.flex,r.i.cat].join('|')).sort(),out:d.out.map(i=>i.id).sort(),done:d.done.map(i=>i.id).sort()})}
    o.at=${R(1440)};o.clash=clash(addDays(t,1),o.at,60);startDeal(t,'x',true);o.deal=deal.rows.map(r=>[r.id,r.a,r.date||'',r.time||'',!!r.bad].join('|')).sort();o.check=dealCheck().length;applyRows(t,deal.rows);o.after=items;return o})())`));
  out.push({now:NOW,...input,want:res});
}
module.exports = out;
if (require.main===module){ fs.mkdirSync(__dirname+'/app/src/test/resources',{recursive:true}); fs.writeFileSync(__dirname+'/app/src/test/resources/dani.json',JSON.stringify(out)); console.log(out.length,'dana, stavki u rasporedu:',out.reduce((a,x)=>a+x.want.days.reduce((b,d)=>b+d.rows.length,0),0),'sudara:',out.filter(x=>x.want.clash).length) }
