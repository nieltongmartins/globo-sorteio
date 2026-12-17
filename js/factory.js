// Factory controls: Original-2, validated in the V1.11 pilot for 75 balls.
// Keep solver defaults and laboratory reference unchanged for reproducibility.
export const original2=Object.freeze({power:26,suction:24,turbulence:55,mass:1.5,gravity:9.8,friction:.24,wallFriction:.12,bounce:.67,drag:.22,swirl:.32,compensation:.65,mixSeconds:1.5,finCount:4,finRadius:.19,finHalf:.23,finHeight:-.12,finInset:.13,finTilt:0,finShape:'rounded',jetCount:6,jetStrength:1,jetPeriod:1,jetAngle:.8,jetPattern:'alternate',multiFlow:.25,endAssist:.8,airModel:'original',deflectors:true});
export const original2Dimensions=Object.freeze({ballRadius:.17,globeRadius:2.25,tubeRadius:.24,tubeOpacity:.12});
export function factoryConfig(){return {total:75,physics:{...original2},dimensions:{...original2Dimensions}}}
export function initialConfig(saved){return saved&&typeof saved==='object'&&!Array.isArray(saved)&&Object.keys(saved).length?saved:factoryConfig()}
export function isOriginal2(physics){return !!physics&&!physics.apsEnabled&&Object.entries(original2).every(([k,v])=>physics[k]===v)}
