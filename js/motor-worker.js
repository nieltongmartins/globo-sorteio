import {Globe,airModels} from './physics.js?v=1.11.0';
import {makeReport,addSession,simulateSession,sessionSeed} from './statistics.js?v=1.11.0';
import {normalizeDimensions} from './dimensions.js?v=1.9.0';
import {comparisonPlan,comparisonOptions,compareSummary} from './motor-comparison.js?v=1.11.0';
self.onmessage=({data})=>{try{
 const options=comparisonOptions(data),total=data.total===90?90:75,base={total,physics:{...data.physics},dimensions:normalizeDimensions(data.dimensions,total)},plan=comparisonPlan(airModels,options.fins,options.selected),rows=[],seeds=Array.from({length:options.sessions},(_,i)=>sessionSeed(options.seed,i));
 let completed=0;const count=plan.length*seeds.length;
 for(const combo of plan){const physics={...base.physics,...combo},r=makeReport({total}),sequences=[];for(const seed of seeds){const s=simulateSession(Globe,physics,base.dimensions,seed,options.mode,total);addSession(r,s);sequences.push(s.draws);completed++;if(completed%10===0)self.postMessage({type:'progress',combo,completed,count})}
 rows.push({...combo,physics,...compareSummary(r,total,sequences)});self.postMessage({type:'row',row:rows.at(-1),completed,count})}
 self.postMessage({type:'done',report:{schema:1,engine:'1.11.0',options,base,seeds,rows,completed,count}});
}catch(e){self.postMessage({type:'error',message:String(e.message||e)})}};
