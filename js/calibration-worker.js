import {Globe} from './physics.js?v=1.8.0';
import {makeReport,addSession,simulateSession} from './statistics.js?v=1.8.0';
import {normalizeDimensions} from './dimensions.js?v=1.8.0';
import {normalizeCalibration,candidates,seedPlan,metrics,addCalibrationSession,rankCandidates,recommendation} from './calibration.js?v=1.8.0';
self.onmessage=({data})=>{
 try{
 const options=normalizeCalibration(data),base={total:options.total,physics:{...data.physics},dimensions:normalizeDimensions(data.dimensions,options.total)};
 const plan=seedPlan(options.seed,options.screen,options.validate),list=candidates(base.physics,options.candidates,options.seed),rows=[];
 let completed=0,total=options.candidates*options.screen+2*options.validate;
 function notify(stage,id,force=false){if(force||completed%10===0)self.postMessage({type:'progress',stage,id,completed,total,rows:rankCandidates(rows)})}
 function evaluate(candidate,seeds,mode,stage){const r=makeReport({total:base.total});for(const seed of seeds){addCalibrationSession(r,simulateSession(Globe,candidate.physics,base.dimensions,seed,mode,base.total),base.total,addSession);completed++;notify(stage,candidate.id)}return metrics(r,base.total,mode)}
 for(const candidate of list){const screen=evaluate(candidate,plan.screen,'first','triagem');rows.push({...candidate,screen});notify('triagem',candidate.id,true)}
 const winner=rankCandidates(rows)[0],baseline=rows.find(x=>x.id===0);
 const finalists=winner.id===0?[baseline]:[winner,baseline];total=completed+finalists.length*options.validate;
 for(const candidate of finalists){candidate.validation=evaluate(candidate,plan.validate,'five','validação');notify('validação',candidate.id,true)}
 self.postMessage({type:'done',report:{schema:1,options,base,seeds:plan,rows:rankCandidates(rows),recommendedId:recommendation(rows),completed,total}});
 }catch(e){self.postMessage({type:'error',message:String(e.message||e)})}
};
