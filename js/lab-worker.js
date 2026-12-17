import {compareSummary} from './motor-comparison.js?v=1.10.0';
import {Globe} from './physics.js?v=1.10.0';
import {normalizeLab,sessionSeed,simulateSession,makeReport,addSession,summarize} from './statistics.js?v=1.10.0';
import {normalizeDimensions} from './dimensions.js?v=1.10.0';
self.onmessage=({data})=>{
 try{const config=normalizeLab(data),physics={...data.physics},dimensions=normalizeDimensions(data.dimensions,config.total),r=makeReport({...config,physics,dimensions}),sequences=[];
 for(let i=0;i<config.sessions;i++){
  const s=simulateSession(Globe,physics,dimensions,sessionSeed(config.seed,i),config.mode,config.total);addSession(r,s);sequences.push(s.draws);
  if(i===0||i%10===9||i+1===config.sessions)self.postMessage({type:'progress',report:summarize(r)});
 }
 self.postMessage({type:'done',report:{...summarize(r),advanced:compareSummary(r,config.total,sequences)}});
 }catch(e){self.postMessage({type:'error',message:String(e.message||e)})}
};
