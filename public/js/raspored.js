/*PLAN-START*/
const hm = s => { const [a,b] = s.split(':').map(Number); return a*60+b };
const fmt = m => String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
function place(list, durs, busy, start, end, gap){
  const taken = busy.map(b=>[b.s,b.e]), out = [];
  for (let i=0;i<list.length;i++){
    let t = Math.max(start, list[i].after ?? start);
    taken.sort((a,b)=>a[0]-b[0]);
    for (const [s,e] of taken) if (t < e+gap && t+durs[i]+gap > s) t = e+gap;
    if (t+durs[i] > end) return null;
    taken.push([t,t+durs[i]]); out.push({it:list[i], s:t, e:t+durs[i]});
  }
  return out;
}
function plan(fixed, flex, start, end, gap=5){
  const ok = [], durs = [], out = [];
  for (const it of flex){
    const min = Math.min(it.min||it.dur, it.dur);
    if (place([...ok,it], [...durs,min], fixed, start, end, gap)){ ok.push(it); durs.push(min) } else out.push(it);
  }
  for (let i=0;i<ok.length;i++)
    while (durs[i] < ok[i].dur){
      const d = [...durs]; d[i] = Math.min(ok[i].dur, d[i]+5);
      if (!place(ok,d,fixed,start,end,gap)) break;
      durs[i] = d[i];
    }
  return {placed: place(ok,durs,fixed,start,end,gap) || [], out};
}
/*PLAN-END*/
