import {normalizeManagement,eligibleCards} from './studio-pro.js?v=2.0.0';
import {validateBatch} from './cards-model.js?v=2.0.0';
import {normalizeNarration} from './bingo-estimate.js?v=1.13.1';
const range=n=>Array.from({length:n},(_,i)=>i);
const masks={
 rows:range(5).map(r=>range(5).map(c=>r*5+c)),
 columns:range(5).map(c=>range(5).map(r=>r*5+c)),
 diagonals:[range(5).map(i=>i*6),range(5).map(i=>i*4+4)],
 outerCorners:[[0,4,20,24]],innerCorners:[[6,8,16,18]]
};
const pop=v=>{let n=0;for(;v;v&=v-1)n++;return n};
const mask=positions=>positions.reduce((v,i)=>v|1<<i,0);
export function readLot(raw){
 const batch=validateBatch(raw?.batch||raw);
 // Rebuild trusted data instead of retaining arbitrary import fields.
 const clean={schema:batch.schema,version:batch.version,id:batch.id,mode:batch.mode,centerFree:batch.centerFree,ordered:batch.ordered,createdAt:typeof batch.createdAt==='string'?batch.createdAt.slice(0,40):'',cards:batch.cards.map(c=>({id:c.id,number:c.number,strip:batch.mode===90?c.strip:null,cells:[...c.cells]}))};
 return {batch:clean,management:normalizeManagement(raw.management,clean),name:typeof raw.name==='string'?raw.name.slice(0,140):clean.id,copies:Number.isInteger(raw.copies)&&raw.copies>=1&&raw.copies<=100?raw.copies:1};
}
async function hash(data){
 const bytes=new TextEncoder().encode(JSON.stringify(data));
 const digest=await crypto.subtle.digest('SHA-256',bytes);
 return [...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('');
}
export function cardIdentity(lot){const b=lot.batch;return hash([b.id,b.mode,b.centerFree,b.cards.map(c=>c.cells)])}
export async function lotIdentity(lot){const b=lot.batch,m=normalizeManagement(lot.management,b),ids=eligibleCards(b,m).map(c=>c.id),id=await cardIdentity(lot);return ids.length===b.cards.length&&!m.customEnabled?id:hash([id,ids,m.customEnabled?m.patterns:null,m.customEnabled?m.patternMode:null])}
export function compileLot(lot,settings){
 const b=lot.batch,m=normalizeManagement(lot.management,b),eligible=eligibleCards(b,m),c=normalizeNarration({...settings,centerFree:b.centerFree,cards:eligible.length},b.mode);
 const fixed=!m.customEnabled&&c.prize==='partial'&&c.partialMode==='fixed';
 const full=!m.customEnabled&&c.prize==='full',min=full?1:c.minPatterns;
 const groups=m.customEnabled?m.patterns:full?[{name:'Cartela cheia',positions:range(b.mode===75?25:27)}]:b.mode===90?range(3).map(r=>({name:'Linha '+(r+1),positions:range(9).map(i=>r*9+i)})):c.patterns.flatMap(k=>masks[k].map((positions,i)=>({name:({rows:'Linha',columns:'Coluna',diagonals:'Diagonal',outerCorners:'Cantos externos',innerCorners:'Cantos internos'})[k]+(masks[k].length>1?' '+(i+1):''),positions})));
 const cards=eligible.map(card=>{
  const valid=mask(card.cells.flatMap((n,i)=>n===null?[]:[i]));
  const patterns=groups.map(g=>({name:g.name,mask:mask(g.positions)&valid}));
  const candidates=fixed?[]:m.customEnabled?(m.patternMode==='all'?[patterns.reduce((v,p)=>v|p.mask,0)]:patterns.map(p=>p.mask)):min===1?patterns.map(p=>p.mask):patterns.flatMap((p,i)=>patterns.slice(i+1).map(q=>p.mask|q.mask));
  return {card,valid,patterns,candidates:[...new Set(candidates)]};
 });
 return {lot,c,fixed,cards};
}
export function evaluateLot(compiled,drawn,{detailId=null}={}){
 const {lot,c,fixed,cards}=compiled,seen=new Set(drawn),total=lot.batch.mode;
 let winners=0,near1=0,near2=0,minimum=Infinity,detail=null;const winningIds=[],nextBalls=new Set();
 for(const {card,valid,patterns,candidates} of cards){
  let marked=0;card.cells.forEach((n,i)=>{if(seen.has(n))marked|=1<<i});
  const remaining=valid&~marked,matched=pop(marked&valid);
  let missing=Infinity,best=0,completion=0;
  if(fixed){missing=Math.max(0,c.custom-matched);best=remaining;if(missing===1)completion=remaining}
  else for(const m of candidates){const miss=m&remaining,d=pop(miss);if(d<missing){missing=d;best=miss}if(d===1)completion|=miss}
  minimum=Math.min(minimum,missing);
  if(missing===0){winners++;winningIds.push(card.id)}
  if(missing===1){near1++;card.cells.forEach((n,i)=>{if(completion&1<<i)nextBalls.add(n)})}
  if(missing===2)near2++;
  if(card.id===detailId)detail={card,matched,missing,needed:card.cells.filter((n,i)=>best&1<<i),completed:patterns.filter(p=>!(p.mask&remaining)).map(p=>p.name),fixed};
 }
 return {winners,winningIds,near1,near2,minimum,detail,nextChance:winners||seen.size>=total?0:nextBalls.size/(total-seen.size),total:cards.length};
}
// Lot handoff and active lot are separate: Studio cannot replace an ongoing game.
const dbName='globo-bingo-lot-integration';
function open(){return new Promise((resolve,reject)=>{const req=indexedDB.open(dbName,1);req.onupgradeneeded=()=>req.result.createObjectStore('lots');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Feche outra aba que esteja atualizando os lotes.'))})}
export async function writeLot(key,raw){
 const lot=raw===null?null:readLot(raw),db=await open();
 try{await new Promise((resolve,reject)=>{const tx=db.transaction('lots','readwrite');tx.objectStore('lots').put(lot,key);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}finally{db.close()}return lot;
}
export async function loadLot(key){
 const db=await open();try{return await new Promise((resolve,reject)=>{const req=db.transaction('lots','readonly').objectStore('lots').get(key);req.onsuccess=()=>resolve(req.result?readLot(req.result):null);req.onerror=()=>reject(req.error)})}finally{db.close()}
}
