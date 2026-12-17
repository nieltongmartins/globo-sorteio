// Safe ranges retain the existing tube and rack geometry.
const clamp=(v,d,min,max)=>typeof v==='number'&&Number.isFinite(v)?Math.max(min,Math.min(max,v)):d;
export function normalizeDimensions(raw={},total=75){
 if(!raw||typeof raw!=='object')raw={};
 return {ballRadius:clamp(raw.ballRadius,total===90 ? .145:.17,.145,total===90 ? .145:.17),globeRadius:clamp(raw.globeRadius,2.25,2.15,2.35),tubeRadius:clamp(raw.tubeRadius,.237,.215,.255),tubeOpacity:clamp(raw.tubeOpacity,.20,.08,.35)};
}
export function floorRadius(R,cy=3.05,floor=1.17){return Math.sqrt(Math.max(0,R*R-(cy-floor)**2))}
export function sizeRatio(d){return d.ballRadius/.17}
export function dimensionsEqual(a,b){return Object.keys(normalizeDimensions()).every(k=>a[k]===b[k])}
