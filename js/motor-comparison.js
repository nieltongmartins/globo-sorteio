// Controlled comparisons. No access to the live draw.
export const reference={total:75,physics:{power:26,suction:24,turbulence:55,mass:1.5,gravity:9.8,friction:.24,wallFriction:.12,bounce:.67,drag:.22,swirl:.32,compensation:.65,mixSeconds:1.5},dimensions:{ballRadius:.17,globeRadius:2.25,tubeRadius:.24,tubeOpacity:.12}};
export function comparisonPlan(models,fins=true,selected=null){return Object.keys(models).filter(k=>!selected||selected.includes(k)).flatMap(airModel=>(fins?[false,true]:[false]).map(deflectors=>({airModel,deflectors})))}
export function comparisonOptions(raw={}){const mode=['first','five','full'].includes(raw.mode)?raw.mode:'first',max=mode==='full'?100:mode==='five'?1000:5000;return {mode,sessions:Math.max(1,Math.min(max,Math.floor(Number(raw.sessions)||500))),seed:(Number(raw.seed)>>>0)||1,fins:raw.fins!==false,selected:Array.isArray(raw.selected)?raw.selected.filter(x=>typeof x==='string'):null}}
export function chiSurvival(x,df){
 if(!Number.isFinite(x)||x<0||df<=0)return null;
 // Wilson-Hilferty approximation to chi-square tail, adequate for 74/89 df.
 const z=(Math.cbrt(x/df)-(1-2/(9*df)))/Math.sqrt(2/(9*df)),a=Math.abs(z),t=1/(1+.2316419*a);
 const tail=.3989422804014327*Math.exp(-a*a/2)*t*(.319381530+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));
 return z>=0?tail:1-tail;
}
export function sequenceDiagnostics(sequences,total){
 const complete=sequences.filter(s=>s.length&&new Set(s).size===s.length),groups=5,groupSize=total/groups;
 let pairs=0,same=0,adjacent=0,sum=0,sumSq=0;const pairCounts=Array.from({length:total},()=>Array(total).fill(0)),groupTransitions=Array.from({length:5},()=>Array(5).fill(0));
 for(const seq of complete)for(let i=1;i<seq.length;i++){const a=seq[i-1],b=seq[i],d=Math.abs(a-b),ga=Math.floor((a-1)/groupSize),gb=Math.floor((b-1)/groupSize);pairs++;sum+=d;sumSq+=d*d;same+=Number(ga===gb);adjacent+=Number(d===1);pairCounts[a-1][b-1]++;groupTransitions[ga][gb]++}
 return {pairs,sameGroup:same,expectedSameGroup:pairs*(groupSize-1)/(total-1),adjacentNumbers:adjacent,expectedAdjacent:pairs*2/total,meanDistance:pairs?sum/pairs:null,expectedDistance:(total+1)/3,pairCounts,groupTransitions};
}
export function blockDiagnostics(positions,total,sessions){
 if(positions.length!==total||sessions<1)return [];
 const size=total/5,e=sessions*size/total;
 return Array.from({length:5},(_,i)=>{const counts=Array(total).fill(0);for(const row of positions.slice(i*size,(i+1)*size))row.forEach((n,j)=>counts[j]+=n);const chi=e>=5?counts.reduce((s,n)=>s+(n-e)**2/e,0)/((total-size)/(total-1)):null;return {start:i*size+1,end:(i+1)*size,counts,chi,p:chi===null?null:chiSurvival(chi,total-1)}})
}
export function compareSummary(r,total,sequences){
 const n=r.first.reduce((a,b)=>a+b,0),df=total-1,expected=n/total,chi=expected>=5?r.first.reduce((s,v)=>s+(v-expected)**2/expected,0):null;
 const good=sequences.filter(s=>s.length>=5&&new Set(s).size===s.length),counts=Array(total).fill(0);for(const s of good)for(const v of s.slice(0,5))counts[v-1]++;
 const e=good.length*5/total,earlyChi=e>=5?counts.reduce((s,v)=>s+(v-e)**2/e,0)/((total-5)/(total-1)):null;
 const positionChi=r.positions.map((row,i)=>{const ex=r.positionSamples[i]/total;return ex>=5?row.reduce((s,v)=>s+(v-ex)**2/ex,0):null});
 const p=chi===null?null:chiSurvival(chi,df),earlyP=earlyChi===null?null:chiSurvival(earlyChi,df),posP=positionChi.map(v=>v===null?null:chiSurvival(v,df));
 const warning=posP.some(v=>v!==null&&v<.05/Math.max(1,posP.filter(v=>v!==null).length));
 const failureRate=r.attempted?r.timeouts/r.attempted:0;
 const full=sequences.filter(s=>s.length===total&&new Set(s).size===total),fullPositions=Array.from({length:total},()=>Array(total).fill(0));for(const s of full)s.forEach((v,i)=>fullPositions[i][v-1]++);
 return {...r,chi,earlyChi,p,earlyP,positionChi,posP,positionWarning:warning,failureRate,meanCapture:r.captures?r.totalSeconds/r.captures:null,diagnosis:r.duplicates||failureRate>.01?'Falha operacional':p!==null&&p<.05||earlyP!==null&&earlyP<.05||warning?'Investigar':p===null?'Amostra insuficiente':'Sem alerta nesta amostra',sequences,sequence:sequenceDiagnostics(sequences,total),blocks:blockDiagnostics(fullPositions,total,full.length),completeFull:full.length};
}
