// Presentation timing and movement are independent of rendering.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function normalizeCinema(raw={}){
 const c=raw.cinema&&typeof raw.cinema==='object'?raw.cinema:{};
 const flag=k=>c[k]!==false;
 const num=(v,d,min,max)=>typeof v==='number'&&Number.isFinite(v)?clamp(v,min,max):d;
 return {enabled:flag('enabled'),capture:flag('capture'),rear:flag('rear'),exhibit:flag('exhibit'),rack:flag('rack'),highlight:flag('highlight'),returnHome:flag('returnHome'),hold:num(c.hold,5,0,60),rackHold:num(c.rackHold,5,0,60),transition:num(c.transition,1.25,.5,3)};
}
export const sequence=['entry','lift','front_ramp','exhibit_approach','exhibit_hold','rear_ramp','slot_delivery','slot_settle','rack_approach','rack_showcase','return_home'];
export function rackDistance(width,height,aspect,fov,padding=1.12){
 const t=Math.tan(fov*Math.PI/360);return Math.max(height/(2*t),width/(2*t*Math.max(.1,aspect)))*padding;
}
export function canStart({open,pending,returning,presentation,elapsed,nextDraw=0}){return !open&&!pending&&!returning&&!presentation&&elapsed>=nextDraw}
// Sorteia uma única espera por ciclo, independente da aleatoriedade física.
export function randomAutoDelay(maxSeconds,random=Math.random){
 const maximum=Number.isFinite(maxSeconds)?clamp(maxSeconds,.5,60):4;
 return .5+(maximum-.5)*random();
}
export class Presentation{
 constructor(lengths,options={},settings={},fast=false){
  this.fast=fast;this.frontPowered=settings.frontPowered===true;this.sequence=fast?['entry','lift','front_ramp','rear_ramp','slot_delivery','slot_settle']:sequence;
  this.options=normalizeCinema({cinema:options});this.lengths=lengths;
  this.gravity=settings.gravity??9.8;this.friction=settings.friction??.24;this.mass=settings.mass??3;this.suction=settings.suction??78;
  this.phase=0;this.distance=0;this.speed=0;this.time=0;this.elapsed=0;this.done=false;this.confirmed=false;
 }
 get name(){return this.done?'ready':this.sequence[this.phase]}
 duration(){const o=this.options;return ({exhibit_approach:o.transition,exhibit_hold:o.hold,slot_settle:this.fast ? .12:.45,rack_approach:o.transition*1.6,rack_showcase:o.rackHold,return_home:o.transition*1.6})[this.name]}
 get progress(){if(this.done)return 1;const d=this.duration();return d!==undefined?(d?clamp(this.time/d,0,1):1):clamp(this.distance/Math.max(.000001,this.lengths[this.name]||0),0,1)}
 next(){this.phase++;this.distance=0;this.time=0;if(this.phase>=this.sequence.length)this.done=true}
 step(h,slope=0,curvature=0){
  if(this.done||h<=0)return false;this.elapsed+=h;const name=this.name,d=this.duration();let confirm=false;
  if(d!==undefined){this.time+=h;if(this.time+1e-9>=d){if(name==='slot_settle'&&!this.confirmed){this.confirmed=true;confirm=true}this.next()}return confirm}
  const L=this.lengths[name]||0,remaining=Math.max(0,L-this.distance);
  const longFront=name==='front_ramp'&&this.frontPowered;
  const powered=name==='entry'||name==='lift'||name==='rear_ramp'||name==='slot_delivery'||(longFront&&slope>-.85);
  const top=name==='lift'?2.6+this.suction*.018:name==='entry'?2.2:name==='slot_delivery'?1.8:longFront&&slope>-.85?2.7:4.2;
  let target=top;if(!powered){const a=-clamp(slope,-1,1)*this.gravity*5/7-this.friction*.8-.10*this.speed*this.speed*3/Math.max(1,this.mass);target=clamp(this.speed+a*h,.65,top)}
  target=Math.min(target,Math.sqrt(3.6/Math.max(.15,curvature)),Math.max(.28,Math.sqrt(2*3.4*remaining)));
  this.speed+=clamp(target-this.speed,-8*h,6*h);this.distance=Math.min(L,this.distance+Math.max(.15,this.speed)*h);
  if(this.distance>=L-1e-7){this.next();if((name==='front_ramp'&&!this.fast)||name==='slot_delivery')this.speed=0}return false
 }
}
