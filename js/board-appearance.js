// Presentation only: never changes draw order, button handlers or selection.
export const boardLayouts=Object.freeze({
 original:'Original (atual)',premium:'Globo Premium',neon:'Neon Arena',
 clean:'Signature Clean',digital:'Placar Digital',professional:'Bingo Profissional TV'
});
export const boardDefaults=Object.freeze({layout:'original',size:100,gap:5,glow:100,opacity:100});
const limits={size:[80,120,5],gap:[2,12,1],glow:[0,150,10],opacity:[60,100,5]};
export function normalizeBoardAppearance(raw){
 const value=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};
 const result={...boardDefaults};
 if(typeof value.layout==='string'&&Object.hasOwn(boardLayouts,value.layout))result.layout=value.layout;
 for(const [key,[min,max,step]] of Object.entries(limits)){
  const n=value[key];
  if(typeof n==='number'&&Number.isFinite(n))result[key]=min+Math.round((Math.max(min,Math.min(max,n))-min)/step)*step;
 }
 return result;
}
export function applyBoardAppearance(element,raw){
 const c=normalizeBoardAppearance(raw);
 element.dataset.boardLayout=c.layout;
 element.style.setProperty('--board-size',String(c.size/100));
 element.style.setProperty('--board-gap',c.gap+'px');
 element.style.setProperty('--board-glow',String(c.glow/100));
 element.style.setProperty('--board-opacity',String(c.opacity/100));
 return c;
}
// All styles share the same cell structure. The sample is inert and uses
// demonstration numbers, never the live session or its event handlers.
export function mountBoardAppearance({board,preview,controls,total,color,onChange}){
 const {layout,size,gap,glow,opacity,reset}=controls;
 const fields={layout,size,gap,glow,opacity};
 const read=()=>normalizeBoardAppearance(Object.fromEntries(
  Object.entries(fields).map(([k,e])=>[k,k==='layout'?e.value:Number(e.value)])));
 const sample=[];
 const columns=total/5;
 for(let group=0;group<5;group++){
  const row=preview.ownerDocument.createElement('span');
  row.className='row-letter';
  row.textContent=total===75?'BINGO'[group]:((group*columns+1)+'–'+((group+1)*columns));
  preview.append(row);sample.push([group*columns+1,row,true]);
  for(let i=1;i<=3;i++){
   const n=group*columns+i,cell=preview.ownerDocument.createElement('span');
   cell.className='cell board-ball'+(i<3?' called':'')+(group===2&&i===2?' latest':'');
   const disc=preview.ownerDocument.createElement('span');disc.className='board-ball-disc';
   if(total===75){const letter=preview.ownerDocument.createElement('small');letter.textContent='BINGO'[group];disc.append(letter)}
   const num=preview.ownerDocument.createElement('strong');num.textContent=String(n).padStart(2,'0');disc.append(num);cell.append(disc);preview.append(cell);sample.push([n,cell,false]);
  }
 }
 function repaint(){
  for(const [n,el,row] of sample)el.style.setProperty(row?'--row-group':'--group',color(n));
  const headers=board.querySelectorAll('.row-letter');
  headers.forEach((el,i)=>el.style.setProperty('--row-group',color(i*columns+1)));
 }
 function apply(raw){
  const c=applyBoardAppearance(board,raw);applyBoardAppearance(preview,c);
  for(const [key,el] of Object.entries(fields)){
   el.value=String(c[key]);
   if(key!=='layout'){const out=el.ownerDocument.getElementById(el.id+'Value');if(out)out.textContent=c[key]+(key==='gap'?' px':'%')}
  }
  repaint();return c;
 }
 function changed(){onChange(apply(read()))}
 layout.addEventListener('change',changed);
 for(const e of [size,gap,glow,opacity])e.addEventListener('input',changed);
 reset.addEventListener('click',()=>onChange(apply(boardDefaults)));
 return {apply,read,repaint};
}
