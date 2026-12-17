import {Globe,airModels,normalizeHardware} from './physics.js?v=1.11.2';
import {makeReport,addSession,simulateSession} from './statistics.js?v=1.11.2';
import {normalizeDimensions} from './dimensions.js?v=1.11.2';
import {metrics,addCalibrationSession,seedPlan} from './calibration.js?v=1.11.2';
import {progressiveOptions,runProgressive} from './progressive.js?v=1.11.2';
self.onmessage=({data})=>{try{const options=progressiveOptions(data,airModels),total=data.total===90?90:75,base={total,physics:{...data.physics},dimensions:normalizeDimensions(data.dimensions,total)};const report=runProgressive(options,base,{simulate:(p,d,s,m,t)=>simulateSession(Globe,p,d,s,m,t),makeReport,addSession,metrics,addCalibrationSession,seedPlan,normalizeHardware,emit:m=>self.postMessage(m)});self.postMessage({type:'done',report})}catch(e){self.postMessage({type:'error',message:String(e.message||e)})}};
