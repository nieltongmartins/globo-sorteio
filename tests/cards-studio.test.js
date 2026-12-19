import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
 MODELS,defaultStyle,make75,make90Strip,validateCard,generateBatch,validateBatch,
 defaultProject,normalizeProject,normalizeStyle,designFromProject,applyDesign,paperSize,
 gridSlots,suggestGrid,resetCardPositions,pageCard,projectPages,layoutWarning,allowedImage
} from '../js/cards-model.js';

test('75 bolas: colunas válidas, centro livre ou marcado, ordenação configurável',()=>{
 for(const centerFree of [false,true])for(const ordered of [false,true])for(let i=0;i<80;i++){
  const c=make75(centerFree,ordered);
  assert.ok(validateCard(c,75,centerFree,ordered));
  assert.equal(c.filter(n=>n!==null).length,centerFree?24:25);
  assert.equal(c[12]===null,centerFree);
 }
});
test('faixas 90: seis cartelas, 15 números cada, cinco por linha e cobertura exata 1–90',()=>{
 for(let i=0;i<300;i++){
  const strip=make90Strip();
  assert.equal(strip.length,6);
  assert.deepEqual(strip.flat().filter(n=>n!==null).sort((a,b)=>a-b),Array.from({length:90},(_,i)=>i+1));
  strip.forEach(c=>assert.ok(validateCard(c,90,false,true)));
 }
});
test('lotes grandes possuem números únicos e identificação estável',()=>{
 const batch=generateBatch({quantity:2500,centerFree:false,ordered:false,id:'TESTE75'});
 assert.equal(batch.cards.length,2500);assert.equal(validateBatch(batch),batch);
 assert.equal(batch.cards[0].id,'TESTE75-00001');assert.equal(batch.cards[2499].id,'TESTE75-02500');
 const other=generateBatch({mode:90,quantity:100,id:'TESTE90'});
 assert.equal(other.cards.length,600);assert.equal(validateBatch(other),other);
});
test('lote importado rejeita números inválidos, duplicatas e códigos inconsistentes',()=>{
 const valid=generateBatch({quantity:2,id:'TESTE'});
 for(const modify of [
  b=>b.cards[0].cells[0]=75,
  b=>b.cards[1].cells=[...b.cards[0].cells],
  b=>b.cards[1].id=b.cards[0].id,
  b=>b.cards[0].cells[12]=33,
  b=>b.cards[1].number=1
 ]){const bad=structuredClone(valid);modify(bad);assert.throws(()=>validateBatch(bad))}
 const b=generateBatch({mode:90,quantity:2});
 [b.cards[0].cells,b.cards[6].cells]=[b.cards[6].cells,b.cards[0].cells];
 assert.throws(()=>validateBatch(b),/Faixa/);
});
test('grade de 16 ou mais cartelas preserva margens e dimensões',()=>{
 const p=defaultProject(),{w,h}=paperSize(p.paper);
 for(const [cols,rows,count] of [[4,4,16],[5,5,25],[2,3,5]]){
  const slots=gridSlots(p.paper,cols,rows,count);assert.equal(slots.length,count);
  for(const s of slots){assert.ok(s.x>=p.paper.margin&&s.y>=p.paper.margin);assert.ok(s.x+s.w<=w-p.paper.margin+.01);assert.ok(s.y+s.h<=h-p.paper.margin+.01)}
 }
 assert.throws(()=>gridSlots({...p.paper,margin:100,gap:15},5,5),/área suficiente/);
 const size=paperSize({...p.paper,format:'Personalizado',orientation:'landscape',width:120,height:180});assert.deepEqual(size,{w:180,h:120});
});
test('paginação e cópias intencionais não regeneram números',()=>{
 const p=defaultProject();p.batch=generateBatch({quantity:5});p.copies=2;p.slots=gridSlots(p.paper,2,2,4);
 assert.equal(projectPages(p),3);assert.equal(pageCard(p,0,0).id,pageCard(p,0,1).id);assert.equal(pageCard(p,2,0).id,p.batch.cards[4].id);assert.equal(pageCard(p,2,2),null);
});
test('projeto conserva posições livres, fundo, estilos individuais, números e imagens',()=>{
 const p=defaultProject(),first=p.batch.cards[0].cells;
 p.slots=gridSlots(p.paper,2,3,5);p.paper.layout='free';p.slots[0].x=15.7;p.slots[0].rotation=12;p.slots[0].style=defaultStyle(75,'neon');p.style.title='BAILE DE BINGO';
 p.layers.push({id:'art',kind:'image',name:'Fundo',x:0,y:0,w:210,h:297,rotation:0,alpha:50,src:'data:image/png;base64,aGVsbG8=',behind:true,locked:true});
 const q=normalizeProject(JSON.parse(JSON.stringify(p)));
 assert.equal(q.paper.layout,'free');assert.equal(q.slots.length,5);assert.equal(q.slots[0].x,15.7);assert.equal(q.slots[0].rotation,12);assert.equal(q.slots[0].style.model,'neon');assert.equal(q.layers[0].src,p.layers[0].src);assert.equal(q.layers[0].behind,true);assert.deepEqual(q.batch.cards[0].cells,first);
 const design=designFromProject(q),newProject=defaultProject(),id=newProject.batch.id;
 assert.equal(applyDesign(newProject,design).batch.id,id);
 assert.throws(()=>applyDesign(newProject,{...design,mode:90}),/incompatível/);
});
test('modelos, estilos e arquivos de imagem são restritos a valores seguros',()=>{
 assert.equal(Object.keys(MODELS).length,22);
 for(const model of Object.keys(MODELS))for(const mode of [75,90]){
  const s=normalizeStyle(defaultStyle(mode,model),mode);assert.equal(s.palette.length,mode===75?5:9);assert.equal(s.model,model);
 }
 const s=normalizeStyle({background:'url(javascript:alert(1))',font:'invalid',numberSize:-1,centerImage:'https://invalid.example/img.png'});
 assert.equal(s.background,'#ffffff');assert.equal(s.font,'Arial');assert.equal(s.numberSize,-1);assert.equal(s.centerImage,'');
 assert.equal(allowedImage('data:image/svg+xml;base64,abc'),'');
});
test('avisa quando cartelas ficam pequenas ou fora da folha',()=>{
 const p=defaultProject();p.slots[0].x=-5;assert.match(layoutWarning(p).join(' '),/fora/);
 p.slots=gridSlots({...p.paper,gap:0},20,20,400);assert.match(layoutWarning(p).join(' '),/pequenas/);
});
test('acesso independente a partir do painel e impressão sem controles',()=>{
 const index=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const page=readFileSync(new URL('../cartelas.html',import.meta.url),'utf8');
 const css=readFileSync(new URL('../css/cards-studio.css',import.meta.url),'utf8');
 const ui=readFileSync(new URL('../js/cards-studio.js',import.meta.url),'utf8');
 assert.match(index,/href="\.\/cartelas\.html" target="_blank" rel="noopener"/);
 assert.match(page,/href="\.\/index\.html"/);assert.match(page,/js\/cards-studio\.js/);
 assert.match(css,/@media print/);assert.match(css,/body>\*:not\(#printRoot\):not\(#pageCss\)/);
 assert.match(ui,/@page \{size:/);assert.doesNotMatch(ui,/import .*physics\.js/);
});

test('atalho de 16 posições usa 4×4 e as faixas 90 são colocadas por coluna',()=>{
 const p=defaultProject();assert.deepEqual(suggestGrid(p.paper,16,75),{columns:4,rows:4,count:16});
 const ds=suggestGrid(p.paper,12,90);assert.deepEqual(ds,{columns:2,rows:6,count:12});
 const slots=gridSlots(p.paper,2,6,12,'column');
 assert.equal(slots[0].x,slots[5].x);assert.ok(slots[5].y>slots[0].y);assert.ok(slots[6].x>slots[0].x);assert.equal(slots[6].y,slots[0].y);
});


test('reset de geometria conserva lote, estilos, camadas, IDs e bloqueios inclusive após salvar',()=>{
 const p=defaultProject();p.slots=gridSlots(p.paper,3,3,9);Object.assign(p.paper,{columns:3,rows:3,count:9});
 p.slots[0].style=defaultStyle(75,'neon');p.slots[0].locked=true;p.slots[0].groupId='grupo';
 p.slots[2].alpha=70;p.layers=[{kind:'shape',x:15,y:20}];const batch=structuredClone(p.batch),layers=structuredClone(p.layers),before=p.slots.map(s=>({...s}));
 Object.assign(p.slots[0],{x:27,y:35,w:20,h:30,rotation:45});p.slots[5].x=80;
 resetCardPositions(p);assert.deepEqual(p.slots,before);assert.deepEqual(p.batch,batch);assert.deepEqual(p.layers,layers);
 const q=normalizeProject(p);assert.equal(q.slots[0].locked,true);assert.equal(q.slots[0].groupId,'grupo');assert.equal(q.slots[0].style.model,'neon');
});
test('reset respeita modelo de cinco cartelas e aumenta grade se necessário',()=>{
 const p=defaultProject();Object.assign(p.paper,{columns:2,rows:3,count:5,gridVariant:'five'});p.slots=gridSlots(p.paper,2,3,5);p.slots[4].x=4;
 const q=normalizeProject(p);resetCardPositions(q);assert.equal(q.slots[4].x,(paperSize(q.paper).w-q.slots[4].w)/2);assert.equal(q.paper.gridVariant,'five');
 q.slots.push(...gridSlots(q.paper,2,2,4));resetCardPositions(q);assert.equal(q.slots.length,9);assert.equal(q.paper.count,9);assert.ok(q.paper.columns*q.paper.rows>=9);
});
test('reset em 90 bolas preserva disposição por colunas',()=>{
 const p=defaultProject();p.batch=generateBatch({mode:90,quantity:2});Object.assign(p.paper,{columns:2,rows:6,count:12});p.slots=gridSlots(p.paper,2,6,12,'column');const original=structuredClone(p.slots);p.slots[3].y=2;resetCardPositions(p);assert.deepEqual(p.slots,original);
});

