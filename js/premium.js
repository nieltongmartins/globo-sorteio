// Presentation geometry and finishes: never change the simulation.
export const rack={columns:15,rows:5,pitchX:.35,pitchY:.41,firstX:.68,bottomY:.65,ballZ:.93,ringZ:.73,ringRadius:.158,ringThickness:.007};
export function rackSlot(n,total=75){if(!Number.isInteger(n)||n<1||n>total)throw RangeError('rack position');const columns=total/5,pitch=total===90 ? .295:rack.pitchX;return [(total===90 ? .58:rack.firstX)+(n-1)%columns*pitch,rack.bottomY+(4-Math.floor((n-1)/columns))*rack.pitchY,rack.ballZ]}
export function cleanRackView(phase,progress,follow,enabled){return !!follow&&!!enabled&&(phase==='rack_showcase'||(phase==='rack_approach'&&progress>=.86))}
export const themes={
 classic:{name:'Signature Classic',background:'#101b27',floor:'#27323c',body:'#263746',metal:'#a5b5c3',trim:'#b6a17c',accent:'#69e6dc',glow:'#43d9e4',rack:'#101c28'},
 neon:{name:'Signature Neon',background:'#100e25',floor:'#201e38',body:'#1c2440',metal:'#7a93bc',trim:'#a78bfa',accent:'#62f3ff',glow:'#60dfff',rack:'#11182b'},
 gold:{name:'Signature Gold',background:'#20170f',floor:'#33291e',body:'#32271b',metal:'#b5a17b',trim:'#d8b66a',accent:'#e8c577',glow:'#f4c870',rack:'#211a14'},
 broadcast:{name:'Signature Broadcast',background:'#0a1830',floor:'#162d48',body:'#142b45',metal:'#aec9df',trim:'#8eb9e5',accent:'#6cb5ff',glow:'#64acff',rack:'#0d1d30'}
};
export function normalizeTheme(value){return typeof value==='string'&&Object.hasOwn(themes,value)?value:'classic'}
export function smoothStep(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
export function rackCamera(aspect,fov=26){const t=Math.tan(fov*Math.PI/360),distance=1.045*Math.max(2.36/(2*t),5.83/(2*t*Math.max(.1,aspect)));return {fov,distance,target:[2.97,1.48,rack.ballZ]}}
