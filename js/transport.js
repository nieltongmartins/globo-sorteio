// Independent transport controller. Distances are virtual world units.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const phases=['entry','lift','ramp','exhibit','delivery'];
export function rackIndex(number,drawn,mode='number',total=75){
 if(!Number.isInteger(number)||number<1||number>total)throw RangeError('invalid ball');
 if(mode!=='order')return number;
 const i=drawn.indexOf(number);return i<0?drawn.length+1:i+1;
}
export class Transit {
 constructor(lengths,{hold=2,gravity=9.8,friction=.24,suction=78}={}){
  if(lengths.length!==5||lengths.some(x=>!Number.isFinite(x)||x<0))throw Error('invalid route');
  this.lengths=lengths.slice();this.hold=clamp(hold,0,8);this.gravity=gravity;this.friction=friction;this.suction=suction;
  this.phase=0;this.distance=0;this.speed=0;this.wait=0;this.done=false;this.elapsed=0;
 }
 get name(){return this.done?'done':phases[this.phase]}
 get progress(){return this.done?1:this.phase===3?(this.hold?clamp(this.wait/this.hold,0,1):1):clamp(this.distance/Math.max(this.lengths[this.phase],1e-6),0,1)}
 step(dt,slope=0,curvature=0){
  if(this.done||dt<=0)return;this.elapsed+=dt;
  if(this.phase===3){this.wait+=dt;if(this.wait>=this.hold){this.phase=4;this.distance=0;this.speed=0}return}
  const p=this.phase,L=this.lengths[p],remain=Math.max(0,L-this.distance);
  let target=p===0?2.2:p===1?2.6+this.suction*.018:p===4?2.8:5.1;
  if(p===2){const a=-clamp(slope,-1,1)*this.gravity*5/7-this.friction*.9-.12*this.speed*this.speed;
   this.speed=clamp(this.speed+a*dt,.65,Math.min(5.1,Math.sqrt(3.6/Math.max(curvature,.14))));
   target=Math.min(this.speed,Math.max(.5,Math.sqrt(2*3.8*remain)));
  }else if(p===4){target=Math.min(target,Math.max(.35,Math.sqrt(2*3.2*remain)))}
  this.speed+=clamp(target-this.speed,-9*dt,6*dt);
  this.distance=Math.min(L,this.distance+Math.max(.15,this.speed)*dt);
  if(this.distance>=L-1e-7){this.phase++;this.distance=0;if(this.phase===3)this.speed=0;if(this.phase===5)this.done=true}
 }
}
