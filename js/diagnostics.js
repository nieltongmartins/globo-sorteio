// Continuous diagnostics: at most one ball in the front and one in the rear.
export const frontStages=['entry','lift','front_ramp'];
export function canFeed(tracks){return tracks.length<2&&!tracks.some(t=>frontStages.includes(t.controller.name))}
export function canAdvance(track,tracks){return !(track.controller.name==='front_ramp'&&track.controller.progress>=.82&&tracks.some(t=>t!==track&&!frontStages.includes(t.controller.name)))}
export function normalizeLimit(value,total){const n=Math.floor(Number(value));return Number.isFinite(n)&&n>0?Math.min(total,n):total}
export function newAudit(config,mode='normal',at=new Date().toISOString()){return {schema:1,mode,startedAt:at,config,events:[],drawn:[],endedAt:null,reason:null}}
export function logAudit(a,type,elapsed,detail={}){if(!a||a.endedAt)return;const event={type,elapsed:Math.round(elapsed*1000)/1000,...detail};a.events.push(event);if(type==='draw')a.drawn.push(detail.number)}
export function endAudit(a,reason,at=new Date().toISOString()){if(a&&!a.endedAt){a.endedAt=at;a.reason=reason}return a}
export function appendArchive(records,record){return [...(Array.isArray(records)?records:[]).filter(x=>x?.schema===1&&x.endedAt),record].slice(-20)}
