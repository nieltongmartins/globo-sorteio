import {Globe} from './physics.js?v=1.10.0';
import {normalizeLab,sessionSeed,simulateSession,makeReport,addSession,summarize} from './statistics.js?v=1.10.0';
import {normalizeDimensions} from './dimensions.js?v=1.10.0';
self.onmessage=({data})=>{
 try{const config=normalizeLab(data),physics={...data.physics},dimensions=normalizeDimensions(data.dimensions,config.total),r=makeReport({...config,physics,dimensions});
 for(let i=0;i<config.sessions;i++){
  addSession(r,simulateSession(Globe,physics,dimensions,sessionSeed(config.seed,i),config.mode,config.total));
  if(i===0||i%10===9||i+1===config.sessions)self.postMessage({type:'progress',report:summarize(r)});
 }
 self.postMessage({type:'done',report:summarize(r)});
 }catch(e){self.postMessage({type:'error',message:String(e.message||e)})}
};
