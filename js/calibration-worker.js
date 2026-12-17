import {Globe} from './physics.js?v=1.11.2';
import {makeReport,addSession,simulateSession} from './statistics.js?v=1.11.2';
import {normalizeDimensions} from './dimensions.js?v=1.11.2';
import {normalizeCalibration,runCalibration,sameBaseline} from './calibration.js?v=1.11.2';
self.onmessage=({data})=>{
 try{
  const options=normalizeCalibration(data),base={total:options.total,physics:{...data.physics},dimensions:normalizeDimensions(data.dimensions,options.total)},resume=data.resume||null;
  if(resume&&(resume.schema!==2||resume.engine!=='1.11.2'||!sameBaseline(resume.base,base)||JSON.stringify(resume.options)!==JSON.stringify(options)))throw Error('Progresso salvo incompatível com esta versão ou configuração.');
  const report=runCalibration(options,base,{simulate:(physics,dimensions,seed,mode,total)=>simulateSession(Globe,physics,dimensions,seed,mode,total),makeReport,addSession,emit:message=>self.postMessage(message)},resume);
  self.postMessage({type:'done',report});
 }catch(e){self.postMessage({type:'error',message:String(e.message||e)})}
};
