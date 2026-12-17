// Isolated statistical engine. No access to the live session.
export function normalizeLab(raw={}){
 const mode=['first','five','full'].includes(raw.mode)?raw.mode:'first',max=mode==='full'?100:mode==='five'?1000:5000;
 return {mode,sessions:Math.max(1,Math.min(max,Math.floor(Number(raw.sessions)||100))),seed:(Number(raw.seed)>>>0)||2026,total:Number(raw.total)===90?90:75};
}
export function sessionSeed(seed,i){return (Math.imul(i+1,0x9e3779b9)^seed)>>>0||1}
export function simulateSession(Globe,physics,dimensions,seed,mode,total=75){
 const g=new Globe(physics,seed,dimensions,total),h=1/120,limit=mode==='full'?total:mode==='five'?5:1;
 g.setMotor(true);const draws=[],times=[];let timeout=false;
 for(let i=0;i<limit;i++){
  for(let k=0;k<Math.ceil(Math.max(1.5,Math.min(12,Number(g.settings.mixSeconds)||1.5))/h);k++)g.step(h);
  for(let extra=0;!g.mixReady()&&extra<Math.ceil(2/h);extra++)g.step(h);
  if(!g.request()){timeout=true;break}
  let k=0;while(g.open&&k<2700){g.step(h);k++}
  if(!g.pending){timeout=true;break}
  draws.push(g.finish());times.push(k*h);g.events.length=0;
 }
 return {draws,times,timeout,telemetry:g.mixTelemetry,...(g.settings.apsEnabled?{aps:{activations:g.aps.activations,activeSeconds:g.aps.activeSeconds}}:{})};
}
export function makeReport(config){return {config,attempted:0,completed:0,timeouts:0,captures:0,totalSeconds:0,first:Array(config.total||75).fill(0),early:Array(config.total||75).fill(0),earlyTotal:0,duplicates:0,positions:[],positionSamples:[]}}
export function addSession(r,s){
 if(s.telemetry){const t=r.telemetry??={samples:0,speed:0,near:0,slow:0,spread:0,impact:0,collisions:0,occupancy:Array(8).fill(0)};for(const k of ['samples','speed','near','slow','spread','impact','collisions'])t[k]+=s.telemetry[k];s.telemetry.occupancy.forEach((n,i)=>t.occupancy[i]+=n)}
 if(s.aps){const a=r.aps??={activations:0,activeSeconds:0};a.activations+=s.aps.activations;a.activeSeconds+=s.aps.activeSeconds}
 r.attempted++;if(s.timeout)r.timeouts++;else r.completed++;
 if(new Set(s.draws).size!==s.draws.length)r.duplicates++;
 r.captures+=s.draws.length;r.totalSeconds+=s.times.reduce((a,b)=>a+b,0);
 if(s.draws.length)r.first[s.draws[0]-1]++;
 for(const [i,n] of s.draws.entries()){if(!r.positions[i]){r.positions[i]=Array(r.first.length).fill(0);r.positionSamples[i]=0}r.positions[i][n-1]++;r.positionSamples[i]++}
 for(const n of s.draws.slice(0,5)){r.early[n-1]++;r.earlyTotal++}
 return r;
}
export function summarize(r){
 const n=r.first.reduce((a,b)=>a+b,0),expected=n/r.first.length;
 const chiSquare=expected>=5?r.first.reduce((a,b)=>a+(b-expected)**2/expected,0):null;
 const positionChi=r.positions.map((counts,i)=>{const e=r.positionSamples[i]/counts.length;return e>=5?counts.reduce((a,b)=>a+(b-e)**2/e,0):null});
 return {...r,positionChi,firstSample:n,expected,chiSquare,meanCapture:r.captures?r.totalSeconds/r.captures:null};
}
