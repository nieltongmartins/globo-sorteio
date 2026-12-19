import {normalizeManagement,MIN_FONT_ADJUSTMENT} from './studio-pro.js?v=2.0.2';
import {groupColors} from './visual.js?v=1.12.2';
// Pure, independent card model. Never imports or mutates the drawing engine.
export const PAPER_SIZES = { A4:[210,297], A3:[297,420], A5:[148,210], Carta:[215.9,279.4], Ofício:[215.9,355.6] };
export const MAX_CARDS = 10000;
export const MODELS = {
 classic:'Clássica colorida', balls:'Bolinhas', sphere:'Bolas 3D', economy:'Econômica', premium:'Premium',
 minimal:'Minimalista', neon:'Neon', retro:'Retrô', hex:'Hexagonal', pill:'Pastilhas', plain:'Sem molduras', gold:'Luxo', premiumGold:'Premium Gold',glass:'Glass Color',festival:'Bingo Festival',neonPro:'Neon Pro',vintage:'Vintage',economyPlus:'Econômica Plus',junina:'Festa Junina',natal:'Natal',religioso:'Encontro de Fé',sport:'Esportivo'
};
const palette75=[...groupColors];
const palette90=[...groupColors,...groupColors.slice(0,4)];
export function cardPaletteIndex(mode,n,position,paletteMode='globe'){return mode===90&&paletteMode==='globe'&&Number.isInteger(n)?Math.min(4,Math.floor((n-1)/18)):position%(mode===90?9:5)}
export function cardColumnPalette(mode){return mode===75?[...groupColors]:Array.from({length:9},(_,i)=>groupColors[Math.min(4,Math.floor((i*10+5-1)/18))])}
const clone=x=>JSON.parse(JSON.stringify(x));
const clamp=(v,min,max,def=min)=>Number.isFinite(Number(v))?Math.min(max,Math.max(min,Number(v))):def;
const int=(v,min,max,def=min)=>Math.round(clamp(v,min,max,def));
const string=(v,max=200,def='')=>typeof v==='string'?v.slice(0,max):def;
const color=(v,def)=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:def;
const pick=(v,list,def)=>list.includes(v)?v:def;
const bool=(v,def)=>typeof v==='boolean'?v:def;
export function randomInt(max){
 if(!Number.isInteger(max)||max<1||max>0x100000000)throw Error('Intervalo aleatório inválido');
 const limit=Math.floor(0x100000000/max)*max,a=new Uint32Array(1);
 do{globalThis.crypto.getRandomValues(a)}while(a[0]>=limit);
 return a[0]%max;
}
function shuffled(list,rng=randomInt){const a=[...list];for(let i=a.length-1;i>0;i--){const j=rng(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
const range=(lo,hi)=>Array.from({length:hi-lo+1},(_,i)=>lo+i);
export function make75(centerFree=true,ordered=true,rng=randomInt){
 const cols=Array.from({length:5},(_,c)=>{
  const a=shuffled(range(c*15+1,c*15+15),rng).slice(0,c===2&&centerFree?4:5);
  if(ordered)a.sort((x,y)=>x-y);if(c===2&&centerFree)a.splice(2,0,null);return a;
 });
 return Array.from({length:25},(_,i)=>cols[i%5][Math.floor(i/5)]);
}
// Six tickets, 15 per ticket, five per row, ascending by column, all 90
// numbers once per strip. Allocate column counts first, then valid rows.
export function make90Strip(rng=randomInt){
 const remaining=[3,4,4,4,4,4,4,4,5], counts=[];
 for(let t=0;t<6;t++){
  const cols=shuffled(range(0,8),rng).sort((a,b)=>remaining[b]-remaining[a]).slice(0,6);
  if(cols.some(c=>remaining[c]===0))throw Error('Distribuição de faixa inválida');
  const row=Array(9).fill(1);for(const c of cols){row[c]++;remaining[c]--}counts.push(row);
 }
 const pools=Array.from({length:9},(_,c)=>shuffled(range(c===0?1:c*10,c===8?90:c*10+9),rng));
 return shuffled(counts,rng).map(count=>{
  // Backtracking over at most nine columns, always exactly five per row.
  const rows=[0,0,0],mask=Array(9);
  function fill(c){
   if(c===9)return rows.every(n=>n===5);
   const choices=count[c]===1?[[0],[1],[2]]:[[0,1],[0,2],[1,2]];
   for(const choice of shuffled(choices,rng)){
    if(choice.some(r=>rows[r]===5))continue;
    choice.forEach(r=>rows[r]++);mask[c]=choice;
    if(rows.every(n=>n<=5&&n+(8-c)>=5)&&fill(c+1))return true;
    choice.forEach(r=>rows[r]--);
   }
   return false;
  }
  if(!fill(0))throw Error('Não foi possível montar as linhas da faixa');
  const cells=Array(27).fill(null);
  count.forEach((k,c)=>{const nums=pools[c].splice(0,k).sort((a,b)=>a-b);[...mask[c]].sort((a,b)=>a-b).forEach((r,i)=>cells[r*9+c]=nums[i])});
  return cells;
 });
}
export function validateCard(cells,mode,centerFree=true,ordered=false){
 if(!Array.isArray(cells)||cells.length!==(mode===75?25:27))return false;
 const values=cells.filter(n=>n!==null);
 if(values.length!==(mode===75?(centerFree?24:25):15)||new Set(values).size!==values.length)return false;
 if(mode===75&&((cells[12]===null)!==centerFree||cells.some((n,i)=>n===null&&i!==12)))return false;
 if(mode===90&&[0,1,2].some(r=>cells.slice(r*9,r*9+9).filter(n=>n!==null).length!==5))return false;
 const cols=mode===75?5:9,rows=mode===75?5:3;
 for(let c=0;c<cols;c++){
  const vals=Array.from({length:rows},(_,r)=>cells[r*cols+c]).filter(n=>n!==null);
  if(mode===90&&(!vals.length||vals.length>3))return false;
  const lo=mode===75?c*15+1:c===0?1:c*10,hi=mode===75?c*15+15:c===8?90:c*10+9;
  if(vals.some(n=>!Number.isInteger(n)||n<lo||n>hi))return false;
  if((mode===90||ordered)&&vals.some((n,i)=>i&&n<vals[i-1]))return false;
 }
 return true;
}
const key=c=>c.filter(n=>n!==null).sort((a,b)=>a-b).join(',');
export function generateBatch({mode=75,quantity=24,centerFree=true,ordered=true,id}={},rng=randomInt){
 mode=mode===90?90:75;quantity=int(quantity,1,mode===90?Math.floor(MAX_CARDS/6):MAX_CARDS,24);
 id=id||globalThis.crypto.randomUUID().replaceAll('-','').slice(0,12).toUpperCase();
 const cards=[],seen=new Set(),count=mode===90?quantity*6:quantity;
 for(let attempts=0;cards.length<count;attempts++){
  if(attempts>count*20+100)throw Error('Não foi possível gerar um lote sem duplicatas');
  const strip=mode===90?make90Strip(rng):[make75(centerFree,ordered,rng)];
  const keys=strip.map(key);
  if(new Set(keys).size!==keys.length||keys.some(k=>seen.has(k)))continue;
  for(const [i,cells] of strip.entries()){
   const no=cards.length+1;seen.add(keys[i]);
   cards.push({id:id+'-'+String(no).padStart(5,'0'),number:no,strip:mode===90?Math.floor((no-1)/6)+1:null,cells});
  }
 }
 return {schema:'globo-bingo.batch',version:1,id,mode,centerFree:mode===75&&centerFree,ordered:mode===90||ordered,createdAt:new Date().toISOString(),cards};
}
export function validateBatch(batch){
 if(!batch||batch.schema!=='globo-bingo.batch'||batch.version!==1||![75,90].includes(batch.mode)||!Array.isArray(batch.cards)||!batch.cards.length||batch.cards.length>MAX_CARDS||typeof batch.id!=='string'||!/^[-A-Za-z0-9_]{1,64}$/.test(batch.id)||typeof batch.centerFree!=='boolean'||typeof batch.ordered!=='boolean')throw Error('Lote inválido ou incompatível');
 if(batch.mode===90&&(batch.cards.length%6!==0||batch.centerFree||!batch.ordered))throw Error('O lote de 90 bolas deve conter faixas completas');
 const ids=new Set(),keys=new Set();
 for(const [i,c] of batch.cards.entries()){
  if(!c||typeof c.id!=='string'||c.id!==batch.id+'-'+String(i+1).padStart(5,'0')||ids.has(c.id)||c.number!==i+1||!validateCard(c.cells,batch.mode,batch.centerFree,batch.ordered))throw Error('Cartela inválida: '+(i+1));
  const k=key(c.cells);if(keys.has(k))throw Error('Cartela duplicada: '+c.number);keys.add(k);ids.add(c.id);
 }
 if(batch.mode===90)for(let i=0;i<batch.cards.length;i+=6){
  const group=batch.cards.slice(i,i+6);
  if(group.some(c=>c.strip!==i/6+1)||new Set(group.flatMap(c=>c.cells.filter(n=>n!==null))).size!==90)throw Error('Faixa de 90 bolas inválida');
 }
 return batch;
}
export function defaultStyle(mode=75,model='classic'){
 const p={model,paletteMode:['classic','balls','sphere','hex','pill'].includes(model)?'globe':'columns',qrPayload:'registration',title:'GLOBO BINGO',subtitle:'',footer:'',titleColor:'#16273c',headerText:'#ffffff',text:'#142132',background:'#ffffff',border:'#a8b8c9',cellBorder:'#d1d9e5',palette:[...(mode===75?palette75:palette90)],colorOpacity:40,opacity:100,font:'Arial',weight:700,numberSize:0,titleSize:0,headerSize:0,footerSize:0,borderWidth:.35,cellBorderWidth:.2,borderStyle:'solid',cellBorderStyle:'solid',radius:2,cellRadius:1,padding:2.5,gap:.7,header:true,showTitle:true,showId:true,showNumber:false,showFooter:true,numberFormat:'natural',centerText:'LIVRE',centerImage:'',centerMode:'clover4',centerSize:76,centerGrid:true,centerOutline:true,centerColor:'#444444',showQR:false,qrSize:12,logo:'',image:'',imageOpacity:25,shape:'square',cellOverrides:{}};
 if(['balls','sphere'].includes(model)){p.shape='circle';p.cellBorderWidth=0}
 if(model==='hex'){p.shape='hex';p.cellBorderWidth=0}
 if(model==='pill'){p.shape='pill';p.cellBorderWidth=0}
 if(model==='economy')Object.assign(p,{palette:Array(p.palette.length).fill('#ffffff'),headerText:'#161616',border:'#111111',cellBorder:'#444444',radius:0,cellRadius:0,colorOpacity:0});
 if(model==='minimal')Object.assign(p,{palette:Array(p.palette.length).fill('#e7edf2'),headerText:'#23354a',border:'#d4dce5',colorOpacity:25});
 if(model==='premium')Object.assign(p,{background:'#fff8e8',palette:Array(p.palette.length).fill('#b39051'),border:'#ae8a42',cellBorder:'#d3b77e',colorOpacity:12,borderStyle:'double',titleColor:'#12304a'});
 if(model==='neon')Object.assign(p,{background:'#10182c',headerText:'#10182c',palette:Array(p.palette.length).fill('#45e6ed'),text:'#b5faff',titleColor:'#b5faff',border:'#26dce9',cellBorder:'#26dce9',colorOpacity:12});
 if(model==='retro')Object.assign(p,{background:'#f9ecd0',palette:Array(p.palette.length).fill('#e2c297'),headerText:'#4f3624',text:'#443020',titleColor:'#443020',border:'#946c41',cellBorder:'#9c7c54',radius:0,cellRadius:0});
 if(model==='plain')Object.assign(p,{background:'#ffffff',opacity:0,palette:Array(p.palette.length).fill('#ffffff'),headerText:'#23354a',borderWidth:0,cellBorderWidth:0,colorOpacity:0});
 if(model==='premiumGold')Object.assign(p,{background:'#15202b',palette:Array(p.palette.length).fill('#c4a05e'),text:'#f8e7bd',titleColor:'#f8e7bd',headerText:'#15202b',border:'#c4a05e',cellBorder:'#c4a05e',colorOpacity:18,borderStyle:'double'});
 if(model==='glass')Object.assign(p,{background:'#edf4fb',shape:'circle',cellBorderWidth:.15,border:'#9ab7d4',colorOpacity:26,paletteMode:'globe'});
 if(model==='festival')Object.assign(p,{background:'#562b79',palette:['#ec7d42','#fbb741','#42be8f','#428ed6','#d96db6',...palette90].slice(0,p.palette.length),text:'#ffffff',titleColor:'#ffffff',border:'#fbb741',cellRadius:3,colorOpacity:25,shape:'pill'});
 if(model==='neonPro')Object.assign(p,{background:'#090e22',palette:[...p.palette],text:'#c6fff8',titleColor:'#8dfef4',border:'#35ddd4',cellBorder:'#35ddd4',colorOpacity:20,paletteMode:'globe'});
 if(model==='vintage')Object.assign(p,{background:'#f3e5c9',palette:Array(p.palette.length).fill('#b48a55'),text:'#533323',titleColor:'#533323',headerText:'#ffffff',border:'#824b2c',cellBorder:'#824b2c',colorOpacity:14,font:'Georgia',radius:0});
 if(model==='economyPlus')Object.assign(p,{palette:Array(p.palette.length).fill('#ffffff'),text:'#111111',titleColor:'#111111',headerText:'#111111',border:'#444444',cellBorder:'#444444',colorOpacity:0,cellRadius:0,borderWidth:.2,cellBorderWidth:.15});
 if(model==='junina')Object.assign(p,{title:'BINGO JUNINO',background:'#fff2d4',palette:['#c84728','#c27b29','#326c4c','#b49b28','#315f9b',...palette90].slice(0,p.palette.length),border:'#a6502e',titleColor:'#653721',colorOpacity:30});
 if(model==='natal')Object.assign(p,{title:'BINGO DE NATAL',background:'#fff8eb',palette:Array.from({length:p.palette.length},(_,i)=>i%2?'#b5323d':'#247854'),border:'#a57e3b',titleColor:'#246444',colorOpacity:20});
 if(model==='religioso')Object.assign(p,{title:'BINGO BENEFICENTE',background:'#f9f6ed',palette:Array(p.palette.length).fill('#8eafcb'),headerText:'#20354a',titleColor:'#20354a',border:'#ad904f',colorOpacity:20,font:'Georgia'});
 if(model==='sport')Object.assign(p,{title:'BINGO ESPORTIVO',background:'#102e27',palette:Array(p.palette.length).fill('#339b70'),text:'#ffffff',titleColor:'#dcf7d9',border:'#43c788',colorOpacity:20,shape:'pill'});
 if(model==='gold')Object.assign(p,{background:'#123131',palette:Array(p.palette.length).fill('#bba05c'),headerText:'#152f2e',titleColor:'#eed58f',text:'#eed58f',border:'#c9a854',cellBorder:'#bd9b4b',colorOpacity:10,borderStyle:'double'});
 return p;
}
export const FONTS=['Arial','Verdana','Georgia','Times New Roman','Trebuchet MS','Courier New','Tahoma','Impact','system-ui'];
export function allowedImage(v){return typeof v==='string'&&v.length<=8000000&&/^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(v)?v:''}
export function normalizeStyle(raw={},mode=75){
 const d=defaultStyle(mode,pick(raw?.model,Object.keys(MODELS),'classic')),o={...d};
 for(const k of ['title','subtitle','footer','centerText'])o[k]=string(raw[k],k==='centerText'?20:140,d[k]);
 for(const k of ['titleColor','headerText','text','background','border','cellBorder','centerColor'])o[k]=color(raw[k],d[k]);
 o.centerMode=pick(raw.centerMode,['clover4','clover3','image','text','blank','qr'],raw.centerImage?'image':raw.centerText&&raw.centerText!=='LIVRE'?'text':d.centerMode);
 o.centerSize=clamp(raw.centerSize,20,100,d.centerSize);o.qrSize=clamp(raw.qrSize,8,30,d.qrSize);
 o.paletteMode=pick(raw.paletteMode,['globe','columns'],raw.palette&&mode===90?'columns':d.paletteMode);o.qrPayload=pick(raw.qrPayload,['registration','id'],d.qrPayload);o.palette=d.palette.map((c,i)=>color(raw.palette?.[i],c));
 for(const k of ['centerImage','logo','image'])o[k]=allowedImage(raw[k]);
 for(const k of ['colorOpacity','opacity','imageOpacity'])o[k]=clamp(raw[k],0,100,d[k]);
 for(const k of ['numberSize','titleSize','headerSize','footerSize'])o[k]=clamp(raw[k],MIN_FONT_ADJUSTMENT,25,d[k]);
 for(const k of ['borderWidth','cellBorderWidth','radius','cellRadius','padding','gap'])o[k]=clamp(raw[k],0,k.includes('Width')?3:15,d[k]);
 for(const k of ['header','showTitle','showId','showNumber','showFooter','centerGrid','centerOutline','showQR'])o[k]=bool(raw[k],d[k]);
 o.font=pick(raw.font,FONTS,d.font);o.weight=int(raw.weight,400,900,d.weight);o.shape=pick(raw.shape,['square','circle','hex','pill'],d.shape);
 o.numberFormat=pick(raw.numberFormat,['natural','two'],'natural');
 for(const k of ['borderStyle','cellBorderStyle'])o[k]=pick(raw[k],['solid','dashed','dotted','double'],'solid');
 o.cellOverrides={};
 if(raw.cellOverrides&&typeof raw.cellOverrides==='object')for(const [k,v] of Object.entries(raw.cellOverrides)){
  if(!/^([0-9]|1[0-9]|2[0-6]|h[0-4])$/.test(k)||!v||typeof v!=='object')continue;
  o.cellOverrides[k]={bg:color(v.bg,'#ffffff'),text:color(v.text,d.text)};
 }
 return o;
}
export function paperSize(paper){
 let [w,h]=PAPER_SIZES[paper.format]||[clamp(paper.width,40,1000,210),clamp(paper.height,40,1000,297)];
 if(paper.orientation==='landscape') [w,h]=[Math.max(w,h),Math.min(w,h)];else [w,h]=[Math.min(w,h),Math.max(w,h)];
 return {w,h};
}
export function suggestGrid(paper,count,mode=75){
 const {w,h}=paperSize(paper);count=int(count,1,900,4);
 const m=clamp(paper.margin,0,100,8),g=clamp(paper.gap,0,30,4),target=mode===90?3.5:.76;
 let best=null;
 for(let columns=1;columns<=Math.min(30,count);columns++){
  const rows=Math.ceil(count/columns);if(rows>30)continue;
  const width=(w-2*m-g*(columns-1))/columns,height=(h-2*m-g*(rows-1))/rows;
  if(width<3||height<3)continue;
  const score=Math.abs(Math.log((width/height)/target))+(columns*rows-count)/count*.9;
  if(!best||score<best.score)best={columns,rows,count,score};
 }
 if(!best)throw Error('Não há espaço suficiente para a quantidade selecionada.');
 return {columns:best.columns,rows:best.rows,count:best.count};
}
export function gridSlots(paper,columns,rows,count=columns*rows,order='row'){
 const {w,h}=paperSize(paper),m=clamp(paper.margin,0,100,8),g=clamp(paper.gap,0,30,4);
 columns=int(columns,1,30,2);rows=int(rows,1,30,2);count=int(count,1,columns*rows,columns*rows);
 const width=(w-2*m-g*(columns-1))/columns,height=(h-2*m-g*(rows-1))/rows;
 if(width<3||height<3)throw Error('Margens e espaços não deixam área suficiente. Reduza-os ou use menos cartelas por folha.');
 return Array.from({length:count},(_,i)=>({id:'slot-'+i,kind:'card',name:'Cartela '+(i+1),x:m+(order==='column'?Math.floor(i/rows):i%columns)*(width+g),y:m+(order==='column'?i%rows:Math.floor(i/columns))*(height+g),w:width,h:height,rotation:0,alpha:100,locked:false,style:null}));
}
// Resets only the geometry of the existing card slots, preserving identities,
 // visual overrides, lock flags, layers, and the generated batch.
export function resetCardPositions(p){
 const count=p.slots.length,old=p.paper;
 let columns=old.columns,rows=old.rows;
 if(count>columns*rows)({columns,rows}=suggestGrid(old,count,p.batch.mode));
 const slots=gridSlots(old,columns,rows,count,p.batch.mode===90?'column':'row');
 const five=old.gridVariant==='five'&&columns===2&&rows===3&&count===5;
 if(five)slots[4].x=(paperSize(old).w-slots[4].w)/2;
 for(let i=0;i<count;i++){const {x,y,w,h,rotation}=slots[i];Object.assign(p.slots[i],{x,y,w,h,rotation})}
 Object.assign(old,{columns,rows,count,layout:five?'free':'grid',gridVariant:five?'five':'standard'});
}
export function defaultProject(){
 const paper={format:'A4',width:210,height:297,orientation:'portrait',margin:8,gap:4,background:'#ffffff',cut:false,columns:2,rows:2,count:4,layout:'grid',gridVariant:'standard'};
 const batch=generateBatch();return {schema:'globo-bingo.project',version:1,name:'Meu bingo',batch,management:normalizeManagement(null,batch),copies:1,paper,style:defaultStyle(),slots:gridSlots(paper,2,2,4),layers:[]};
}
export function projectPages(p){return Math.ceil(p.batch.cards.length*p.copies/p.slots.length)}
export function pageCard(p,page,slotIndex){
 const idx=Math.floor((page*p.slots.length+slotIndex)/p.copies);return p.batch.cards[idx]||null;
}
export function layoutWarning(p){
 const {w,h}=paperSize(p.paper),warnings=[];
 if(p.slots.some(s=>{const a=s.rotation*Math.PI/180,bw=Math.abs(s.w*Math.cos(a))+Math.abs(s.h*Math.sin(a)),bh=Math.abs(s.h*Math.cos(a))+Math.abs(s.w*Math.sin(a)),cx=s.x+s.w/2,cy=s.y+s.h/2;return cx-bw/2<-.01||cy-bh/2<-.01||cx+bw/2>w+.01||cy+bh/2>h+.01}))warnings.push('Há cartelas fora da área da folha.');
 if(p.slots.some(s=>s.w/(p.batch.mode===75?5:9)<6||s.h/(p.batch.mode===75?6:4)<6))warnings.push('Há cartelas pequenas; confira a legibilidade antes de imprimir.');
 return warnings;
}
function normObject(raw,kind,idx,mode){
 const card=kind==='card',a={id:kind+'-'+idx,name:string(raw.name,70,card?'Cartela '+(idx+1):'Elemento '+(idx+1)),kind,
 x:clamp(raw.x,-1000,1000,8),y:clamp(raw.y,-1000,1000,8),w:clamp(raw.w,3,1000,50),h:clamp(raw.h,3,1000,50),
 rotation:clamp(raw.rotation,-360,360,0),alpha:clamp(raw.alpha,0,100,100),locked:bool(raw.locked,false),groupId:typeof raw.groupId==='string'?raw.groupId.slice(0,80):null};
 if(card){a.style=raw.style&&typeof raw.style==='object'?normalizeStyle(raw.style,mode):null;return a}
 return {...a,kind:pick(raw.kind,['image','text','shape'],'shape'),src:allowedImage(raw.src),text:string(raw.text,1000,'Texto'),color:color(raw.color,'#122a43'),fill:color(raw.fill,'#a9c9e4'),
 font:pick(raw.font,FONTS,'Arial'),size:clamp(raw.size,1,80,8),weight:int(raw.weight,400,900,700),align:pick(raw.align,['left','center','right'],'center'),fit:pick(raw.fit,['cover','contain','fill'],'cover'),
 shape:pick(raw.shape,['rect','ellipse','line'],'rect'),gradient:bool(raw.gradient,false),fill2:color(raw.fill2,'#ffffff'),shadow:clamp(raw.shadow,0,20,0),radius:clamp(raw.radius,0,100,0),behind:bool(raw.behind,true)};
}
export function normalizeProject(raw){
 if(!raw||raw.schema!=='globo-bingo.project'||raw.version!==1)throw Error('Arquivo de projeto incompatível');
 const batch=validateBatch(raw.batch),r=raw.paper||{};
 const paper={format:pick(r.format,[...Object.keys(PAPER_SIZES),'Personalizado'],'A4'),width:clamp(r.width,40,1000,210),height:clamp(r.height,40,1000,297),orientation:pick(r.orientation,['portrait','landscape'],'portrait'),
 margin:clamp(r.margin,0,100,8),gap:clamp(r.gap,0,30,4),background:color(r.background,'#ffffff'),cut:bool(r.cut,false),columns:int(r.columns,1,30,2),rows:int(r.rows,1,30,2),count:int(r.count,1,900,4),layout:pick(r.layout,['grid','free'],'grid'),gridVariant:pick(r.gridVariant,['standard','five'],'standard')};
 const slots=Array.isArray(raw.slots)&&raw.slots.length&&raw.slots.length<=900?raw.slots.map((v,i)=>normObject(v,'card',i,batch.mode)):gridSlots(paper,paper.columns,paper.rows,paper.count,batch.mode===90?'column':'row');
 const layers=Array.isArray(raw.layers)?raw.layers.slice(0,100).map((v,i)=>normObject(v,'layer',i,batch.mode)):[];
 return {schema:'globo-bingo.project',version:1,name:string(raw.name,100,'Meu bingo'),batch:clone(batch),management:normalizeManagement(raw.management,batch),copies:int(raw.copies,1,100,1),paper,style:normalizeStyle(raw.style||{},batch.mode),slots,layers};
}
export function designFromProject(p){return {schema:'globo-bingo.design',version:1,mode:p.batch.mode,paper:clone(p.paper),style:clone(p.style),slots:clone(p.slots),layers:clone(p.layers)}}
export function applyDesign(p,design){
 if(!design||design.schema!=='globo-bingo.design'||design.version!==1||design.mode!==p.batch.mode)throw Error('Modelo incompatível com a modalidade atual');
 return normalizeProject({...p,paper:design.paper,style:design.style,slots:design.slots,layers:design.layers});
}


