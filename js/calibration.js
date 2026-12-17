// Calibration searches settings, never selects or changes a live draw.
export const profiles={quick:{candidates:6,screen:150,refinements:3,refine:150,validate:500},standard:{candidates:12,screen:450,refinements:6,refine:300,validate:1000},deep:{candidates:20,screen:900,refinements:9,refine:600,validate:2000}};
export const tunedKeys=['power','turbulence','suction','mass','mixSeconds'];
export function normalizeCalibration(raw={}){
 const profile=Object.hasOwn(profiles,raw.profile)?raw.profile:'standard';
 return {profile,...profiles[profile],seed:(Number(raw.seed)>>>0)||1,total:Number(raw.total)===90?90:75};
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function generator(seed){let x=seed>>>0||1;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296}}
export function seedPlan(seed,screen,validate,refine=0){
 const rnd=generator(seed),used=new Set(),all=[];
 while(all.length<screen+validate+refine){const n=Math.floor(rnd()*4294967296)>>>0;if(n&&!used.has(n)){used.add(n);all.push(n)}}
 return {screen:all.slice(0,screen),refine:all.slice(screen,screen+refine),validate:all.slice(screen+refine)};
}
export const searchRanges={power:[0,100,30,1],turbulence:[0,100,30,1],suction:[1,100,30,1],mass:[1,10,2.5,10],mixSeconds:[1.5,12,3,2]};
const keyOf=p=>JSON.stringify(tunedKeys.map(k=>p[k]??(k==='mixSeconds'?1.5:null)));
function sample(base,rnd,wide,scale=1){
 const p={...base};
 for(const k of tunedKeys){const [min,max,span,precision]=searchRanges[k];const center=Number(base[k]??(k==='mixSeconds'?1.5:(min+max)/2));const v=wide?min+rnd()*(max-min):clamp(center+(rnd()*2-1)*span*scale,min,max);p[k]=Math.round(v*precision)/precision}
 return p;
}
export function candidates(base,count,seed){
 const rnd=generator(seed^0xa5a5a5a5),out=[{id:0,physics:{...base}}],seen=new Set([keyOf(base)]);
 while(out.length<count){const p=sample(base,rnd,out.length%3===0);const key=keyOf(p);if(seen.has(key))continue;seen.add(key);out.push({id:out.length,physics:p})}
 return out;
}
export function refinementCandidates(rows,count,seed){
 const parents=rankCandidates(rows).slice(0,3),rnd=generator(seed^0xc2b2ae35),seen=new Set(rows.map(x=>keyOf(x.physics))),out=[];
 while(out.length<count){const parent=parents[out.length%parents.length];const p=sample(parent.physics,rnd,false,.4);const key=keyOf(p);if(seen.has(key))continue;seen.add(key);out.push({id:rows.length+out.length,parentId:parent.id,physics:p})}
 return [...parents.map(({id,physics})=>({id,physics})),...out];
}
export function effort(options){return options.candidates*options.screen+(Math.min(3,options.candidates)+options.refinements)*options.refine+3*options.validate}
export function rankRefined(rows){return rows.filter(r=>r.refinement).sort((a,b)=>a.refinement.score-b.refinement.score||(a.refinement.meanCapture??Infinity)-(b.refinement.meanCapture??Infinity)||a.id-b.id)}
export function finalCandidates(rows){const refined=rankRefined(rows),base=rows.find(r=>r.id===0);return [...new Map([...refined.slice(0,2),base].filter(Boolean).map(r=>[r.id,r])).values()]}
export function chiUpper95(df){return df*Math.pow(1-2/(9*df)+1.6448536269514722*Math.sqrt(2/(9*df)),3)}
export function metrics(r,total,mode='first'){
 const n=r.first.reduce((a,b)=>a+b,0),expected=n/total;
 const firstChi=n?r.first.reduce((a,b)=>a+(b-expected)**2/expected,0):null;
 // Only complete five-draw sessions contribute to inclusion statistics.
 const complete=r.fiveComplete||0,early=r.fiveCounts||Array(total).fill(0),e=5*complete/total;
 const earlyChi=e?early.reduce((a,b)=>a+(b-e)**2/e,0)/((total-5)/(total-1)):null;
 const failureRate=r.attempted?r.timeouts/r.attempted:1;
 const df=total-1,threshold=chiUpper95(df);
 const sufficient=expected>=5&&(mode!=='five'||e>=5);
 const positionChi=(r.positions||[]).map((counts,i)=>{const ex=r.positionSamples[i]/total;return ex>=5?counts.reduce((sum,x)=>sum+(x-ex)**2/ex,0):null});
 const positionThreshold=df*Math.pow(1-2/(9*df)+2.3263478740408408*Math.sqrt(2/(9*df)),3);
 const positionWarning=positionChi.some(v=>v!==null&&v>positionThreshold);
 const passes=sufficient&&failureRate<=.01&&!r.duplicates&&firstChi!==null&&firstChi<=threshold&&(mode!=='five'||earlyChi!==null&&earlyChi<=threshold)&&!positionWarning;
 // Lower screen score is preferred; exploratory, not a probability of fairness.
 const score=n?(mode==='five'&&earlyChi!==null?(firstChi+earlyChi)/(2*df):firstChi/df)+failureRate*25+(r.duplicates?1000:0):1e9;
 return {attempted:r.attempted,completed:r.completed,timeouts:r.timeouts,duplicates:r.duplicates,firstSample:n,expected,firstChi,earlyChi,earlySample:complete,threshold,positionChi,positionThreshold,positionWarning,sufficient,passes,score,failureRate,meanCapture:r.captures?r.totalSeconds/r.captures:null,first:[...r.first],early:[...early],positionCounts:(r.positions||[]).map(x=>[...x]),positionSamples:[...(r.positionSamples||[])]};
}
export function addCalibrationSession(r,s,total,addSession){addSession(r,s);if(!r.fiveCounts){r.fiveCounts=Array(total).fill(0);r.fiveComplete=0}if(!s.timeout&&s.draws.length===5&&new Set(s.draws).size===5){r.fiveComplete++;for(const n of s.draws)r.fiveCounts[n-1]++}return r}
export function rankCandidates(rows){return rows.filter(r=>r.screen).sort((a,b)=>a.screen.score-b.screen.score||(a.screen.meanCapture??Infinity)-(b.screen.meanCapture??Infinity)||a.id-b.id)}
export function recommendation(rows){const ranked=rankRefined(rows),best=ranked[0]??rankCandidates(rows)[0];return best?.validation?.passes?best.id:null}
export function sameBaseline(a,b){if(!a||!b||a.total!==b.total)return false;return ['physics','dimensions'].every(k=>{const x=a[k],y=b[k];return x&&y&&Object.keys(x).length===Object.keys(y).length&&Object.keys(x).every(key=>x[key]===y[key])})}

// Deterministic three-stage search. A checkpoint is an experimental local record,
// not a trusted audit. The final holdout never changes the preselected winner.
export function displayRanking(rows){const ranked=rankRefined(rows),ids=new Set(ranked.map(x=>x.id));return [...ranked,...rankCandidates(rows).filter(r=>!ids.has(r.id))]}
export function runCalibration(options,base,{simulate,makeReport,addSession,emit},resume=null){
 const plan=seedPlan(options.seed,options.screen,options.validate,options.refine);
 const initial=candidates(base.physics,options.candidates,options.seed);
 const rows=resume?.rows?JSON.parse(JSON.stringify(resume.rows)):[];
 let partial=resume?.partial?JSON.parse(JSON.stringify(resume.partial)):null;
 let total=effort(options),completed=rows.reduce((sum,r)=>sum+(r.screen?.attempted||0)+(r.refinement?.attempted||0)+(r.validation?.attempted||0),0);
 if(partial)completed+=partial.report.attempted;
 const state=()=>({schema:2,engine:'1.11.2',options,base,rows,partial});
 function notify(type,stage,id){emit({type,stage,id,completed,total,rows:displayRanking(rows),...(type==='checkpoint'?{checkpoint:state()}:{})})}
 function evaluate(candidate,seeds,mode,key,stage){
  let row=rows.find(r=>r.id===candidate.id);
  if(row?.[key])return;
  if(!row){row={...candidate};rows.push(row)}
  if(partial&&(partial.stage!==key||partial.id!==candidate.id))throw Error('Progresso incompatível com a etapa atual.');
  const r=partial?.report||makeReport({total:base.total});
  if(r.attempted<0||r.attempted>seeds.length||r.first.length!==base.total)throw Error('Amostra parcial inválida.');
  for(let i=r.attempted;i<seeds.length;i++){
   addCalibrationSession(r,simulate(candidate.physics,base.dimensions,seeds[i],mode,base.total),base.total,addSession);completed++;
   if((i+1)%25===0&&i+1<seeds.length){partial={stage:key,id:candidate.id,report:r};notify('checkpoint',stage,candidate.id)}
   else if(completed%10===0)notify('progress',stage,candidate.id);
  }
  row[key]=metrics(r,base.total,mode);partial=null;notify('checkpoint',stage,candidate.id);
 }
 for(const candidate of initial)evaluate(candidate,plan.screen,'first','screen','Triagem');
 const refine=refinementCandidates(rows.filter(r=>r.screen),options.refinements,options.seed);
 for(const candidate of refine)evaluate(candidate,plan.refine,'five','refinement','Refinamento');
 const winner=rankRefined(rows)[0],finalists=finalCandidates(rows);
 total=options.candidates*options.screen+refine.length*options.refine+finalists.length*options.validate;
 for(const candidate of finalists)evaluate(candidate,plan.validate,'five','validation','Validação independente');
 return {schema:2,engine:'1.11.2',options,base,seeds:plan,rows:displayRanking(rows),winnerId:winner.id,recommendedId:recommendation(rows),completed,total};
}
