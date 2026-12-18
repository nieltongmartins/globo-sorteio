// QR only contains a public card identifier, never personal data.
import {cardIdentity,loadLot} from './card-lots.js?v=2.0.0';
const prefix='https://nieltongmartins.github.io/globo-sorteio/cadastro.html#';
const idPattern=/^[-A-Za-z0-9_]{1,64}-\d{5}$/;
export function cardRegistrationUrl(id){if(!idPattern.test(id))throw Error('Código inválido');return prefix+id}
export function cardIdFromScan(raw){
 const text=String(raw??'').trim();
 if(idPattern.test(text))return text;
 try{const url=new URL(text),id=decodeURIComponent(url.hash.slice(1));if(['https:','http:'].includes(url.protocol)&&url.pathname.endsWith('/cadastro.html')&&idPattern.test(id))return id}catch{}
 return null;
}
export function findCard(lot,raw){
 const code=String(raw??'').trim(),full=cardIdFromScan(code);
 if(!lot)return null;
 return /^\d{1,5}$/.test(code)?lot.batch.cards[Number(code)-1]||null:full?lot.batch.cards.find(c=>c.id.toUpperCase()===full.toUpperCase())||null:null;
}
export function normalizeBuyer(raw){
 const name=typeof raw?.name==='string'?raw.name.trim():'',phone=typeof raw?.phone==='string'?raw.phone.trim():'';
 if(!name||name.length>100)throw Error('Informe um nome de até 100 caracteres.');
 if(phone.length>30||phone&&!/^[+\d ()-]+$/.test(phone))throw Error('Informe um telefone válido ou deixe em branco.');
 return {name,phone};
}
const key=(identity,id)=>identity+':'+id;
function open(){return new Promise((resolve,reject)=>{const req=indexedDB.open('globo-bingo-buyers',1);req.onupgradeneeded=()=>req.result.createObjectStore('buyers');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Feche outra aba de cadastro.'))})}
async function op(mode,action){const db=await open();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('buyers',mode),r=action(tx.objectStore('buyers'));tx.oncomplete=()=>resolve(r.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}finally{db.close()}}
export async function getBuyer(identity,id){if(!identity||!id)return null;return await op('readonly',s=>s.get(key(identity,id)))||null}
export async function saveBuyer(identity,id,raw){if(!/^[a-f0-9]{64}$/.test(identity)||!idPattern.test(id))throw Error('Cartela inválida');const data={...normalizeBuyer(raw),updatedAt:new Date().toISOString()};await op('readwrite',s=>s.put(data,key(identity,id)));return data}
export async function deleteBuyer(identity,id){await op('readwrite',s=>s.delete(key(identity,id)))}
export async function locateBuyerCard(raw){
 const candidates=await Promise.all([loadLot('active'),loadLot('inbox')]),matches=[];
 for(const lot of candidates){if(!lot)continue;const card=findCard(lot,raw);if(card){const identity=await cardIdentity(lot);if(!matches.some(m=>m.identity===identity))matches.push({lot,card,identity})}}
 if(matches.length>1)throw Error('Código ambíguo: existe em mais de um lote. Vincule o lote correto e use o código completo.');
 return matches[0]||null;
}
