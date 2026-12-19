// Pure Studio 2.0 helpers. No drawing or browser storage side effects.
export const cardStatuses=Object.freeze({available:'Disponível',sold:'Vendida',cancelled:'Cancelada'});
export const patternPresets=Object.freeze({
 x:[0,4,6,8,12,16,18,20,24],frame:[0,1,2,3,4,5,9,10,14,15,19,20,21,22,23,24],
 cross:[2,7,10,11,12,13,14,17,22],t:[0,1,2,3,4,7,12,17,22],corners:[0,4,20,24],diamond:[2,6,8,10,14,16,18,22]
});
export function normalizeManagement(raw,batch){
 const r=raw&&typeof raw==='object'?raw:{},statuses={};
 for(const c of batch.cards){const value=r.statuses?.[c.id];if(value==='sold'||value==='cancelled')statuses[c.id]=value}
 const patterns=[];const unique=new Set();
 if(batch.mode===75&&Array.isArray(r.patterns))for(const item of r.patterns.slice(0,20)){
  if(!Array.isArray(item?.positions))continue;
  const positions=[...new Set(item.positions.filter(n=>Number.isInteger(n)&&n>=0&&n<25))].sort((a,b)=>a-b);
  const real=positions.filter(n=>!batch.centerFree||n!==12);const key=real.join(',');
  if(real.length<2||unique.has(key))continue;
  unique.add(key);patterns.push({name:typeof item.name==='string'&&item.name.trim()?item.name.trim().slice(0,70):'Padrão '+(patterns.length+1),positions});
 }
 const printHistory=Array.isArray(r.printHistory)?r.printHistory.slice(-60).filter(x=>x&&Number.isInteger(x.start)&&Number.isInteger(x.end)&&x.start>0&&x.end>=x.start).map(x=>({start:x.start,end:x.end,date:String(x.date||'').slice(0,40),kind:x.kind==='pdf'?'pdf':'print',cardId:typeof x.cardId==='string'&&batch.cards.some(c=>c.id===x.cardId)?x.cardId:null})):[];
 return {statuses,eligibility:r.eligibility==='sold'?'sold':'all',patterns,customEnabled:batch.mode===75&&r.customEnabled===true&&patterns.length>0,patternMode:r.patternMode==='all'?'all':'any',sealed:r.sealed===true,printHistory};
}
export function eligibleCards(batch,management){
 const m=normalizeManagement(management,batch);
 return batch.cards.filter(c=>m.eligibility==='sold'?m.statuses[c.id]==='sold':m.statuses[c.id]!=='cancelled');
}
export function lotCounts(batch,management){
 const m=normalizeManagement(management,batch);let sold=0,cancelled=0;for(const c of batch.cards){if(m.statuses[c.id]==='sold')sold++;if(m.statuses[c.id]==='cancelled')cancelled++}
 return {total:batch.cards.length,sold,cancelled,available:batch.cards.length-sold-cancelled,eligible:m.eligibility==='sold'?sold:batch.cards.length-cancelled};
}
export function printPlan({cards,copies,slots,start=1,end,duplex=false}){
 if(![cards,copies,slots].every(n=>Number.isSafeInteger(n)&&n>0)||cards>10000||copies>100||slots>900)throw Error('Quantidade inválida.');
 const impressions=cards*copies,pages=Math.ceil(impressions/slots);end=end??pages;
 if(!Number.isInteger(start)||!Number.isInteger(end)||start<1||end<start||end>pages)throw Error('Selecione um intervalo válido.');
 return {impressions,pages,selectedPages:end-start+1,selectedCards:Math.min(impressions,end*slots)-(start-1)*slots,sides:(end-start+1)*(duplex?2:1)};
}
export function relativeBounds(o){
 const a=o.rotation*Math.PI/180,c=Math.cos(a),s=Math.sin(a),w=Math.abs(o.w*c)+Math.abs(o.h*s),h=Math.abs(o.w*s)+Math.abs(o.h*c);
 return {x:o.x+(o.w-w)/2,y:o.y+(o.h-h)/2,w,h};
}
function luminance(hex){const nums=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return nums[0]*.2126+nums[1]*.7152+nums[2]*.0722}
function blend(a,b,k){return '#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-k)+parseInt(b.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('')}
export function contrastRatio(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
export function printPreflight(p,paperSize){
 const {w,h}=paperSize(p.paper),warnings=new Set(),cols=p.batch.mode===75?5:9,rows=p.batch.mode===75?5:3;
 const bounds=p.slots.map(relativeBounds);
 for(let i=0;i<p.slots.length;i++){
  const o=p.slots[i],s=o.style||p.style,b=bounds[i],cw=(o.w-s.padding*2-(cols-1)*s.gap)/cols,ch=(o.h-s.padding*2)/(rows+(s.header&&p.batch.mode===75?1:0)+1);
  if(b.x<0||b.y<0||b.x+b.w>w+.01||b.y+b.h>h+.01)warnings.add('Cartelas ultrapassam a folha.');
  const font=cardTypography(s,o,p.batch.mode).number;
  if(cw<6||ch<6||font<1.5||font>Math.min(cw,ch)*.85)warnings.add('Números podem ficar muito pequenos ou cortados.');
  if(s.showId&&o.w<42)warnings.add('Código de identificação pode ficar pequeno.');
  if((s.showQR&&Math.min(s.qrSize,o.w*.25)<15)||(p.batch.centerFree&&s.centerMode==='qr'&&Math.min(cw,ch)*s.centerSize/100<15))warnings.add('QR Code pequeno: teste a leitura na impressão física.');
  if(s.palette.some(c=>contrastRatio(s.text,blend(s.background,c,s.colorOpacity/100))<3))warnings.add('Há combinações de baixo contraste nos números.');
  if(!s.showId&&!s.showNumber&&!s.showQR&&!(p.batch.centerFree&&s.centerMode==='qr'))warnings.add('Cartelas sem identificação impressa.');
  for(let j=i+1;j<bounds.length;j++){const q=bounds[j];if(Math.min(b.x+b.w,q.x+q.w)-Math.max(b.x,q.x)>.3&&Math.min(b.y+b.h,q.y+q.h)-Math.max(b.y,q.y)>.3){warnings.add('Possível sobreposição entre cartelas.');break}}
 }
 return [...warnings];
}
// Geometry helpers operate only on an explicit selection and do not mutate numbers.
export function alignObjects(objects,action,paper){
 if(objects.length===0||objects.some(o=>o.locked))throw Error('Selecione elementos desbloqueados.');
 const b=objects.map(relativeBounds),minX=Math.min(...b.map(x=>x.x)),maxX=Math.max(...b.map(x=>x.x+x.w)),minY=Math.min(...b.map(x=>x.y)),maxY=Math.max(...b.map(x=>x.y+x.h));
 if(action==='spread-x'||action==='spread-y'){
  if(objects.length<3)throw Error('Selecione pelo menos três elementos.');
  const axis=action==='spread-x'?'x':'y',extent=axis==='x'?'w':'h',list=objects.map((o,i)=>({o,b:b[i]})).sort((a,b)=>a.b[axis]-b.b[axis]),span=axis==='x'?maxX-minX:maxY-minY,gap=(span-list.reduce((sum,v)=>sum+v.b[extent],0))/(list.length-1);
  let next=list[0].b[axis];for(const {o,b} of list){o[axis]+=next-b[axis];next+=b[extent]+gap}return;
 }
 const lone=objects.length===1,loX=lone?0:minX,hiX=lone?paper.w:maxX,loY=lone?0:minY,hiY=lone?paper.h:maxY;
 objects.forEach((o,i)=>{const q=b[i];if(action==='left')o.x+=loX-q.x;else if(action==='right')o.x+=hiX-q.x-q.w;else if(action==='center-x')o.x+=(loX+hiX-q.w)/2-q.x;else if(action==='top')o.y+=loY-q.y;else if(action==='bottom')o.y+=hiY-q.y-q.h;else if(action==='center-y')o.y+=(loY+hiY-q.h)/2-q.y});
}



// Positive values retain the legacy fixed millimetres; negatives are a
// percentage reduction of each slot's automatic type size.
export const MIN_FONT_ADJUSTMENT=-90;
export function resolveFontSize(value,automatic){
 const v=Number(value);
 if(!Number.isFinite(v)||v===0)return automatic;
 return v<0?automatic*(1+Math.max(MIN_FONT_ADJUSTMENT,v)/100):Math.min(25,v);
}
export function cardTypography(s,slot,mode){
 const cols=mode===75?5:9,rows=mode===75?5:3;
 const base=Math.max(.6,Math.min((slot.w-s.padding*2)/cols,(slot.h-s.padding*2)/(rows+(mode===75&&s.header?1:0)+1)));
 return {
  number:resolveFontSize(s.numberSize,base*.66),
  title:resolveFontSize(s.titleSize,Math.max(.8,base*.28)),
  header:resolveFontSize(s.headerSize,base*.65),
  footer:resolveFontSize(s.footerSize,Math.max(.7,base*.25))
 };
}
