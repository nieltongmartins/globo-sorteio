// Presentation-only commands; no draw number, RNG, physical settings or reset.
const limits={speed:[.25,3],hold:[0,60],rackHold:[0,60],transition:[.5,3],interval:[1.5,60]};
export const holdModes=['off','exhibit','rack','both'];
export function normalizeCommand(raw){
 if(!raw||typeof raw!=='object')return null;
 const {type,value}=raw;
 if(type==='pause'||type==='auto')return typeof value==='boolean'?{type,value}:null;
 if(type==='bingo')return ['check','confirmed','resume'].includes(value)?{type,value}:null;
 if(type==='holdMode')return holdModes.includes(value)?{type,value}:null;
 if(Object.hasOwn(limits,type)){const [lo,hi]=limits[type];return typeof value==='number'&&Number.isFinite(value)&&value>=lo&&value<=hi?{type,value}:null}
 return null;
}
export function validEnvelope(raw,now){return !!raw&&typeof raw.id==='string'&&/^[a-f0-9]{32}$/.test(raw.id)&&Number.isFinite(raw.sentAt)&&Math.abs(now-raw.sentAt)<=10000&&!!normalizeCommand(raw)}
export function randomToken(source=crypto){return Array.from(source.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')}
export const validRoom=id=>typeof id==='string'&&/^[a-f0-9]{32}$/.test(id);
export class PresentationControl{
 constructor(){this.paused=false;this.speed=1;this.holdMode='off';this.handled=new WeakMap()}
 clear(){this.paused=false;this.holdMode='off';this.handled=new WeakMap()}
 pause(value,controller){this.paused=value;if(!value&&controller)this.handled.set(controller,controller.name)}
 blocked(controller){if(this.paused)return true;if(!controller)return false;const name=controller.name,match=(name==='exhibit_hold'&&['exhibit','both'].includes(this.holdMode))||(name==='rack_showcase'&&['rack','both'].includes(this.holdMode));if(match&&this.handled.get(controller)!==name){this.handled.set(controller,name);this.paused=true;return true}return false}
}
export function applyLiveTiming(controller,options){if(controller){for(const k of ['hold','rackHold','transition'])controller.options[k]=options[k]}}
