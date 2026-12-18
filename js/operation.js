// Shared operating modes, settings and recoverable confirmed history.
export function ballCount(value){return Number(value)===90?90:75}
export function groupIndex(n,total=75){return Math.min(4,Math.floor((n-1)/(ballCount(total)/5)))}
export function ballLetter(n,total=75){return ballCount(total)===90?'':'BINGO'[groupIndex(n,total)]}
export function ballLabel(n,total=75){const l=ballLetter(n,total);return (l?l+'-':'')+String(n).padStart(2,'0')}
export const presets={soft:{power:48,turbulence:20,swirl:.25,suction:78},moderate:{power:68,turbulence:35,swirl:.38,suction:78},intense:{power:88,turbulence:60,swirl:.55,suction:88},realistic:{power:60,turbulence:28,swirl:.32,suction:82}};
export function normalizePalette(raw){return Array.from({length:5},(_,i)=>typeof raw?.[i]==='string'&&/^#[0-9a-f]{6}$/i.test(raw[i])?raw[i]:null)}
export function normalizeCamera(raw={}){const n=(v,d,a,b)=>typeof v==='number'&&Number.isFinite(v)?Math.max(a,Math.min(b,v)):d;return {closeFov:n(raw?.closeFov,24,20,36),rackFov:n(raw?.rackFov,26,22,38),angle:n(raw?.angle,24,0,45),height:n(raw?.height,12,5,25)}}
export function validateCheckpoint(raw){
 if(!raw||raw.schema!==1||!Array.isArray(raw.drawn)||!raw.config||![75,90].includes(raw.total))return null;
 const total=raw.total,drawn=raw.drawn;if(drawn.length>total||new Set(drawn).size!==drawn.length||drawn.some(n=>!Number.isInteger(n)||n<1||n>total))return null;
 if(ballCount(raw.config.total)!==total)return null;
 return {schema:1,total,drawn:[...drawn],config:raw.config,savedAt:raw.savedAt,manualAudit:raw.config.operationMode==='manual'&&raw.manualAudit?.schema===1&&raw.manualAudit.mode==='manual'&&!raw.manualAudit.endedAt&&Number.isFinite(Date.parse(raw.manualAudit.startedAt))&&Array.isArray(raw.manualAudit.events)&&raw.manualAudit.events.length<=20000&&Array.isArray(raw.manualAudit.drawn)&&JSON.stringify(raw.manualAudit.drawn)===JSON.stringify(drawn)?raw.manualAudit:null,batchIdentity:typeof raw.batchIdentity==='string'&&/^[a-f0-9]{64}$/.test(raw.batchIdentity)?raw.batchIdentity:null};
}
export function restoreHistory(sim,drawn){
 const set=new Set(drawn);sim.reset();sim.drawn=[...drawn];for(const b of sim.balls)if(set.has(b.n))b.state='stored';sim.status=drawn.length===sim.total?'complete':'idle';
}
