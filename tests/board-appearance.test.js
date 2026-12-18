import test from 'node:test';
import assert from 'node:assert/strict';
import {boardLayouts,boardDefaults,normalizeBoardAppearance,applyBoardAppearance,mountBoardAppearance} from '../js/board-appearance.js';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const css=readFileSync(new URL('../css/board-appearance.css',import.meta.url),'utf8');
test('seis modelos incluindo original, com opções e estilos correspondentes',()=>{
 const options=[...html.split('id="boardLayout"')[1].split('</select>')[0].matchAll(/value="([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(options,Object.keys(boardLayouts));
 for(const k of options.slice(1))assert.ok(css.includes('[data-board-layout='+k+']'),k);
});
test('configurações antigas e inválidas mantêm original; limites e round-trip JSON',()=>{
 for(const raw of [undefined,null,[],{},'neon',{layout:'__proto__',size:NaN,opacity:'10'}])assert.deepEqual(normalizeBoardAppearance(raw),boardDefaults);
 const c=normalizeBoardAppearance({layout:'neon',size:200,gap:-5,glow:33.2,opacity:10});
 assert.deepEqual(c,{...boardDefaults,layout:'neon',size:120,gapX:2,gapY:2,glow:33,opacity:40});
 assert.deepEqual(normalizeBoardAppearance(JSON.parse(JSON.stringify(c))),c);
});
function fakeDom(){
 const doc={createElement:()=>node(),getElementById:()=>null};
 function node(){const children=[],props={},listeners={};return {children,props,listeners,dataset:{},ownerDocument:doc,style:{setProperty:(k,v)=>props[k]=v},append:(...els)=>children.push(...els),querySelectorAll:s=>children.filter(el=>s==='.'+el.className),addEventListener:(event,fn)=>listeners[event]=fn}}
 return node;
}
test('prévia inerte de 75 e 90 bolas, ajuste ao vivo e reset sem reconstruir o painel',()=>{
 for(const total of [75,90]){
  const node=fakeDom(),board=node(),preview=node(),controls=Object.fromEntries(['layout','size','number','gapX','gapY','glow','opacity','letters','shadow','animation','latest','reset'].map(k=>[k,node()]));
  const cell=node();cell.className='cell board-ball called latest';board.append(cell);const changes=[];
  const ui=mountBoardAppearance({board,preview,controls,total,color:()=> '#246abc',onChange:c=>changes.push(c)});
  ui.apply(boardDefaults);assert.equal(preview.children.length,20);
  assert.equal(preview.children.filter(c=>c.className.includes('called')).length,10);
  assert.equal(preview.children.filter(c=>c.className.includes('latest')).length,1);
  assert.ok(preview.children.every(c=>!c.listeners.click));
  assert.equal(preview.children.at(-1).children[0].children.at(-1).textContent,String(4*total/5+3));
  for(const layout of Object.keys(boardLayouts)){controls.layout.value=layout;controls.layout.listeners.change();assert.equal(board.dataset.boardLayout,layout);assert.equal(preview.dataset.boardLayout,layout);assert.equal(board.children[0],cell);assert.equal(cell.className,'cell board-ball called latest')}
  controls.gapX.value='9';controls.gapX.listeners.input();assert.equal(board.props['--board-gap-x'],'9px');assert.equal(preview.props['--board-gap-x'],'9px');controls.gapY.value='3';controls.gapY.listeners.input();assert.equal(board.props['--board-gap-y'],'3px');controls.letters.checked=false;controls.letters.listeners.change();assert.equal(preview.dataset.boardLetters,'false');
  controls.reset.listeners.click();assert.deepEqual(changes.at(-1),boardDefaults);
  assert.deepEqual(ui.read(),boardDefaults);
 }
});
test('personalização independente: tamanho de números, eixos, letras, efeitos e migração',()=>{
 const legacy=normalizeBoardAppearance({layout:'clean',gap:10});
 assert.equal(legacy.gapX,10);assert.equal(legacy.gapY,10);
 const c=normalizeBoardAppearance({layout:'professional',size:110,number:115,gapX:3,gapY:12,glow:0,opacity:45,letters:false,shadow:false,animation:false,latest:false});
 const root=fakeDom()();applyBoardAppearance(root,c);
 assert.equal(root.props['--board-number'],'1.15');assert.equal(root.props['--board-gap-x'],'3px');assert.equal(root.props['--board-gap-y'],'12px');
 for(const key of ['Letters','Shadow','Animation','Latest'])assert.equal(root.dataset['board'+key],'false');
 assert.deepEqual(normalizeBoardAppearance(JSON.parse(JSON.stringify(c))),c);
});
